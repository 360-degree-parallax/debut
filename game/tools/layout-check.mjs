// 한 화면 규칙(DEC-082) 검사: 여러 화면 크기에서 페이지 전체가 가로 · 세로로 넘치지 않는지.
import {throughIntro} from './intro-check.mjs';
// 쓰는 법: npm run build && npx vite preview --port 4173 &  →  node tools/layout-check.mjs [주소]
// TEAM [멤버][관계][지나온 길][나와 회사](DEC-201, 옛 수첩 포함) · 설정: 화면마다 한 번씩 + 터치 칸 44px 검사.
// 화면: 프롤로그 · 회사 이름 짓기 · 새 저장 첫 이틀(첫 출근 · 단체 인사 · 첫 일정 · 첫 결과 · DAY 2 방식 · DAY 2 LINK, DEC-114) · 개발자 도구 「옛 셀렉 흐름」 뒤 옛 흐름 전체 · 첫 7일 대화(DAY 1 · 1 확정 뒤 · 2 · 4 · 7: 말풍선 + 끝 버튼 44px 이상 · 화면 안, DEC-100) · 데뷔조 셀렉(목록 선발 · 5명 칸 · 면접 말풍선) · 첫날 팀 소개 카드 · 팀 카드에서 프로필 · 7일째 대표 보고 · 보충 후보 카드 · (빠른 시작) 탭 다섯 · 나 저장 칸 · 나 플레이 기록 칸 · 출석 체크(달력 · 광고 자리 · 출석 뒤) · 상점(매니저 패스, DEC-139 · DEC-145) · 나이 확인(DEC-146) · AI 자유 대화(DEC-148: 나이 확인 자리 · 17세 잠금 · 입력줄 · 보낸 뒤 AI 꼬리표 · 안전 거름 · 대화권 없음 · 방 안 상점) ·
//       오늘(카드 겉 · 직접 일정 잡기 목록 · 대상 고르기(DEC-101) · 멤버 상세 · 오후 칸 미리 보기 · 진행 중 · 밤 요약, DEC-100) · 프로필 카드 · 선물 고르기 · 선물 반응 · 그룹명 투표 · 데뷔곡 제작(데모 · 편곡 · 곡 파트 · 정리 · 첫 결산) · 역할 회의 · 콘셉트 회의(센터 · 파트 다시 나누기 · 제작 예산(DEC-129 ②, 결재 · 보류) · 단톡 카드 · 타이틀곡 · 결과) · 회사 제안(승급 · 구조조정 · 투자) · 숙소 · 팬 이벤트(나 회사 칸: 숙소 품의 · 팬 이벤트 결과, DEC-129 ④) · 채팅 방 · 채팅 방 안 먼저 보내기(효과 한 줄, DEC-099) · 보낸 뒤 · 전화 창 · 통화 중 · 브리핑 피드(전체 · 메일 · 기사 · PULSE) · 올리기 시트 · 팬 계정 · 사진첩 · BUZZ · 사건 창 · 월말 결재 보고서(DEC-137: 꼭지 고르기 · 도장 · 붉은 펜 메모 · 첨부 열기) · 떠난 멤버 톡 · 활동 하루 · 순위 카드 · 활동 결산 · 탈퇴 대화(계약 조건 · 결과) · 기사 대응 · 라이브 실수 · 후속 톡 · 운동대회 초대 · 복면 예능 섭외.
// 선택지 효과 한 줄(.fx, DEC-099): 화면마다 숫자가 들어 있으면 오류로 셈.
// 테마는 흑백 하나(mono). 한 바퀴만 돈다. LAYOUT_THEMES=mono 로 이름만 바꿀 수 있음(이름은 보고 표시용).
// 그림 확인: LAYOUT_SHOTS=폴더 를 주면 390×844에서(LAYOUT_SHOT_W=320이면 320×568에서) 화면마다 PNG를 남김(커밋하지 않음). CI는 844×390 그림을 layout-shots-844x390 아티팩트로 올린다.
// Playwright가 필요(전역 설치도 찾음). 결과: 테마 × 화면 × 크기 표(가로 OK · 세로 OK · 안에서 스크롤하는 칸).
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';

const require = createRequire(import.meta.url);
function loadPlaywright() {
  try { return require('playwright'); } catch { /* 전역에서 찾음 */ }
  const root = execSync('npm root -g').toString().trim();
  return require(`${root}/playwright`);
}
const { chromium } = loadPlaywright();
const URL_ = process.argv[2] ?? 'http://localhost:4173/';
// 가로 전용(DEC-193): 세로 크기는 검사하지 않음. 568×320 폰은 게임 안쪽이 720×406으로 잡혀(mobile-landscape) 그 값으로 봄
const ALL_SIZES = [[720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]];
const SIZES = process.env.LAYOUT_SIZE ? ALL_SIZES.filter(([sw]) => String(sw) === process.env.LAYOUT_SIZE) : ALL_SIZES; // 디버그용: LAYOUT_SIZE=844
// CI에서는 독립된 폭 세 개씩 검사한다. 한 폭이 실패해도 여섯 결과를 모두 남긴 뒤 실패한다.
// 실제 터치 기기는 항상 가로 뷰포트를 사용한다. 회전·터치 검사는 한 번만 실행한다.
// 아래 고정 크기 회귀 검사는 가로폰 네 크기와 태블릿·PC를 검사한다.
if (!process.env.LAYOUT_SIZE) {
  const result = await new Promise((resolve, reject) => {
    const mobile = spawn(process.execPath, ['tools/mobile-landscape.mjs', URL_], { stdio: 'inherit' });
    mobile.on('error', reject);
    mobile.on('exit', code => resolve(code ?? 1));
  });
  if (result !== 0) process.exit(1);
  const desktop = spawn(process.execPath, ['tools/desktop-landscape.mjs', URL_], { stdio: 'inherit' });
  const status = await new Promise((resolve, reject) => {
    desktop.once('error', reject);
    desktop.once('exit', resolve);
  });
  if (status !== 0) process.exit(1);
}
if (process.env.CI && !process.env.LAYOUT_SIZE) {
  const widths = SIZES.map(([width]) => width);
  const results = new Map();
  const worker = async () => {
    while (widths.length) {
      const width = widths.shift();
      const code = await new Promise((resolve, reject) => {
        const child = spawn(process.execPath, process.argv.slice(1), {
          env: { ...process.env, LAYOUT_SIZE: String(width) }, stdio: 'inherit'
        });
        child.once('error', reject);
        child.once('exit', status => resolve(status ?? 1));
      });
      results.set(width, code);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  for (const [width] of SIZES) console.log('LAYOUT_SIZE=' + width + ' exit=' + results.get(width));
  process.exit(SIZES.every(([width]) => results.get(width) === 0) ? 0 : 1);
}
const TAP = 44; // 누르는 칸 작은 쪽 최소(px)
// 44px 미달을 실패로 세는 곳: 새 화면(소식)과 메인 내비 · 선택지. 나머지는 보고만 한다.
const STRICT = '.mtabs button, .choices .choice, .newspane button, .newspane summary, .post button, .post input, .postsheet button, .pf-choice, .modal .opt, .vn-ctl, .vn-next, .tile, .wcard, .mainbtn, .studio .st-go, .studio .st-first, .studio .st-job > button:first-child, .studio .st-job > button + button, .studio .st-days button, .st-call button, .fchip, .pickback, .hm-n, .hm-slot, .hm-note, .hm-menu, .hm-reward, .hm-menu-list button, .hm-res, .hm-hero, .hm-sechead button, .arc-go, .arc-note, .arc-card, .arc-way, button.arc-chip, .chat-ai-btn, .chat-ai-input, .ai-report, .evs-primary, .evs-secondary';
const THEMES = (process.env.LAYOUT_THEMES ?? 'mono').split(',').map((t) => t.trim()).filter(Boolean);
const SHOTS = process.env.LAYOUT_SHOTS;
const SHOT_W = Number(process.env.LAYOUT_SHOT_W ?? 390); // 그림을 남길 너비(기본 390 · 작은 화면은 320)
if (SHOTS) (await import('node:fs')).mkdirSync(SHOTS, { recursive: true });

// ── 기다림 도우미(고정 sleep 대신 실제 조건을 기다림) ──
/** 게임 시계 손잡이(개발 빌드의 window.__debutClock, App.tsx). 시간에 따라 사라지는 줄(예약 확인 등)을 볼 때 잠깐 멈춤. 없으면 아무것도 안 함. */
const clockPause = (page) => page.evaluate(() => window.__debutClock?.pause());
const clockResume = (page) => page.evaluate(() => window.__debutClock?.resume());
/** 화면이 그려질 때까지: 두 프레임 + 한 틱(Preact 다시 그리기 · 이벤트 뒤처리가 끝남). */
const settle = async (page) => {
  const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0)))));
  await frames();
  // VN 답은 불이 켜지고 250ms 뒤 적용됨(DEC-194) → 불이 꺼질 때까지 기다린 뒤 다시 한 번 그려지길 기다림
  if (await page.locator('.vn [data-lit]').count()) { await page.waitForFunction(() => !document.querySelector('.vn [data-lit]')); await frames(); }
};
/** 브라우저 안에서 sel 단추를 없어질 때까지 누름(왕복 없이 빠름). 눌림 가능 검사는 안 하므로 화면 안 · 크기 검사는 호출한 쪽이 따로 함. */
const pressUntilGone = (page, sel, max) => page.evaluate(async ([sel, max]) => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); // 한 프레임이면 줄 넘김 다시 그리기가 끝남
  let previous, repeats = 0;
  for (let i = 0; i < max; i++) {
    const b = document.querySelector(sel);
    if (!b) break;
    const text = (b.closest('.vn') ?? document.body).innerText;
    repeats = previous === text ? repeats + 1 : 1;
    if (repeats > 25) throw Error(sel + ' 같은 화면 26회 반복: ' + text.slice(0, 120));
    previous = text;
    b.click();
    await frame();
  }
}, [sel, max]);
/** 채팅 답을 누른 뒤 「입력 중」 연출이 끝나기까지(옛 1.5~1.6초 고정 대기). 연달아 두 번 비어 있어야 끝으로 봄. */
async function chatIdle(page) {
  const idle = () => page.waitForFunction(() => !document.querySelector('.chat-wait, .bub.typing'), null, { timeout: 5000, polling: 50 }).catch(() => {});
  await settle(page); await idle(); await page.waitForTimeout(160); await idle(); await settle(page);
}
/** 방이 열려 있으면 ‹로 목록으로. 세다가 누르는 사이에 방이 저절로 닫힐 수 있어(하단 LINK · 시계) 못 찾아도 넘어가고, 방이 사라질 때까지 기다림. */
async function chatBack(page) {
  if (!(await page.locator('.chat-back').count())) return;
  await page.locator('.chat-back').click({ timeout: 3000 }).catch(() => {});
  await page.locator('.chat-log').waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
  await settle(page);
}

async function measure(page) {
  return page.evaluate(() => {
    const d = document.documentElement;
    const inner = [...document.querySelectorAll('main, .pane-today, .faces, .modal-card, .choices, .sel-grid, .sel-qa, .feed-list, .po-list, .po-scroll, .hot, .ps-body, .chat-rooms, .chat-log, .chat-opts, .call-lines, .tm-log, .nb-body')]
      .filter((el) => el.offsetParent !== null && el.scrollHeight > el.clientHeight + 1)
      .map((el) => el.className.split(' ')[0] || el.tagName.toLowerCase());
    // 눌림 칸(선택지 · 카드 버튼) 안 글이 칸 밖으로 넘치면(자식 아래쪽이 칸 아래보다 2px 넘게 처짐) 겹침으로 본다
    const clip = [...document.querySelectorAll('.chat-opt, .choice, .ti-member, .meet-profiles button, .nb-mcard, .sel-open')]
      .filter((b) => b.offsetParent !== null && b.scrollHeight > b.clientHeight + 1)
      .map((b) => b.className.split(' ')[0]);
    return { clip, w: d.scrollWidth <= d.clientWidth && !clip.length, h: d.scrollHeight <= innerHeight, sw: d.scrollWidth, cw: d.clientWidth, sh: d.scrollHeight, ih: innerHeight, inner };
  });
}

/** 보이는 눌림 요소 중 작은 쪽이 TAP 미만인 것. strict = STRICT에 걸린 것. */
async function tapScan(page) {
  return page.evaluate(([TAP, STRICT]) => {
    const sel = 'button, a[href], summary, [role=tab], [role=button], input:not([type=hidden]), select, textarea, label.filebtn';
    const out = [];
    for (const el of document.querySelectorAll(sel)) {
      if (el.disabled || el.closest('.devdock')) continue; // 개발자 서랍은 시험용
      const st = getComputedStyle(el);
      if (st.visibility === 'hidden' || st.display === 'none' || st.pointerEvents === 'none') continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 2 || r.height <= 2) continue; // 안 보이게 숨긴 칸(파일 선택 입력 등)
      const small = Math.min(r.width, r.height);
      if (small + 0.5 >= TAP) continue;
      const cls = (el.className && String(el.className).split(' ').filter(Boolean)[0]) || '';
      out.push({ key: `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}`, text: (el.textContent ?? '').trim().slice(0, 12), small: Math.round(small), strict: el.matches(STRICT) });
    }
    return out;
  }, [TAP, STRICT]);
}

/** 위 줄(.sbar)과 아래 내비(.mtabs)가 제자리인지(내비가 보이는 화면 크기에서만). */
async function fixedBars(page) {
  return page.evaluate(() => {
    const bar = document.querySelector('header.sbar'), nav = document.querySelector('.mtabs');
    const nb = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect() : null;
    const hb = bar ? bar.getBoundingClientRect() : null;
    const probs = [];
    if (hb && Math.abs(hb.top) > 1) probs.push(`위 줄이 ${Math.round(hb.top)}px 밀림`);
    // TEAM(DEC-201) · LINK(DEC-198) · POST(DEC-200) · PULSE(DEC-199)는 위 줄 없이 전체를 씀 → 그 화면에선 위 줄이 보이면 안 됨
    const full = !!document.querySelector('.wrap.app.tab-me .pane-me.t1, .wrap.app.tab-chat, .wrap.app.tab-mail, .wrap.app.tab-pulse, .wrap.app.tab-today .arc'); // .arc = 회사 일정 HOME(DEC-228, 윗줄 없음)
    if (full) { if (bar && hb.height) probs.push('전체 화면(TEAM · LINK · POST · PULSE)에 위 상태 줄이 보임'); }
    else if (!bar || !hb.height) probs.push('공통 상단바 없음');
    if (bar && !full) {
      if (hb.height !== (matchMedia('(orientation:landscape) and (min-width:600px) and (max-height:540px)').matches ? 44 : 88)) probs.push('상단바 높이 변경 '+hb.height);
      for (const key of ['menu','res']) {
        const box = bar.querySelector('[data-home-'+key+']')?.getBoundingClientRect();
        if (!box || box.height<44 || box.width<44 || box.right>hb.right+1 || box.bottom>hb.bottom+1) probs.push('상단바 버튼 확인 '+key);
      }
      if (bar.scrollWidth > bar.clientWidth + 1) probs.push(`상태줄이 가로로 넘침(${bar.scrollWidth}/${bar.clientWidth})`);
    }
    if (nb && Math.abs(nb.bottom - innerHeight) > 1) probs.push(`아래 내비가 ${Math.round(nb.bottom - innerHeight)}px 밀림`);
    return probs;
  });
}

async function dev(page, label) {
  const dock = page.locator('details.devdock');
  await dock.evaluate((e) => { e.open = true; }); // 닫힌 DEV 단추는 누르지 않고 연다(아래 init 스타일로 클릭이 통과함)
  await page.getByRole('button', { name: label }).first().click();
  // 전화가 top layer로 열리면 뒤쪽 메뉴를 누르지 않고 검사 도구 자체를 접는다.
  await dock.evaluate(el=>{ el.open=false; });
  await page.waitForTimeout(120);
}

// 옛 수첩은 TEAM 안으로(DEC-201): 아래 탭 TEAM → 위 갈래 첫 화면
async function openTeam(page, tab = '멤버') {
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click();
  await page.waitForTimeout(40);
  if (!(await page.locator('.pane-me .nb-tabs').count())) await page.locator('.pane-me :is(.tm-gear, .st-back)').click();
  await page.locator('.pane-me .nb-tabs button', { hasText: tab }).click();
  await page.waitForTimeout(60);
}

// 홈 A 상세 화면(주간 일정 · 메일 · PULSE · 제안)이 떠 있으면 뒤로(‹)로 홈까지
// 홈 A 재화 · 능력치 시트 열기 · 닫기
// DEC-213: 급한 일은 받은 곳(LINK 방 · 메일 · 기사 · 장면)이 뜸. 답하고 빠져나옴. 떠 있었으면 true
async function closePlace(page) {
  const click = async (sel, last) => {
    const l = page.locator(sel);
    if (!(await l.count())) return false;
    await (last ? l.last() : l.first()).click({ timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(250);
    return true;
  };
  // POST: 답하기 전에는 다른 탭이 막힘
  if (!(await page.locator('[data-inc-place]').count())) {
    if (!(await page.locator('.mtabs button:disabled').count()) || !(await click('.mx-thread .opts .opt:not([disabled])', true))) return false;
    await click('.mtabs button:has-text("HOME")');
    return true;
  }
  if (await click('[data-inc-place] .inc-close')) return true;
  if (await click('[data-inc-place] :is(.opt, .chat-opt, .pu-choice):not([disabled])', true)) { await click('[data-inc-place] .pu-confirm'); return true; }
  // 답한 뒤: 현장 장면은 화면을 눌러 넘기고, 기사는 뒤로
  // 급한 기사는 PULSE로 옮겨 가므로, 나온 뒤 HOME으로 돌아가야 하루 화면을 볼 수 있음
  if (await click('.pu-screen:has([data-inc-place]) .pu-back')) { await click('.mtabs button:has-text("HOME"):not([disabled])'); return true; }
  for (let i = 0; i < 8 && await click('[data-inc-place] .vn-next'); i++);
  return true;
}
async function openRes(page) { await page.locator('[data-home-res]>:first-child:visible,[data-sun-money]:visible').first().click(); await page.waitForTimeout(80); }
// DEC-225: 재화 · 능력치는 「팀 기록」의 통장, 목표 줄은 일정
async function closeRes(page) { for (let i = 0; i < 4 && await page.locator('dialog.tr[open]').count(); i++) { await page.locator('dialog.tr .tr-sheet-head>button:visible, dialog.tr .tr-back:visible, dialog.tr .mn-close:visible').last().click(); await page.waitForTimeout(60); } }
async function openPlan(page) {
  await page.locator('[data-home-menu]:visible,[aria-label="전체 메뉴"]:visible').first().click();
  await page.locator('[data-full-menu] [data-menu=record]').click();
  await page.locator('dialog.tr [data-lane=plan]').click(); await page.waitForTimeout(80);
}
const reviewBack = '.home-a [data-review] .rc-back';
async function hearCall(page) {
  for(let i=0;i<60;i++){
    const next=page.locator('[data-phone=next]');
    if(!await next.count())return;
    await next.click();
  }
  throw Error('전화 발화가 끝나지 않음');
}
async function finishCall(page) {
  if(await page.locator('[data-phone=answer]').count()) await page.locator('[data-phone=answer]').click();
  await hearCall(page);
  for(const id of ['end','choice','send','close']){
    const button=page.locator('[data-phone='+id+']').first();
    if(await button.count())await button.click();
  }
}
async function homeBack(page) {
  if (await page.locator(reviewBack).isVisible()) await page.locator(reviewBack).click();
  for (let i = 0; i < 4 && (await page.locator('.hm-detail .pickback').count()); i++) { await page.locator('.hm-detail .pickback').first().click(); await page.waitForTimeout(60); }
}

// LINK 첫 화면(DEC-198): 멤버 얼굴 · 오른쪽 줄의 그 밖의 연락. 누르면 바로 방.
async function openLink(page) {
  await page.locator('.mtabs button', { hasText: 'LINK' }).click();
  await chatBack(page); // 앞 장면에서 열어 둔 방은 닫고 목록으로
}

const rows = [];
// 죽을 때 마지막 화면을 임시 폴더에 남김(LAYOUT_FAILSHOT=폴더, 기본 /tmp/layout-fail)
let lastPage = null;
process.on('uncaughtException', (e) => {
  const dir = process.env.LAYOUT_FAILSHOT ?? '/tmp/layout-fail';
  (async () => {
    try {
      (await import('node:fs')).mkdirSync(dir, { recursive: true });
      await lastPage.screenshot({ path: `${dir}/fail-${Date.now()}.png`, timeout: 5000 });
      console.error(`실패 화면: ${dir}`);
      console.error(await lastPage.evaluate(() => document.body.innerText.slice(0, 600)));
    } catch { /* 그림을 못 남겨도 원래 오류를 보임 */ }
    console.error(e);
    process.exit(1);
  })();
});
const tapAll = new Map(); // key → { n, min, screens:Set, strict }
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
for (const theme of THEMES) for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  // 닫힌 DEV 단추(고정 위치)가 아래 버튼을 가려 클릭이 시간 초과되는 일을 막음 — 검사 중에는 클릭이 그대로 통과. 열기 · 닫기는 open 속성으로.
  await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = '.devdock:not([open]){pointer-events:none!important}';
    document.head.append(st);
  }));
  const page = await ctx.newPage();
  lastPage = page;
  // DEC-223 그룹 레벨 축하: 레벨이 오른 날 HOME에 한 번 뜨는 창. 누르려는 순간 떠 있으면 계속하기로 닫음
  await page.addLocatorHandler(page.locator('dialog.dk-level'), async (d) => { await d.locator('.ax-btn').click(); });
  const errs = [];
  // 시간 재기: LAYOUT_PROFILE=1 이면 화면마다 걸린 초 · 그중 고정 대기(waitForTimeout) 초를 stderr에 적음
  const sleepBy = {};
  let sleptMs = 0, lastT = Date.now(), lastSlept = 0;
  {
    // 150ms 이하의 짧은 대기는 「화면이 그려질 때까지」(settle)로 바꿈. 애니메이션을 기다리는 긴 대기(200ms~)는 그대로. LAYOUT_SLOW=1이면 옛 방식.
    const wf = page.waitForTimeout.bind(page);
    page.waitForTimeout = (ms) => {
      if (process.env.LAYOUT_PROFILE) { sleptMs += ms; sleepBy[ms] = (sleepBy[ms] ?? 0) + 1; }
      return ms <= 150 && !process.env.LAYOUT_SLOW ? settle(page) : wf(ms);
    };
  }
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(URL_ + '?dev&edition=free&layoutProbe&seed=12345'); // 고정 시드(App.tsx 개발 모드 ?seed) — 판이 매번 같아야 검사가 안 흔들림
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('debut-theme', 'light'); /* 옛 값은 무시되는지 같이 확인 */ });
  await page.reload();
  await page.waitForTimeout(200);
  const got = await page.evaluate(() => document.documentElement.dataset.theme);
  if (got !== 'mono') errs.push(`테마가 mono가 아니라 ${got}`);
  let shot = 0;
  // 비주얼 노벨 대화(VnStage): 선택지는 마지막 줄 뒤에 뜸 — 「다음」(.fw-next)을 끝까지 눌러 선택지까지 간다(타자 효과는 webdriver에서 꺼짐)
  const adv = async () => {
    await pressUntilGone(page, '.vn .fw-next', 150);
  };
  // 대화 끝(UX U10): 이름 붙은 끝 버튼(.fw-go)이 있으면 누르고, 없으면(그냥 이어지는 장면) 화면 어디든 누르는 것 대신 Enter로 넘김 — 키보드로도 되는지 같이 확인
  const fwGo = async () => {
    await adv();
    const g = page.locator('.fw-go:visible').first();
    if (await g.count()) { await g.click(); return; }
    const root = page.locator('.vn[tabindex]').last();
    if (await root.count()) { await root.focus(); await page.keyboard.press('Enter'); }
  };
  const rec = async (name) => {
    if (process.env.LAYOUT_PROFILE) { const n = Date.now(); console.error(`[${w}] ${((n - lastT) / 1000).toFixed(1)}s (대기 ${((sleptMs - lastSlept) / 1000).toFixed(1)}s) ${name}`); lastT = n; lastSlept = sleptMs; }
    rows.push({ theme, size: `${w}×${h}`, name, ...(await measure(page)) });
    const fxBad = await page.evaluate(() => [...document.querySelectorAll('.fx')].map((e) => e.textContent ?? '').filter((t) => /[0-9]/.test(t)));
    if (fxBad.length) errs.push(`${name}: 효과 한 줄에 숫자 — ${fxBad[0]}`);
    for (const o of await tapScan(page)) {
      const cur = tapAll.get(o.key) ?? { n: 0, min: 999, screens: new Set(), strict: false, text: o.text };
      cur.n++; cur.min = Math.min(cur.min, o.small); cur.screens.add(name); cur.strict ||= o.strict;
      tapAll.set(o.key, cur);
      if (o.strict) errs.push(`${name}: 누르는 칸 ${o.small}px(<${TAP}) — ${o.key} 「${o.text}」`);
    }
    if (name.startsWith('탭 ')) for (const p of await fixedBars(page)) errs.push(`${name}: ${p}`);
    if (SHOTS && w === SHOT_W) await page.screenshot({ animations: 'disabled', path: `${SHOTS}/${theme}-${String(++shot).padStart(2, '0')}-${name.replace(/[^\p{L}\p{N}]+/gu, '_')}.png` });
    await adv();
  };
  // 첫 7일 대화(DEC-100): 말풍선을 끝까지 넘기고 끝 버튼이 보이는 곳에 있고 44px 이상인지. 끝 버튼은 누르지 않음(호출한 쪽이 누름)
  const fwStep = async (name, expectScene) => {
    if (await page.locator('.fw').count()) await page.waitForTimeout(0);
    const sec = page.locator('.fw');
    if (!(await sec.count())) { errs.push(`${name}: 대화가 안 뜸`); return false; }
    if (expectScene && (await sec.first().getAttribute('data-scene')) !== expectScene) errs.push(`${name}: 장면이 ${expectScene}가 아님`);
    await rec(`${name} 대화(첫 말풍선)`);
    await pressUntilGone(page, '.fw-next', 40);
    const go = page.locator('.fw-go:visible').first();
    if (!(await go.count())) { // 이름 붙은 끝 버튼이 없는 장면: 마지막 줄의 ▼(누르면 끝남)가 보여야 함
      const hint = page.locator('.vn-end').first();
      if (!(await hint.count())) { errs.push(`${name}: 끝 버튼도 ▼도 없음`); return false; }
      const hb = await hint.boundingBox();
      if (!hb || hb.y < 0 || hb.y + hb.height > h + 1) errs.push(`${name}: ▼가 화면 밖`);
      await rec(`${name} 대화(끝 ▼)`);
      return true;
    }
    await go.scrollIntoViewIfNeeded();
    const bb = await go.boundingBox();
    if (!bb || bb.y < 0 || bb.y + bb.height > h + 1 || bb.x < 0 || bb.x + bb.width > w + 1) errs.push(`${name}: 끝 버튼이 화면 밖`);
    else if (Math.min(bb.width, bb.height) + 0.5 < TAP) errs.push(`${name}: 끝 버튼 ${Math.round(Math.min(bb.width, bb.height))}px`);
    await rec(`${name} 대화(끝 버튼)`);
    return true;
  };
  const mainBtnVisible = async (name) => {
    const b = page.locator('.mainbtn').first();
    if (!(await b.count())) { errs.push(`${name}: 주 버튼이 없음`); return; }
    const bb = await b.boundingBox();
    if (!bb || bb.y < 0 || bb.y + bb.height > h + 1) errs.push(`${name}: 주 버튼이 화면 밖`);
    for (const sel of ['.df-busts button', '.tile']) { // 시간 칸 · 멤버 얼굴도 화면 안에서 눌리는지
      const e = page.locator(sel).first();
      if (await e.count()) { const eb = await e.boundingBox(); if (!eb || eb.y + eb.height > h + 1) errs.push(`${name}: ${sel}가 화면 밖`); }
    }
  };
  const doPrologue = async (tag) => {
    await rec(`프롤로그${tag}`);
    await adv(); // 비주얼 노벨: 줄을 끝까지 넘겨야 입력 칸 · 버튼이 뜸
    await rec(`프롤로그 입력${tag}`);
    await page.locator('.pro-field input').fill('한결');
    if (await page.locator('.prologue .pro-gender').count()) errs.push('프롤로그: 성별 선택이 남음');
    await page.locator('.prologue button.primary').click();
    await adv();
    await rec(await page.locator('.pro-pick').count() ? `회사 이름 짓기${tag}` : `회사 이름(안 열림)${tag}`); // DEC-091
    await page.locator('.pro-pick').first().click();
    await page.locator('.prologue button.primary').click();
    await adv();
    await rec(`프롤로그 질문${tag}`);
    await page.locator('.prologue .opt').first().click();
    await page.waitForTimeout(100);
  };
  // 대본 장면(Codex DAY 1~7, TutScene): 장면마다 첫 화면을 재고 끝까지 넘겨 닫는다(고르기가 있으면 첫 답). 끝 버튼이 다른 탭으로 보내면 스케줄로 돌아옴
  const seenTut = new Set();
  // 하루 마치기 뒤 회차 제목 암전(chapter.ts, 약 2.8초 뒤 저절로 닫힘): 처음 한 번 재고 「건너뛰기」로 닫음. 열려 있으면 아래 화면을 누를 수 없음
  const chapterSkip = async () => {
    const d = page.locator('dialog.chapter-turn');
    if (!(await d.count())) return;
    if (!seenTut.has('chapter')) { seenTut.add('chapter'); await rec(`회차 제목(${(await d.getAttribute('aria-label')) ?? ''})`); }
    await d.locator('button').first().click({ timeout: 3000 }).catch(() => {});
    await d.waitFor({ state: 'detached', timeout: 4000 }).catch(() => {});
  };
  const guardScreen = () => {
    let previous, repeats = 0;
    return async (name) => {
      const state = await page.evaluate(() => document.body.innerText);
      repeats = state === previous ? repeats + 1 : 1;
      if (repeats > 25) throw Error(name + ' 같은 화면 26회 반복: ' + state.slice(0, 120));
      previous = state;
      return repeats;
    };
  };
  const tutClear = async (name, backHome = true) => {
    const checkScreen = guardScreen();
    await chapterSkip();
    await page.waitForTimeout(200);
    for (let i = 0; i < 40 && (await page.locator('.fw.tut:visible').count()); i++) { // 대본 하나에 선택이 여러 번(Codex DAY 1 · #17) — 넉넉히
      await checkScreen(name);
      const id = await page.locator('.fw.tut:visible').first().getAttribute('data-scene');
      if (!seenTut.has(id)) { seenTut.add(id); await rec(`${name} 대본(${id})`); }
      // DEC-153 N2: 장면 속 ☰ 수첩 = 홈 수첩과 같은 것(탭 5개). 한 장면에서 탭마다 한 번씩 열어 보고 닫음
      if (!seenTut.has('nb-in') && (await page.locator('.fw.tut:visible .sl-bar button').count())) {
        seenTut.add('nb-in');
        await page.locator('.fw.tut:visible .sl-bar button').first().click();
        await page.waitForTimeout(80);
        const labs = (await page.locator('.dk-book .dk-tabs button').evaluateAll((a) => a.map((b) => b.dataset.tab))).join(','); // DEC-223 수첩
        if (labs !== 'task,member,rel,rec,script,save') errs.push(`${name}: 장면 속 수첩 탭이 다름 (${labs})`);
        for (const [k, t] of [['task', '할 일'], ['member', '멤버'], ['script', '본 이야기'], ['save', '저장']]) { await page.locator(`.dk-book .dk-tabs [data-tab=${k}]`).click(); await page.waitForTimeout(60); await rec(`${name} 장면 속 수첩 ${t}`); }
        await page.locator('.sl-close').click();
        await page.waitForTimeout(60);
        if (await page.locator('.dk-book').count()) errs.push(`${name}: 장면 속 수첩 닫기가 안 됨`);
      }
      await adv(); // 긴 대본(Codex DAY 1 · #17)은 줄을 다 넘긴 뒤에야 끝 버튼이 나옴
      if (await page.locator('.t4-name input').isVisible()) {
        await rec('그룹 이름 짓기');
        await inView('그룹 이름 짓기', '.t4-name button.primary');
        await page.locator('.t4-name input').fill('시험팀');
        await page.locator('.t4-name button.primary', { hasText: '이 이름으로' }).click({ timeout: 3000 });
        await settle(page);
        await rec(await page.locator('.t4-name-card, [data-scene="d1.named"]').count() ? '그룹 이름 결과' : '그룹 이름 결과(안 보임)');
        continue;
      }
      const choice = page.locator('.fw.tut:visible .choice:enabled').first();
      if (await choice.isVisible()) { await choice.click(); await settle(page); continue; }
      const go = page.locator('.fw.tut:visible .fw-go').first();
      if (!(await go.count()) && !(await page.locator('.fw.tut:visible .vn-end').count())) { errs.push(`${name}: 대본 ${id} 끝 버튼이 없음`); break; }
      await fwGo();
      await page.waitForTimeout(120);
      await adv();
      if (await page.locator('.fw.tut:visible .fw-go').count() && (await page.locator('.fw.tut:visible').first().getAttribute('data-scene')) === id) { await page.locator('.fw.tut:visible .fw-go').first().click(); await page.waitForTimeout(120); } // 고른 뒤 끝 버튼
      const home = page.locator('.mtabs button', { hasText: 'HOME' });
      if (backHome && !(await page.locator('.fw.tut:visible').count()) && (await home.count()) && !((await home.first().getAttribute('class')) ?? '').includes('on')) await home.first().click(); // 끝 버튼이 다른 탭으로 보냈으면 돌아옴
    }
  };
  const closeUrgent0 = async () => {
    await chapterSkip();
    for (let i = 0; i < 6 && (await closePlace(page)); i++) await adv();
    for (let i = 0; i < 20 && (await page.locator('.modal:not(.wide)').count()); i++) {
      await adv();
      const opt = page.locator('.modal .opt:not([disabled])');
      if (await opt.count()) await opt.first().click(); else break;
      await page.waitForTimeout(200);
    }
  };
  // ── 새 저장(고정 4인 · 첫 이틀 튜토리얼, DEC-114): 첫 출근 → 단체 인사 → 첫 일정 → 첫 결과 → DAY 2 방식 → DAY 2 LINK ──
  const inView = async (name, sel) => {
    const el = page.locator(sel).first();
    if (!(await el.count())) { errs.push(`${name}: ${sel}가 안 보임`); return; }
    await el.scrollIntoViewIfNeeded();
    const bb = await el.boundingBox();
    if (!bb || bb.y < 0 || bb.y + bb.height > h + 1 || bb.x < 0 || bb.x + bb.width > w + 1) errs.push(`${name}: ${sel}가 화면 밖`);
  };
  // 튜토리얼 강조(코치 마크): 눌러야 할 곳만 눌림 — 화면에 떠 있으면 한 장 기록(390에서 그림)하고, cand를 주면 그 단계일 때 대상을 먼저 누름
  const coachRec = async () => { const c = page.locator('.coach'); if (await c.count()) await rec(`튜토리얼 강조(${await c.getAttribute('data-cand')})`); };
  const coachTap = async (cand) => {
    const c = page.locator(`.coach[data-cand="${cand}"]`);
    if (!(await c.count())) return false;
    await page.locator((await c.getAttribute('data-target'))).first().click();
    await page.waitForTimeout(60);
    return true;
  };
  // 주간표(Studio, Codex PR #14): DAY 1부터 카드 화면 대신 .studio가 뜸. 옛 손패 화면(.wf-home)은 활동기 고정 일정 · 특별 훈련 · 공백기 주간 · 개발 판에만 남음(A1)
  // 홈 A: 주간표(.studio)는 홈의 「주간 일정」 전체 화면 안 — 필요하면 먼저 연다(하루를 시작하면 홈 화면 자체가 바뀜)
  const openWeekly = async () => {
    if (await page.locator('.studio .st-go').count()) return;
    const b = page.locator('[data-home-weekly]');
    if (await b.first().isVisible()) { await b.first().click({ timeout: 3000 }); await page.waitForTimeout(80); }
  };
  const isStudio = async () => { await openWeekly(); return (await page.locator('.studio .st-go').count()) > 0; };
  const studioBtn = async (name) => { // 하루 시작 버튼이 화면 안에서 눌리는지
    const b = page.locator('.studio .st-go').first();
    if (!(await b.count())) { errs.push(`${name}: 오늘 일정 시작 버튼이 없음`); return; }
    await b.scrollIntoViewIfNeeded();
    const bb = await b.boundingBox();
    if (!bb || bb.x < 0 || bb.x + bb.width > w + 1) errs.push(`${name}: 오늘 일정 시작 버튼이 화면 밖`);
  };
  // 연락(.df-call): 하루 도중 뜨는 일정 변경 전화. 기록하고 「기존 일정 유지」(둘째 버튼)로 답함
  const studioCall = async (name) => {
    if (!(await page.locator('.df-call').count())) return false;
    await rec(`${name} 연락(일정 변경)`);
    const bs = page.locator('.df-call button:not([disabled])');
    await (await bs.count() > 1 ? bs.nth(1) : bs.first()).click();
    await page.waitForTimeout(80);
    return true;
  };
  // 하루 진행: 급한 사건 · 연락에 답하며 즉시 진행
  const studioRun = async (name) => {
    for (let i = 0; i < 6 && ((await page.locator('.df-running, [data-arc=run]').count()) || (await page.locator('.df-call').count())); i++) {
      await closeUrgent0();
      if (await studioCall(name)) continue;
      if (await page.locator('.df-running, [data-arc=run]').count()) await dev(page, '즉시 진행');
    }
    await studioCall(name);
  };
  // 주간표에서 하루 채우기: 트레이너 칸(.st-first)이 있으면 그것, 없으면 「직접 일정 잡기」 첫 일정. 그런 뒤 .st-job이 있으면 눌러 확인
  const studioFill = async (name, nth = 0) => {
    await rec(`${name}(주간표)`);
    await studioBtn(name);
    const empty = page.locator('.wg-row.current button[data-half]:enabled', { hasText: '＋' });
    for (let half = 0; half < 2 && await empty.count(); half++) {
      if (!(await page.locator('.studio .st-go:disabled').count())) break;
      await empty.first().scrollIntoViewIfNeeded();
      await empty.first().evaluate(button => button.click()); // 안내가 칸 위에 겹쳐도 해당 칸의 클릭 핸들러 실행
      await page.locator('.wg-cards button:enabled').first().click({ timeout: 3000 });
      await page.locator('.wg-cta:enabled', { hasText: '시간표에 넣기' }).click({ timeout: 3000 });
      await settle(page);
    }
    const guided=page.locator('.fw8-grid .today button[data-half]:enabled');
    for(let i=0;i<2&&await guided.count();i++){
      await guided.first().click();
      await page.locator('.fw8-grid .st-first').click();
      await page.waitForTimeout(80);
    }
    const first = page.locator('.studio .st-first');
    if (await first.count()) {
      await first.nth(Math.min(nth, (await first.count()) - 1)).click();
      await page.waitForTimeout(60);
    } else if (!(await page.locator('.studio .st-job').count())) {
      const tab = page.locator('.studio .st-row button', { hasText: '직접 일정 잡기' });
      if (await tab.count()) {
        await tab.first().click(); await page.waitForTimeout(40);
        const prog = page.locator('.studio .st-box > button:not([disabled])');
        if (await prog.count()) { await prog.first().click(); await page.waitForTimeout(40); }
        const put = page.locator('.studio .st-box button', { hasText: '일정에 넣기' });
        if (await put.count()) { await put.first().click(); await page.waitForTimeout(60); }
      }
    }
    await rec(`${name}(일정 예약됨)`);
    const job = page.locator('.studio .st-job > button:first-child');
    if (await job.count()) { await job.first().click(); await page.waitForTimeout(40); await rec(`${name}(일정 확인)`); }
    await studioBtn(`${name}(예약됨)`);
  };
  // 새 게임은 성별 선택 없이 단체 일러스트에서 바로 첫 장면으로 진입한다.
  await page.locator('.start-photo').evaluate(img=>img.decode());
  await rec('첫 화면(단체 일러스트)');
  if (await page.locator('.start-form .pro-gender, .start-form .hire-pass').count())
    errs.push('첫 화면: 기존 등록 양식이 남음');
  if (!(await page.locator('.start-form button.start-go').isEnabled()))
    errs.push('첫 화면: 게임 시작이 비활성화됨');
  await inView('첫 화면', '.start-form button.start-go');
  await page.locator('.start-form button.start-go').click();

  await throughIntro(page);
  // DEC-237: 첫 주 월요일 HOME도 2주차처럼 바로 주간 일정(.wb-overview)
  await page.locator('.sun-home, .wb-overview').first().waitFor();
  await rec('첫날 본편 HOME');
  if (await page.locator('.sun-home').count()) await inView('본편 홈', '[data-sun-go]');
  if(await page.locator('.mtabs button:disabled, .tutorial-lock:visible, .coach-skip:visible, .fw.tut:visible').count()) errs.push('첫날 튜토리얼 또는 잠긴 탭');
  await openWeekly();
  // 주간 A+B(DEC-173 · DEC-210): 본편 · 자유 첫 주는 요일 카드 다섯 장 화면부터. 칸별 10칸은 「칸별 편집」 뒤에 그대로 검사.
  await page.locator('.wb-overview').waitFor();
  await rec('첫 주 블록 편성');
  if(await page.locator('.wb-overview .wb-card[data-block]').count()!==5 || !(await page.locator('.wb-overview .wb-card[data-block]:enabled').count())) errs.push('첫 주 평일 요일 카드 다섯 장 편성 불가');
  const weekdays = await page.locator('.wb-overview .wb-card[data-block]').evaluateAll(cards =>
    cards.map(card => [card.getAttribute('data-day'),card.querySelector('.wkd-day')?.textContent?.trim()]));
  if(weekdays.some(([day,label],i)=>day!==String(i)||label!=='월화수목금'[i]) ||
     await page.locator('.wb-overview .wb-wcard').count()!==0) errs.push('첫 주 주간표는 월요일부터 금요일까지만 순서대로 보여야 함');
  if(!(await page.locator('.wb-overview .wb-cta').evaluate(el=>innerWidth<=innerHeight||el.getBoundingClientRect().bottom<=innerHeight+1))) errs.push('블록 화면 확정 버튼이 화면 밖');
  await page.locator('.wb-overview .wkd-menu summary').click();
  await page.locator('.wb-overview .wb-link').click();
  await page.locator('.wa-grid').waitFor();
  await rec('첫 주 자유 편성');
  if(await page.locator('.wa-grid [data-half]:enabled').count()!==10) errs.push('첫 주 평일 10칸 편성 불가');
  await homeBack(page);
  // ── DEC-128 훈련만 하는 판 막기(새 저장): 홈 목표 줄(인기 기준) · 인기 부족 평가 · 대표 경고 톡 · 돈 되는 일 카드 · 지루함 톡 ──
  {
    const skipCoach = async () => { await tutClear('압박 전 대본'); for (let i = 0; i < 4; i++) { await page.waitForTimeout(150); if (!(await page.locator('.coach-skip').count())) return; await page.locator('.coach-skip').first().click(); } }; // 튜토리얼 강조는 끔(아래 화면을 가리지 않게)
    await skipCoach();
    if (await page.locator('.wf-night .mainbtn.go').count()) { await page.locator('.wf-night .mainbtn.go').click(); await page.waitForTimeout(150); await closeUrgent0(); await skipCoach(); } // 아침 홈으로(DAY 3)
    // 튜토리얼 대본 장면(VN)이 떠 있으면 끝까지 넘기고 첫 선택으로 닫음(아래 화면을 가리지 않게)
    const clearVn = async () => { for (let i = 0; i < 12 && (await page.locator('.vn').count()); i++) { await adv(); const c = page.locator('.vn-choices button, .vn .choice').first(); if (await c.count()) await c.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(80); } };
    await clearVn();
    const room = async (name, pick) => {
      await skipCoach();
      await clearVn();
      await openLink(page, pick);
      await page.waitForTimeout(60);
      await chatBack(page); // 앞 장면에서 열어 둔 방은 닫고 목록으로
      const r = page.locator(pick);
      if (await r.count()) { await r.first().click(); await page.waitForTimeout(100); await rec(await page.locator('.chat-log').count() ? name : `${name}(방 안 열림)`); await page.locator('.chat-back').click().catch(() => {}); }
      else { errs.push(`${name}: 방이 없음`); await rec(`${name}(방 없음)`); }
      await page.locator('.mtabs button', { hasText: 'HOME' }).click();
    };
    await dev(page, '압박: 데뷔 목표(인기 줄)');
    await homeBack(page);
    await openPlan(page); // 본업 평균 · 인기 · 다음 문은 팀 기록의 일정
    const goalPop = (await page.locator('.tm-goal-now p', { hasText: '인기' }).count()) > 0;
    if (!goalPop) errs.push('압박: TEAM 목표 줄에 인기 기준이 안 보임');
    if (!(await page.locator('.tm-goal-now .st-meter').count())) errs.push('인지도 문: 재화 시트에 「다음 문」 막대가 안 보임');
    else if (!(await page.locator('.tm-goal-now .st-meter i').count()) || ((await page.locator('.tm-goal-now .st-meter').first().textContent()) ?? '').trim()) errs.push('인지도 문: 막대 칸이 없거나 칸에 글자가 있음(숫자 노출?)');
    await rec(goalPop ? '압박 TEAM 목표 줄(인기)' : '압박 TEAM 목표 줄(인기 안 보임)');
    await closeRes(page);
    await dev(page, '압박: 대표 경고');
    await room('압박 대표 경고 톡', '.chat-room[data-room=ceo]');
    await dev(page, '압박: 비용 ↑ · 돈 되는 일');
    if (await page.locator('.tile').count()) { await page.locator('.tile').first().click(); await page.waitForTimeout(80); }
    await rec('압박 돈 되는 일 카드');
    if (await page.locator('.pickback').count()) await page.locator('.pickback').first().click().catch(() => {});
    await dev(page, '압박: 지루함 톡');
    await room('압박 지루함 톡', '.chat-room[data-room]:not([data-room=ceo]):not([data-room=group])');
    await dev(page, '압박: 인기 부족 평가');
    await page.waitForTimeout(80);
    const evaluation = page.getByRole('dialog', { name: '데뷔 평가', exact: true });
    await evaluation.waitFor({ state: 'visible' });
    // DEC-219: 무대 5분 전 → 노래 줄 평가 → 결과. 연장 안내는 결과 화면에 함께
    await rec('압박 무대 5분 전');
    if ((await evaluation.getAttribute('data-eval-phase')) !== 'backstage' || (await evaluation.locator('.evs-stamp').count())) errs.push('압박: 무대 5분 전보다 평가 결과가 먼저 공개됨');
    await evaluation.locator('[data-sit]').first().click();
    await rec('압박 무대 5분 전 · 옆에 앉음');
    await evaluation.locator('[data-go]').click();
    if (await evaluation.locator('[data-skip]').count()) {
      await rec('압박 데뷔 평가 노래');
      await evaluation.locator('[data-skip]').click({ timeout: 2000 }).catch(() => {});
    }
    await evaluation.locator('.evs-stamp').waitFor({ state: 'visible' });
    if ((await evaluation.getAttribute('data-eval-phase')) !== 'result' || (await evaluation.locator('.evs-stamp').innerText()).trim() !== '미달') errs.push('압박: 평가 미달 도장이 안 열림');
    await rec('압박 인기 부족 평가 도장');

    await evaluation.getByRole('button', { name: '근거 보기', exact: true }).click();
    await evaluation.locator('.evs-rows').waitFor({ state: 'visible' });
    const rows = await evaluation.locator('.evs-rows').innerText();
    if (!rows.trim()) errs.push('압박: 평가 줄이 비어 있음');
    if (!rows.includes('인기') || !rows.includes('기준')) errs.push('압박: 평가 근거에서 인기와 기준을 확인할 수 없음');
    await rec('압박 인기 부족 평가 근거');
    await evaluation.getByRole('button', { name: '근거 닫기', exact: true }).click();
    await evaluation.locator('.evs-rows').waitFor({ state: 'hidden' });

    await inView('압박 평가 확인', '.meet-road-result .evs-primary');
    await evaluation.getByRole('button', { name: '확인', exact: true }).click();
    await evaluation.waitFor({ state: 'hidden' });
  }
  // ── DEC-131 목표 미리 알기(새 저장): 홈 예보 꼬리표(↓) · 모의 평가 장면 ──
  {
    await dev(page, '압박: 데뷔 목표(인기 줄)');
    await dev(page, '예보: ↓ (인기 평평)');
    await homeBack(page);
    await openPlan(page); // 예보 꼬리표는 팀 기록 일정의 목표 칸
    const tag = page.locator('.tr-plan .fc-tag.fc-down');
    if (!(await tag.count())) errs.push('예보: 재화 시트 인기 줄 옆에 ↓ 꼬리표가 안 보임');
    await rec(await tag.count() ? 'TEAM 예보(↓ 꼬리표)' : 'TEAM 예보(꼬리표 안 보임)');
    if (await tag.count()) {
      await tag.first().click(); await page.waitForTimeout(40);
      if (!(await page.locator('.fc-hint').count())) errs.push('예보: 꼬리표를 눌러도 도움말 한 줄이 안 열림');
      await rec('TEAM 예보(도움말 한 줄)');
      const txt = await page.locator('.tr-plan .fc').first().innerText();
      if (/[0-9]|%/.test(txt)) errs.push(`예보: 꼬리표에 숫자 · 퍼센트 — ${txt}`);
    }
    await closeRes(page);
    await dev(page, '예보: 모의 평가');
    await page.waitForTimeout(80);
    const mock = page.locator('[data-mock=open]');
    if (!(await mock.count())) errs.push('예보: 모의 평가 장면이 안 열림');
    await rec(await mock.count() ? '예보 모의 평가 장면' : '예보 모의 평가(안 열림)');
    if (await page.locator('.mock-rows').count()) {
      if ((await page.locator('.mock-rows > div').count()) !== 2) errs.push('예보: 모의 평가 줄이 둘이 아님');
      if (/[0-9]/.test(await page.locator('.mock-rows').innerText())) errs.push('예보: 모의 평가 줄에 숫자');
      await page.locator('.meet-road-mock .primary').click().catch(() => {});
      await page.waitForTimeout(60);
    }
  }
  // ── A1: 손패에 넣던 기능이 주간표(.studio)에서 보이는지 ──
  if (await isStudio()) {
    await page.waitForTimeout(80);
    // POST 제안 흐름(상세 → 일정 조정 → 확정서)은 일정을 정하는 아침(fixed4)에서만 열림 — 홈 A 제안 검사 바로 앞에서 한 번 돈다
    const postFlow = async () => {
      await page.locator('.mtabs button', { hasText: 'POST' }).click();
      await page.waitForTimeout(80);
    {
      const postOffer = page.locator('.po-row[data-state="need"][data-case^="h"]');
      if (!(await postOffer.count())) { await rec('POST 제안(없음, 홈 A 앞)'); return; }
      const caseId = await postOffer.first().getAttribute('data-case');
      await postOffer.first().click();
      await page.waitForTimeout(60);
      await rec('POST 제안(DEC-200)');
      const day = page.locator('[data-mx-slot]');
      if (await day.count()) {
        await day.first().click();
        await page.waitForTimeout(60);
        await rec('POST 답장 초안');
        const draftButton = page.locator('[data-mx-draft]');
        if (!(await draftButton.count())) errs.push('POST: 날을 골라도 답장 초안이 없음');
        else {
          await draftButton.first().click();
          await page.locator('[data-mx-confirm]').waitFor({ timeout: 5000 }).catch(() => errs.push('POST: 답장을 보내도 확정 메일이 안 옴'));
          await rec('POST 확정');
          if (!(await page.locator(`.po-row[data-case="${caseId}"][data-state="booked"]`).count())) errs.push('POST: 확정한 제안이 「확정」 한 줄로 안 남음');
          if ((await page.locator(`.po-row[data-case="${caseId}"]`).count()) !== 1) errs.push('POST: 같은 제안이 한 줄이 아님');
        }
      } else await rec('POST 제안(잡을 날 없음)');
    }
      await page.locator('.mtabs button', { hasText: 'HOME' }).click();
      await page.waitForTimeout(80);
    };
    const sc = page.locator('.studio');
    if (await page.locator('button', { hasText: '기존 편성 열기' }).count()) errs.push('A1: 「기존 편성 열기」 버튼이 남아 있음');
    if (await page.locator('.promo-nudge').count()) errs.push('A1: 튜토리얼 홍보 홈 안내 줄이 남아 있음');
    if (!(await sc.locator('.fc-tag').count())) errs.push('A1: 예보 꼬리표가 주간표 머리에 없음');
    if (await page.locator('.goal-lines .fc-tag').count()) errs.push('A1: 예보 꼬리표가 홈 목표 줄에도 있음(한 곳이어야 함)');
    if ((await sc.locator('.fc-tag').count()) > 1) errs.push('A1: 예보 꼬리표가 둘 이상');
    await rec('A1 주간표 머리(예보 꼬리표 · 대표 메모 · 추천)');
    // 홈 A(U1 대체): 홈에는 윗줄 · 대표 사건 · 소식 · 오늘 일정 · 시작 버튼만. 높이 800 이상에서 대표 사건과 시작 버튼이 첫 화면에 들어옴. 점수 · 기준 · 남은 분은 재화 시트 안
    {
      await homeBack(page);
      await rec('홈 A 주간표 날(스케줄 홈)');
      // DEC-237: 확정 전 첫 주 월요일은 HOME이 주간 일정이라 해 화면이 없음(2주차 월요일과 같음)
      const onSun = await page.locator('.hm-hero,.sun-seq').count() > 0;
      const hero = onSun ? await page.locator('.hm-hero,.sun-seq').first().boundingBox() : null;
      const goBox = onSun ? await page.locator('.home-a .mainbtn, [data-sun-go]').first().boundingBox() : null;
      if (onSun && h >= 700 && (!hero || hero.y + hero.height > h)) errs.push('홈 A: 대표 사건이 첫 화면에 다 안 들어옴');
      if (onSun && h >= 800 && (!goBox || goBox.y + goBox.height > h)) errs.push('홈 A: 하루 시작 버튼이 첫 화면 밖');
      await openRes(page);
      if (!(await page.locator('.tr-money .tr-balance').count())) errs.push('팀 기록 통장: 잔액이 없음');
      // DEC-239: 등급 · 남은 분은 「들어오고 나간 내역 → 날짜별 내역」 안
      await page.locator('[data-money-flow]').click(); await page.locator('[data-money-dated]').click(); await page.waitForTimeout(80);
      for (const [sel, nm] of [['.mn-days .sband', '등급 · 멤버 점수'], ['.mn-days [data-studio-meter]', '남은 분 · 예약 비용']]) {
        if (!(await page.locator(sel).count())) errs.push(`팀 기록 통장: ${nm}이 없음`);
      }
      await closeRes(page);
      await postFlow();
      await homeBack(page);
      await homeBack(page);
      await openWeekly();
    }
    const rec1 = await sc.locator('.goal [data-rec=yes], [data-rec=yes]').count();
    if (rec1 && !(await sc.locator('.st-rec').count())) errs.push('A1: 모의 평가 추천 표시는 있는데 한 줄 글이 없음');
    const urgent = sc.locator('[data-urgent=yes]');
    if (await urgent.count()) {
      await rec('A1 들어온 일(급함 표시)');
    }
    const fanTab = page.locator('.studio .st-row button', { hasText: '직접 일정 잡기' });
    if (await fanTab.count()) { await fanTab.first().click(); await page.waitForTimeout(40); await rec('A1 직접 일정 잡기(레슨 · 케어 · 팬 행사)'); }
  }
  // ── 픽셀 제안 카드(들어온 일): 0 / 1 / 여러 장 · 넘기기는 탐색만(끌어도 일정에 안 들어감) · 상세 정산 ──
  if (await isStudio()) {
    const inTab = page.locator('.studio .st-row button', { hasText: '들어온 일' });
    if (await inTab.count()) { await inTab.first().click(); await page.waitForTimeout(60); }
    const cards = await page.locator('.oc-card').count();
    if (!cards) {
      await rec('제안 카드 0장(직접 일정 잡기 안내)');
      if (await page.locator('.oc').count()) errs.push('제안 카드: 0장인데 카드 틀이 남아 있음');
    } else {
      await rec(`제안 카드 ${cards}장`);
      if (SHOTS) await page.locator('.oc').first().screenshot({ path: `${SHOTS}/oc-card-${w}-1.png` }).catch(() => {});
      const navs = await page.locator('.oc-nav').count();
      if (cards === 1 && navs) errs.push('제안 카드: 1장인데 화살표가 보임');
      if (cards > 1 && navs !== 2) errs.push('제안 카드: 여러 장인데 화살표가 둘이 아님');
      const jobsBefore = await page.locator('.studio .st-job').count();
      const countText = async () => (await page.locator('.oc-count').innerText()).trim();
      if (cards > 1) {
        const before = await countText();
        await page.locator('.oc-track').focus();
        await page.keyboard.press('ArrowRight'); await page.waitForTimeout(450);
        const after = await countText();
        if (after === before) errs.push('제안 카드: 방향키로 다음 카드로 안 넘어감');
        await rec('제안 카드(방향키 뒤)');
        if (SHOTS) await page.locator('.oc').first().screenshot({ path: `${SHOTS}/oc-card-${w}-2.png` }).catch(() => {});
        await page.locator('.oc-nav').first().click(); await page.waitForTimeout(450);
        if ((await countText()) !== before) errs.push('제안 카드: 이전 화살표가 안 돌아옴');
        // 끌어서 넘기기: 카드 위 「자세히」 버튼에서 시작해도 일정에 안 들어가고 상세도 안 열림
        const btn = page.locator('.oc-card[data-active=yes] .oc-foot button').first();
        const bb = await btn.boundingBox();
        if (bb) {
          await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
          await page.mouse.down(); await page.mouse.move(bb.x - 60, bb.y + bb.height / 2, { steps: 6 }); await page.mouse.up();
          await page.waitForTimeout(450);
          if (await page.locator('.studio .st-box button', { hasText: '일정에 넣기' }).count()) errs.push('제안 카드: 버튼 위에서 끌었더니 상세가 열림');
          if ((await page.locator('.studio .st-job').count()) !== jobsBefore) errs.push('제안 카드: 끌기만 했는데 일정이 바뀜');
        }
      }
      // 다른 곳을 봤다가 돌아와도 같은 카드
      const keep = await countText();
      await page.locator('.studio .st-row button', { hasText: '주간 기록' }).first().click(); await page.waitForTimeout(40);
      await page.locator('.studio .st-row button', { hasText: '들어온 일' }).first().click(); await page.waitForTimeout(200);
      if ((await countText()) !== keep) errs.push('제안 카드: 탭을 다녀오니 다른 카드가 됨');
      // 상세(정산 줄) → 취소
      await page.locator('.oc-card[data-active=yes] .oc-foot button:not([disabled])').first().click().catch(() => {});
      await page.waitForTimeout(80);
      if (await page.locator('.oc-list').count()) {
        await rec('제안 상세(회사 정산 · 효과)');
        if (!(await page.locator('.oc-list').first().innerText()).match(/지출|수입|비용 없음|정산 미정|예상|순/)) errs.push('제안 상세: 정산 줄이 비어 있음');
        await page.locator('.studio .st-box button', { hasText: '취소' }).first().click().catch(() => {});
      }
      if ((await page.locator('.studio .st-job').count()) !== jobsBefore) errs.push('제안 카드: 상세만 열고 닫았는데 일정이 바뀜');
    }
  }
  // ── 옛 저장(후보 8명 셀렉 · DAY 4 첫 LINK)은 개발자 도구 「옛 셀렉 흐름」으로 계속 확인 ──
  await dev(page, '옛 셀렉 흐름');
  await doPrologue(' (옛 흐름)');
  if (await fwStep('DAY 1', 'day1-intake')) await fwGo();
  await page.waitForTimeout(80);
  await rec(await page.locator('.select').count() ? '셀렉 목록' : '셀렉(안 열림)');
  // 셀렉(DEC-100 P0-1): 목록 줄 「선발」로 바로 넣기 · 위 5명 칸 · 면접(큰 얼굴 + 말풍선)
  await page.locator('.sel-row .sel-pick').first().click();
  await rec(await page.locator('.sel-tray .sel-slot:not(.empty)').count() === 1 ? '셀렉 목록(1명 선발 · 5명 칸)' : '셀렉 목록(5명 칸 안 맞음)');
  await page.locator('.sel-row .sel-open').first().click();
  for (const q of ['왜 아이돌', '힘들 때', '요즘 무슨']) await page.locator('.sel-q', { hasText: q }).click();
  await rec(await page.locator('.sel-talk .sel-bub.them').count() === 3 ? '셀렉 면접(말풍선)' : '셀렉 면접(말풍선 안 보임)');
  await page.locator('.sel-back').click();
  for (let i = 1; i < 5; i++) await page.locator('.sel-row .sel-pick').nth(i).click();
  await rec(await page.locator('.sel-tray .sel-slot:not(.empty)').count() === 5 ? '셀렉 목록(5명 다 참)' : '셀렉 목록(5명 칸 안 맞음)');
  await page.locator('.sel-foot button.primary').click();
  await page.waitForTimeout(100);
  if (await fwStep('DAY 1 확정 뒤', 'day1-intake')) await fwGo();
  await page.waitForTimeout(60);
  await rec(await page.locator('.team-intro .ti-member').count() === 5 ? '첫날 팀 소개 카드' : '첫날(팀 카드 안 보임)');
  await page.locator('.ti-member.nudge').click(); // 첫 상호작용: 짚어 준 멤버 프로필
  await page.waitForTimeout(340);
  await rec(await page.locator('.pf-card').count() ? '첫날 프로필(팀 카드에서)' : '첫날 프로필(안 열림)');
  if (await page.locator('.pf-x').count()) await page.locator('.pf-x').click();
  if (await page.locator('.ti-member.nudge').count()) errs.push('프로필을 열어도 유도가 안 끝남');
  await page.locator('.first-day .choices .choice').first().click(); // 첫날을 마친다
  await page.waitForTimeout(80);
  if (await fwStep('DAY 2', 'day2-schedule')) await fwGo();
  await page.waitForTimeout(60);
  await rec('첫 손패(DAY 2)');
  const closeUrgent = async () => {
    for (let i = 0; i < 20; i++) {
      if(await page.locator('.call-modal').count()){
        if(await page.locator('[data-phone=decline]').count()) await page.locator('[data-phone=decline]').click();
        else await finishCall(page);
        continue;
      }
      if(await closePlace(page))continue;
      if(!(await page.locator('.modal:not(.wide)').count()))break;
      await adv();
      const opt = page.locator('.modal .opt:not([disabled])');
      const ok = page.locator('.modal button.primary, .modal .dbx-die.major button:not(.dbx-jump)');
      if (await opt.count()) await opt.first().click();
      else if (await ok.count()) await ok.first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(250);
    }
  };
  // DEC-093 장면(운동대회 초대 · 복면 섭외 · 결과 · 탈퇴 대화) · 관계 장면(B01~B18)이 저절로 뜨면 쉼 · 확인으로 닫음
  const closeLife = async () => {
    for (let i = 0; i < 30; i++) { // DEC-221: 운동대회 생중계 · 가면 녹화는 눌러 넘기는 단계가 여럿
      await adv(); // 비주얼 노벨: 마지막 줄 뒤에야 선택지가 뜸
      if (!(await page.locator('.modal :is(.life-exit, .life-annual, .life-bond)').count())) break;
      const opt = page.locator('.modal :is(.life-exit, .life-bond) .opt:not([disabled])');
      if (await opt.count()) await opt.first().click(); // 붙잡는 쪽(멤버가 줄지 않게)
      else if (await page.locator('.modal .life-ok').count()) await page.locator('.modal .life-ok').click();
      else await page.locator('.modal .life-acts button:not([disabled])').last().click();
      await page.waitForTimeout(80);
    }
  };
  // DAY 4(연락 열림): 하루씩 넘겨 3일째 아침의 대화
  for (let i = 0; i < 2; i++) { await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife(); } // DAY 3 대화는 안 보고 지나감(빨리 감기)
  if (await fwStep('DAY 4', 'day4-link')) await fwGo(); // LINK 열기 → 채팅 탭
  await page.waitForTimeout(80);
  await rec('DAY 4 대화 뒤 채팅');
  await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  for (let i = 0; i < 3; i++) { await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife(); } // DAY 7(보고 날) 아침까지
  if (await page.locator('.fw.fw-modal').count()) { await fwStep('DAY 7', 'day7-report'); await fwGo(); await page.waitForTimeout(60); } else errs.push('DAY 7: 보고서 앞 대화가 안 뜸');
  await rec(!(await page.locator('.modal .wbook').count()) ? '첫 주 보고(안 열림)' : await page.locator('.wbook .wb-goal').count() ? '첫 주 보고(대표 말 · 목표)' : '첫 주 보고(목표 안 보임)');
  if (await page.locator('.modal .wbook').count()) await page.locator('.wbook button.primary').click();
  // 보충 후보 카드(DEC-081 규칙: 얼굴 · 첫인상 · 면접 답만): 한 명 빼고 길거리에서 만남
  await dev(page, '보충 후보 시험');
  if (await page.locator('.cand .sel-q').count() && !(await page.locator('.modal').count())) await page.locator('.cand .sel-q').first().click();
  await page.waitForTimeout(80);
  await rec(await page.locator('.cand').count() ? '보충 후보 카드' : '보충 후보 카드(안 열림)');
  await dev(page, '빠른 시작(시험 멤버)');
  // 소식 PULSE · BUZZ에 글이 쌓이게 사흘 넘김(급한 사건 창이 뜨면 첫 답으로 닫음)
  for (let i = 0; i < 3; i++) { await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife(); }
  for (const t of ['HOME', 'LINK', 'PULSE', 'POST', 'TEAM']) {
    await page.locator('.mtabs button', { hasText: t }).click();
    await page.waitForTimeout(80);
    await rec(`탭 ${t}`);
    const selector = { TEAM:'.tm .nb-tabs' }[t];
    if (selector) {
      const tabs = page.locator(selector + ':visible [role=tab]:enabled');
      const n = await tabs.count();
      const selected = () => tabs.evaluateAll(els => els.findIndex(el => el.getAttribute('aria-selected') === 'true'));
      const start = await selected();
      if (start < 0) { errs.push(t + ' 활성 탭 없음'); continue; }
      const rect = await tabs.first().boundingBox();
      const compact = w>=600 && w>h && h<=540;
      // TEAM의 44px 알약 탭은 화면 맨 위 48px 머리 줄에 겹쳐 놓는다(위 상태 줄 없음).
      const inlineTeam = t==='TEAM' && w>h;
      const tabY = inlineTeam ? 1 : compact ? 96 : 140;
      // DEC-248: 가로 TEAM의 탭은 글자 + 밑줄. 머리 줄(시안 y 10) 안에 있으면 됨.
      if (!rect || Math.abs(rect.height-44)>0.5 || (inlineTeam ? rect.y<0 || rect.y>16 : t!=='PULSE' && Math.abs(rect.y-tabY)>0.5))
        errs.push(t + ' 탭 높이·위치 ' + JSON.stringify(rect));
      await tabs.nth(start).focus();
      for (const [key,i] of [['ArrowRight',(start+1)%n],['ArrowLeft',start],['End',n-1],['Home',0]]) {
        await page.keyboard.press(key);
        await settle(page);
        const ok = await tabs.evaluateAll((els,i) => {
          const tab = els[i];
          const panel = tab && document.getElementById(tab.getAttribute('aria-controls'));
          return document.activeElement===tab && tab?.getAttribute('aria-selected')==='true' &&
            tab.tabIndex===0 && els.filter(el=>el.tabIndex===0).length===1 &&
            panel?.getAttribute('role')==='tabpanel' && panel.getAttribute('aria-labelledby')===tab.id;
        },i);
        if (!ok) errs.push(t + ' 키보드 탭 전환 실패 ' + key);
      }
      await tabs.nth(start).click();
    }
  }
  // ── 홈 A(스케줄 홈, 2026-12-13): 로고 · 상시 연습실 없음 · 재화 시트 · 소식 상세(전체 화면, 뒤로) · 하단 LINK = 목록 ──
  {
    await page.locator('.mtabs button', { hasText: 'HOME' }).click();
    await page.waitForTimeout(80);
    await homeBack(page);
    if (await page.locator('[data-arc=home]').count()) { // 회사 일정이 있는 날(DEC-228): 윗줄 D-day · 메뉴 · 시작, 재화는 알림 창 안
      await rec('회사 일정 HOME');
      for (const sel of ['.arc-dday', '.arc-menu', '[data-arc-start]', '[data-chip=all]']) if (!(await page.locator(sel).count())) errs.push('회사 일정 HOME 항목 누락 ' + sel);
      await inView('회사 일정 HOME', '[data-arc-start]');
      await page.locator('[data-chip=all]').click(); await page.waitForTimeout(80);
      await rec('회사 일정 HOME 알림 창');
      await page.locator('[data-arc-res]').click(); await page.locator('.tr-money').waitFor();
      await rec('팀 기록 통장');
      await closeRes(page);
      if (!await page.locator('[data-arc=home]').isVisible()) errs.push('회사 일정 HOME: 통장에서 복귀 실패');
    } else if (!(await page.locator('.home-a').count())) errs.push('홈 A: 홈 화면(.home-a)이 안 뜸');
    else {
      await rec('홈 A');
      if (await page.locator('.home-a .home-title, .home-a .hero, .home-a .hero-m, .home-a .tbrief, .home-a .contacts').count()) errs.push('홈 A: 옛 로고 · 상시 연습실 · 브리핑 카드 · 연락 줄이 남아 있음');
      const photo=await page.locator('.sun-home').count();
      for(const sel of (photo?['.sun-head','.sun-top','.sun-seq','.sun-faces','[data-sun-go]']:['.hm-head','.hm-res','.hm-hero','.hm-slots','.home-a .mainbtn']))if(!await page.locator(sel).count())errs.push('홈 항목 누락 '+sel);
      if(photo&&await page.locator('.sun-faces button').count()!==4)errs.push('체력 누락');
      if(!photo&&await page.locator('.hm-slot').count()!==2)errs.push('일정 누락');
      await inView('홈 A', '.home-a .mainbtn, [data-sun-go]');
      await openRes(page);
      await page.locator('.tr-money').waitFor();
      await rec('팀 기록 통장');
      if(/라포|가드|케미|콤비|크랙|충성|기질|화법|포텐|성공 ?확률/.test(await page.locator('.tr-money').innerText()))errs.push('숨김 값');
      await closeRes(page);
      if(!await page.locator('.home-a').isVisible())errs.push('TEAM 복귀 실패');
      // 소식 하나 열기 → 전체 화면 상세(메일 · PULSE) 또는 LINK 방 → 뒤로 = 원래 홈
      const news = page.locator('.hm-n');
      if (!(await news.count())) await rec('홈 A(소식 없음)');
      else {
        const kind = await news.first().getAttribute('data-news');
        await news.first().click();
        await page.waitForTimeout(120);
        if (kind === 'link') {
          if (!(await page.locator('.chat-log').count())) errs.push('홈 A: LINK 소식을 눌러도 대화방이 안 열림');
          else { await rec('홈 A LINK 소식 → 대화방'); await page.locator('.chat-back').click(); await page.waitForTimeout(80); }
        } else if (kind === 'mail' && await page.locator(reviewBack).isVisible()) {
          await rec('홈 A 검수 원고');
          await inView('홈 A 검수 복귀', reviewBack);
          await page.locator(reviewBack).click();
          await page.waitForTimeout(80);
        } else if (kind === 'mail' || kind === 'pulse') {
          if (!(await page.locator('.hm-detail').count())) errs.push(`홈 A: ${kind} 소식을 눌러도 상세 화면이 안 열림`);
          else { await rec(`홈 A ${kind} 소식 상세`); await inView('홈 A 상세', '.hm-detail .pickback'); await page.locator('.hm-detail .pickback').first().click(); await page.waitForTimeout(80); }
        }
        if (kind === 'link' || kind === 'mail' || kind === 'pulse') {
          if (!(await page.locator('.home-a .hm-scroll,.sun-home').count()) || (await page.locator('.hm-detail').count())) errs.push(`홈 A: ${kind} 상세에서 뒤로 가도 홈으로 안 돌아옴`);
        }
      }
      // 대표 사건 · 일정 칸 → 전체 화면 · 뒤로
      if (await page.locator('[data-home-weekly]').count()) {
        await page.locator('[data-home-weekly]').click(); await page.waitForTimeout(80);
        await rec('홈 A 주간 일정(전체 화면)');
        await homeBack(page);
        if (!(await page.locator('.home-a .hm-scroll,.sun-home').count())) errs.push('홈 A: 주간 일정에서 뒤로 가도 홈이 안 보임');
      }
      // 하단 LINK = 대화 목록(방 안에 있었어도 목록으로)
      await page.locator('.mtabs button', { hasText: 'LINK' }).click();
      await page.waitForTimeout(80);
      if (await page.locator('.chat-log').count()) errs.push('홈 A: 하단 LINK를 눌렀는데 방이 열려 있음(목록이어야 함)');
      await page.locator('.mtabs button', { hasText: 'HOME' }).click();
    }
  }
  // LINK(DEC-198): 첫 화면(얼굴 · 그 밖의 연락) · 사진첩 · 방 · 이름 → 프로필. 고르기 전 효과 표시 · 옛 「보내기」 칸 없음
  {
    await openLink(page);
    await page.waitForTimeout(80);
    await rec(await page.locator('.lkx-facecard').count() ? 'LINK 첫 화면' : 'LINK 첫 화면(얼굴 없음)');
    const link44 = async (name, sel) => {
      for (const o of await page.evaluate((q) => [...document.querySelectorAll(q)].map((e) => [e.className, Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)]), sel)) if (o[1] + 0.5 < TAP) errs.push(`${name}: ${o[0]} ${Math.round(o[1])}px`);
    };
    await link44('LINK 첫 화면', '.lkx-facecard, .lkx-others button');
    await page.locator('[data-lk-album]').click(); await page.waitForTimeout(100);
    await rec('LINK 사진첩');
    await link44('LINK 사진첩', '.gl-chip, .gl-tile');
    if (await page.locator('.gl-tile').count()) {
      await page.locator('.gl-tile').first().click(); await page.waitForTimeout(100);
      await rec('LINK 사진첩 확대');
      if (!(await page.locator('dialog.gl-view[open]').count())) errs.push('사진첩: 눌러도 확대가 안 열림');
      else { await page.keyboard.press('Escape'); await page.waitForTimeout(60); if (await page.locator('dialog.gl-view[open]').count()) errs.push('사진첩: Esc로 확대가 안 닫힘'); }
    } else if (!(await page.locator('[data-gl-empty]').count())) errs.push('사진첩: 얻은 장면이 없을 때 빈 안내가 없음');
    await page.locator('.lkx-back').click(); await page.waitForTimeout(60);
    const face = page.locator('.lkx-facecard:not([disabled])');
    if (await face.count()) {
      await face.first().click(); await page.waitForTimeout(120);
      await rec('LINK 방');
      await link44('LINK 방', '.lkx-bar button, .lkx-name, .lkx-answer-row button, .lkx-next');
      if (await page.locator('[data-lk-send], .chat-opts .fx, .chat-skill, .chat-opts .st-reward').count()) errs.push('LINK 방: 고르기 전 효과 · 옛 보내기 칸이 보임');
      const txt = await page.locator('.lkx-room').innerText();
      if (/케미|라포|가드|기질|화법|포텐|콤비|크랙|충성|성공 확률|undefined|NaN/.test(txt)) errs.push('LINK 방: 숨김 값 이름 · 깨진 값이 보임');
      await page.locator('.lkx-name[data-lk-open-card]').click(); await page.waitForTimeout(100);
      if (!(await page.locator('.lkc').count())) errs.push('방 이름을 눌러도 프로필이 안 열림');
      else {
        await rec('프로필(전면 이미지)');
        await link44('프로필', '.lkc-acts button, .lkc-x');
        await page.locator('.lkc-acts [data-lk-act=talk]').click(); await page.waitForTimeout(80);
        if (!(await page.locator('.chat-log').count())) errs.push('프로필 「1:1 대화」가 방으로 안 감');
      }
      await chatBack(page);
    } else errs.push('LINK: 누를 수 있는 멤버가 없음');
  }
  // TEAM(DEC-201: 멤버 · 관계 · 지나온 길 · 나와 회사, 옛 수첩 포함): 화면마다 한 번씩, 터치 칸 44px 이상
  const tap44 = async (name) => {
    const small = await page.evaluate(() => [...document.querySelectorAll('.nb-tabs button, .rw-tile, .rw-head button, .rw-back, .rw-play, .rw-more, .rw-row, .rw-btn, .rw-sheet header button, .nb-seg button, .nb-mcard, .nb-cell, .nb-row, .nb-back, .nb-x, .me-area, .me-more, .pf-acts button, .pf-tag, .t1-card, .t1-node, .t1-skill, .t1-chip, .t1-row, .t1-name, .t1-back, .t1-goal, .tr-plan button, .t1-shot, .t1-cta, .t1-thumbs button, .to-spot, .to-work, .sk button, .to-cond>button, .to-offer button, .to-card, .to-go, .to-weeks summary, .tb-btn, .tb-person, .to-pass, .to-link, .to-study button')]
      .filter((e) => e.offsetParent !== null && !e.disabled).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => `${e.className.split(' ')[0]} ${Math.round(e.getBoundingClientRect().height)}px`));
    if (small.length) errs.push(`${name}: 터치 칸 44px 미만 — ${small[0]}`);
  };
  // TEAM 「나와 회사」 안쪽 탭, 설정은 톱니(.tm-gear)로 열고 닫음
  const office = async (id) => { await openTeam(page, '나와 회사'); if (id) await press(`[data-office="${id}"]`); };
  const teamSettings = async () => { if (await page.locator('.pane-me .nb-tabs').count()) await page.locator('.pane-me .tm-gear').click(); await page.waitForTimeout(60); };
  // DEC-233 빈 미리 보기는 화면 전체를 덮으므로 그 안의 뒤로 단추를 누름
  const teamBack = async () => { const own = page.locator('.pane-me .ep-back'); await (await own.count() ? own : page.locator('.pane-me .t1-back')).click(); await page.waitForTimeout(60); };
  const hidden = /라포|가드|케미|콤비|크랙|충성|기질|화법|포텐|성공 ?확률/;
  const press = async (sel) => { await page.locator(sel).first().click(); await page.waitForTimeout(60); };
  const seen = async (sel, name) => { await rec(await page.locator(sel).count() ? name : `${name}(안 열림)`); if (!(await page.locator(sel).count())) errs.push(`${name}: ${sel} 없음`); };

  // 멤버 → 크게 → 실력 → 수첩 멤버 쪽(관찰 노트 · 활동 이력 · 함께 본 장면, DEC-240) → 성장 기록 → 비교 → 이번 달 목표
  await openTeam(page);
  const nCards = await page.locator('.t1-card').count();
  await rec(nCards >= 3 ? 'TEAM 멤버' : 'TEAM 멤버(카드 수 안 맞음)');
  await tap44('TEAM 멤버');
  await press('.t1-card.on');
  if (await page.locator('.t1-skill').count() !== 7) errs.push('TEAM 멤버 크게: 실력이 일곱 줄이 아님');
  const bigText = await page.locator('.t1-big').innerText();
  if (hidden.test(bigText)) errs.push('TEAM 멤버 크게: 숨김 값');
  if (!/호감도/.test(bigText) || !/신뢰도/.test(bigText) || !/경계심/.test(bigText)) errs.push('TEAM 멤버 크게: 호감도 · 신뢰도 · 경계심이 안 보임');
  await seen('.t1-big', 'TEAM 멤버 크게');
  await tap44('TEAM 멤버 크게');
  await press('.t1-skill');
  await seen('.t1-sheet[open] .tm-rail, .t1-sheet[open] .compare-growth', 'TEAM 실력');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(60);
  await press('.t1-name');
  await seen('dialog .nb-detail .pf-facts', 'TEAM 멤버 → 수첩 멤버 쪽');
  if (!(await page.locator('.nb-detail').innerText()).trim()) errs.push('수첩 멤버 쪽: 내용이 없음');
  await tap44('수첩 멤버 쪽');
  await press('.nb-detail .nb-back');
  if (await page.locator('.nb-detail').count() || !(await page.locator('.t1-big').count())) errs.push('수첩 멤버 쪽: 뒤로 → 멤버 크게가 아님');
  await press('[data-team-takes]');
  await seen('.t1-takes', 'TEAM 성장 기록');
  await teamBack();
  await teamBack();
  await press('[data-team-compare]');
  await seen('[data-team-star] .ts-radar', 'TEAM 비교');
  if (hidden.test(await page.locator('[data-team-star]').innerText())) errs.push('TEAM 비교: 숨김 값');
  await press('.ts-col');
  await seen('.ts-col.is-lit [data-team-detail]', 'TEAM 비교 멤버 켬');
  await press('.ts-col.is-lit');
  await seen('.t1-big', 'TEAM 비교 → 멤버 상세');
  await teamBack();
  await press('[data-team-mode]');
  await seen('[data-team-star][data-mode=cond] [data-axis=mental]', 'TEAM 비교 컨디션');
  await press('[data-team-mode]');
  await press('.ts-back');
  await press('[data-team-goal]');
  await seen('.tr-plan .tr-road', 'TEAM 이번 달 목표(팀 기록 일정)');
  await tap44('TEAM 이번 달 목표');
  // DEC-238: 이룬 목표가 셋까지면 제목 옆에 다 보이고, 넷부터 「이룬 것 n」으로 목표 장부를 엶
  if (await page.locator('.tr-plan [data-tr-ledger]:visible').count()) {
    await press('.tr-plan [data-tr-ledger]');
    await seen('.tr-sheet .tm-goal', '팀 기록 목표 장부');
  } else await seen('.tr-plan [data-plan-goal]', '팀 기록 일정 화면의 이룬 목표');
  await closeRes(page);

  // 관계: 지도(얼굴 · 선 · 단계) → 두 사람 / 매니저 선 → 얼굴 → 선 목록 → 회사 → 목록
  await openTeam(page, '관계');
  const nFaces = await page.locator('.t1-node').count();
  await rec(nFaces >= 3 && await page.locator('.t1-hit').count() === nFaces + (nFaces * (nFaces - 1)) / 2 ? `TEAM 관계(지도 · 멤버 ${nFaces})` : `TEAM 관계(지도 안 맞음 · 얼굴 ${nFaces})`);
  const mapBad = await page.evaluate(() => {
    const box = document.querySelector('.t1-sky')?.getBoundingClientRect();
    if (!box) return '지도 없음';
    const rects = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    const all = [...rects('.t1-node .t1-orb'), ...rects('.t1-stage>span'), ...rects('.t1-me')];
    const out = all.filter((r) => r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1).length;
    if (out) return `지도 밖으로 나감 ${out}개`;
    let hit = 0;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) hit++;
    }
    if (hit) return `얼굴 · 단계 겹침 ${hit}곳`;
    if (rects('.t1-node').some((r) => r.width < 43.5 || r.height < 43.5)) return '얼굴 누름 칸이 44px 미만';
    return '';
  });
  if (mapBad) errs.push(`TEAM 관계 지도: ${mapBad}`);
  const mapTxt = await page.locator('.t1-rel').innerText();
  if (hidden.test(mapTxt)) errs.push('TEAM 관계 지도에 숨김 값 이름');
  await tap44('TEAM 관계 지도');
  await page.locator('.t1-hit[data-edge^="pair:"]').first().dispatchEvent('click');
  await page.waitForTimeout(60);
  await seen('.t1-pair', 'TEAM 두 사람(지도 선)');
  await teamBack();
  await page.locator('.t1-hit[data-edge^="mgr:"]').first().dispatchEvent('click');
  await page.waitForTimeout(60);
  await seen('.t1-pair', 'TEAM 매니저와 멤버(지도 선)');
  await teamBack();
  await press('.t1-node');
  const focusRows = await page.locator('.t1-focus .nb-row').count();
  await rec(focusRows === nFaces ? 'TEAM 관계(얼굴 → 그 사람 선 목록)' : `TEAM 관계(얼굴 → 선 목록 수 안 맞음 ${focusRows})`);
  const focusTxt = await page.locator('.t1-focus').innerText();
  if (!/호감도/.test(focusTxt) || !/신뢰도/.test(focusTxt) || !/경계심/.test(focusTxt)) errs.push('TEAM 관계: 호감도 · 신뢰도 · 경계심이 안 보임');
  await tap44('TEAM 관계 얼굴');
  await press('.t1-focus .nb-row');
  if (!(await page.locator('.t1-pair').count())) errs.push('TEAM 관계: 얼굴 → 선 목록 줄이 상세를 못 엶');
  await teamBack();
  await press('[data-team-company]');
  await press('.t1-co .nb-row');
  await seen('.nb-relbox', 'TEAM 관계(회사 → 상세)');
  await openTeam(page, '관계');
  await press('[data-team-rellist]');
  await page.locator('.nb-seg button', { hasText: '멤버 조합' }).click();
  await rec(await page.locator('.nb-seg button').count() === 3 ? 'TEAM 관계(목록 · 멤버 조합)' : 'TEAM 관계(목록 묶음 안 맞음)');
  await tap44('TEAM 관계 목록');
  if (w >= 640) await press('.nb-cell'); else await press('.nb-pairs:not(.nb-show) .nb-row');
  await seen('.t1-pair', 'TEAM 관계(목록 칸 → 두 사람)');
  for (const g of ['매니저', '회사']) {
    await openTeam(page, '관계');
    await press('[data-team-rellist]');
    await page.locator('.nb-seg button', { hasText: g }).click();
    await press('.t1-scroll .nb-pairs .nb-row');
    await seen(g === '회사' ? '.t1-co' : '.t1-pair', `TEAM 관계(목록 ${g})`);
  }

  // 지나온 길 사진 벽(DEC-249) → 장면 크게 → 다시 보기 · 그 주의 기록 · 남은 일 · 컬렉션
  await openTeam(page, '지나온 길');
  await seen('.rw', 'TEAM 지나온 길');
  await tap44('TEAM 지나온 길');
  if (await page.locator('.rw-tile[data-kind=scene]').count()) {
    await page.locator('.rw-tile[data-kind=scene]').last().click();
    await page.waitForTimeout(420);
    await seen('.rw-big .rw-play', 'TEAM 장면 크게');
    await tap44('TEAM 장면 크게');
    await press('[data-team-replay]');
    await seen('.rw-big .sl', 'TEAM 장면 다시 보기');
    if (await page.locator('.rw-big .sl .sl-leaf, .rw-big .sl .vn-choices').count()) errs.push('다시 읽기 화면에 수첩 장 · 선택지가 보임');
    await page.locator('.rw-big .sl .sl-bar button').click();
    await page.waitForTimeout(60);
    if (await page.locator('.rw-big .sl').count()) errs.push('다시 읽기 닫기가 안 됨');
    if (await page.locator('.rw-more').count()) {
      await press('.rw-more');
      await seen('.rw-sheet', 'TEAM 그 주의 기록');
      await tap44('TEAM 그 주의 기록');
      await press('.rw-sheet header button');
    }
    await press('.rw-back');
    if (await page.locator('.rw-big').count()) errs.push('장면 크게 닫기가 안 됨');
  }
  if (await page.locator('[data-team-todo]').count()) {
    await press('[data-team-todo]');
    await seen('.rw-sheet', 'TEAM 남은 일');
    await tap44('TEAM 남은 일');
    await press('.rw-sheet header button');
  }
  await press('[data-team-works]');
  await seen('.rk [data-rk-view]', 'TEAM 컬렉션(판)');
  await tap44('TEAM 컬렉션');
  await page.locator('[data-rk-open="show"]').dispatchEvent('click');
  await seen('[data-rk-panel] [data-concert-door]', 'TEAM 컬렉션 → 공연 준비 문');
  await page.locator('.rk-sheethead button').dispatchEvent('click');
  await page.locator('[data-rk-open="costume"]').dispatchEvent('click');
  await seen('[data-rk-panel]', 'TEAM 컬렉션 의상 목록');
  await page.locator('.rk-sheethead button').dispatchEvent('click');
  await page.locator('[data-rk-back]').dispatchEvent('click');
  if (await page.locator('.rk').count()) errs.push('컬렉션 닫기가 안 됨');

  // 나와 회사: 사무실. 옛 「오늘 업무 · 약속」 자리는 주간표(못 여는 날은 수첩, DEC-240)
  await office();
  await rec(await page.locator('.to-spot').count() === 5 ? 'TEAM 사무실(물건 5)' : 'TEAM 사무실(물건 수 안 맞음)');
  const spotHit = await page.evaluate(() => {
    const r = [...document.querySelectorAll('.to-spot, .to-me, .to-work')].map((e) => e.getBoundingClientRect());
    return r.some((a, i) => r.some((b, j) => j > i && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1));
  });
  if (spotHit) errs.push('TEAM 사무실: 표지가 서로 겹침');
  if (hidden.test(await page.locator('.to-scene').innerText())) errs.push('TEAM 사무실: 숨김 값');
  await tap44('TEAM 사무실');
  if (await page.locator('[data-office="note"]').count()) {
    await press('[data-office="note"]');
    await rec(await page.locator('.dk-todo .nb-task').count() ? 'TEAM 사무실 → 수첩 업무' : 'TEAM 사무실 → 수첩 업무(안 열림)');
    await page.locator('.dk-x').click();
  } else {
    await press('[data-office="week"]');
    await seen('[data-home-detail] .wg', 'TEAM 사무실 → 주간표');
    await page.locator('[data-home-detail] button').first().click();
    await page.waitForTimeout(60);
    if (!(await page.locator('.to-spot').count())) errs.push('TEAM 사무실 → 주간표 → 뒤로: 사무실이 아님');
  }
  // 매니저 별자리(DEC-246): 하늘 → 길 → 사원증. 전체 화면이라 끝나면 뒤로 두 번
  await office('desk');
  await rec(await page.locator('.sk-cons').count() === 5 ? 'TEAM 매니저의 하늘(별자리 5)' : 'TEAM 매니저의 하늘(별자리 수 안 맞음)');
  await tap44('TEAM 매니저의 하늘');
  await press('[data-sky="care"]');
  await rec(await page.locator('.sk-node').count() === 9 ? 'TEAM 별자리 길(별 9)' : 'TEAM 별자리 길(별 수 안 맞음)');
  if (hidden.test(await page.locator('[data-manager]').innerText())) errs.push('TEAM 별자리: 숨김 값');
  await tap44('TEAM 별자리 길');
  await press('[data-manager="road"] .sk-back');
  await press('[data-office="career"]');
  await seen('[data-manager="card"] .sk-badge', 'TEAM 사원증 · 커리어');
  await tap44('TEAM 사원증');
  await press('[data-manager="card"] .sk-back');
  await press('[data-manager="sky"] .sk-back');
  await office('growth');
  await rec(await page.locator('.to-towers li').count() === 5 ? 'TEAM 회사 성장(건물 5)' : 'TEAM 회사 성장(건물 수 안 맞음)');
  if (hidden.test(await page.locator('.to-growth').innerText())) errs.push('TEAM 회사 성장: 숨김 값');
  await tap44('TEAM 회사 성장');
  await press('.to-growth [data-office="money"]');
  await seen('.tr-money [data-shop]', 'TEAM 회사 성장 → 회사 통장');
  await closeRes(page);
  await office('facility');
  await rec(await page.locator('.to-card').count() === 2 ? 'TEAM 시설(카드 2)' : 'TEAM 시설(카드 수 안 맞음)');
  await tap44('TEAM 시설');
  await office('money');
  await seen('.tr-money [data-shop]', 'TEAM 회사 통장');
  await press('[data-money-books-open]');
  await seen('[data-money-books] [data-books-house]', 'TEAM 회사 장부');
  await press('.mn-close');
  await press('[data-money-flow]');
  await seen('[data-tr=flow]', 'TEAM 돈의 흐름');
  await press('[data-view=month]');
  await seen('[data-month-prev]', 'TEAM 돈의 흐름 월별');
  await closeRes(page);
  await office('dorm');
  await rec('TEAM 숙소');
  // DEC-139 출석 체크 · 상점(사무실 → 입구 두 줄): 한 번씩 열어 크기 · 눌림 칸 44px 검사
  const shopTap = async (name) => {
    const small = await page.evaluate(() => [...document.querySelectorAll('.sh-page button, .me-entry, .office-store .daily-entry button')]
      .filter((e) => e.offsetParent !== null && !e.disabled).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => `${e.className.split(' ')[0]} ${Math.round(e.getBoundingClientRect().height)}px`));
    if (small.length) errs.push(`${name}: 터치 칸 44px 미만 — ${small[0]}`);
  };
  // DEC-148 AI 자유 대화: 멤버 방(T로 시작) 중 답할 것이 없어 입력줄(.chat-ai)이 뜬 방을 연다. 답할 선택지가 있으면 먼저 답하고(입력 중 연출을 기다림) 다음 방으로.
  const openIdleRoom = async () => {
    await closeUrgent(); await closeLife();
    await page.locator('.mtabs button', { hasText: 'LINK' }).click();
    await page.waitForTimeout(60);
    await chatBack(page);
    const n = await page.locator('.chat-room[data-room^="T"]').count();
    for (let i = 0; i < n; i++) {
      await page.locator('.chat-room[data-room^="T"]').nth(i).click();
      await page.waitForTimeout(120);
      for (let k = 0; k < 4 && !(await page.locator('.chat-ai-row').count()); k++) {
        const o = page.locator('.chat-opts:not(.chat-first) .chat-opt:not([disabled])');
        if (!(await o.count())) break;
        await closeUrgent(); await closeLife();
        await o.first().click({ timeout: 4000 }).catch(() => {});
        await chatIdle(page);
      }
      if (await page.locator('.chat-ai-row').count()) { await closeUrgent(); await closeLife(); return true; } // 방금 답한 사건의 결과 카드가 떠 있으면 닫음(안 닫으면 아래 눌림이 가려져 시간 초과)
      await page.locator('.chat-back').click().catch(() => {});
    }
    return false;
  };
  // 처음(나이 안 밝힘): 입력줄 대신 나이 확인 자리 → 방 안에서 나이 확인(17세) → 잠금 글
  if (await openIdleRoom()) {
    await rec(await page.locator('.chat-ai-fake').count() === 1 ? 'AI 대화(나이 확인 자리)' : 'AI 대화(나이 확인 자리 안 맞음)');
    await shopTap('AI 대화 나이 자리');
    await page.locator('.chat-ai-fake').click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.sh-age-input').count() ? 'AI 대화(방 안 나이 확인)' : 'AI 대화(방 안 나이 확인 안 열림)');
    await page.locator('.sh-age-input').fill('17');
    await page.locator('.sh-age-go').click();
    await page.locator('.sh-back').click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.chat-ai-input:disabled').count() && !(await page.locator('.chat-ai-fake').count()) ? 'AI 대화(17세 잠금)' : 'AI 대화(17세 잠금 안 맞음)');
    await page.locator('.chat-back').click();
  } else errs.push('AI 대화: 입력줄이 뜬 멤버 방이 없음(나이 자리)');
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click();
  await page.waitForTimeout(60);
  await shopTap('나 현황 입구');
  // UX 인계 02-shell: STORE는 하단 여섯째 탭(.pane-store), 출석은 STORE 안 「출석」 줄에서. 윗줄 스토어 입구는 없음
  await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  await homeBack(page);
  if (await page.locator('[data-home-shop]').count()) errs.push('윗줄 스토어 입구가 남음(하단 STORE와 중복)');
  if (await page.locator('.mtabs button').count() !== 6) errs.push('하단 탭이 6개가 아님');
  await page.locator('.mtabs button', { hasText: 'STORE' }).click();
  await page.waitForTimeout(60);
  await page.locator('.office-store .daily-entry button').click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.sh-day').count() === 7 ? '출석 체크(도장 일곱 칸)' : '출석 체크(도장 칸 수 안 맞음)');
  if (await page.locator('.sh-att .sh-dm .bub .txt').count() !== 1) errs.push('출석 체크: 오늘의 멤버 말풍선이 안 보임(DEC-152 ⑥)');
  await shopTap('출석 체크');
  if (await page.locator('.sh-go:not([disabled])').count()) {
    await page.locator('.sh-go').click();
    await page.waitForTimeout(60);
    // DEC-145 광고 자리(패스 없음): 안내 → 광고 보기(시험에선 기다림 0) → 출석 받기
    await rec(await page.locator('.sh-ad').count() ? '출석 체크(광고 자리)' : '출석 체크(광고 자리 안 뜸)');
    await shopTap('출석 광고 자리');
    await page.locator('.sh-ad .sh-ad-btn.primary').click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.sh-ad .sh-ad-btn.primary').count() ? '출석 체크(광고 뒤 · 받기)' : '출석 체크(광고 뒤 받기 버튼 안 보임)');
    await shopTap('출석 광고 뒤');
    await page.locator('.sh-ad .sh-ad-btn.primary').click();
    await page.waitForTimeout(60);
  }
  await rec(await page.locator('.sh-day.on').count() >= 1 && await page.locator('.sh-got').count() ? '출석 체크(출석 뒤 · 활력 영수증)' : '출석 체크(출석 뒤 표시 안 맞음)');
  if (await page.locator('.sh-att .sh-dm').count() !== 1) errs.push('출석 체크: 받은 뒤 멤버 한마디가 안 보임(DEC-152 ⑥)');
  if(await page.locator(".op-ok").count()){await page.locator(".op-ok").click();await page.locator(".op-ok").waitFor({state:"detached"});}
  await shopTap('출석 체크 뒤');
  await page.locator('.sh-back').click(); // 「SHOP으로」
  await page.waitForTimeout(60);
  // DEC-187: 출석은 대화권을 주지 않음 → AI 대화 시험용 대화권은 상점 시험 지급(?dev)으로 먼저 넣음
  await page.locator('.store-grid nav button', { hasText: 'LINK 대화권' }).click();
  await page.locator('.ticket-shop .pack').first().click();
  await page.locator('.product-confirm .collect').click();
  await page.locator('.store-grid nav button', { hasText: '매니저 패스' }).click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.sh-sec').count() === 4 && await page.locator('.sh-pass').count() === 1 ? '상점(매니저 패스 · 대화권 · 해금)' : '상점(묶음 수 안 맞음)');
  await shopTap('상점');
  await page.locator('.sh-buy').first().click();
  await page.locator('.sh-sec').last().scrollIntoViewIfNeeded();
  await rec(await page.locator('.sh-pend').count() ? '상점(아래로 · 결제 준비 중)' : '상점(결제 준비 중 안 보임)');
  await shopTap('상점 아래');
  await page.keyboard.press('Escape'); // 상품 확인창만 닫힘(STORE는 그대로)
  await page.waitForTimeout(60);
  if (await page.locator('.product-confirm[open]').count()) errs.push('상품 확인창: Esc로 안 닫힘');
  if (!(await page.locator('.pane-store').isVisible())) errs.push('상품 확인창을 닫았더니 STORE까지 닫힘');
  await page.locator('.sh-back').click(); // 닫기
  await page.waitForTimeout(60);
  if (await page.locator('.pane-store').isVisible()) errs.push('SHOP: 닫기를 눌러도 판이 남음');
  // DEC-146 나이 확인(TEAM → 설정 「저장과 구매」): 안 밝힘 → 17세(불가) → 18세(가능)
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click();
  await teamSettings();
  await page.locator('.st-tabs button',{hasText:'저장과 구매'}).click();
  await page.locator('.me-entry').first().click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.sh-age-input').count() ? '나이 확인' : '나이 확인(입력 칸 없음)');
  await shopTap('나이 확인');
  await page.locator('.sh-age-input').fill('18');
  await page.locator('.sh-age-go').click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.sh-age-state').count() ? '나이 확인(18세 뒤)' : '나이 확인(상태 줄 없음)');
  await shopTap('나이 확인 뒤');
  await page.locator('.sh-back').click();
  await page.waitForTimeout(40);
  // DEC-148 ③ 윗줄: 대화권 칩 → 상점 · 재화 칩 창의 「상점 가기」 · 눌림 칸 44px
  await page.locator('.mtabs button', { hasText: 'POST' }).click(); // POST에서도 하단 STORE 탭은 유지(윗줄은 DEC-200에서 없앰).
  await page.locator('.mtabs button', { hasText: 'STORE' }).click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.sh-sec').count() === 4 ? '하단 STORE → 상점' : '하단 STORE → 상점(안 열림)');
  await page.locator('.sh-back').click();
  await page.locator('.mtabs button', { hasText: 'HOME' }).click(); // POST는 LINK처럼 윗줄이 없음(DEC-200)
  if (!(await page.locator('[data-arc=home]').count())) { // 회사 일정 HOME(DEC-228)은 윗줄이 없어(D-day · 메뉴만) 건너뜀
    await page.locator('.sb-vg:visible').first().click();
    await page.locator('.vg-card .ghost').first().click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.sh-sec').count() === 4 ? '윗줄 재화 칩 창 → 상점' : '윗줄 재화 칩 창 → 상점(안 열림)');
    await page.locator('.sh-back').click();
  }
  const sbSmall = await page.evaluate(() => [...document.querySelectorAll('.sbar button')].filter((e) => e.getClientRects().length).filter((e) => e.getBoundingClientRect().height < 43.5 || e.getBoundingClientRect().width < 43.5).length);
  if (sbSmall) errs.push(`윗줄: 눌림 칸 44px 미만 ${sbSmall}개`);
  // 홈 A 재화 시트 안의 대화권 칩도 상점으로 가야 함(시트 → 상점 → 원래 탭)
  await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  await homeBack(page);
  if (await page.locator('[data-home-res]:visible,[data-sun-money]:visible').first().count()) {
    await openRes(page);
    await page.locator('.tr-money .sb-ct').click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.sh-sec').count() === 4 ? '홈 A 재화 시트 대화권 칩 → 상점' : '홈 A 재화 시트 대화권 칩 → 상점(안 열림)');
    await page.locator('.sh-back').click();
    if (await page.locator('dialog:visible [data-res-sheet]').count()) errs.push('상점 복귀 뒤 재화 시트가 남음');
    await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  }
  // 첫 접속 출석 창은 없앰(사용자 확정 2026-12-16): 예전 ?attendpop 주소로 열어도 창이 뜨지 않아야 함
  await page.goto(URL_ + '?dev&edition=free&layoutProbe&attendpop&today=2026-12-30');
  await page.waitForTimeout(300);
  await rec(await page.locator('.modal .sh-cal').count() === 0 ? '앱 열 때 출석 창 없음' : '앱 열 때 출석 창(없어야 함)');
  if (await page.locator('.modal .sh-cal').count()) errs.push('출석 창이 첫 접속에 자동으로 뜸');
  await page.goto(URL_ + '?dev&edition=free&layoutProbe&seed=12345');
  await page.waitForTimeout(100);
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click();
  await page.waitForTimeout(60);
  await office('dorm');
  await rec('나 회사');
  // DEC-129 ④ 숙소 · 팬 이벤트(나 → 회사): 개발자 도구로 데뷔 · 돈을 채운 뒤 품의 → 결과 줄, 팬 이벤트(소규모 바로 · 팬미팅 품의)
  await dev(page, '숙소 · 팬 이벤트 시험');
  await page.waitForTimeout(80);
  await rec(await page.locator('.dm-sec').count() === 2 ? '나 회사 숙소 · 팬 이벤트' : '나 회사 숙소 · 팬 이벤트(칸 수 안 맞음)');
  await page.locator('.dm-next .dm-go').click();
  await page.waitForTimeout(80);
  await rec(await page.locator('.dm-sec .dm-say').count() ? '나 회사 숙소 품의 결과(대표 말)' : '나 회사 숙소 품의 결과(말 안 나옴)');
  await page.locator('.dm-fans li .dm-go:not([disabled])').first().click();
  await page.waitForTimeout(80);
  await rec('나 회사 팬 이벤트 결과');
  const dmSmall = await page.evaluate(() => [...document.querySelectorAll('.dm-go')].filter((e) => e.offsetParent !== null && e.getBoundingClientRect().height < 43.5).length);
  if (dmSmall) errs.push(`숙소 · 팬 이벤트: 눌림 칸 44px 미만 ${dmSmall}개`);
  await teamSettings();
  await rec('나 설정');
  await tap44('나 설정');
  // P0-3 결과 후속 톡(팬 소통 방송 대실패 → 멤버 톡 · 답 고르기)
  await dev(page, '후속 톡 시험');
  await openLink(page);
  await page.waitForTimeout(80);
  const fuRoom = page.locator('.chat-room').first(); // 후속 톡이 막 들어온 방(가장 최근 멤버 방)
  if (await fuRoom.count()) await fuRoom.click();
  await page.waitForTimeout(80);
  await rec(await page.locator('.chat-opts .chat-opt').count() ? '후속 톡' : '후속 톡(안 열림)');
  await chatBack(page);
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click();
  await teamSettings();
  await page.waitForTimeout(80);
  // 오늘(와이어프레임 v2, DEC-108): ① 홈(장면 · 두 타일 · 하루 시작) → 멤버 상세 → ② 카드 목록 · 직접 일정 잡기 → 칸 채우기 → 진행 중 · 밤 결과(③)
  await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  await closeUrgent(); await closeLife();
  await page.waitForTimeout(60);
  // 주 버튼이 한 화면 안에 보이고 56px인지(아래 고정)
  const mainBtn = async (name) => {
    const arc = await page.locator('[data-arc=home] [data-arc-start]').count(); // 회사 일정 HOME(DEC-228)은 시안의 시작 버튼(48px)
    const b = page.locator(arc ? '[data-arc=home] [data-arc-start]' : '.mainbtn').first();
    if (!(await b.count())) { errs.push(`${name}: 주 버튼이 없음`); return; }
    const bb = await b.boundingBox();
    if (!bb || bb.y < 0 || bb.y + bb.height > h + 1 || bb.x < 0 || bb.x + bb.width > w + 1) errs.push(`${name}: 주 버튼이 화면 밖`);
    else if (bb.height + 0.5 < (arc ? 40 : 56)) errs.push(`${name}: 주 버튼 높이 ${Math.round(bb.height)}px(<56)`);
  };
  if (await page.locator('.wf-home').count()) {
    await rec('오늘 홈(두 타일)');
    await mainBtn('오늘 홈');
  } else await rec('오늘 홈(안 보임)');
  // ② 카드 목록: 빈 칸 타일 → 카드(은박 고름) → 주 버튼 · 직접 일정 잡기(DEC-101) · 대상 고르기
  if (await page.locator('[data-arc=home] [data-more]').count() || await page.locator('.tile:not(.locked)').count()) {
    if (await page.locator('[data-arc=home] [data-more]').count()) await page.locator('[data-arc=home] [data-more]').click(); // 「더 보기」 = 카드 고르기 전체
    else await page.locator('.tile:not(.locked)').last().click();
    await page.waitForTimeout(60);
    const nCard = await page.locator('.wcard').count();
    await rec(nCard ? '오늘 카드 목록(②)' : '오늘 카드 목록(오늘 들어온 카드 없음)');
    await mainBtn('오늘 카드 목록');
    if (nCard > 1) { await page.locator('.wcard').nth(1).click(); await page.waitForTimeout(40); await rec('오늘 카드 목록 · 두 번째 고름(펼침)'); }
    const progRow = page.locator('.choices .choice.k-program', { hasText: '직접 일정 잡기' });
    if (await progRow.count()) {
      await progRow.first().click();
      await page.waitForTimeout(60);
      const nProg = await page.locator('.choices .choice.k-program').count();
      await rec(nProg >= 3 && nProg <= 9 ? '직접 일정 잡기 목록' : `직접 일정 잡기 목록(프로그램 ${nProg}개 — 3~9개가 아님)`); // 5개 + DEC-129 레슨 · 케어 4줄(기능이 열린 뒤)
      if (nProg > 1) {
        await page.locator('.choices .choice.k-program').nth(1).click(); // 대상이 있는 프로그램이면 멤버 고르기
        await page.waitForTimeout(60);
        await rec('직접 일정 잡기 · 다음 단계');
      }
      for (let i = 0; i < 2 && (await page.locator('.choices .choice.k-back').count()); i++) { await page.locator('.choices .choice.k-back').first().click(); await page.waitForTimeout(40); }
      // DEC-129 돈으로 사는 일: (카드 목록으로 돌아온 뒤) 직접 일정 잡기 → 레슨 줄(돈 · 설명) → 대상 고르기 → 레슨 방식(축) 고르기
      if (await progRow.count()) {
        await progRow.first().click();
        await page.waitForTimeout(60);
        const lessonRow = page.locator('.choices .choice.k-program', { hasText: '외부 레슨' });
        if (await lessonRow.count()) {
          await rec('직접 일정 잡기 · 레슨 · 케어 줄');
          await lessonRow.first().click();
          await page.waitForTimeout(60);
          await rec('외부 레슨 · 대상 고르기');
          await page.locator('.choices .choice:not([disabled])').first().click();
          await page.waitForTimeout(60);
          if (await page.locator('.choices .choice').count() > 2) await rec('외부 레슨 · 방식(축) 고르기');
          await page.locator('.choices .choice:not([disabled])').first().click(); // 방식 하나 → 칸이 채워짐
          await page.waitForTimeout(60);
          if (await page.locator('.wf-home').count()) await rec('오늘 홈(레슨 칸 채움 · 잔고 줄 미리 보기)');
        } else for (let i = 0; i < 2 && (await page.locator('.choices .choice.k-back').count()); i++) { await page.locator('.choices .choice.k-back').first().click(); await page.waitForTimeout(40); }
      }
    } else await rec('직접 일정 잡기(고정 일정이 칸을 잠금 · 안 보임)');
    if (await page.locator('.pickback').count()) { await page.locator('.pickback').first().click(); await page.waitForTimeout(40); }
  } else await rec('오늘 칸(고정 일정이 두 칸을 잠금)');
  // 빈 칸을 모두 채움: 카드가 있으면 고르고 주 버튼, 없으면 직접 일정 잡기 · 방식 고르기는 첫 번째
  for (let k = 0; k < 3 && (await page.locator('.tile.empty').count()); k++) {
    if (await page.locator('[data-arc=home] .arc-card').count()) { await page.locator('[data-arc=home] .arc-card').first().click(); await page.waitForTimeout(300); continue; }
    await page.locator('.tile.empty').first().click();
    await page.waitForTimeout(60);
    if (await page.locator('[data-arc=home]').count()) await page.locator('[data-arc=home] [data-more]').click();
    if (await page.locator('.wcard').count()) { await page.locator('.mainbtn:not([disabled])').first().click(); }
    else await page.locator('.choices .choice.k-program').first().click();
    await page.waitForTimeout(60);
    for (let i = 0; i < 8 && !(await page.locator('.wf-home').count()) && (await page.locator('.choices .choice:not([disabled])').count()); i++) {
      await page.locator('.choices .choice:not([disabled])').first().click();
      await page.waitForTimeout(60);
    }
  }
  if (await page.locator('.wf-home').count() && (await page.locator('.tile.filled').count()) > 1) await rec('오늘 홈(두 칸 채움 · 미리 보기)');
  if (await page.locator('.mainbtn.go, [data-arc=home] [data-arc-start]').count()) {
    await page.locator('.mainbtn.go, [data-arc=home] [data-arc-start]').first().click();
    await page.waitForTimeout(80);
    for (let i = 0; i < 2 && (await page.locator('[data-arc=depart]').count()); i++) { await rec('출발 · 방식 고르기'); await page.waitForTimeout(450); await page.locator('.arc-way:not([disabled])').first().click(); await page.waitForTimeout(80); }
    await rec(await page.locator('.df-running, [data-arc=run]').count() ? '오늘 진행 중' : '오늘 진행 중(안 보임)');
    for (let i = 0; i < 4 && (await page.locator('.df-running, [data-arc=run]').count()); i++) {
      await closeUrgent();
      if (await page.locator('.df-running, [data-arc=run]').count()) await dev(page, '즉시 진행');
    }
    await closeUrgent(); await closeLife();
    await rec(await page.locator('.df-day').count() ? '오늘 밤 하루 화면' : '오늘 밤 하루 화면(안 보임)');
    if (await page.locator('.df-day').count()) await inView('오늘 밤 하루 화면', '.df-go, .df-foot .arc-go');
    // 같은 줄이 기력이 막힌 창에도 뜸: 개발용 ?vigorblock으로 늘 막힘 → 하루 마치기 → 막힘 창(저장은 그대로 이어짐)
    await page.goto(URL_ + '?dev&edition=free&layoutProbe&seed=12345&vigorblock');
    await page.waitForTimeout(250);
    for (let i = 0; i < 8; i++) { // 다시 열자 걸려 온 전화는 안 받고(전화가 늦게 울릴 수 있어 잠깐 기다림)
      if (await page.locator('[data-phone=decline]').count()) { await page.locator('[data-phone=decline]').first().click(); await page.waitForTimeout(120); continue; }
      if (await page.locator('.call-modal').count()) { await finishCall(page); await page.waitForTimeout(120); continue; } // 받은 채로 저장된 통화는 답 하나로 끝냄
      if (i >= 3) break;
      await page.waitForTimeout(200);
    }
    await closeUrgent(); await closeLife(); // 사건 · 생활 창이 있으면 정리
    // 전화창(.call-modal, 예: 「남도하 전화」)이 아래 버튼을 덮으면 누르기가 시간 초과 — 안 받기(울리는 중) · 통화 끝내기(통화 중) 뒤에 누름(검사 스크립트만 고침)
    for (let i = 0; i < 4 && (await page.locator('.call-modal').count()); i++) {
      const decline = page.locator('[data-phone=decline]');
      if (await decline.count()) await decline.first().click(); else await finishCall(page);
      await page.waitForTimeout(150);
    }
    if (await page.locator('.df-go, .df-foot .arc-go').count()) {
      await page.locator('.df-go, .df-foot .arc-go').click();
      await page.waitForTimeout(100);
      if (await page.locator('.end-day .end-go:not([disabled])').count()) await page.locator('.end-day .end-go').click();
      await page.waitForTimeout(100);
      await rec(await page.locator('.vg-card .pv-line').count() === 1 ? '기력 막힘 창(내일 예고)' : '기력 막힘 창(내일 예고 안 보임)');
      if (!(await page.locator('.vg-card .pv-line').count())) errs.push('기력 막힘 창: 내일 예고 한 줄이 안 보임(DEC-152 ②)');
      await page.locator('.vg-card .ghost').last().click();
      await page.waitForTimeout(60);
    } else errs.push('기력 막힘 창: 밤 화면으로 다시 열리지 않음');
    await page.goto(URL_ + '?dev&edition=free&layoutProbe&seed=12345');
    await page.waitForTimeout(200);
    await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife();
  } else await rec('오늘 하루 시작(안 보임)');
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click(); // 아래 저장 칸 검사는 나 탭에서
  await page.waitForTimeout(60);
  await teamSettings(); // 위에서 다시 열었으면(DEC-152 막힘 창 확인) 안쪽 탭이 처음으로 돌아가 있음
  // 나 탭 저장 칸: 글로 불러오기 열고 틀린 글 → 오류 글
  await page.locator('.st-tabs button',{hasText:'저장과 구매'}).click();
  await page.locator('.st-saves').click(); // DEC-223: 저장은 저장 화면 하나로
  await rec('저장 화면');
  await page.locator('.dk-file').click();
  await page.locator('.sv-paste summary').click();
  await page.locator('.sv-paste textarea').fill('{"game":"DEBUT"');
  await page.locator('.sv-paste button').click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.savebox .err').count() ? '나 저장 칸(불러오기 오류)' : '나 저장 칸(오류 안 보임)');
  await page.locator('.dk-files-x').click();
  await page.locator('dialog.dk-save .dk-x').click();
  // 명단 프로필 카드 · 선물 고르기(DEC-092)
  await openTeam(page);
  await press('.t1-card.on');
  await press('.t1-name');
  await rec(await page.locator('.nb-detail .pf-facts').count() ? '프로필(수첩 멤버 쪽)' : '프로필(안 열림)');
  if (await page.locator('.pf-acts button.primary:not([disabled])').count()) {
    await page.locator('.pf-acts button.primary').click();
    await rec(await page.locator('.pf-tags').count() ? '선물 고르기' : '선물 고르기(안 열림)');
    await page.locator('.pf-tag:not([disabled])').first().click();
    await page.locator('dialog.dk-gift .ax-btn.on').click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.pf-res').count() ? '선물 반응' : '선물 반응(안 보임)');
    await page.locator('dialog.dk-gift .ax-btn').click(); // 계속하기
  } else await rec('선물 고르기(잠김)');
  if (await page.locator('.nb-detail .nb-back').count()) await page.locator('.nb-detail .nb-back').click();
  // 데뷔 단톡 그룹명 투표(DEC-091)
  await dev(page, '그룹명 투표 시험');
  await rec(await page.locator('.nm-card').count() ? '그룹명 투표' : '그룹명 투표(안 열림)');
  if (await page.locator('.nm-cand').count()) await page.locator('.nm-cand').first().click();
  await page.waitForTimeout(60);
  // 데뷔곡 제작(song.ts, 셋째 달): 데모 회의(대화 · 후보) → 편곡 확인(대화 · 원안/수정) → 기존 역할 회의 → 곡 파트(첫 소절 · 엔딩 · 화음) → 녹음 · 테이크(대화 · 그대로/한 번 더) → 정리(리허설 안내) → 첫 결산(관찰 · 가져갈 것 하나) → 콘셉트 회의 추천 표시
  await dev(page, '데뷔곡 제작 시험');
  // DEC-218: 대화 → 사선 화면, 노래 줄
  const talkThrough = async (step) => { for (let i = 0; i < 12 && !(await page.locator(`[data-step="${step}"]`).count()); i++) { await page.locator('.song-vn .vn-next').first().click(); await page.waitForTimeout(80); } };
  const fillLineup = async () => {
    const slots = await page.locator('.ln-slot:not(.fixed)').evaluateAll((l) => l.map((x) => x.dataset.slot));
    for (const [i, k] of slots.entries()) {
      await page.locator(`.ln-slot[data-slot="${k}"]`).click();
      const n = await page.locator('.ln-face').count();
      await page.locator('.ln-face').nth((k === 'ending' ? 1 : i) % n).click();
    }
    await page.locator('[data-chip="leader"]').click();
    await page.locator('.ln-slot[data-slot="vocal"]').click();
    await page.locator('[data-chip="center"]').click();
  };
  await rec(await page.locator('[data-step="demo-talk"]').count() ? '데뷔곡 데모 회의(대화)' : '데뷔곡 데모(안 열림)');
  if (await page.locator('[data-step="demo-talk"]').count()) {
    await talkThrough('demo');
    await rec('데뷔곡 데모 회의(후보)');
    await page.locator('.split-side[data-side="glass"]').click({ position: { x: 20, y: 120 } });
    await page.waitForTimeout(450);
    await rec('데뷔곡 데모 회의(고름)');
    await page.locator('.song-ok').click();
    if (await page.locator('[data-ask]').count()) await page.locator('[data-confirm]').click();
    await page.waitForTimeout(80);
    await rec(await page.locator('[data-step="arrange-talk"]').count() ? '데뷔곡 편곡 확인(대화)' : '데뷔곡 편곡(안 열림)');
    await talkThrough('arrange');
    await rec('데뷔곡 편곡 확인(원안 · 수정)');
    { // 칸이 비스듬해서 왼쪽 위는 옆 칸임: 가운데보다 오른쪽을 누름(큰 화면에서도)
      const side = page.locator('.split-side').nth(1), box = await side.boundingBox();
      await side.click({ position: { x: box.width * 0.6, y: box.height * 0.4 } });
    }
    await page.waitForTimeout(450);
    await rec('데뷔곡 편곡 확인(수정 고름)');
    await page.locator('.song-ok').click();
    if (await page.locator('[data-ask]').count()) await page.locator('[data-confirm]').click();
    await page.waitForTimeout(80);
    if (await page.locator('.meet-role').count()) { // 이어서 역할 회의(노래 줄에 첫 소절 · 엔딩 · 화음까지)
      await rec('데뷔곡 → 역할 회의');
      if (!(await page.locator('.ln-slot[data-slot="extra"]').count())) errs.push('수정안(화음)인데 화음 자리가 없음');
      await fillLineup();
      await rec('데뷔곡 → 역할 회의(채움)');
      await page.locator('.ln-ok').click();
      await page.waitForTimeout(80);
    } else errs.push('편곡 뒤 역할 회의가 안 열림');
    if (await page.locator('.meet-song-parts').count()) { await rec('데뷔곡 곡 파트'); await page.locator('.ln-ok').click(); await page.waitForTimeout(80); }
    if (await page.locator('[data-step="take-talk"]').count()) {
      await rec('데뷔곡 녹음 · 테이크(대화)');
      await talkThrough('take');
    }
    if (await page.locator('[data-step="take"]').count()) {
      if (await page.locator('[data-step="take"] .song-opt').count() === 2) {
        await rec('데뷔곡 녹음 · 테이크(그대로 · 한 번 더)');
        await page.locator('[data-step="take"] .song-opt').first().click();
        await page.waitForTimeout(80);
      } else errs.push('녹음 장면에 선택지 둘이 안 보임');
      await rec(await page.locator('.song-card[data-step="summary"]').count() ? '데뷔곡 제작 정리' : '데뷔곡 정리(안 열림)');
      await page.locator('.song-card .tm-ok').click();
      await page.waitForTimeout(80);
    }
    await dev(page, '데뷔곡 첫 결산 시험');
    await rec(await page.locator('.song-card[data-step="review"]').count() ? '데뷔곡 첫 결산' : '데뷔곡 첫 결산(안 열림)');
    if (await page.locator('.song-card[data-step="review"]').count()) {
      await page.locator('.song-card .song-opt').first().click();
      await rec('데뷔곡 첫 결산(고름)');
      await page.locator('.song-card .tm-ok').click();
      await page.waitForTimeout(80);
    }
  }
  // 데뷔 역할 회의 · 콘셉트 회의(DEC-095): 리더 · 센터 · 파트 → 이번 곡 센터(파트 다시 나누기) → 단톡 · 카드 → 타이틀곡 → 결과
  await dev(page, '역할 회의 시험');
  await rec(await page.locator('.meet-role').count() ? '역할 회의' : '역할 회의(안 열림)');
  if (await page.locator('.meet-role').count()) {
    await fillLineup();
    await page.locator('[data-backing]').count() && await page.locator('[data-backing]').click();
    await rec('역할 회의(고름 · 받쳐 주는 멤버)');
    await page.locator('.ln-ok').click();
    await page.waitForTimeout(60);
  }
  await dev(page, '예보: 잔고 줄이기(크게 잠금)'); // DEC-131: 제작 예산 단계에서 크게가 잠기는 화면
  await dev(page, '콘셉트 회의 시험');
  await rec(await page.locator('.meet-concept-center').count() ? '콘셉트 회의(센터)' : '콘셉트 회의(안 열림)');
  if (await page.locator('.meet-concept-center').count()) {
    await page.locator('.ln-face').last().click();
    await page.locator('[data-chip="center"]').click();
    await page.locator('[data-chip="redo"]').click();
    await rec('콘셉트 회의(파트 다시 나누기)');
    await page.locator('.ln-ok').click();
    await page.waitForTimeout(80);
    await rec(await page.locator('[data-step="concept"]').count() ? '콘셉트 회의(카드)' : '콘셉트 회의(카드 안 보임)');
    await page.locator('.cc-thumb').nth(1).click();
    await rec('콘셉트 회의(다른 카드)');
    await page.locator('[data-menu]').click();
    await page.locator('[data-records]').click();
    await rec('콘셉트 회의(기록)');
    await page.locator('[data-sheet] [data-close]').click();
    await page.locator('[data-menu]').click();
    await page.locator('[data-edit]').click();
    await rec('콘셉트 회의(수정)');
    await page.locator('[data-cancel]').click();
    await page.locator('[data-go]').click();
    await page.waitForTimeout(80);
    if (await page.locator('[data-step="conflict"]').count()) {
      await rec('콘셉트 회의(뜻이 갈림)');
      await page.locator('[data-how="ceo"]').click();
      await page.waitForTimeout(80);
      await rec('콘셉트 회의(대표 답)');
      await page.locator('[data-next]').click();
      await page.waitForTimeout(60);
    }
    // DEC-129 ② 제작 예산(콘셉트 뒤) + DEC-131 크게 잠금
    if (!(await page.locator('[data-step="budget"]').count())) errs.push('제작 예산 단계가 안 보임');
    else {
      const big = page.locator('.bd-card[data-level="big"]');
      const isLocked = await big.isDisabled();
      await rec(isLocked ? '콘셉트 회의(제작 예산 · 크게 잠김)' : '제작 예산(고르기)');
      if (isLocked && !(await big.locator('[data-lock]').count())) errs.push('콘셉트 회의: 잠긴 크게에 이유 한 줄이 없음');
      if ((await page.locator('.bd-card').count()) !== 3) errs.push('제작 예산: 단계 버튼이 셋이 아님');
      await page.locator(`.bd-card[data-level="${isLocked ? 'normal' : 'big'}"]`).click();
      await rec(isLocked ? '제작 예산(보통 고름 · 결재 필요)' : '제작 예산(크게 고름 · 결재 필요)');
      await page.locator('[data-step="budget"] [data-go]').click();
      await page.waitForTimeout(400);
      if (await page.locator('[data-step="stamp"]').count()) { await rec('제작 예산(도장)'); await page.locator('[data-next]').click(); await page.waitForTimeout(60); }
      if (await page.locator('[data-step="budget"]').count()) {
        await rec('제작 예산(보류)');
        await page.locator('.bd-card[data-level="basic"]').click();
        await page.locator('[data-step="budget"] [data-go]').click();
        await page.waitForTimeout(60);
      }
    }
    await rec(await page.locator('[data-step="title"]').count() ? '타이틀곡 고르기' : '타이틀곡(안 보임)');
    if (await page.locator('[data-title]').count()) await page.locator('[data-title]').click();
    await page.waitForTimeout(60);
    await rec(await page.locator('[data-step="done"]').count() ? '콘셉트 회의(결과)' : '콘셉트 회의(결과 안 보임)');
    if (await page.locator('[data-parts]').count()) {
      await page.locator('[data-parts]').click();
      await rec('콘셉트 회의(곡별 파트)');
      await page.locator('[data-sheet] [data-close]').click();
    }
    if (await page.locator('[data-close-meeting]').count()) await page.locator('[data-close-meeting]').click();
    await page.waitForTimeout(60);
  }
  await dev(page, '예보: 막대 채우기'); // 잔고 되돌림(뒤 화면에 영향 없게)
  // 나 탭 플레이 기록 칸: 줄이 쌓였는지 · 「기록 지우기」 확인 창(지우지는 않음) · 끔/켬
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click();
  await teamSettings();
  await page.waitForTimeout(60);
  await page.locator('.st-tabs button',{hasText:'저장과 구매'}).click();
  await page.locator('.diagnostics > summary').click();
  const logBox = page.locator('.logbox');
  if (!(await logBox.count())) errs.push('플레이 기록 칸 없음');
  else {
    await logBox.locator('button', { hasText: '기록 지우기' }).click();
    await page.waitForTimeout(60);
    await rec(await logBox.locator('.sv-confirm').count() ? '나 플레이 기록(지우기 확인)' : '나 플레이 기록(확인 안 열림)');
    await logBox.locator('.sv-confirm button', { hasText: '그만두기' }).click();
    await logBox.locator('.theme-seg button', { hasText: '끔' }).click();
    await logBox.locator('.theme-seg button', { hasText: '켬' }).click();
  }
  // 회사 제안 장면 셋
  for (const [k, pick] of [['승급', '.co-choice.go'], ['구조조정', '.co-choice'], ['투자', '.co-choice >> nth=-1']]) {
    await dev(page, `회사 제안: ${k}`);
    await rec(await page.locator('.modal .co-scene').count() ? `회사 제안(${k})` : `회사 제안(${k}, 안 열림)`);
    if (await page.locator('.modal .co-scene').count()) await page.locator(`.modal ${pick}`).first().click();
    await page.waitForTimeout(60);
  }
  // POST(메일) 탭: 메일함(필터 셋) → 제안 상세 → 일정 조정(겹칠 때) → 확정서(확인 · 도장). 하루를 넘겨 가며 제안이 있는 아침을 찾음
  await page.locator('.mtabs button', { hasText: 'POST' }).click();
  await page.waitForTimeout(80);
  if (!(await page.locator('.post[data-post="list"]').count())) errs.push('POST 탭: 메일함(.post)이 안 열림');
  if (await page.locator('.newspane').count()) errs.push('POST 탭: PULSE 화면(.newspane)이 같이 떠 있음');
  if (await page.locator('.po-row[data-case^="rv:"]').count()) errs.push('POST 탭: 검수 요청은 PULSE에만 있어야 함');
  await rec(await page.locator('.po-row').count() ? 'POST 메일함' : 'POST 메일함(메일 없음)');
  let postOffer = page.locator('.po-row[data-state="need"][data-case^="h"]');
  for (let i = 0; i < 4 && !(await postOffer.count()); i++) { // 제안 메일이 있는 날까지 하루씩
    await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife();
    await page.locator('.mtabs button', { hasText: 'POST' }).click();
    await page.waitForTimeout(60);
    postOffer = page.locator('.po-row[data-state="need"][data-case^="h"]');
  }
  if (await postOffer.count()) {
    await postOffer.first().click(); await page.waitForTimeout(60);
    await rec('POST 제안(아침이 아닌 때)');
  } else await rec('POST 제안(없음)');
  // PULSE 한 줄기(DEC-199): 머리 줄(PULSE · 저장한 글 · 공식 글 쓰기) · 글 줄기 · 트렌드 · 카드 검수 · 공식 글 · 글 상세 · 팬 계정 · 사진첩
  const closePulseLayer = async () => { for (let i = 0; i < 5 && (await page.locator('.pu-layer').count()); i++) { await page.locator('.pu-layer .pu-back:visible, .pu-layer .pshelf > header button:visible, .pu-layer .bz-detail header button:visible, .pu-layer .rc-back:visible').last().click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(50); } };
  const pulseHome = async () => { await page.locator('.mtabs button', { hasText: 'PULSE' }).click(); await page.waitForTimeout(60); await closePulseLayer(); await page.waitForTimeout(40); };
  await pulseHome();
  await rec(await page.locator('.pu-stream .pu-row').count() ? 'PULSE 탭(글 줄기)' : 'PULSE 탭(글 없음)');
  const headerOK = await page.locator('.pu-bar').evaluate(bar => {
    const rect = bar.getBoundingClientRect();
    const controls = [...bar.querySelectorAll('button')];
    return !!bar.querySelector('.pu-logo') && controls.length === 2 && controls.every(el => {
      const r = el.getBoundingClientRect();
      return r.top >= rect.top - 1 && r.bottom <= rect.bottom + 1 && r.right <= rect.right + 1 && Math.min(r.width, r.height) >= 43.5;
    });
  });
  if (!headerOK) errs.push('PULSE 탭: 머리 줄의 이름 · 두 단추 배치 오류');
  if (await page.locator('.pu-trends button').count()) {
    await page.locator('.pu-trends button').first().click(); await page.waitForTimeout(60);
    await rec('PULSE 트렌드 묶음'); await closePulseLayer();
  }
  if (await page.locator('.pu-row[data-buzz]').count()) {
    await page.locator('.pu-row[data-buzz] .pu-rowbody').first().click(); await page.waitForTimeout(60);
    await rec('PULSE 익명 글'); await closePulseLayer();
  }
  // 카드 검수(검수 요청은 PULSE에만, DEC-200): 맞는 메모를 놓기 전에는 「올리기」가 없음
  for (let i = 0; i < 3 && !(await page.locator('.pu-strip.review').count()); i++) {
    await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife(); await pulseHome();
  }
  if (await page.locator('.pu-strip.review').count()) {
    const uid = await page.locator('.pu-strip.review').getAttribute('data-task');
    await pulseHome();
    await page.locator('.pu-strip.review').click(); await page.waitForTimeout(80);
    await rec('카드 검수(놓기 전)');
    const cards = page.locator('.pu-layer .rc-card[data-source]'), phrases = page.locator('.pu-layer [data-phrase]');
    if ((await cards.count()) !== 3) errs.push('카드 검수: 메모가 3장이 아님');
    if (await page.locator('.pu-layer [data-confirm]').count()) errs.push('카드 검수: 메모를 놓기 전에 올리기가 있음');
    const foot = await page.evaluate(() => [...document.querySelectorAll('.pu-layer .rc-foot button, .pu-layer .rc-card')].every(e => {
      const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight + 1 && b.left >= 0 && b.right <= innerWidth + 1; }));
    if (!foot) errs.push('카드 검수: 메모 · 처리 단추가 화면 밖');
    for (let c = 0; c < await cards.count() && !(await page.locator('.pu-layer .rc-fixed').count()); c++)
      for (let i = 0; i < await phrases.count() && !(await page.locator('.pu-layer .rc-fixed').count()); i++) { await cards.nth(c).click(); await phrases.nth(i).click(); }
    if (await page.locator('.pu-layer .rc-fixed').count()) {
      await rec('카드 검수(고친 뒤)');
      await page.locator('.pu-layer [data-confirm]').click(); await page.waitForTimeout(200);
      await rec('검수 결과(반응)');
      for (let i = 0; i < 4 && (await page.locator('.rr').count()); i++) { await page.locator('.rr-next').click(); await page.waitForTimeout(150); if (await page.locator('.rr').count()) await rec('검수 결과'); }
      if (await page.locator('.rr').count()) errs.push('검수 결과가 안 닫힘');
      if (await page.locator(`.pu-strip[data-task="${uid}"]`).count()) errs.push('카드 검수: 처리한 검수 줄이 남음');
    } else await closePulseLayer();
  } else await rec('검수(없음)');
  // 공식 글: 사진 · 말투(실제 문장) · 시각 → 왼쪽 미리보기 → 예약
  await clockPause(page);
  await pulseHome();
  await page.locator('[data-pulse-write]').click(); await page.waitForTimeout(60);
  await rec(await page.locator('.postsheet').count() ? '공식 글(고르기 전)' : '공식 글(안 열림)');
  if (await page.locator('.ps-foot .seg3 .ps-opt:not([disabled])').count() && !(await page.locator('.ps-foot .seg3 .ps-opt[aria-pressed="true"]').count())) errs.push('공식 글: 첫 시간이 미리 골라지지 않음');
  await page.locator('.ps-group').nth(0).locator('.ps-opt').nth(1).click();
  await page.locator('.ps-group').nth(1).locator('.ps-opt').first().click();
  await page.locator('.ps-group').nth(2).locator('.ps-opt:not([disabled])').last().click();
  await page.waitForTimeout(60);
  await rec('공식 글(미리보기)');
  const prev1 = await page.locator('.pu-live').innerText();
  await page.locator('.ps-group').nth(1).locator('.ps-opt').nth(1).click();
  await page.waitForTimeout(40);
  if ((await page.locator('.pu-live').innerText()) === prev1) errs.push('공식 글: 말투를 바꿨는데 미리보기가 그대로');
  const fb = await page.locator('.ps-foot .primary').boundingBox();
  if (!fb || fb.y + fb.height > h + 1) errs.push('공식 글: 예약 버튼이 화면 밖');
  if (await page.locator('.ps-foot .primary').isDisabled()) errs.push('공식 글: 셋 다 골랐는데 예약이 안 눌림');
  else await page.locator('.ps-foot .primary').dblclick();
  await page.waitForTimeout(80);
  if (await page.locator('.postsheet').count()) errs.push('공식 글: 예약한 뒤에도 안 닫힘');
  await rec('공식 글(예약한 뒤)');
  await clockResume(page);
  // 글 상세 · 뒤로(줄기 스크롤 그대로)
  await pulseHome();
  if (await page.locator('.pu-row[data-post]').count()) {
    const stream = page.locator('.pu-stream');
    await stream.evaluate(e => { e.scrollTop = 20; });
    await page.locator('.pu-row[data-post] .pu-rowbody').first().click(); await page.waitForTimeout(80);
    const st0 = await stream.evaluate(e => e.scrollTop);
    await rec('PULSE 글 상세');
    await closePulseLayer();
    if (await stream.evaluate(e => e.scrollTop) !== st0) errs.push('글 상세: 뒤로 갔는데 줄기 스크롤이 바뀜');
  } else await rec('PULSE 글 상세(글 없음)');
  // 저장한 글 → 관심 팬 → 팬 계정
  await page.locator('[data-pulse-saved]').click(); await page.waitForTimeout(60);
  await rec('PULSE 저장한 글');
  await page.locator('.pu-layer button', { hasText: '관심 팬' }).first().click(); await page.waitForTimeout(60);
  await rec('PULSE 관심 팬(목록)');
  if ((await page.locator('.fp-row .pu-fanrow').count()) < 8) errs.push('관심 팬: 기본 팬 8명 누락');
  await page.locator('.fp-row .pu-fanrow').first().click(); await page.waitForTimeout(80);
  await rec('팬 계정(프로필)');
  if (!(await page.locator('.pu-cover').count()) || !(await page.locator('.pu-av76').count())) errs.push('팬 계정: 커버 · 76px 프사가 없음');
  await page.locator('.pu-switch').click(); await page.waitForTimeout(60);
  if ((await page.locator('.pu-switch').getAttribute('aria-checked')) !== 'true') errs.push('팬 계정: 관심을 눌러도 안 켜짐');
  await rec('팬 계정(관심 켬)');
  await closePulseLayer();
  // 멤버 얼굴 → 프로필(사진 · 글) → 사진첩
  if (await page.locator('.pu-row.k-member .pu-avbox').count()) {
    await page.locator('.pu-row.k-member .pu-avbox').first().click(); await page.waitForTimeout(60);
    await rec('PULSE 멤버 프로필(사진)');
    await page.locator('[data-pulse-album]').click(); await page.waitForTimeout(60);
    await rec('사진첩');
    await closePulseLayer();
  } else await rec('PULSE 멤버 프로필(멤버 글 없음)');
  await closeUrgent(); await closeLife();
  // 결과 창(.rs 판정 카드 · 넓은 창, 예: 「전화한다」 변화 n개 → 확인)은 closeUrgent · closeLife가 못 닫을 때가 있음 — 확인 버튼으로 닫음. 닫았으면 true
  const closeResult = async () => {
    const ok = page.locator('.modal button.primary, .modal button:has-text("확인")');
    if (!(await page.locator('.modal').count()) || !(await ok.count())) return false;
    await ok.first().click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(150); return true;
  };
  // 채팅(LINK): 방 하나 열기 → 전화가 걸려 옴(개발자 도구) → 받기
  await clockPause(page); // 방 안 ＋ 확인까지 시계를 멈춤(시간이 흘러 답할 톡 · 사건이 새로 생기지 않게)
  await openLink(page, '.chat-room[data-room^="T"]');
  // 멤버 1:1 방만 고름(＋ 먼저 보내기는 단톡 · 대표 · 졸업 방에 없음). 목록 맨 위 방은 시간 · 안 읽음에 따라 바뀜(새 연락 묶음은 미리보기라 제외)
  // 더 답이 오지 않는 방(먼저 연락하기 · 답장이 없음)은 건너뜀
  const tRooms = await page.locator('.chat-room[data-room^="T"]:not([disabled])').count();
  for (let i = 0; i < tRooms; i++) {
    await page.locator('.chat-room[data-room^="T"]:not([disabled])').nth(i).click();
    await page.waitForTimeout(120);
    if (await page.locator('[data-lk-first]:enabled, .chat-opts:not(.chat-first) .chat-opt').count() || i === tRooms - 1) break;
    await chatBack(page);
  }
  await rec(await page.locator('.chat-log').count() ? '채팅 방' : '채팅 방(안 열림)');
  // 먼저 보내기는 멤버 방 안 선택지(DEC-099): 답할 톡 · 사건이 있으면 먼저 답하고(입력 중 연출을 기다림) → 종류 선택지(효과 한 줄) → 하나 보냄
  for (let i = 0; i < 8 && !(await page.locator('[data-lk-first]:enabled').count()); i++) {
    const o = page.locator('.chat-opts:not(.chat-first) .chat-opt:not([disabled])');
    if (!(await o.count())) { await page.waitForTimeout(400); continue; }
    await closeUrgent(); await closeLife(); // 사건 · 생활 창이 떠 있으면 먼저 닫음
    await closeResult();
    await o.first().click();
    await chatIdle(page);
  }
  // 방 안 사건에 답하면 결과 카드(창)가 곧바로 뜸 — ＋는 그 창 뒤에서도 이미 그려져 있어 위 반복이 끝난 뒤에도 창이 덮고 있을 수 있음(눌러도 가려져 시간 초과). 창을 닫고 ＋가 눌릴 때까지 기다림
  // CI가 느리면 답장 연출 · 결과 창이 늦게 끝나 ＋가 8초 안에 안 보일 때가 있음(같은 커밋에서 통과 · 실패가 갈림) — 보일 때까지 창을 닫고 남은 답을 더 고름
  // ＋는 결과 카드(주사위 → 「확인」) 뒤에서도 visible로 잡히므로 창이 떠 있는 동안도 계속 닫음
  for (let t = 0; t < 6 && (!(await page.locator('[data-lk-first]:enabled').first().isVisible()) || (await page.locator('.modal').count())); t++) {
    const rc = page.locator('.modal .rcard button.primary');
    if (await page.locator('.modal .rcard').count()) { await rc.first().click({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(150); continue; }
    await closeUrgent(); await closeLife();
    if (await closeResult()) continue;
    const o = page.locator('.chat-opts:not(.chat-first) .chat-opt:not([disabled])');
    if (await o.count()) { await o.first().click(); await chatIdle(page); } else await page.waitForTimeout(500);
  }
  await page.locator('[data-lk-first]:enabled').first().waitFor({ state: 'visible', timeout: 15000 });
  await clockResume(page);
  // 방 머리의 「먼저 연락하기」를 누르면 오른쪽 자리에 「말 걸 이유」가 열림(DEC-244)
  await rec('채팅 방(입력줄 · ＋ 닫힘)');
  await page.locator('[data-lk-first]:enabled').first().click(); await page.waitForTimeout(80);
  await rec(await page.locator('.chat-sheet .chat-first').count() ? '채팅 방(＋ 시트 열림)' : '채팅 방(＋ 시트 안 열림)');
  const sends = await page.locator('.chat-first .chat-opt').count();
  await rec(sends ? '채팅 방(먼저 보내기)' : '채팅 방(먼저 보내기 안 보임)');
  if (!sends) errs.push('채팅 방 안 먼저 보내기 선택지가 안 보임');
  if (await page.locator('.chat-first .chat-opt .fx').count()) errs.push('먼저 보내기 선택지에 효과가 보임(DEC-198)');
  await closeUrgent(); await closeLife();
  if (await page.locator('.chat-first .chat-opt:not([disabled])').count()) {
    await page.locator('.chat-first .chat-opt:not([disabled])').first().click();
    await chatIdle(page);
    await rec('채팅 방(보낸 뒤)');
  }
  if (await page.locator('.chat-sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(40); }
  // DEC-148 AI 자유 대화: 18세 · 시험 지급 대화권 → 보내기(가짜 답 + AI 꼬리표) → 대화권이 떨어지면 상점 입구
  if (await openIdleRoom()) {
    await rec(await page.locator('.chat-ai-input:not(:disabled)').count() ? 'AI 대화(입력줄)' : 'AI 대화(입력줄 안 보임 · 나이 18 · 대화권 있어야 함)');
    await shopTap('AI 대화 입력줄');
    await page.locator('.chat-ai-input').fill('안녕');
    await page.locator('.chat-ai-btn.primary').click();
    await page.waitForTimeout(300);
    await rec(await page.locator('.ai-tag').count() >= 1 && await page.locator('.chat-note', { hasText: '자리글' }).count() ? 'AI 대화(보낸 뒤 · AI 꼬리표)' : 'AI 대화(보낸 뒤 꼬리표 · 고지 안 보임)');
    await shopTap('AI 대화 보낸 뒤');
    await page.locator('.ai-report:not([disabled])').first().click();
    await page.locator('.chat-ai-input').fill('자살');
    await page.locator('.chat-ai-btn.primary').click();
    await rec(await page.locator('.chat-ai-warn').count() ? 'AI 대화(안전 거름)' : 'AI 대화(안전 거름 글 안 보임)');
    for (let i = 0; i < 60 && (await page.locator('.chat-ai-btn.primary').count()); i++) {
      await page.locator('.chat-ai-input').fill(`말 ${i}`);
      await page.locator('.chat-ai-btn.primary').click();
      await page.waitForTimeout(80);
    }
    await rec(await page.locator('.chat-ai-chip').count() === 1 && await page.locator('.chat-ai-input:disabled').count() ? 'AI 대화(대화권 없음)' : 'AI 대화(대화권 없음 자리 안 맞음)');
    await shopTap('AI 대화 대화권 없음');
    await page.locator('.chat-ai-chip').click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.sh-back').count() ? 'AI 대화(방 안 상점)' : 'AI 대화(방 안 상점 안 열림)');
    await page.locator('.sh-back').click();
  } else errs.push('AI 대화: 입력줄이 뜬 멤버 방이 없음(보내기)');
  await page.locator('.chat-back').click();
  // 채팅 여러 번(3일 × 방 3 × 먼저 보내기 3): 말풍선 · 선택지 겹침, 버튼 밖 글 넘침(measure의 clip), 같은 글 연속, 방 목록 복귀
  {
    const lastTxt = { dup: [] };
    for (let day = 0; day < 3; day++) {
      for (let r = 0; r < 3; r++) {
        await closeUrgent(); await closeLife();
        await openLink(page);
        const room = page.locator('.chat-room').nth(r);
        if (!(await room.count())) break;
        await room.click();
        await page.waitForTimeout(100);
        for (let k = 0; k < 3; k++) {
          await closeUrgent(); await closeLife();
          if (await page.locator('[data-lk-first]:enabled').count()) { await page.locator('[data-lk-first]:enabled').first().click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(60); }
          // 시트가 열리면 그 안(먼저 보내기 · 먼저 말 걸기)에서, 아니면 아래 선택지에서 고름
          const o = page.locator(await page.locator('.chat-sheet').count() ? '.chat-sheet .chat-opt:not([disabled])' : '.chat-opts .chat-opt:not([disabled])').first(); // 시트의 첫 .chat-opt = 펴진 줄의 「보내기」(없으면 아래 단추)
          if (!(await o.count())) { if (await page.locator('.chat-sheet').count()) await page.keyboard.press('Escape'); break; }
          await o.click({ timeout: 5000 }).catch(() => {});
          await chatIdle(page);
        }
        await rec(`채팅 여러 번(${day + 1}일째 · 방 ${r + 1})`);
        // 같은 사람이 같은 글을 바로 이어 보냈나(말풍선 글 연속 비교)
        const txts = await page.locator('.brow .txt').allInnerTexts();
        for (let i = 1; i < txts.length; i++) if (txts[i] === txts[i - 1] && txts[i].length > 4) {
          lastTxt.dup.push(txts[i]);
          const dbg = await page.evaluate((i) => { const e = [...document.querySelectorAll('.brow .txt')]; return [i - 2, i - 1, i, i + 1].filter((j) => j >= 0 && e[j]).map((j) => (e[j].closest('.brow') || e[j]).outerHTML.slice(0, 400) + ' | rooms=' + document.querySelectorAll('.chat-log').length + ' vis=' + (e[j].getClientRects().length > 0)); }, i);
          console.log('DUPDBG', day + 1, r + 1, JSON.stringify(page.viewportSize()), dbg.join('\n   '));
        }
        // 말풍선끼리 · 선택지와 겹침(세로 범위가 서로 파고듦)
        const hit = await page.evaluate(() => {
          const bs = [...document.querySelectorAll('.chat-log .brow')].map((e) => e.getBoundingClientRect());
          for (let i = 1; i < bs.length; i++) if (bs[i].top < bs[i - 1].bottom - 1) return 'bubble';
          const log = document.querySelector('.chat-log'), opts = document.querySelector('.chat-opts:not(.chat-first)');
          if (log && opts && log.getBoundingClientRect().bottom > opts.getBoundingClientRect().top + 1) return 'opts';
          return '';
        });
        if (hit) errs.push(`채팅 여러 번: ${hit === 'bubble' ? '말풍선끼리' : '말풍선 칸이 선택지와'} 겹침 (${day + 1}일째 · 방 ${r + 1})`);
        await closeUrgent(); await closeLife();
        for (let t = 0; t < 4 && (await page.locator('.modal').count()); t++) { await closeResult(); await closeUrgent(); await closeLife(); }
        await page.locator('.chat-back').click();
        if (!(await page.locator('.chat-room').first().isVisible())) errs.push(`채팅 여러 번: 방에서 뒤로 가도 방 목록이 안 보임 (${day + 1}일째 · 방 ${r + 1})`);
      }
      await page.locator('.mtabs button', { hasText: 'HOME' }).click();
      await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife();
    }
    if (lastTxt.dup.length) errs.push(`채팅 여러 번: 같은 글이 연달아 나옴 「${lastTxt.dup[0]}」 외 ${lastTxt.dup.length - 1}건`);
    await openLink(page);
  }
  // 「먼저 보내기」 남은 수는 방 머리의 「먼저 연락하기 n번」(DEC-198)
  await dev(page, '전화 걸려 오게(채팅 시험)');
  await page.waitForTimeout(350);
  await rec(await page.locator('.call-modal').count() ? '전화 창' : '전화 창(안 열림)');
  if (!await page.locator('[data-phone=answer]').count()) errs.push('시험 전화 받기 버튼이 없음');
  else {
    await page.locator('[data-phone=answer]').click();
    await page.waitForTimeout(350);
    if(!await page.locator('.ph-line').isVisible()) errs.push('수신 후 전화 대사가 보이지 않음');
    await rec(await page.locator('.ph-line').count() ? '통화 중' : '통화 중(안 열림)');
    await finishCall(page);
    if(await page.locator('.call-modal').count())errs.push('답변 후 통화가 남음');
    await page.waitForTimeout(80);
  }
  // 떠난 멤버 근황(DEC-098): 개발자 시험으로 소식 + 바깥 인물 톡 → 그 방(답 셋)
  await dev(page, '떠난 멤버 근황 시험');
  await openLink(page, '.chat-room[data-room^="alumni:"]');
  await page.waitForTimeout(80);
  if (await page.locator('.chat-room[data-room^="alumni:"]').count()) {
    await page.locator('.chat-room[data-room^="alumni:"]').first().click();
    await page.waitForTimeout(120);
    await rec(await page.locator('.chat-opts .chat-opt').count() ? '떠난 멤버 톡' : '떠난 멤버 톡(답 안 보임)');
    await page.locator('.chat-back').click();
  } else await rec('떠난 멤버 톡(안 옴)');
  await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  // 급한 사건 창: 멤버 체력을 낮춘 뒤 하루 시작 → 오전이 끝나면 아프다는 톡(급한 사건)
  await dev(page, '멤버1 체력 10(사건 시험)');
  const choice = (t) => page.locator('.choices .choice', { hasText: t }).first();
  // 빈 칸을 연습 맡기기로 채우고 하루 시작(활동기 · 고정 일정으로 칸 수가 날마다 다름)
  for (let i = 0; i < 14; i++) {
    const home = await page.locator('.wf-home').count();
    if (home && !(await page.locator('.tile.empty').count())) break;
    if (home) await page.locator('.tile.empty').first().click({ timeout: 5000 });
    else if (await choice('연습 맡기기').count()) await choice('연습 맡기기').click({ timeout: 5000 });
    else if (await choice('직접 일정 잡기').count()) await choice('직접 일정 잡기').click({ timeout: 5000 });
    else if (await page.locator('.choices .choice:not([disabled])').count()) await page.locator('.choices .choice:not([disabled])').first().click({ timeout: 5000 });
    await page.waitForTimeout(80);
  }
  await page.locator('.mainbtn.go, [data-arc=home] [data-arc-start]').first().click({ timeout: 5000 });
  for (let i = 0; i < 2 && (await page.locator('[data-arc=depart]').count()); i++) { await page.waitForTimeout(450); await page.locator('.arc-way:not([disabled])').first().click(); await page.waitForTimeout(80); }
  for (let i = 0; i < 5 && !(await page.locator('.modal.urgent, [data-inc-place], .mtabs button:disabled').count()); i++) {
    if (process.env.LC_DEBUG && !(await page.locator('.df-running, [data-arc=run]').count())) await page.screenshot({ path: `${process.env.LC_DEBUG}/urgent-${i}.png` });
    await dev(page, '즉시 진행');
  }
  await adv();
  await rec(await page.locator('[data-inc-place], .mtabs button:disabled').count() ? '사건 화면' : '사건 화면(안 열림)');
  // 월말 노트북
  for (let i = 0; i < 6 && (await adv(), await closePlace(page)); i++);
  await dev(page, '월말로 건너뛰기'); await closeLife();
  await rec(await page.locator('.modal.wide .mr-pick, .modal.wide .mr-sheet').count() ? '대표에게 보고(사진 고르기)' : '월말 노트북(안 열림)');
  if (await page.locator('.mr-pick').count()) { // DEC-217: 사진 3장 → 대표의 질문 → 도장 → 첨부
    for (let i = 0; i < 3; i++) await page.locator('.mr-card-btn[aria-pressed="false"]:not([disabled])').first().click({ timeout: 5000 });
    if (await page.locator('.mr-ways button').count()) await page.locator('.mr-ways button', { hasText: '좋게 포장' }).first().click();
    await rec('대표에게 보고(사진 3장 · 포장 고르기)');
    await page.locator('.mr-act .primary').click({ timeout: 5000 });
    await rec('대표에게 보고(대표의 질문)');
    await page.locator('.rp-ans').first().click({ timeout: 5000 });
    await page.waitForTimeout(900);
    await rec(await page.locator('.mr-stamp').count() && await page.locator('.mr-memo').count() ? '대표에게 보고(도장 · 메모)' : '대표에게 보고(도장 안 보임)');
    await page.locator('.rp-chip').click({ timeout: 5000 });
    for (const label of ['회사 손익', '목표 장부']) {
      await page.locator('.rp-tab', { hasText: label }).click({ timeout: 5000 });
      await rec(label === '회사 손익' ? '대표에게 보고 첨부(회사 손익)' : (await page.locator('.rp-attach .alumni .al-list li').count() ? '대표에게 보고 첨부(목표 장부 · 거쳐 간 사람)' : '대표에게 보고 첨부(목표 장부)'));
    }
    await page.locator('.rp-attach .rp-x').click({ timeout: 5000 });
  }
  // 활동기(DEC-085): 활동 하루(고정 일정 머리 줄) · 주간 순위 카드 · 활동 결산
  await dev(page, '활동 첫날로'); await closeLife();
  await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  await rec(await page.locator('.act-head .act-sched').count() ? '활동 하루' : '활동 하루(일정 없음)');
  await dev(page, '활동 한 주 넘기기'); await closeLife();
  await rec(await page.locator('.sd-draw, .sd-win, .sd-lose').count() ? '순위 발표' : '순위 발표(안 열림)');
  if (await page.locator('.sd-draw').count()) { await page.locator('.sd-draw').click(); await page.locator('.sd-draw').click(); await rec('순위 발표 결과'); }
  if (await page.locator('.sd-win, .sd-lose').count()) await page.locator('.sd-win .sd-skip, .sd-lose .sd-go').click();
  await dev(page, '활동 끝까지(결산)'); await closeLife();
  // DEC-221: 월말을 지나며 회사 제안(살림 · 투자 · 이사)이 뜨면 모든 창보다 앞 → 고르고 도장이 끝나 닫히길 기다림
  if (await page.locator('.modal .co-scene').count()) {
    await page.locator('.modal .co-choice').first().click();
    await page.locator('.modal .co-scene').waitFor({ state: 'detached', timeout: 5000 });
    await closeLife();
  }
  await rec(await page.locator('.axs.act-settle').count() ? '활동 결산' : '활동 결산(안 열림)');
  // DEC-093: 탈퇴 대화(대화 → 돈 → 결과) · 기사 대응 · 운동대회 초대 · 복면 예능 섭외
  // 탈퇴 조건(life.exit)이 느슨해 위 날짜 건너뛰기에서 멤버가 나가면 남은 멤버가 2명 미만 → 시험 단추가 잠김(밸런스 결과, 화면 문제 아님)
  await page.locator('details.devdock').evaluate((e) => { e.open = true; });
  const exitOk = await page.getByRole('button', { name: '탈퇴 대화 시험' }).first().isEnabled();
  await page.locator('details.devdock').evaluate((e) => { e.open = false; });
  if (exitOk) {
  await dev(page, '탈퇴 대화 시험');
  await rec(await page.locator('.modal .life-exit').count() ? '탈퇴 대화' : '탈퇴 대화(안 열림)');
  for (let i = 0; i < 3 && (await adv(), await page.locator('.modal .life-exit .opt:not([disabled])').count()); i++) {
    await page.locator('.modal .life-exit .opt:not([disabled])').last().click();
    await page.waitForTimeout(60);
    if (i === 0 && (await page.locator('.modal .life-exit .life-hint').count())) await rec('탈퇴 대화(계약 조건)');
  }
  await adv();
  await rec(await page.locator('.modal .life-exit .life-ok').count() ? '탈퇴 대화(결과)' : '탈퇴 대화(결과 안 보임)');
  if (await page.locator('.modal .life-ok').count()) await page.locator('.modal .life-ok').click();
  } else await rec('탈퇴 대화(멤버 2명 미만 · 건너뜀)');
  await dev(page, '기사 대응 시험');
  await adv();
  await rec(await page.locator('.pp-urgent, .modal .press-note').count() ? '기사 대응' : '기사 대응(안 열림)');
  for (let i = 0; i < 2; i++) await closePlace(page);
  // DEC-095 메인의 짐: 라이브 실수 사건 창(감싸기 · 연습 늘리기 · 파트 바꾸자고 말하기)
  await dev(page, '라이브 실수 시험');
  await adv();
  await rec(await page.locator('[data-inc-place]').count() ? '라이브 실수' : '라이브 실수(안 열림)');
  for (let i = 0; i < 2; i++) await closePlace(page);
  await dev(page, '운동대회 시험');
  await settle(page);
  const stamps = page.locator('.sl-clock:visible span:first-child, .sl-clock:visible span:last-child');
  if (!await stamps.evaluateAll(els => els.length >= 2 && els.every(el=>el.scrollWidth<=el.clientWidth+1)))
    errs.push('운동대회 대본 날짜·시각 누락 또는 잘림');
  await adv();
  await rec(await page.locator('.modal .k-sportsInvite').count() ? '운동대회 초대' : '운동대회(안 열림)');
  if (await page.locator('.modal .life-acts button').count()) await page.locator('.modal .life-acts button').last().click();
  await dev(page, '복면 예능 시험');
  await adv();
  await rec(await page.locator('.modal .k-maskedOffer').count() ? '복면 예능 섭외' : '복면 예능(안 열림)');
  if (await page.locator('.modal .life-chip').count()) {
    await page.locator('.modal .life-chip').first().click();
    await rec('복면 예능(멤버 고름)');
  }
  // DEC-152 ① 실시간 선톡: 튜토리얼 뒤(7일 넘김)에 「나간 사이 도착 시각이 지난」 기록을 넣고 돌아오면 안 읽음 LINK 한 통
  // 「빠른 시작」은 판 씨앗이 매번 달라(App.tsx quick = Date.now() 기준) 어떤 판에서는 뽑힌 멤버의 방이 닫혀 있어 엔진이 선톡을 건네지 않음(deliverDm null, 기록은 그대로 남음).
  // 그 판은 이 검사로 볼 수 없으니, 건넴 신호(lastDate)가 없으면 새 판으로 최대 3번 다시 함. 3번 다 안 건네면 진짜 문제로 보고 아래에서 오류로 셈.
  // 돌아옴 처리가 끝났다는 신호 = 앱이 기록의 lastDate를 채움(건넸을 때만 채움). 고정 150ms 대신 이 조건을 기다림
  const rtDone = () => page.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('debut-rt') ?? '{}').lastDate != null; } catch { return false; } }, null, { timeout: 4000, polling: 50 }).then(() => true, () => false);
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.goto(URL_ + '?dev&edition=free&layoutProbe&seed=12345');
    await page.waitForTimeout(200);
    await dev(page, '빠른 시작(시험 멤버)');
    await dev(page, '7일 넘기기'); await closeUrgent(); await closeLife();
    await page.goto(URL_ + '?dev&edition=free&layoutProbe&seed=12345'); // 나가는 쪽 기록(도착 전)은 돌아오면 버려짐 — 그다음에 가짜 기록을 넣음
    await page.waitForTimeout(250);
    await openLink(page, '.chat-room'); await closeUrgent(); await closeLife();
    await page.evaluate(() => {
      const n = Date.now();
      localStorage.setItem('debut-rt', JSON.stringify({ version: 1, plan: { leftAt: n - 8 * 3600000, dueAt: n - 3 * 3600000 }, lastDate: null }));
      document.dispatchEvent(new Event('visibilitychange')); // 다시 보임 = 돌아옴
    });
    const got = await rtDone(); await settle(page);
    if (process.env.LAYOUT_PROFILE) console.error(`[${w}] 실시간 선톡 ${attempt + 1}번째 판: ${got ? '건넴' : '안 건넴(방 닫힘 등)'}`);
    if (got) break;
  }
  await openLink(page, '.chat-room.has-new');
  // 선톡이 온 방은 저장에서 찾음(선톡 대화에 rt 표시). 목록 글자 비교로는 안 잡히는 판이 있음:
  // 안 읽음이 이미 9+이고 같은 분(08:00)의 다른 줄이 미리보기를 차지하면 줄이 하나도 안 바뀌어 보임.
  const fresh = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('debut-save') ?? '{}'), g = s.state ?? s;
    return [...new Set((g.chat?.threads ?? []).filter((t) => t.rt && t.status === 'wait').map((t) => t.room))];
  });
  const dmRoom = page.locator(fresh.length ? fresh.map((r) => `.chat-room.has-new[data-room="${r}"]`).join(', ') : '.chat-room.has-new[data-room="__none__"]');
  await rec(await dmRoom.count() === 1 ? '실시간 선톡(LINK 대화 목록 · 안 읽음)' : '실시간 선톡(LINK에 안 보임)');
  if (await dmRoom.count() !== 1) errs.push(`실시간 선톡: 안 읽음 대화 ${await dmRoom.count()}개(1개여야 함, DEC-152 ①)`);
  else {
    await dmRoom.first().click();
    await page.waitForTimeout(150);
    await rec(await page.locator('.chat-opts .chat-opt').count() >= 2 ? '실시간 선톡(방 안 · 답 고르기)' : '실시간 선톡(방 안 답 안 보임)');
    // 하루 1통: 같은 날 다시 돌아와도(새 기록) 더 안 옴
    await chatBack(page);
    // 두 번째가 왔는지는 저장의 선톡 수로 봄
    const rtCount = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('debut-save') ?? '{}'), g = s.state ?? s; return (g.chat?.threads ?? []).filter((t) => t.rt).length; });
    const sent = await rtCount();
    await page.evaluate(() => {
      const n = Date.now();
      localStorage.setItem('debut-rt', JSON.stringify({ version: 1, plan: { leftAt: n - 9 * 3600000, dueAt: n - 4 * 3600000 }, lastDate: JSON.parse(localStorage.getItem('debut-rt')).lastDate }));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(150);
    await openLink(page, '.chat-room');
    await page.waitForTimeout(80);
    if (await rtCount() > sent) errs.push('실시간 선톡: 하루에 두 통이 옴');
  }
  // DEC-227: 「답할 일」 · 「제안」 칩 → LINK 방 · POST 메일, 남는 카드 → 확인 시트. 저장에 카드를 넣어 만들고, 하나라도 안 보이면 오류(건너뛰지 않음)
  {
    await page.goto(URL_ + '?dev&edition=free&layoutProbe&seed=12345');
    await page.waitForTimeout(200);
    await dev(page, '빠른 시작(시험 멤버)');
    await dev(page, '7일 넘기기'); await closeUrgent(); await closeLife();
    await page.goto(URL_ + '?dev&edition=free&layoutProbe&seed=12345'); // 나가는 쪽 저장이 끝난 뒤의 값을 고침
    await page.waitForTimeout(200);
    const save = await page.evaluate(() => {
      const json = JSON.parse(localStorage.getItem('debut-save')), g = json.state ?? json;
      const card = (uid, kind, task, approach, members, need) => ({ uid, kind, task, approach, members, need, reason: '', day: g.day, expires: g.day + 4 });
      g.hand.cards = [...g.hand.cards.filter((c) => c.kind !== 'urgent' && c.kind !== 'chance'),
        card('h-lc-talk', 'urgent', 'pr_statement', 'explain', [], 'opinion'), // 대표가 묻는 급한 일(시험 멤버에겐 대사가 없음)
        card('h-lc-offer', 'chance', 'field_shoot', 'breaks', [], null),
        card('h-lc-grow', 'grow', 'train_solo', 'vocal', [g.members[1].id], null)];
      return JSON.stringify(json);
    });
    await page.addInitScript((x) => { if (sessionStorage.getItem('lc227') !== 'used') { sessionStorage.setItem('lc227', 'used'); localStorage.setItem('debut-save', x); } }, save);
    await page.reload();
    await page.waitForTimeout(250);
    await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife();
    const home = async () => { await page.locator('.mtabs button', { hasText: 'HOME' }).click(); await page.waitForTimeout(100); await homeBack(page); };
    const need = async (sel, what) => { const ok = await page.locator(sel).first().waitFor({ timeout: 4000 }).then(() => true, () => false); if (!ok) errs.push(`급한 일(DEC-227): ${what}`); return ok; };
    await home();
    if (await need('[data-chip=post]', 'HOME에 「제안」 칩이 없음')) {
      await rec('급한 일 HOME 칩');
      await page.locator('[data-chip=post]').first().click(); await page.waitForTimeout(100);
      if (await need('.po-row[aria-current=true][data-case^="h-lc"], .po-row[aria-current=true]', '「제안」 칩을 눌러도 POST 메일이 안 열림')) await rec('급한 일 제안 칩 → POST 메일');
    }
    await home();
    if (await need('[data-chip=talk]', 'HOME에 「답할 일」 칩이 없음')) {
      await page.locator('[data-chip=talk]').first().click(); await page.waitForTimeout(150);
      // 묻는 말은 한 줄씩 옴: 답 두 개가 다 나올 때까지 대화를 눌러 넘김
      for (let i = 0; i < 20 && (await page.locator('.lkx .lkx-answer-row button').count()) < 2; i++) {
        await page.locator('.chat-log[data-step=manual]').first().click({ position: { x: 40, y: 40 }, timeout: 500 }).catch(() => {});
        await page.waitForTimeout(300);
      }
      if (await need('.lkx .lkx-answer-row button', '「답할 일」 칩을 눌러도 LINK 방의 답이 안 보임')) {
        if (await page.locator('.lkx .lkx-answer-row button').count() !== 2) errs.push('급한 일(DEC-227): 답이 두 개가 아님');
        await rec('급한 일 LINK 방(답 고르기)');
        await page.locator('.lkx .lkx-answer-row button').first().click();
        await need('.lkx .chat-note', '답한 뒤 일정 한 줄이 없음');
        await rec('급한 일 LINK 방(답한 뒤)');
      }
      await chatBack(page);
    }
    // 남는 카드 확인 시트는 첫 주 HOME(사진 HOME)에서 봄. 옛 손패 판 HOME은 해가 지나가는 화면으로 바뀌어 카드를 바로 넣음(DEC-228)
    // 새 게임: 나가는 쪽 저장이 다시 써지므로 다음 화면이 뜨기 직전에 한 번 비움
    await page.addInitScript(() => { if (sessionStorage.getItem('lc227c') !== 'used') { sessionStorage.setItem('lc227c', 'used'); localStorage.clear(); } });
    await page.goto(URL_ + '?dev&edition=free&layoutProbe&seed=12345');
    await page.locator('.start-form button.start-go').click();
    await throughIntro(page);
    await page.locator('.sun-home, .wb-overview').first().waitFor();
    await page.goto(URL_ + '?dev&edition=free&layoutProbe&seed=12345'); // 나가는 쪽 저장이 끝난 뒤의 값을 고침
    await page.locator('.sun-home, .wb-overview').first().waitFor();
    const first = await page.evaluate(() => {
      const json = JSON.parse(localStorage.getItem('debut-save')), g = json.state ?? json;
      g.day = 1; if (g.hand) g.hand.day = 1; // DEC-237: 월요일 편성 전은 주간 일정이라 화요일 HOME에서 봄
      g.hand.cards = [{ uid: 'h-lc-grow', kind: 'grow', task: 'train_solo', approach: 'vocal', members: [g.members[0].id], need: null, reason: '', day: g.day, expires: g.day + 4 }];
      return JSON.stringify(json);
    });
    await page.addInitScript((x) => { if (sessionStorage.getItem('lc227b') !== 'used') { sessionStorage.setItem('lc227b', 'used'); localStorage.setItem('debut-save', x); } }, first);
    await page.reload();
    await page.locator('.sun-home').waitFor();
    if (await need('[data-chip=card]', '첫 주 HOME에 남는 카드 칩이 없음')) {
      await rec('급한 일 첫 주 HOME(카드 칩)');
      await page.locator('[data-chip=card]').click(); await page.waitForTimeout(100);
      if (await page.locator('.hm-detail').count()) errs.push('급한 일(DEC-227): 카드를 눌렀는데 상세 화면이 열림');
      if (await need('.hm-sheet [data-confirm-put]', '카드를 눌러도 확인 시트가 안 열림')) {
        await rec('급한 일 카드 확인 시트');
        await page.locator('.hm-confirm-acts .btn-secondary').click(); await page.waitForTimeout(80);
        if (await page.locator('.hm-sheet').count()) errs.push('급한 일(DEC-227): 확인 시트 취소가 안 닫힘');
      }
    }
  }
  // DEC-189 · 202 유료판(기본): HOME · 설정(저장과 구매 · 배속) · 구매 화면. 위 흐름은 활력 · 패스 · 출석까지 보려고 무료판(?edition=free)
  await page.goto(URL_ + '?dev&layoutProbe&seed=12345');
  await page.waitForTimeout(250);
  await closeUrgent(); await closeLife();
  await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  await homeBack(page);
  await rec('유료판 HOME');
  if (await page.locator('.sb-vg:visible, [data-home-reward]:visible, [aria-label="출석 보상"]:visible').count()) errs.push('유료판 HOME: 활력 · 대화권 · 출석 입구가 남음');
  if (await page.locator('.mtabs button', { hasText: 'STORE' }).count()) errs.push('유료판: STORE 탭이 남음');
  if (await page.locator('.mtabs button').count() !== 5) errs.push('유료판: 아래 탭이 다섯 칸이 아님');
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click();
  await teamSettings();
  await page.locator('.st-tabs button', { hasText: '저장과 구매' }).click();
  await rec('유료판 설정(저장과 구매)');
  await tap44('유료판 설정(저장과 구매)');
  await page.locator('[data-open-purchase]').click();
  await page.locator('[data-purchase]').waitFor();
  await rec('유료판 구매 화면');
  const buySmall = () => page.evaluate(() => [...document.querySelectorAll('[data-purchase] button')].filter((e) => e.getBoundingClientRect().height < 43.5).length);
  if (await buySmall()) errs.push('구매 화면: 누르는 칸 44px 미만');
  await page.locator('[data-buy]').click();
  await rec(await page.locator('[data-buy-trial]').count() === 1 ? '유료판 구매 화면(결제 미연결)' : '유료판 구매 화면(시험판 단추 안 보임)');
  if (await buySmall()) errs.push('구매 화면(결제 미연결): 누르는 칸 44px 미만');
  await page.locator('[data-buy-later]').click();
  await page.locator('.st-tabs button', { hasText: '보기와 소리' }).click();
  await rec(await page.locator('.speed-pick button').count() === 3 ? '유료판 설정(진행 속도)' : '유료판 설정(진행 속도 안 보임)');
  await tap44('유료판 설정(보기와 소리)');
  if (await page.evaluate(() => [...document.querySelectorAll('.speed-pick button')].some((e) => e.getBoundingClientRect().height < 43.5))) errs.push('진행 속도: 누르는 칸 44px 미만');
  if (process.env.LAYOUT_PROFILE) console.error('SLEEP', JSON.stringify(Object.entries(sleepBy).map(([ms, n]) => [+ms, n, +ms * n]).sort((a, b) => b[2] - a[2])));
  if (errs.length) rows.push({ theme, size: `${w}×${h}`, name: '오류', w: false, h: false, inner: errs });
  await ctx.close();
}
await browser.close();

const bad = rows.filter((r) => !r.w || !r.h);
console.log('| 테마 | 크기 | 화면 | 가로 | 세로 | 안에서 스크롤 |');
console.log('|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.theme} | ${r.size} | ${r.name} | ${r.w ? 'OK' : r.clip?.length ? `글 넘침 ${r.clip.join(',')}` : `넘침 ${r.sw}/${r.cw}`} | ${r.h ? 'OK' : `넘침 ${r.sh}/${r.ih}`} | ${r.inner?.join(', ') || '-'} |`);
for (const t of THEMES) {
  const n = rows.filter((r) => r.theme === t).length, b = bad.filter((r) => r.theme === t).length;
  console.log(`${t}: 화면 ${n}개 중 ${b ? `안 맞는 곳 ${b}` : '모두 통과'}`);
}
console.log(bad.length ? `\n안 맞는 화면 ${bad.length}곳` : '\n모든 화면 통과(테마 ' + THEMES.join(' · ') + ')');
// 누르는 칸 44px 보고(strict에 걸린 것은 위에서 이미 실패로 셈)
const tapRows = [...tapAll.entries()].sort((a, b) => b[1].n - a[1].n);
console.log(`\n누르는 칸 ${TAP}px 미달(작은 쪽, 모든 화면 합): ${tapRows.length ? tapRows.length + '종' : '없음'}`);
for (const [k, v] of tapRows.slice(0, 40)) console.log(`- ${v.strict ? '[실패] ' : ''}${k} 「${v.text}」 최소 ${v.min}px · ${v.n}번 · ${[...v.screens].slice(0, 3).join(' / ')}`);
process.exit(bad.length ? 1 : 0);
