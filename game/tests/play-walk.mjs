// 실제 플레이 기록 — 새 게임을 플레이어처럼 끝까지 따라가며 화면 전이를 적는다.
// 실행(game/에서): node tests/play-walk.mjs   (환경: Chromium, Pillow 또는 sharp)
// 결과: docs/plans/play-walk/NN-*.webp + walk.json. 저장·피드백 전송은 하지 않는다(격리 저장소).
// 규칙: 개발 도구(.devdock)는 누르지 않는다. 화면마다 정해 둔 선택자로만 누른다("첫 버튼 누르기" 금지).
import { mkdirSync, writeFileSync, readdirSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync, execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import { locatePage } from '../infra/feedback/admin/map.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
const SEED = 12345;
const VIEW = { width: 1024, height: 480 };
const MAX_MS = Number(process.env.WALK_MAX_MS || 12 * 60 * 1000);
const MAX_SHOTS = 40;
const OUT = join(process.cwd(), 'docs/plans/play-walk');
const SAVEDIR = process.env.WALK_SAVEDIR || ''; // 개발용: 새 주마다 저장 복사

const toWebp = (png, limit = 80 * 1024) => {
  try {
    const sharp = require('sharp');
    return sharp(png).webp({ quality: 70 }).toBuffer();
  } catch { /* Pillow로 */ }
  const code = `import sys,io
from PIL import Image
im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGB')
for q in (80,70,60,50,40,30):
    b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=6)
    if b.tell()<=${limit}: break
sys.stdout.buffer.write(b.getvalue())`;
  return execFileSync('python3', ['-I', '-c', code], { input: png, maxBuffer: 1 << 26 });
};

const server = await createServer({ server: { host: '127.0.0.1', port: 5191, strictPort: false } });
await server.listen();
const t0 = Date.now();
let browser;
const log = { commit: '', seed: SEED, viewport: VIEW, date: '2026-12-21', steps: [], errors: [], stop: null };
try {
  log.commit = execSync('git rev-parse --short HEAD').toString().trim();
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (/\.(webp|json)$/.test(f)) rmSync(join(OUT, f));
  if (SAVEDIR) mkdirSync(SAVEDIR, { recursive: true });
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const p = await browser.newPage({ viewport: VIEW, reducedMotion: 'reduce' });
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => log.errors.push({ at: Math.round((Date.now() - t0) / 1000), message: e.message }));
  const url = new URL(`?dev&layoutProbe&freeze&seed=${SEED}`, server.resolvedUrls.local[0]);
  await p.goto(url.href, { timeout: 90000 });
  await p.locator('.start-photo').waitFor({ timeout: 60000 });

  if (process.env.WALK_LOAD) { // 개발용: 저장 파일에서 이어서 걷기
    await p.addInitScript(v => { if (!sessionStorage.getItem('walk-load')) { sessionStorage.setItem('walk-load', '1'); localStorage.setItem('debut-save', v); } }, readFileSync(process.env.WALK_LOAD, 'utf8'));
    await p.reload({ timeout: 90000 }); await p.locator('.mtabs').waitFor({ state: 'attached', timeout: 60000 });
  }
  // ---- 읽기 도우미 ----
  const readKey = () => p.evaluate(async () => {
    const { page, scene } = (await import('/src/feedback.ts')).readReportContext();
    return { page, scene };
  });
  const readView = () => p.evaluate(() => {
    const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('.devdock') && getComputedStyle(e).visibility !== 'hidden'; };
    const txt = e => (e?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const layers = [...document.querySelectorAll('dialog[open],.modal,.wm-picker,.ws,.wf,.call-modal,[role=dialog]')].filter(vis);
    const top = layers[layers.length - 1];
    let title = '';
    if (top && top.classList.contains('vn')) title = txt(top.querySelector('.sl-clock')) + (top.querySelector('.sl-subtitle') ? ' · ' + txt(top.querySelector('.sl-subtitle')) : '');
    else if (top) title = (top.getAttribute('aria-label') || '').slice(0, 40) || txt(top.querySelector('h1,h2,h3,header b,header strong,b,strong'));
    if (!title) title = txt([...document.querySelectorAll('h1,h2')].find(vis));
    const layer = top ? (top.tagName.toLowerCase() + '.' + String(top.className).split(/\s+/).filter(Boolean).slice(0, 2).join('.')) : '';
    const main = txt([...document.querySelectorAll('[data-sun-go],.wkr-go,.wb-cta,.ws-go,.wf-next,.vn-next,.wm-apply')].find(vis));
    const m = document.body.innerText.match(/데뷔 준비 (\d+)주차\s*([월화수목금토일])요일/);
    const d = document.body.innerText.match(/DAY (\d+)/);
    return { title, layer, main, week: m ? Number(m[1]) : null, dow: m ? m[2] : null, dayNo: d ? Number(d[1]) : null };
  });

  // ---- 기록 ----
  let cur = null;
  const shotsSeen = new Set();
  let shotCount = 0, vnShots = 0; const idShots = {};
  const closeCur = () => { if (cur) { delete cur._acts; cur.leave = cur.actions.join(' → ') || '(자동 전환)'; delete cur.actions; log.steps.push(cur); } };
  async function observe(k, v) {
    const node = locatePage(k.page, k.scene);
    const mapStatus = !node ? 'none' : (k.scene && !node.scene ? 'parent' : 'exact');
    const id = node?.id ?? null;
    const sig = [k.page, k.scene, v.title, v.layer].join('|');
    if (cur && cur.sig === sig) return;
    closeCur();
    cur = {
      n: log.steps.length + 1, t: Math.round((Date.now() - t0) / 1000),
      week: v.week, dow: v.dow, dayNo: v.dayNo, page: k.page, scene: k.scene, id, mapStatus,
      title: v.title || '', layer: v.layer, main: v.main, sig, actions: [], _acts: new Map(),
    };
    let shotKey = id + '|' + v.title + '|' + v.layer;
    if (k.page === 'visual-novel') shotKey = 'vn|' + v.layer + '|' + String(k.scene || '').split('.')[0] + '|' + (v.week == null ? 'x' : 'w');
    else if (!v.title) shotKey += '|' + v.main;
    const vnOk = (k.page !== 'visual-novel' || vnShots < 4) && ((idShots[id] || 0) < (['home','weekend-room','overlay'].includes(id) ? 3 : 99) || /평가|결재|보고서/.test(v.title));
    if (!shotsSeen.has(shotKey) && shotCount < MAX_SHOTS && vnOk) {
      if (k.page === 'visual-novel') vnShots++;
      idShots[id] = (idShots[id] || 0) + 1;
      shotsSeen.add(shotKey);
      await p.evaluate(() => document.fonts.ready.then(() => true));
      await p.waitForTimeout(150);
      await p.evaluate(() => document.querySelectorAll('.devdock').forEach(e => e.style.setProperty('display', 'none', 'important')));
      const png = await p.screenshot({ animations: 'disabled' });
      shotCount++;
      const slug = (id ?? k.page).replace(/[^a-z0-9-]/gi, '') + (k.scene ? '-' + String(k.scene).replace(/[^a-z0-9]+/gi, '') : '');
      const file = String(shotCount).padStart(2, '0') + '-' + slug + '.webp';
      writeFileSync(join(OUT, file), await toWebp(png));
      cur.shot = file;
    }
    if (SAVEDIR) await p.screenshot({ path: join(SAVEDIR, String(cur.n).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 70 }).catch(() => {}); // 개발용: 화면마다 한 장
    if (SAVEDIR && /주간 일정|이번 주 목표|월말/.test(v.title) && !shotsSeen.has('save|' + v.week + v.title)) {
      shotsSeen.add('save|' + v.week + v.title);
      writeFileSync(join(SAVEDIR, `w${v.week}-${v.dow}-${cur.n}.json`), await p.evaluate(() => localStorage.getItem('debut-save') || ''));
    }
  }
  const note = desc => {
    if (!cur) return;
    const c = cur._acts.get(desc) || 0;
    cur._acts.set(desc, c + 1);
    if (c === 0) cur.actions.push(desc);
    else cur.actions[cur.actions.lastIndexOf(desc)] = desc + ' ×' + (c + 1);
  };
  const count = new Map();
  let detail = 0;
  async function click(loc, desc, opt = {}) {
    if (!(await loc.count())) return false;
    const target = opt.nth != null ? loc.nth(opt.nth) : loc.first();
    if (SAVEDIR && /^(금요일|평가|첫 평가|이탈)/.test(desc)) await p.screenshot({ path: join(SAVEDIR, `z${String(++detail).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
    try { await target.click({ timeout: 2500 }); } catch { return false; }
    note(desc);
    const key = (cur?.sig || '') + '|' + desc;
    const n = (count.get(key) || 0) + 1;
    count.set(key, n);
    if (n > (opt.max || 40)) throw new Error('같은 동작 반복: ' + desc);
    await p.waitForTimeout(opt.wait ?? 70);
    return true;
  }
  const L = s => p.locator(s);
  const visible = s => p.locator(s + ':visible');
  const label = async loc => !(await loc.count()) ? '' : ((await loc.first().textContent({ timeout: 1000 })) || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  const state = { reviewHold: false, qd: false, phrased: false, week: 0 };

  // ---- 시작 양식 ----
  {
    const k = await readKey(); await observe(k, await readView());
    if (!process.env.WALK_LOAD) await p.locator('.start-go').click(); note('게임 시작 →');
  }

  // ---- 한 걸음: 화면 상태에 맞는 동작 하나 ----
  let swapped = false; // 오늘 아침 카드를 바꿔 봤나
  async function step(k) {
    // 첫 주 배우기(DEC-214): 불 켜지는 화면은 눌러 넘김 · 금요일 밤 단체 사진은 간직하기.
    if (await click(visible('dialog.fw1 .fw1-go'), '첫 주 배우기 「' + (await label(visible('dialog.fw1 .fw1-go'))) + '」')) return true;
    if (await click(visible('dialog.fw1[data-kind="lit"] .fw1-label').first(), '첫 주 배우기 불 켜짐 넘기기')) return true;
    // 0. 그룹 이름 정하기(시작 양식과 같은 칸)
    if (k.page === 'onboarding' && await visible('#hire-name').count() && (await label(visible('h1'))) === '그룹 이름 정하기') {
      await p.fill('#hire-name', '새벽넷'); note('그룹 이름 입력(새벽넷)');
      if (await click(visible('.start-go'), '시작하기 →')) return true;
    }
    // 0a. 모두 돌아간 밤(이탈 위기): 앉아서 듣고 첫 답
    if (await click(visible('.life-ok, .bs-btn.opt:not([disabled])'), '이탈 위기 답하기', { max: 12, wait: 400 })) return true;
    // 0b. 아침 포토카드(DEC-338): 날마다 한 번은 다른 카드로 바꿔 보고 「하루 시작」 · 금요일 사진(DEC-343)
    if (!swapped && await click(visible('[data-card][aria-checked=false]').last(), '아침: 갈 카드 바꾸기', { max: 60 })) return swapped = true;
    if (await click(visible('[data-morning-start]:not([disabled])'), '아침 「하루 시작」', { max: 30 })) { swapped = false; return true; }
    if (await click(visible('[data-live-skip]'), '연습실 라이브 건너뛰기', { max: 30 })) return true; // DEC-374
    if (await click(visible('.fb-one, .fb-stay.is-answered'), '금요일 퇴근길 넘기기', { max: 80, wait: 450 })) return true;
    if (await click(visible('.fb-slide'), '금요일 불 끄기', { max: 20, wait: 600 })) return true;
    if (await click(visible('.fb-go, .fw1-go'), '금요일 「' + (await label(visible('.fb-go, .fw1-go'))) + '」', { max: 20 })) return true;
    // 1. 회차 제목 카드
    if (await click(visible('.chapter-turn button'), '회차 제목 건너뛰기')) return true;
    // 2. 주말 장면 끝
    if (await click(visible('.we-go'), '주말 일정으로 →')) return true;
    // 2a. 검수 결과 화면: 「화면을 누르면 넘어가요」
    if (await click(visible('.rr-next'), '검수 결과 넘기기', { max: 20 })) return true;
    // 2b. 장면 속 이름 칸(DEC-194): 매니저 이름표 · 팀 등록
    const card = p.locator('.vn input:visible'), tell = visible('.vn button.primary');
    if (await card.count() && await tell.count()) {
      const t = await label(tell), team = t.startsWith('팀 등록');
      if (team || t.startsWith('이름 알려 주기')) {
        await card.first().fill(team ? '새벽넷' : '새벽'); note(team ? '그룹 이름 입력(새벽넷)' : '매니저 이름 입력(새벽)');
        if (await click(tell, '「' + t + '」')) return true;
      }
    }
    // 3. 대사 넘기기
    if (await click(visible('.vn-next'), '다음 ›', { max: 400, wait: 40 })) return true;
    // 4. 선택지(대본 선택 · 긴급 연락 선택)
    for (const sel of ['.choice', '.opt']) {
      const c = visible(sel);
      if (await c.count()) { const t = await label(c); if (await click(c, '선택지 「' + t + '」')) return true; }
    }
    // 5. 알림 모달(확인만 있는 것)
    const md = visible('.modal');
    if (await md.count()) {
      const ok = md.first().locator('button.primary:visible');
      if (await ok.count()) { const t = await label(ok); if (await click(ok, '모달 「' + t + '」')) { if (/노트북 닫기|확인 후 닫기/.test(t)) state.reportClosed = true; return true; } }
    }
    // 6. 평가 · DEC-219 무대 5분 전 · 쇼케이스 · 첫 기사
    for (const sel of ['.meet-road-back [data-go], .meet-road-back [data-sit], .meet-road-eval [data-skip], .meet-road-show [data-go], .meet-road-article [data-pick], .meet-road-article [data-go]', '.meet-road-mock .primary']) {
      const l = visible(sel); if (await l.count()) { if (await click(l, '데뷔까지 「' + await label(l) + '」')) return true; }
    }
    if (k.page === 'evaluation') {
      if (!(await L('.mst-face[aria-pressed="true"]').count()) && await click(visible('.mst-face'), '첫 평가: 먼저 나갈 멤버', { max: 4 })) return true;
      for (const sel of ['.evs-primary', '.evs button.primary', '.mev-card']) {
        const l = visible(sel); if (await l.count()) { if (await click(l, '평가 「' + await label(l) + '」')) return true; }
      }
    }
    // 6a. 대표의 질문(DEC-217): 사진 한 장 건네기
    if (!(await L('.rp-ans[aria-pressed="true"]').count()) && await click(visible('.rp-ask .rp-ans:not([disabled])'), '대표의 질문에 사진 고르기', { max: 6 })) return true;
    // 6b. 월말 결재 보고서: 항목 3개 고르기 → 결재 올리기 → 닫기
    if (await visible('.mr-sheet, .mr-pick, .mr-act, .rp-settle, .rp-talk').count()) {
      if (await click(visible('.rp-raise:not([disabled])'), '새 사원증: 연봉 말하기', { max: 4 })) return true;
      // 정산서: 물음이 있는 멤버를 눌러 답하고 닫기
      if (await click(visible('.rp-answers button'), '정산 물음에 답하기')) return true;
      if (await visible('.rp-talk').count() && await click(visible('.rp-talk .rp-x'), '정산 물음 닫기')) return true;
      if (await click(visible('.rp-col.pending'), '정산 물음이 있는 멤버')) return true;
      const cards = L('.mr-card-btn:not([disabled])[aria-pressed="false"]');
      const pressed = await L('.mr-card-btn[aria-pressed="true"]').count();
      if (pressed < 3 && await click(cards, '보고 항목 고르기', { max: 6 })) return true;
      const go = L('.mr-act .primary.wide');
      if (await go.count() && await go.first().isEnabled()) {
        const t = await label(go);
        if (await click(go, '「' + t + '」')) { if (/닫기/.test(t)) state.reportClosed = true; return true; }
      }
    }
    // 7. 밤의 오늘 마감 검수 줄(DEC-378) · 정산 시트의 버튼들
    if (await click(visible('.nm-item[data-must]'), '밤 「검수」 줄')) return true;
    if (await click(visible('.wf-next'), 'wf-next 「' + (await label(visible('.wf-next'))) + '」')) return true;
    const offer = L('button:visible').filter({ hasText: /^(약속 잡기|약속으로 바꾸기)$/ });
    if (await click(offer, '주말 약속 대화 「약속 잡기」')) return true;
    if (await visible('.ivt-replies').count() && await click(visible('.ivt-back'), '주말 약속 대화에서 나가기')) return true;
    // 8. 이번 주 목표
    const apply = visible('.wm-apply');
    if (await apply.count() && await apply.first().isEnabled()) { if (await click(apply, '목표 「' + (await label(apply)) + '」')) return true; }
    if (await visible('.wm-opt').count() && await click(visible('.wm-opt'), '이번 주 목표 하나 고르기')) return true;
    // 9. 전화
    if (k.page === 'call') {
      for (const d of ['answer', 'send', 'next', 'choice', 'end', 'close']) {
        const l = visible(`[data-phone="${d}"]`);
        if (await l.count()) { if (await click(l, '전화 「' + (await label(l)) + '」', { max: 60 })) return true; }
      }
    }
    // 10. 주말(DEC-273, VN 창)
    if (k.page === 'weekend' && await click(visible('.wf4 [data-join="solo"]'), '주말 「혼자 쉬기」')) return true;
    if (k.page === 'weekend' && await click(visible('.wkr-go'), '주말 「' + (await label(visible('.wkr-go'))) + '」')) return true;
    if (k.page === 'weekend' && await click(visible('.wkr-answer'), '주말 대답 「' + (await label(visible('.wkr-answer'))) + '」')) return true;
    // 11. 주간표
    if (k.page === 'weekly-planner') {
      // 하루씩 고르는 화면(DEC-210): 고르기 화면의 「~에 넣기」, 주간표의 「~ 고르기」 · 시작
      if (await click(visible('.wl-go .wb-cta:not([disabled])'), '하루 넣기 「' + (await label(visible('.wl-go .wb-cta'))) + '」')) return true;
      if (await click(visible('.wkd-go:not([disabled])'), '주간표 「' + (await label(visible('.wkd-go'))) + '」')) return true;
      if (k.scene === 'activity') { if (await click(visible('.wkd-side .wb-cta'), '활동 배정하기 →')) return true; }
      else {
        const cta = L('footer .wb-cta');
        if (await cta.count() && !(await cta.first().isDisabled())) { if (await click(cta, '이번 주 일정 확정 ✓')) return true; }
        if (await click(L('.wb-card.week-art.is-empty'), '빈 칸 열기(＋ 일정 추가)')) return true;
      }
    }
    // 12. LINK 대화
    if (k.page === 'link') {
      const snd = visible('.lk-compose-btn.primary');
      if (await snd.count() && await snd.first().isEnabled()) { if (await click(snd, '답장 보내기')) return true; }
      const chip = visible('.lk-chip');
      if (await chip.count()) { const t = await label(chip); if (await click(chip, '답장 칩 「' + t + '」')) return true; }
      if (await click(visible('.chat-opt'), '바로 보기 ›', { max: 80 })) return true;
      // 답할 것이 더 없으면 HOME으로
      if (await click(L('.mtabs button:visible').filter({ hasText: 'HOME' }), 'LINK에서 HOME으로')) return true;
    }
    // 12b. PULSE: 첫 글 올리기(첫 주 목요일), 더 할 것이 없으면 HOME으로
    if (k.page === 'pulse' && k.scene !== 'review') {
      // 급한 기사 대응(DEC-213): 돈이 안 드는 마지막 카드를 고른다. 다시 확인을 묻는 카드면 「대응 확정」
      if (await click(visible('.pu-confirm'), '기사 「대응 확정」', { max: 20 })) return true;
      if (await click(L('.pu-choice:visible:enabled').last(), '기사 대응 카드', { max: 20 })) return true;
      if (await click(visible('[data-pulse-write]'), '팀 글 쓰기', { max: 6 })) return true;
      const send = L('button:visible:enabled').filter({ hasText: /(올리기|게시하기|예약하기|보내기)$/ });
      if (await click(send, '글 「' + (await label(send)) + '」', { max: 6 })) return true;
      if (await click(visible('.ps-opt:enabled, .pu-pick:enabled'), '글 재료 고르기', { max: 6 })) return true;
      if (await click(L('.mtabs button:visible').filter({ hasText: 'HOME' }), 'PULSE에서 HOME으로', { max: 6 })) return true;
    }
    // 13. 검수
    if (await click(L('button:visible').filter({ hasText: /^반려하기$/ }), '반려하기 확인')) return true;
    if (k.scene === 'review') {
      // 카드 검수(DEC-199): 고친 글이 보이면 올리기, 아니면 메모를 고르고 구절을 눌러 짝을 찾는다.
      const cta = visible('[data-confirm]');
      if (await cta.count()) { if (await click(cta, '검수 확정 「' + (await label(cta)) + '」')) return true; }
      const cards = L('.rc-card[data-source]:visible'), phrases = L('[data-phrase]:visible');
      const pairs = (await cards.count()) * (await phrases.count());
      if (pairs) {
        // 원고마다 처음부터 짝을 찾고, 다 대 봐도 맞는 메모가 없으면 고칠 곳이 없는 글이므로 그대로 올린다
        const draft = await p.locator('[data-review]:visible').first().getAttribute('data-review');
        if (state.draft !== draft) { state.draft = draft; state.pair = -1; }
        if (state.pair + 1 >= pairs && await click(visible('.rc-ok:not([aria-disabled])'), '그대로 올리기', { max: 999 })) return true;
        const n = (state.pair = (state.pair ?? -1) + 1) % pairs, per = await phrases.count();
        await cards.nth(Math.floor(n / per)).click();
        if (await click(phrases, '메모를 구절에 놓기', { nth: n % per, max: 999 })) return true;
      }
    }
    // 14. 연습 중 응답 대기
    if (await click(visible('.df-call button:not([disabled])'), '응답 선택 「' + (await label(visible('.df-call button'))) + '」')) return true;
    // 14b. 「오늘의 일정 확인」 창
    if (await click(visible('.pf-start:not([disabled])'), '오늘의 일정 확인 「오늘 일정 시작」')) return true;
    // 14c. 하루 마무리 화면의 큰 버튼(「화요일로 →」)
    if (await click(visible('.df-go:not([disabled])'), '하루 마무리 「' + (await label(visible('.df-go'))) + '」', { max: 8 })) return true;
    // 14e. 둘이 호흡이 가득 찬 날 알림
    if (await click(visible('.duo-full-ok'), '호흡 알림 「확인」', { max: 20 })) return true;
    // 14d. 「이번 주 팬 반응」처럼 「다음」만 있는 화면
    if (await click(L('button:visible:enabled').filter({ hasText: /^다음$/ }), '「다음」', { max: 30 })) return true;
    // 15. 시트의 큰 버튼 · HOME의 큰 버튼
    if (await click(visible('.ws-go'), '시트 큰 버튼 「' + (await label(visible('.ws-go'))) + '」')) return true;
    if (await click(visible('[data-sun-go]'), 'HOME 큰 버튼 「' + (await label(visible('[data-sun-go]'))) + '」', { max: 8 })) return true;
    // 16. POST · TEAM처럼 더 할 것이 없는 탭에서는 HOME으로
    if ((k.page === 'post' || k.page === 'team') && await click(L('.mtabs button:visible').filter({ hasText: 'HOME' }), '탭에서 HOME으로')) return true;
    return false;
  }

  // ---- 본 루프 ----
  let idle = 0, idleSince = Date.now(), clockSteps = 0;
  while (Date.now() - t0 < MAX_MS) {
    const k = await readKey();
    const v = await readView();
    await observe(k, v);
    if (k.page === 'evaluation') state.sawEval = true;
    if (state.reportClosed) { log.stop = { reason: '첫 월말 평가와 월말 결재 보고서까지 마침', page: k.page, scene: k.scene }; break; }
    let did = false;
    try { did = await step(k); } catch (e) { log.stop = { reason: e.message, page: k.page, scene: k.scene }; if (SAVEDIR) writeFileSync(join(SAVEDIR, 'stuck.png'), await p.screenshot()); break; }
    if (did) { idle = 0; idleSince = Date.now(); clockSteps = 0; }
    else {
      idle++;
      if (Date.now() - idleSince > 25000 || clockSteps > 60) {
        const btns = await p.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetWidth && !b.closest('.devdock')).map(b => (b.className || '-') + ' | ' + b.textContent.trim().slice(0, 24)).slice(0, 30));
        if (SAVEDIR) { writeFileSync(join(SAVEDIR, 'stuck.json'), await p.evaluate(() => localStorage.getItem('debut-save') || '')); writeFileSync(join(SAVEDIR, 'stuck.png'), await p.screenshot()); }
        log.stop = { reason: '막힘: 알려진 동작이 없음', page: k.page, scene: k.scene, title: v.title, buttons: btns };
        break;
      }
      // ?freeze 로 시계가 멈춰 있어서, 실시간 진행 화면(연습 중 등)은 손잡이로 흘린다
      if (Date.now() - idleSince > 1500) {
        const moved = await p.evaluate(() => { const c = window.__debutClock; if (!c) return false; c.step(20); return true; });
        if (moved) { note('시계 20분 흘림(__debutClock.step)'); idleSince = Date.now() - 1000; clockSteps++; }
      }
      await p.waitForTimeout(250);
    }
  }
  if (!log.stop) log.stop = { reason: '시간 제한(' + Math.round(MAX_MS / 60000) + '분)에서 멈춤' };
  closeCur();
} finally {
  log.elapsedSec = Math.round((Date.now() - t0) / 1000);
  log.shots = readdirSync(OUT).filter(f => f.endsWith('.webp')).length;
  writeFileSync(join(OUT, 'walk.json'), JSON.stringify(log, null, 1) + '\n');
  await browser?.close();
  await server.close();
}
console.log(`steps ${log.steps.length} · shots ${log.shots} · errors ${log.errors.length} · ${log.elapsedSec}s · stop: ${log.stop?.reason}`);
for (const s of log.steps) console.log(String(s.n).padStart(3), `W${s.week ?? '-'}${s.dow ?? ''}`, (s.id ?? '지도에 없음') + (s.mapStatus === 'parent' ? '(부모)' : ''), '|', s.title, '|', s.leave);
