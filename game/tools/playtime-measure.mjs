// 하루 플레이 시간 재기(실시간 재화 vigor 재조정용). 규칙 · 값은 건드리지 않고 화면만 자동으로 눌러 본다.
// 쓰는 법: npm run build && npx vite preview --port 5471 --strictPort &  →  node tools/playtime-measure.mjs [주소] [끝낼 날 수=14] [결과 json 경로]
// 날마다 기록: 누른 횟수(taps) · 화면 수(screens) · 읽을 글자 수(chars, 한글이 든 글 조각을 하루에 한 번씩만) · 즉시 진행으로 건너뛴 게임 시간(runMin) · 막힌 곳.
// 화면 검사기(webdriver)라 타자 효과가 꺼지고 재화 문턱이 없음 — 시간은 코드에서 읽은 값으로 따로 어림(보고서 참고).
// Playwright 필요(전역 설치도 찾음). 한 번에 한 가지 일만 하는 단순한 플레이어: 첫 선택지 · 기본 일정만 고름. 입력한 글은 가짜 이름(한결 · 시험팀).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const require = createRequire(import.meta.url);
function loadPlaywright() {
  try { return require('/opt/node22/lib/node_modules/playwright'); } catch { /* 다음 */ }
  try { return require('playwright'); } catch { /* 전역에서 찾음 */ }
  return require(`${execSync('npm root -g').toString().trim()}/playwright`);
}
const { chromium } = loadPlaywright();
const URL_ = process.argv[2] ?? 'http://localhost:5471/';
const LAST_DAY = Number(process.argv[3] ?? 14);
const OUT = process.argv[4] ?? 'playtime-days.json';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
// layoutProbe는 비터치 문서에서만 외부 iframe을 생략한다. 가로폰 크기로 게임 본문을 계측한다.
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e)));
await page.addInitScript(() => {
  // 새로 붙은 글 조각을 모음(한글이 든 것만 · 상태줄 · 개발자 서랍 · 하단 탭 제외). 읽을 글 양을 어림하는 용도.
  window.__texts = [];
  const skip = (el) => el && el.closest && el.closest('header.sbar, .devdock, .mtabs, .coach');
  const add = (n) => {
    const t = (n.nodeValue ?? '').replace(/\s+/g, ' ').trim();
    if (t.length >= 2 && /[가-힣]/.test(t) && !skip(n.parentElement)) window.__texts.push((n.parentElement?.closest('.chat-log') ? 'C|' : 'T|') + t);
  };
  const walk = (n) => { if (n.nodeType === 3) add(n); else if (n.nodeType === 1) n.childNodes.forEach(walk); };
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') add(m.target); else m.addedNodes.forEach(walk); } })
    .observe(document, { childList: true, subtree: true, characterData: true });
});
await page.goto(URL_ + '?dev&layoutProbe&seed=12345');
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForTimeout(300);

const seenChat = new Set();
const ENGAGE = process.env.ENGAGE === '1'; // 1이면 밤마다 새 글이 있는 LINK 방을 열어 읽고 답함
const days = new Map(); // 날 번호(1부터) → 기록
let curDay = 1;
const D = (n = curDay) => { if (!days.has(n)) days.set(n, { day: n, chatChars: 0, linkRooms: 0, taps: 0, nextTaps: 0, screens: 0, chars: 0, runMin: 0, finishAllTaps: 0, startMin: null, endMin: null, notes: [], seen: new Set(), sigs: [] }); return days.get(n); };
let lastSig = '';
const log = [];
const readState = () => page.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('debut-save')); return { day: s.day + 1, phase: s.phase, minute: s.minute }; } catch { return null; } });
const drain = async () => {
  const arr = await page.evaluate(() => window.__texts.splice(0));
  const d = D();
  for (const raw of arr) {
    const chat = raw.startsWith('C|'), t = raw.slice(2);
    if (chat) { if (seenChat.has(t)) continue; seenChat.add(t); d.chars += t.length; d.chatChars += t.length; continue; } // LINK 말풍선은 날을 넘어 한 번만(방을 다시 열면 옛 글이 다시 그려짐)
    if (!d.seen.has(t)) { d.seen.add(t); d.chars += t.length; }
  }
};
const sigOf = () => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const parts = [];
  const vn = q('.vn[role=dialog], .fw'); if (vn) parts.push('vn:' + (vn.getAttribute('data-scene') ?? ''));
  const m = q('.modal'); if (m) parts.push('modal:' + (q('.modal h3')?.textContent ?? '').slice(0, 10));
  if (q('.call-modal')) parts.push('call');
  if (q('.evs')) parts.push('evs'); if (q('.meet')) parts.push(q('.meet').className + (q('.meet').getAttribute('data-at') ?? ''));
  if (q('.chat-log')) parts.push('chat');
  if (q('.t4-intro')) parts.push('intro:' + q('.t4-intro').getAttribute('data-step'));
  if (q('.studio')) parts.push('studio'); if (q('.df-running')) parts.push('run');
  if (q('.wf-night')) parts.push('night'); if (q('.pf-card')) parts.push('profile');
  parts.push('tab:' + (q('.mtabs .on')?.textContent ?? ''));
  return parts.join('|');
});
const tap = async (loc, why) => {
  await drain();
  const st = await readState(); if (st && st.day !== curDay) await onDay(st);
  D().taps++; if (why === '다음') D().nextTaps++;
  await loc.filter({ visible: true }).first().click({ timeout: 4000 });
  await page.waitForTimeout(60);
  const sig = await sigOf();
  if (sig !== lastSig) { D().screens++; lastSig = sig; }
  log.push(`D${curDay} ${why}`);
};
const dev = async (label) => {
  const dock = page.locator('details.devdock');
  if (!(await dock.evaluate((e) => e.open))) await page.locator('.devdock > summary').click();
  await page.getByRole('button', { name: label }).first().click();
  await page.locator('.devdock > summary').click();
  await page.waitForTimeout(100);
};
let lastMin = 480;
const onDay = async (st) => {
  const prev = D(curDay); prev.endMin = lastMin;
  curDay = st.day; const d = D(curDay);
  if (d.startMin === null) d.startMin = st.minute;
  lastSig = '';
};
const has = (sel) => page.locator(sel).filter({ visible: true }).count().then((n) => n > 0);

// ── 새 저장 프롤로그(layout-check.mjs와 같은 길) ──
const adv = async () => { for (let i = 0; i < 150 && (await has('.vn .fw-next')); i++) { await tap(page.locator('.vn .fw-next'), '다음'); } };
await onDay({ day: 1, minute: 480 });
// 이름은 첫 통화에서 입력한다. 시작 화면은 한 번만 누른다.
await page.locator('.start-photo').waitFor();
await tap(page.locator('.start-form button.start-go'), '시작');
await adv();
await adv(); // 이 뒤(도착 → 질문 → 출근)는 아래 반복이 대본 · 선택 · 끝 버튼을 차례로 누름

let stuck = 0, lastKey = '', savedD8 = false, engagedDay = 0;
const engage = async () => {
  const visited = new Set();
  for (let r = 0; r < 6; r++) {
    await tap(page.locator('.mtabs button', { hasText: '메시지' }), '메시지 탭');
    if (await has('.chat-back')) await tap(page.locator('.chat-back'), '방 나가기');
    let room = null;
    { // LINK 첫 화면 하나(DEC-198)에 모든 방이 있음
      const cand = page.locator('.chat-room.has-new[data-room]').filter({ visible: true });
      for (let i = 0; i < await cand.count(); i++) { const id = await cand.nth(i).getAttribute('data-room'); if (!visited.has(id)) { room = id; break; } }
    }
    if (!room) break;
    visited.add(room); D().linkRooms++;
    await tap(page.locator(`.chat-room[data-room="${room}"]`), 'LINK 방 열기');
    await page.waitForTimeout(250);
    for (let k = 0; k < 4; k++) { // 답할 것이 있으면 첫 답(먼저 보내기는 안 함)
      await drain();
      const o = page.locator('.chat-opts:not(.chat-first) .chat-opt:not([disabled])').filter({ visible: true });
      if (!(await o.count())) break;
      await tap(o, 'LINK 답'); await page.waitForTimeout(1900); // 상대 「입력 중…」 기다림(코드값 baseMs 1600 안팎)
    }
    await drain();
    if (await has('.chat-back')) await tap(page.locator('.chat-back'), '방 나가기');
  }
  await tap(page.locator('.mtabs button', { hasText: '스케줄' }), '스케줄 탭');
};
const t0 = Date.now();
for (let it = 0; it < 4000; it++) {
  const st = await readState();
  if (st && st.day !== curDay) await onDay(st);
  if (st && st.day === curDay) lastMin = st.minute;
  if (st && st.day > LAST_DAY) break;
  if (st && st.day === 8 && st.phase === 'night' && !savedD8) { savedD8 = true; writeFileSync(OUT.replace(/\.json$/, '') + '-day8-night.save.json', await page.evaluate(() => localStorage.getItem('debut-save'))); } // 재화 막힘 모달 그림용(8일째 밤 저장)
  if (st && st.day === LAST_DAY && st.phase === 'night') { /* 마지막 날 끝까지 */ }
  await drain();
  if (ENGAGE && st && st.phase === 'night' && engagedDay !== st.day && st.day > 2 && !(await has('.vn, .modal, .call-modal'))) { engagedDay = st.day; try { await engage(); } catch (e) { D().notes.push('LINK 읽기 오류 ' + String(e).split('\n')[0].slice(0, 120)); } }
  const body = await page.evaluate(() => document.body.innerText.length + ':' + [...document.querySelectorAll('.coach')].length);
  let acted = '';
  try {
    if (await has('.modal:not(.wide) .opt:not([disabled])')) { await tap(page.locator('.modal .opt:not([disabled])'), '창 고르기'); acted = 'modal-opt'; }
    else if (await has('button.primary.wide')) { await tap(page.locator('button.primary.wide'), '보고 닫기'); acted = 'wide'; }
    else if (await has('[data-phone=answer]')) { await tap(page.locator('[data-phone=answer]'), '전화 받기'); acted = 'call'; }
    else if (await has('.call-modal .ph-actions button')) { await tap(page.locator('.call-modal .ph-actions button'), '전화 끝'); acted = 'call2'; }
    else if (await has('.vn .fw-next')) { await tap(page.locator('.vn .fw-next'), '다음'); acted = 'next'; }
    else if (await has('.t4-name input')) {
      const manager = await has('[data-scene="d1.call"] .t4-name input');
      await page.locator('.t4-name input').fill(manager ? '한결' : '시험팀');
      await tap(page.locator('.t4-name button'), manager ? '매니저 이름 넣기' : '그룹 이름 넣기');
      acted = 'name';
    }
    else if (await has('.fw-acts .choice:not([disabled])')) { await tap(page.locator('.fw-acts .choice:not([disabled])'), '대본 고르기'); acted = 'fwchoice'; }
    else if (await has('.fw-go')) { await tap(page.locator('.fw-go'), '대본 끝'); acted = 'fwgo'; }
    else if (await has('.vn[role=dialog] .vn-next, .vn .vn-next.vn-end')) { await tap(page.locator('.vn .vn-next'), '대본 끝(▼)'); acted = 'vnend'; } // 끝 버튼 없이 이어지는 장면(Codex 대본)
    else if (await has('.t4-intro .choices .choice')) { await tap(page.locator('.t4-intro .choices .choice'), '첫날 고르기'); acted = 'intro'; }
    else if (await has('.t4-intro .ti-member') && false) { acted = ''; }
    else if (await has('.meet-road-back [data-go], .meet-road-back [data-sit]')) { await tap(page.locator('.meet-road-back [data-go], .meet-road-back [data-sit]'), '무대 5분 전'); acted = 'eval'; }
    else if (await has('.evs-primary, .evs button.primary, .meet-road-mock .primary, .meet-road-eval [data-skip]')) { await tap(page.locator('.evs-primary, .evs button.primary, .meet-road-mock .primary, .meet-road-eval [data-skip]'), '평가 닫기'); acted = 'eval'; }
    else if (await has('.meet-road-show [data-go], .meet-road-article [data-pick], .meet-road-article [data-go]')) { await tap(page.locator('.meet-road-show [data-go], .meet-road-article [data-pick], .meet-road-article [data-go]'), '쇼케이스'); acted = 'showcase'; }
    else if (await has('.pf-x')) { await tap(page.locator('.pf-x'), '프로필 닫기'); acted = 'pfx'; }
    else if (await has('.df-call')) { const bs = page.locator('.df-call button:not([disabled])'); await tap((await bs.count()) > 1 ? bs.nth(1) : bs.first(), '일정 변경 연락'); acted = 'stcall'; }
    else if (await has('.df-running') || (st && st.phase === 'running')) {
      const before = st?.minute ?? 0;
      await dev('즉시 진행'); D().finishAllTaps++;
      const after = await readState(); if (after && after.day === curDay) D().runMin += Math.max(0, after.minute - before);
      acted = 'finish';
    }
    else if (await has('.chat-opts .chat-opt:not([disabled])')) { await tap(page.locator('.chat-opts .chat-opt:not([disabled])'), 'LINK 답'); acted = 'chat'; }
    else if (await has('.coach[data-target]')) {
      const c = page.locator('.coach[data-target]').first();
      const target = await c.getAttribute('data-target');
      if (await has(target)) { await tap(page.locator(target), '강조 누르기'); acted = 'coach'; }
    }
    if (!acted && (await has('.studio .st-box button[aria-pressed="false"]')) && !(await has('.studio .st-box button[aria-pressed="true"]'))) { await tap(page.locator('.studio .st-box button[aria-pressed="false"]'), '일정 변경 고르기(승재 녹화)'); acted = 'route'; }
    if (!acted && (await has('.studio'))) {
      if (await has('.studio .st-job')) {
        if (await has('.studio .st-go:not([disabled])')) { await tap(page.locator('.studio .st-go:not([disabled])'), '일정 시작'); acted = 'stgo'; }
      } else if (await has('.studio .st-first')) { await tap(page.locator('.studio .st-first'), '추천 일정 넣기'); acted = 'stfirst'; }
      else {
        const tab = page.locator('.studio .st-row button', { hasText: '직접 일정 잡기' });
        if (await tab.count()) { await tap(tab, '직접 일정 잡기'); acted = 'sttab'; }
        else if (await has('.studio .st-box > button:not([disabled])')) { await tap(page.locator('.studio .st-box > button:not([disabled])'), '일정 고르기'); acted = 'stpick'; }
        if (await has('.studio .st-box button:has-text("일정에 넣기")')) { await tap(page.locator('.studio .st-box button', { hasText: '일정에 넣기' }), '일정에 넣기'); acted = 'stput'; }
      }
    }
    if (!acted && (await has('.chat-back'))) { await tap(page.locator('.chat-back'), '방 나가기'); acted = 'chatback'; }
    if (!acted && (await has('.mtabs button')) && !(await page.locator('.mtabs button.on', { hasText: '스케줄' }).count()) && !(await has('.mainbtn.go, .studio, .wf-night'))) { await tap(page.locator('.mtabs button', { hasText: '스케줄' }), '스케줄 탭'); acted = 'home'; }
    if (!acted && (await has('.end-day .end-go:not([disabled])'))) { await tap(page.locator('.end-day .end-go'), '하루 마치기(확인)'); acted = 'endsheet'; }
    if (!acted && (await has('.end-day [data-end=review] button'))) { await tap(page.locator('.end-day [data-end=review] button'), '검수하러 가기'); acted = 'endreview'; }
    if (!acted && (await has('.wf-night .mainbtn.go'))) { await tap(page.locator('.wf-night .mainbtn.go'), '하루 마치기'); acted = 'night'; }
    if (!acted && (await has('.mainbtn.go'))) { await tap(page.locator('.mainbtn.go'), '주 버튼'); acted = 'mainbtn'; }
    if (!acted && (await has('button:has-text("하루 마치기")'))) { await tap(page.locator('button:has-text("하루 마치기")'), '하루 마치기'); acted = 'endday'; }
  } catch (e) { D().notes.push('오류 ' + String(e).split('\n').slice(0, 6).join(' ~ ').slice(0, 400)); }
  const key = (acted || 'none') + ':' + body + ':' + (st ? st.day + st.phase : '');
  if (key === lastKey) stuck++; else stuck = 0;
  lastKey = key;
  if (!acted || stuck > 6) {
    // 모르는 화면: 아래 탭 스케줄로 돌아오고, 안 되면 눌러 볼 만한 첫 버튼
    const info = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && !b.closest('.devdock')).slice(0, 12).map((b) => (b.textContent ?? '').trim().slice(0, 14)).join(' / '));
    D().notes.push(`막힘(${stuck}) 폰: ${info}`);
    if (process.env.DUMP && stuck === 2) { writeFileSync(OUT.replace(/\.json$/, '') + `-stuck-d${curDay}.html`, await page.evaluate(() => document.querySelector('#app, body').innerHTML)); await page.screenshot({ path: OUT.replace(/\.json$/, '') + `-stuck-d${curDay}.png` }); if (process.env.DUMP === 'stop') break; }
    if (stuck > 3) {
      const home = page.locator('.mtabs button', { hasText: '스케줄' });
      if (await home.count()) await home.first().click().catch(() => {});
    }
    if (stuck > 12) { await page.screenshot({ path: OUT.replace(/\.json$/, '') + `-stuck-d${curDay}.png` }); D().notes.push('중단: 계속 막힘'); break; }
    await page.waitForTimeout(150);
  }
}
await drain();
const fin = await readState(); if (fin && fin.day === curDay) D().endMin = D().endMin ?? fin.minute;
const out = [...days.values()].map(({ seen, sigs, ...r }) => ({ ...r, notes: [...new Set(r.notes)].slice(0, 6) }));
writeFileSync(OUT, JSON.stringify({ errs, wallSec: Math.round((Date.now() - t0) / 1000), days: out, log: log.length }, null, 1));
console.table(out.map(({ notes, ...r }) => r));
for (const r of out) if (r.notes.length) console.log('D' + r.day, r.notes.join(' || '));
console.log('errs', errs.slice(0, 3));
await browser.close();
