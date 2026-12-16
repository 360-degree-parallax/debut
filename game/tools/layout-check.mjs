// 한 화면 규칙(DEC-082) 검사: 여러 화면 크기에서 페이지 전체가 가로 · 세로로 넘치지 않는지.
// 쓰는 법: npm run build && npx vite preview --port 4173 &  →  node tools/layout-check.mjs [주소]
// 수첩 [멤버][관계][기록] · 나 [현황][회사][설정] 안쪽 탭(W05 · W06): 탭마다 한 번씩 + 터치 칸 44px 검사 · 폭 320~1363.
// 화면: 프롤로그 · 회사 이름 짓기 · 새 저장 첫 이틀(첫 출근 · 단체 인사 · 첫 일정 · 첫 결과 · DAY 2 방식 · DAY 2 LINK, DEC-114) · 개발자 도구 「옛 셀렉 흐름」 뒤 옛 흐름 전체 · 첫 7일 대화(DAY 1 · 1 확정 뒤 · 2 · 4 · 7: 말풍선 + 끝 버튼 44px 이상 · 화면 안, DEC-100) · 데뷔조 셀렉(목록 선발 · 5명 칸 · 면접 말풍선) · 첫날 팀 소개 카드 · 팀 카드에서 프로필 · 7일째 대표 보고 · 보충 후보 카드 · (빠른 시작) 탭 다섯 · 나 저장 칸 · 나 플레이 기록 칸 · 출석 체크(달력 · 광고 자리 · 출석 뒤) · 상점(매니저 패스, DEC-139 · DEC-145) · 나이 확인(DEC-146) · AI 자유 대화(DEC-148: 나이 확인 자리 · 17세 잠금 · 입력줄 · 보낸 뒤 AI 꼬리표 · 안전 거름 · 대화권 없음 · 방 안 상점) ·
//       오늘(카드 겉 · 직접 일정 잡기 목록 · 대상 고르기(DEC-101) · 멤버 상세 · 오후 칸 미리 보기 · 진행 중 · 밤 요약, DEC-100) · 프로필 카드 · 선물 고르기 · 선물 반응 · 그룹명 투표 · 데뷔곡 제작(데모 · 편곡 · 곡 파트 · 정리 · 첫 결산) · 역할 회의 · 콘셉트 회의(센터 · 파트 다시 나누기 · 제작 예산(DEC-129 ②, 결재 · 보류) · 단톡 카드 · 타이틀곡 · 결과) · 회사 제안(승급 · 구조조정 · 투자) · 숙소 · 팬 이벤트(나 회사 칸: 숙소 품의 · 팬 이벤트 결과, DEC-129 ④) · 채팅 방 · 채팅 방 안 먼저 보내기(효과 한 줄, DEC-099) · 보낸 뒤 · 전화 창 · 통화 중 · 브리핑 피드(전체 · 메일 · 기사 · PULSE) · 올리기 시트 · 팬 계정 · 사진첩 · BUZZ · 사건 창 · 월말 결재 보고서(DEC-137: 꼭지 고르기 · 도장 · 붉은 펜 메모 · 첨부 열기) · 떠난 멤버 톡 · 활동 하루 · 순위 카드 · 활동 결산 · 탈퇴 대화(계약 조건 · 결과) · 기사 대응 · 라이브 실수 · 후속 톡 · 운동대회 초대 · 복면 예능 섭외.
// 선택지 효과 한 줄(.fx, DEC-099): 화면마다 숫자가 들어 있으면 오류로 셈.
// 테마는 흑백 하나(mono). 한 바퀴만 돈다. LAYOUT_THEMES=mono 로 이름만 바꿀 수 있음(이름은 보고 표시용).
// 그림 확인: LAYOUT_SHOTS=폴더 를 주면 390×844에서(LAYOUT_SHOT_W=320이면 320×568에서) 화면마다 PNG를 남김(커밋하지 않음).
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
// 공통 화면 계약(codex-ui-wireframes §공통 화면 계약): 320×568 · 375×667 · 390×844 · 430×932 · 768 · 1363
const ALL_SIZES = [[320, 568], [375, 667], [390, 844], [430, 932], [768, 1024], [1363, 800]];
const SIZES = process.env.LAYOUT_SIZE ? ALL_SIZES.filter(([sw]) => String(sw) === process.env.LAYOUT_SIZE) : ALL_SIZES; // 디버그용: LAYOUT_SIZE=390
// CI에서는 독립된 폭 세 개씩 검사한다. 한 폭이 실패해도 여섯 결과를 모두 남긴 뒤 실패한다.
// 실제 터치 기기는 항상 가로 뷰포트를 사용한다. 회전·터치 검사는 한 번만 실행한다.
// 아래 고정 폭 회귀 검사는 좁은 데스크톱 창까지 포함해 기존 6개 크기를 유지한다.
if (!process.env.LAYOUT_SIZE) {
  const result = await new Promise((resolve, reject) => {
    const mobile = spawn(process.execPath, ['tools/mobile-landscape.mjs', URL_], { stdio: 'inherit' });
    mobile.on('error', reject);
    mobile.on('exit', code => resolve(code ?? 1));
  });
  if (result !== 0) process.exit(1);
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
const STRICT = '.mtabs button, .choices .choice, .newspane button, .newspane summary, .post button, .post input, .postsheet button, .pf-choice, .modal .opt, .vn-ctl, .vn-next, .tile, .wcard, .mainbtn, .studio .st-go, .studio .st-first, .studio .st-job > button:first-child, .studio .st-job > button + button, .studio .st-days button, .st-call button, .fchip, .pickback, .hm-n, .hm-slot, .hm-note, .hm-menu, .hm-reward, .hm-menu-list button, .hm-res, .hm-hero, .hm-sechead button, .chat-ai-btn, .chat-ai-input, .ai-report';
const THEMES = (process.env.LAYOUT_THEMES ?? 'mono').split(',').map((t) => t.trim()).filter(Boolean);
const SHOTS = process.env.LAYOUT_SHOTS;
const SHOT_W = Number(process.env.LAYOUT_SHOT_W ?? 390); // 그림을 남길 너비(기본 390 · 작은 화면은 320)
if (SHOTS) (await import('node:fs')).mkdirSync(SHOTS, { recursive: true });

// ── 기다림 도우미(고정 sleep 대신 실제 조건을 기다림) ──
/** 게임 시계 손잡이(개발 빌드의 window.__debutClock, App.tsx). 시간에 따라 사라지는 줄(예약 확인 등)을 볼 때 잠깐 멈춤. 없으면 아무것도 안 함. */
const clockPause = (page) => page.evaluate(() => window.__debutClock?.pause());
const clockResume = (page) => page.evaluate(() => window.__debutClock?.resume());
/** 화면이 그려질 때까지: 두 프레임 + 한 틱(Preact 다시 그리기 · 이벤트 뒤처리가 끝남). */
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0)))));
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
    if (!bar || !hb.height) probs.push('공통 상단바 없음');
    if (bar) {
      if (hb.height !== 88) probs.push('상단바 높이 변경 '+hb.height);
      for (const key of ['menu','note','res']) {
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
  if (!(await dock.evaluate((e) => e.open))) await page.locator('.devdock > summary').click();
  await page.getByRole('button', { name: label }).first().click();
  // 전화가 top layer로 열리면 뒤쪽 메뉴를 누르지 않고 검사 도구 자체를 접는다.
  await dock.evaluate(el=>{ el.open=false; });
  await page.waitForTimeout(120);
}

// 수첩: 하단 탭 줄에 없음(홈 A) — 홈 공통 상단바로 연다(TEAM 화면에도 같은 .nb-tabs가 있어 겹치지 않게)
async function openNote(page) {
  await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  await page.waitForTimeout(40);
  await page.locator('[data-home-note]:visible, .ph-dock .ph-glass button:last-child:visible').click();
  await page.waitForTimeout(60);
}

// 홈 A 상세 화면(주간 일정 · 메일 · PULSE · 제안)이 떠 있으면 뒤로(‹)로 홈까지
// 홈 A 재화 · 능력치 시트 열기 · 닫기
async function openRes(page) { await page.locator('[data-home-res]:visible, .ph-wallet > button:first-child:visible').click(); await page.waitForTimeout(80); }
async function closeRes(page) { if (await page.locator('.hm-sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(60); } }
const reviewBack = '.home-a [data-review] .wr-top button:first-child';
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
async function homeBack(page, overview = true) {
  if (await page.locator(reviewBack).isVisible()) await page.locator(reviewBack).click();
  for (let i = 0; i < 4 && (await page.locator('.hm-detail .pickback').count()); i++) { await page.locator('.hm-detail .pickback').first().click(); await page.waitForTimeout(60); }
  if (overview && await page.locator('.ph-goal').isVisible()) await page.locator('.ph-goal').click();
}

// LINK 첫 화면은 위 탭 셋(친구 · 대화 · 사진첩). 새 연락은 대화 탭 맨 위 묶음. 방 줄(.chat-room)은 대화 · 친구 탭에 있어, 찾는 칸이 보일 때까지 탭을 옮긴다.
async function openLink(page, sel = '.chat-room') {
  await page.locator('.mtabs button', { hasText: 'LINK' }).click();
  await chatBack(page); // 앞 장면에서 열어 둔 방은 닫고 목록으로
  for (const t of ['chats', 'friends']) {
    if (await page.locator(sel).count()) return;
    const b = page.locator(`[data-lk-tab=${t}]`);
    if (await b.count()) { await b.click(); await page.waitForTimeout(40); }
  }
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
  const page = await ctx.newPage();
  // 답장 칩은 초안만 바꾸고 「보내기」로 한 번 보냄. 아래 오래된 흐름 검사는 칩을 누르면 바로 답하는 걸 가정하므로, 칩 클릭 직후 보내기까지 눌러 줌(칩 → 초안 → 보내기 자체는 LINK 검사에서 따로 봄).
  {
    const LP = Object.getPrototypeOf(page.locator('body'));
    if (!LP.__chipSend) {
      const click = LP.click; LP.__chipSend = true;
      LP.click = async function (...a) {
        const r = await click.apply(this, a);
        const sel = String(this).replace(/:not\(\.chat-first\)/g, '');
        if (/chat-opts/.test(sel) && /chat-opt/.test(sel) && !/chat-first|call-|\.vn /.test(sel) && !a[0]?.trial) {
          const send = this.page().locator('[data-lk-send]:not([disabled])');
          await this.page().waitForTimeout(30);
          if (await send.count()) await send.first().evaluate((el) => el.click()); // DEV 단추가 보내기 칸을 가릴 수 있어 직접 누름
        }
        // 새 연락 줄은 읽음 없는 미리보기부터 열림 — 오래된 흐름 검사는 방을 열려는 것이므로 「대화 열기」까지 눌러 줌(미리보기 자체는 LINK 검사에서 따로 봄)
        if (/chat-room/.test(sel) && !this.page().__keepPreview && !a[0]?.trial) {
          const open = this.page().locator('[data-lk-act=open]');
          await open.first().waitFor({ state: 'attached', timeout: 400 }).catch(() => {});
          if (await open.count()) await open.first().evaluate((el) => el.click());
        }
        return r;
      };
    }
  }
  lastPage = page;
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
  await page.goto(URL_ + '?dev&seed=12345'); // 고정 시드(App.tsx 개발 모드 ?seed) — 판이 매번 같아야 검사가 안 흔들림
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
    for (const sel of ['.hero-m', '.tile']) { // 시간 칸 · 멤버 얼굴도 화면 안에서 눌리는지
      const e = page.locator(sel).first();
      if (await e.count()) { const eb = await e.boundingBox(); if (!eb || eb.y + eb.height > h + 1) errs.push(`${name}: ${sel}가 화면 밖`); }
    }
  };
  const doPrologue = async (tag) => {
    await rec(`프롤로그${tag}`);
    await adv(); // 비주얼 노벨: 줄을 끝까지 넘겨야 입력 칸 · 버튼이 뜸
    await rec(`프롤로그 입력${tag}`);
    await page.locator('.pro-field input').fill('한결');
    await page.locator('.pro-field button', { hasText: '여성' }).click();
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
        const labs = (await page.locator('.sl-drawer .nb-tabs button').allInnerTexts()).map((t) => t.trim().slice(0, 2)).join(',');
        if (labs !== '업무,멤버,관계,기록,대본') errs.push(`${name}: 장면 속 수첩 탭이 다름 (${labs})`);
        for (const t of ['업무', '멤버', '대본']) { await page.locator('.sl-drawer .nb-tabs button', { hasText: t }).click(); await page.waitForTimeout(60); await rec(`${name} 장면 속 수첩 ${t}`); }
        await page.locator('.sl-close').click();
        await page.waitForTimeout(60);
        if (await page.locator('.sl-drawer').count()) errs.push(`${name}: 장면 속 수첩 닫기가 안 됨`);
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
  // 연락(.st-call): 하루 도중 뜨는 일정 변경 전화. 기록하고 「기존 일정 유지」(둘째 버튼)로 답함
  const studioCall = async (name) => {
    if (!(await page.locator('.st-call').count())) return false;
    await rec(`${name} 연락(일정 변경)`);
    const bs = page.locator('.st-call button:not([disabled])');
    await (await bs.count() > 1 ? bs.nth(1) : bs.first()).click();
    const confirmReply = page.locator(".a2-choices .a2-confirm");
    if (await confirmReply.count()) await confirmReply.click();
    await page.waitForTimeout(80);
    return true;
  };
  // 하루 진행: 급한 사건 · 연락에 답하며 즉시 진행
  const studioRun = async (name) => {
    for (let i = 0; i < 6 && ((await page.locator('.run').count()) || (await page.locator('.st-call').count())); i++) {
      await closeUrgent0();
      if (await studioCall(name)) continue;
      if (await page.locator('.run').count()) await dev(page, '즉시 진행');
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
  // 새 저장: 첫 화면 이름 · 성별(사용자 2026-12-13) → 프롤로그(Codex DAY 1 대본, 회사 이름 고정): 도착 → SET 2 첫 선택 → 출근
  await rec(await page.locator('.start-form').count() ? '첫 화면(이름 · 성별)' : '첫 화면(안 보임)');
  if (await page.locator('.start-form button.start-go:disabled').count() !== 1) errs.push('첫 화면: 비어 있을 때 시작 버튼이 안 잠김');
  await page.locator('.start-form input').fill('한결');
  await page.locator('.start-form .pro-gender button', { hasText: '여성' }).click();
  await inView('첫 화면', '.start-form button.start-go');
  await page.locator('.start-form button.start-go').click();
  await page.waitForTimeout(80);
  await rec('프롤로그');
  await fwGo(); // 도착 장면 끝 → SET 2
  await page.waitForTimeout(80);
  await adv();
  await rec('프롤로그 질문');
  await page.locator('.fw-acts .choice').first().click();
  await page.waitForTimeout(60);
  await adv();
  await fwGo(); // 출근한다
  await page.waitForTimeout(100);
  await adv();
  await rec(await page.locator('.t4-intro[data-step="door"]').count() ? '첫 출근' : '첫 출근(안 열림)');
  await adv();
  await page.locator('.t4-intro .choices .choice').first().click(); // 연습실 문 열기 → 전화(매니저 이름)
  await page.waitForTimeout(80);
  await adv();
  await rec('연습실 전화');
  if (await page.locator('.t4-name input').count()) errs.push('전화: 첫 화면에서 이름을 지었는데 이름 칸이 또 나옴');
  await fwGo(); // 전화 → 전화 뒷이야기
  await page.waitForTimeout(80);
  await adv();
  await fwGo(); // 전화 뒷이야기 → 첫 만남
  await page.waitForTimeout(80);
  await adv();
  if (await page.locator('.fw-acts .choice').count()) { // Codex DAY 1 대본(#17)부터 첫 만남 인사 고르기가 없을 수 있음 — 있으면 찍고 고름
    await rec('첫 만남 인사 고르기');
    await page.locator('.fw-acts .choice').first().click();
    await page.waitForTimeout(60);
    await adv();
  }
  const cinemaMeet = await page.evaluate(() => matchMedia('(min-width:768px), (orientation:landscape)').matches);
  const profileButtons = page.locator('.t4-intro .meet-profiles button:visible');
  if (await profileButtons.count() !== (cinemaMeet ? 0 : 4)) throw Error('단체 첫 만남 프로필 노출 오류');
  await rec(cinemaMeet ? '단체 인사(일정만)' : '단체 인사(네 명)');
  await inView('단체 인사', '.t4-intro .choices .choice');
  if (!cinemaMeet) {
    await profileButtons.first().click();
    await page.waitForTimeout(340);
    await rec(await page.locator('.pf-card').count() ? '단체 인사 프로필' : '단체 인사 프로필(안 열림)');
    if (await page.locator('.pf-x').count()) await page.locator('.pf-x').click();
  }
  await adv();
  await page.locator('.t4-intro .choices .choice').first().click(); // → 오늘 일정 (그룹 이름은 15시)
  await page.waitForTimeout(80);
  await adv();
  for (let i = 0; i < 8 && !(await page.locator('.studio, .tile').count()); i++) {
    await adv();
    const c = page.locator('.t4-intro .choices .choice');
    if (!(await c.count())) break;
    await c.first().click(); // 마지막은 오늘 일정 열기
    await page.waitForTimeout(100);
  }
  await closeUrgent0();
  // openWeekly()로 진입 오류를 가리지 않는다. 첫 화면은 편집기나 하루 요약이 아닌 월~금 다섯 요일이다.
  const checkWeekEntry=async label=>{
    const grid=page.locator('.studio .wg:not(.wg-edit):visible, .studio .fw8-grid:visible');
    if(await grid.count()!==1 || await grid.locator('.wg-row:not(.wg-label), .fw8-row:has(b)').count()!==5)
      errs.push(label+' 첫 편성에서 주간표가 바로 열리지 않음');
    if(await grid.locator('[data-day="5"],[data-day="6"]').count())errs.push(label+' 주말 편성 칸 노출');
    if(await grid.locator('.wk-grid').count()){
      const bounds=await grid.locator('.wk-grid').evaluate(el=>[el.clientWidth,el.scrollWidth]);
      if(bounds[1]>bounds[0]+1)errs.push(label+' 주간표 가로 넘침');
      if(await grid.locator('.wk-grid [data-col]').count()!==5)errs.push(label+' 평일 열 개수 확인');
      if(await grid.locator('.wk-cast button').count()!==4)errs.push(label+' 멤버 체력 표시 확인');
    }
    if(await page.getByText('오늘 일정 2건 편성하고 확인하기').count())errs.push(label+' 일간 자동 편성 노출');
  };
  await checkWeekEntry('DAY 1');
  await rec('첫 편성 · 주간표');
  if(await page.locator('.studio .wg').count()){
    const future=page.locator('.wg-row:not(.current) button[data-day]:enabled').first();
    if(!await future.count())errs.push('첫 주에 오늘 이외의 편집 가능한 업무 칸이 없음');
    else {
      const d=Number(await future.getAttribute('data-day'));
      await page.locator('.tutorial-focus button').first().click({timeout:800}).catch(()=>{});
      await future.click();
      const editor=page.locator('.wg-edit');
      if(!(await editor.locator('header b').innerText()).includes('DAY '+(d+1))||
         !await editor.locator('.wg-cards button').count())errs.push('다른 요일 편집기 진입 실패');
      await editor.locator('header button').first().click();
      await checkWeekEntry('다른 요일 취소 후');
    }
  }
  if (await isStudio()) {
    await coachRec();
    await studioFill('첫 일정', 0);
    await page.locator('.studio .st-go').first().click();
    if(await page.locator('.pf42 .pf-start').count())await page.locator('.pf42 .pf-start').click();
    await page.waitForTimeout(80);
    if(await page.locator('.fw.tut[data-scene="d1.rehearsal"]').count()) await tutClear('첫 합동 연습');
    await studioRun('첫 일정');
  } else {
    await mainBtnVisible('첫 일정');
    await coachRec(); // 튜토리얼 강조 1단계: 오전 칸
    await page.locator('.tile:not(.locked)').first().click(); // 오전 칸 → 카드 목록
    await page.waitForTimeout(60);
    await rec(await page.locator('.wcard').count() ? '첫 일정 카드(첫 합동 연습)' : '첫 일정 카드(없음)');
    await coachRec(); // 2~3단계: 카드 고르기 · 넣기
    await coachTap('card');
    await page.locator('.mainbtn:not([disabled])').first().click();
    await page.waitForTimeout(60);
    await rec('첫 일정(오전만 채움)');
    await mainBtnVisible('첫 일정(오전만 채움)');
    await coachRec(); // 4단계: 하루 시작
    await page.locator('.mainbtn.go').first().click(); // 오후는 비워 둠
    await page.waitForTimeout(80);

  }
  for (let i = 0; i < 4 && (await page.locator('.run').count()); i++) { await closeUrgent0(); if (await page.locator('.run').count()) await dev(page, '즉시 진행'); }
  await page.waitForTimeout(80);
  await rec(await page.locator('.t4-rec').count() ? '첫 결과(오늘 기록)' : '첫 결과(기록 안 보임)');
  if (await page.locator('.more-results').count()) { // 결과 카드(DEC-135 P2): 큰 요약 → 한 줄 → 접힌 자세히. 숨김 값 이름이 없어야 함
    await page.evaluate(() => { document.querySelector('.more-results').open = true; document.querySelectorAll('.vn[role=dialog]').forEach((e) => { e.dataset.was = e.style.display; e.style.display = 'none'; }); document.querySelector('.more-results').scrollIntoView({ block: 'start' }); }); // 튜토리얼 덮개가 눌림을 막을 수 있어 직접 엶 · 그림용으로 잠깐 가림
    await page.waitForTimeout(60);
    await rec(await page.locator('.more-results .rcard .rs').count() ? '결과 카드(요약)' : '결과 카드(요약 없음)');
    if (await page.locator('.more-results .rs-more > summary').count()) { await page.evaluate(() => { document.querySelector('.more-results .rs-more').open = true; }); await rec('결과 카드(자세히 펼침)'); }
    const hid = await page.evaluate(() => /라포|가드|케미|콤비|크랙|충성|기질|화법|포텐|성공 ?확률/.test(document.querySelector('.more-results')?.textContent ?? ''));
    if (hid) errs.push('결과 카드: 숨김 값 이름이 보임');
    await page.evaluate(() => { document.querySelector('.more-results').open = false; document.querySelectorAll('.vn[role=dialog]').forEach((e) => { e.style.display = e.dataset.was ?? ''; }); });
  }
  // 첫 주에는 같은 날에도 시간표와 정산이 여러 번 열린다. 현재 열린 화면에서 한 단계씩 진행한다.
  const walkWeek = async (until) => {
    const checkScreen = guardScreen();
    for (let step = 0; step < 300; step++) {
      await settle(page);
      await chapterSkip();
      const day = Number((await page.locator(".hm-day").evaluateAll(nodes=>nodes[0]?.getAttribute("data-game-day")))??NaN);
      const name = 'DAY ' + day;
      const repeats = await checkScreen(name);
      if (until === 'week' && day === 8) {
        const report = page.getByRole('button', { name: '보고 마치기' });
        if (await report.isVisible()) {
          await rec('첫 주 보고');
          await inView('첫 주 보고', '.wbook button.primary');
          await report.click();
          await settle(page);
        }
        await rec('DAY 8 출근');
        await page.locator('.photo-home .ph-hello').waitFor();
        if(await page.locator('.wm-opt,.wm-apply,.wm-change').count())errs.push('DAY 8 주간 목표 선택창 노출');
        await page.locator('.ph-dock [data-home-weekly]').click();
        await checkWeekEntry('DAY 8');
        await rec('DAY 8 주간표');
        await homeBack(page, false);
        await page.locator('.photo-home .ph-hello').waitFor();
        const checkArt=async path=>{
          const loaded=await page.locator('.photo-home').evaluate(async (el,path)=>{
            const url=getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
            if(!url?.includes(path))return false;
            const image=new Image();
            image.src=url;
            return image.decode().then(()=>image.naturalWidth>0,()=>false);
          },path);
          if(!loaded)errs.push('HOME 배경 로드 실패 '+path);
        };
        await checkArt('first-takes/T20');
        await rec('DAY 8 인물 홈');
        await page.locator('.ph-switch').click();
        await page.locator('.ph-cast').waitFor();
        if(await page.locator('.ph-cast button').count()!==4)errs.push('연습실 멤버 네 명 확인');
        await checkArt('studio/day');
        await rec('DAY 8 연습실');
        await page.locator('.ph-switch').click();
        await page.locator('.ph-hello').waitFor();
        return;
      }
      if (await page.locator('.tab-today .fw.tut:visible').count()) { await tutClear(name, false); continue; }
      if (until === 'morning' && day === 2) return;
      if (until === 'link' && (await page.locator('.t4-link').isVisible() ||
          await page.locator('.chat-opts .chat-opt').count() === 3 && await page.locator('.chat-title', { hasText: '표승재' }).count())) return;
      if (repeats === 1) await rec(name + ' 진행 ' + step);
      if (await page.locator('.st-call:visible').count() && await studioCall(name)) continue;
      if (await page.locator('.modal:not(.wide)').count()) { await closeUrgent0(); continue; }
      // 데스크톱은 비활성 탭의 마지막 화면까지 보여 준다. 현재 탭 안의 버튼만 누른다.
      const finish = page.locator('dialog[open] .ws-link', { hasText: '그대로 하루 마치기' });
      if (day > 2 && await finish.isVisible()) { await finish.click(); continue; }
      const manual=page.locator('.tab-chat .chat-log[data-step="manual"]:visible,dialog[open] .chat-log[data-step="manual"]:visible').first();
      if(await manual.isVisible()){
        await manual.evaluate(el=>el.click());
        continue;
      }
      const action = await page.evaluate(() => {
        const selectors = document.querySelector('.tab-chat')
          ? ['.tab-chat .chat-opts .chat-opt', '.tab-chat .chat-daygo']
          : ['dialog[open] .we-go', 'dialog[open] .we-choice', 'dialog[open] .ws-go',
             '.vn .choice', '.vn .chat-opt', '.pf-start', '.ws-go', '.mainbtn.go', '.we-room .we-go', '.studio .st-go'];
        return selectors.find(sel => [...document.querySelectorAll(sel + ':enabled')].some(b => b.offsetWidth));
      });
      if (action) {
        await page.locator(action + ':enabled:visible').first().click({ timeout: 3000 });
        if (action.includes('chat-opt')) await chatIdle(page);
      } else if (await page.locator('.tab-chat, .tab-pulse').count()) {
        await chatIdle(page);
        if (!(await page.locator('.tab-chat .chat-opts .chat-opt:visible, .tab-chat .chat-daygo:visible').count()))
          await page.locator('.mtabs button', { hasText: 'HOME' }).click();
      } else if (await page.locator('.run:visible').count()) await dev(page, '즉시 진행');
      else if (await page.locator('.studio .st-go:visible, [data-home-weekly]:visible').count() && await isStudio()) await studioFill(name);
      else await page.waitForTimeout(180);
    }
    throw Error('첫 주 진행 한도 초과 ' + until);
  };
  const pulseGateTab = page.locator('.mtabs button', {hasText:'PULSE'});
  const checkPulseGate = async (day, label) => {
    if (!(await pulseGateTab.isDisabled()) || !(await pulseGateTab.textContent()).includes(label)
        || await page.locator('[data-news="pulse"]').count()) errs.push(day + ' PULSE 조기 노출 또는 잠금 안내 누락');
  };
  await checkPulseGate('DAY 1', 'DAY 2');
  await tutClear('DAY 1 밤');
  await coachRec();
  await walkWeek('morning');
  if (!seenTut.has('d1.name')) errs.push('DAY 1 그룹 이름 장면이 열리지 않음');
  await checkPulseGate('DAY 2 아침', '연습 후');
  await rec('DAY 2 아침');
  await tutClear('DAY 2 아침');
  if (await isStudio()) {
    await coachRec();
    await studioFill('DAY 2 방식', 0);
    await page.locator('.studio .st-go').first().click();
    if(await page.locator('.pf42 .pf-start').count())await page.locator('.pf42 .pf-start').click();
    await page.waitForTimeout(80);
    await studioRun('DAY 2');
  } else {
    await coachRec();
    await page.locator('.tile:not(.locked)').first().click();
    await page.waitForTimeout(60);
    await coachRec(); // 카드 고르기(DAY 2는 합동 연습 카드가 첫 칸이 아님)
    await coachTap('card');
    await page.locator('.mainbtn:not([disabled])').first().click(); // 카드 놓기 → 방식 고르기 목록
    await page.waitForTimeout(80);
    await rec(await page.locator('.choices .choice').count() >= 2 ? 'DAY 2 방식' : 'DAY 2 방식(목록 안 보임)');
    await coachRec();
    await page.locator('.choices .choice:not([disabled])').first().click();
    await page.waitForTimeout(60);
    await coachRec();
    await page.locator('.mainbtn.go').first().click();
    await page.waitForTimeout(80);
    for (let i = 0; i < 4 && (await page.locator('.run').count()); i++) { await closeUrgent0(); if (await page.locator('.run').count()) await dev(page, '즉시 진행'); }
    await page.waitForTimeout(80);
  }
  for (let i = 0; i < 4 && (await page.locator('.run').count()); i++) { await closeUrgent0(); if (await page.locator('.run').count()) await dev(page, '즉시 진행'); }
  await page.waitForTimeout(80);
  await walkWeek('link');
  if (await pulseGateTab.isDisabled()) errs.push('DAY 2 연습 뒤 PULSE 미해금');
  await rec(await page.locator('.t4-link').count() ? 'DAY 2 LINK' : 'DAY 2 LINK(안내 안 보임)');
  if (await page.locator('.t4-link').count()) await inView('DAY 2 LINK', '.t4-link .choices .choice'); // Codex DAY 1 대본(#17)부터 첫 LINK가 DAY 1 밤으로 옮겨 DAY 2 안내가 없을 수 있음
  await coachRec();
  if (await page.locator('.t4-link .choice.k-go').count()) { await page.locator('.t4-link .choice.k-go').click(); await page.waitForTimeout(100); }
  const contactLog=page.locator('.tab-chat .chat-log[data-step="manual"]:visible');
  for(let line=0;line<80&&await contactLog.isVisible();line++){
    await contactLog.evaluate(el=>el.click());
    await settle(page);
  }
  await rec(await page.locator('.chat-opts .chat-opt').count() ? 'DAY 2 LINK 방(답 고르기)' : 'DAY 2 LINK 방(답 안 보임)');
  // DAY 2 21:47 표승재 LINK(Codex 확정 원고 2026-12-13): 답 셋 → 전화. ①②는 매니저가 다시 걸어 바로 연결(통화 중 → 「통화 종료」), ③은 승재가 걸어 와 「받기」만. 끝나면 승재 방으로 돌아옴.
  // 화면 너비마다 다른 가지를 봄(좁은 폰 = ① 다시 발신, 768 이상 = ③ 승재가 걸어 옴). LAYOUT_D2=redial|ask|favor로 고정할 수 있음.
  {
    const pick = process.env.LAYOUT_D2 ?? (w >= 768 ? 'favor' : 'redial');
    const opts = page.locator('.chat-opts .chat-opt');
    if ((await opts.count()) === 3) {
      await opts.nth({ redial: 0, ask: 1, favor: 2 }[pick]).click();
      await page.waitForTimeout(150);
      if (pick === 'favor') {
        if (!(await page.locator('.call-modal').count())) errs.push('DAY 2 LINK: 승재 전화가 안 울림');
        else {
          await rec('DAY 2 전화 울림(승재가 걸어 옴)');
          if ((await page.locator('.ph-actions button').count()) !== 1) errs.push('DAY 2 전화 울림: 받기 버튼만 있어야 함');
          await inView('DAY 2 전화 울림', '[data-phone=answer]');
          await page.locator('[data-phone=answer]').click();
          await page.waitForTimeout(150);
        }
      }
      if (!(await page.locator('.call-modal').count())) errs.push(`DAY 2 LINK(${pick}): 통화 화면이 안 뜸`);
      else {
        await rec(`DAY 2 통화 중(${pick})`);
        await hearCall(page);
        await inView('DAY 2 통화 중', '[data-phone=end]');
        await page.locator('[data-phone=end]').click();
        await page.waitForTimeout(150);
        if (await page.locator('.call-modal').count()) errs.push('DAY 2 통화: 종료 뒤에도 통화 화면이 남음');
        // 데스크톱은 비활성 방도 옆에 남는다. 실제 선택된 탭의 복귀 동작을 확인한다.
        const home=await page.locator('.tab-today .wf-night .mainbtn.go').isVisible();
        const room=await page.locator('.tab-chat .chat-log').isVisible();
        if(home)await inView('DAY 2 통화 뒤 하루 마치기','.tab-today .wf-night .mainbtn.go');
        await rec(home ? `DAY 2 통화 뒤 정산(${pick})` : `DAY 2 통화 뒤 승재 방(${pick})`);
        if(!room&&!home)errs.push('DAY 2 통화 뒤: 정산이나 승재 방이 보이지 않음');
      }
    } else errs.push('DAY 2 LINK 방: 답이 셋이 아님');
  }
  // 통화가 끝난 승재 방에서 뒤로 가기 없이 스케줄로 갈 수 있어야 함(하루 마치기 · 밤 버튼이 닿음)
  if (await page.locator('.tab-chat .chat-log').isVisible()) {
    await page.locator('.chat-daygo').waitFor({ timeout: 8000 }).catch(() => {}); // 승재 뒷줄이 「입력 중」으로 나오는 동안은 안 보임
    if (!(await page.locator('.chat-daygo').count())) errs.push('DAY 2 통화 뒤: 방 안에 「스케줄로 · 하루 마치기」 버튼이 없음');
    else {
      await inView('DAY 2 통화 뒤', '.chat-daygo');
      await page.locator('.chat-daygo').click(); await page.waitForTimeout(100);
      if (!(await page.locator('.pane-today').count()) || !(await page.locator('button:has-text("하루 마치기"), .wf-night .mainbtn.go').count())) errs.push('DAY 2 통화 뒤: 스케줄로 갔는데 하루 마치기 · 밤 버튼이 안 보임');
      for (let i = 0; i < 4 && (await page.locator('.coach-skip').count()); i++) { await page.locator('.coach-skip').first().click(); await page.waitForTimeout(150); } // 튜토리얼 강조는 끔(아래 탭을 가리지 않게)
    }
  }
  await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  await walkWeek('week');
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
    await openRes(page); // 홈 A: 본업 평균 · 인기 · 다음 문은 재화 · 능력치 시트 안
    const goalPop = (await page.locator('.hm-goal p', { hasText: '인기' }).count()) > 0;
    if (!goalPop) errs.push('압박: 재화 시트 목표 줄에 인기 기준이 안 보임');
    if (!(await page.locator('.hm-goal .st-meter').count())) errs.push('인지도 문: 재화 시트에 「다음 문」 막대가 안 보임');
    else if (!(await page.locator('.hm-goal .st-meter i').count()) || ((await page.locator('.hm-goal .st-meter').first().textContent()) ?? '').trim()) errs.push('인지도 문: 막대 칸이 없거나 칸에 글자가 있음(숫자 노출?)');
    await rec(goalPop ? '압박 재화 시트 목표 줄(인기)' : '압박 재화 시트 목표 줄(인기 안 보임)');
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
    await rec(await page.locator('.vn').count() ? '압박 인기 부족 평가(대표 한마디)' : '압박 인기 부족 평가(안 열림)'); // rec이 끝에 대사를 끝까지 넘김
    const evOpen = await page.locator('.evs').count();
    if (!evOpen) errs.push('압박: 평가 도장 화면이 안 열림');
    else {
      await rec('압박 인기 부족 평가 도장');
      if (!(await page.locator('.evs-rows').innerText()).trim()) errs.push('압박: 평가 줄이 비어 있음');
      await page.locator('.evs button.primary, .vn .choice').first().click().catch(() => {});
      await page.waitForTimeout(60);
    }
  }
  // ── DEC-131 목표 미리 알기(새 저장): 홈 예보 꼬리표(↓) · 모의 평가 장면 ──
  {
    await dev(page, '압박: 데뷔 목표(인기 줄)');
    await dev(page, '예보: ↓ (인기 평평)');
    await homeBack(page);
    await openRes(page); // 홈 A: 예보 꼬리표는 재화 시트의 목표 줄 옆
    const tag = page.locator('.hm-sheet .fc-tag.fc-down');
    if (!(await tag.count())) errs.push('예보: 재화 시트 인기 줄 옆에 ↓ 꼬리표가 안 보임');
    await rec(await tag.count() ? '예보 재화 시트(↓ 꼬리표)' : '예보 재화 시트(꼬리표 안 보임)');
    if (await tag.count()) {
      await tag.first().click(); await page.waitForTimeout(40);
      if (!(await page.locator('.fc-hint').count())) errs.push('예보: 꼬리표를 눌러도 도움말 한 줄이 안 열림');
      await rec('예보 재화 시트(도움말 한 줄)');
      const txt = await page.locator('.hm-sheet .fc').first().innerText();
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
      await page.locator('.mock .primary').click().catch(() => {});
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
      if (!(await page.locator('.po-title').count())) errs.push('POST 제안 상세: 제목이 안 보임');
      if (!(await page.locator('.po-net dd, .po-note-line').count())) errs.push('POST 제안 상세: 정산 줄이 없음');
      await rec('POST 제안 상세');
      await page.locator('.po-back').click();
      await page.waitForTimeout(40);
      if ((await page.locator(`.po-row[data-case="${caseId}"]`).count()) !== 1) errs.push('POST 메일함: 같은 제안이 한 줄이 아님');
      await page.locator(`.po-row[data-case="${caseId}"]`).click();
      await page.waitForTimeout(60);
      const acc = page.locator('.po-foot .po-btn.main');
      if (await acc.count() && !(await acc.isDisabled())) {
        await acc.click();
        await page.waitForTimeout(80);
        if (await page.locator('.po-moves').count()) {
          await rec('POST 일정 조정');
          await page.locator('.po-foot .po-btn.main').click(); // 첫 후보로 옮기고 수락
          await page.waitForTimeout(80);
        }
        if (!(await page.locator('.po-sheet').count())) errs.push('POST 확정: 확정서(.po-sheet)가 안 열림');
        else {
          await rec('POST 확정서(확인)');
          await page.locator('.po-foot .po-btn.main').click();
          await page.waitForTimeout(100);
          if (!(await page.locator('.po-stamp[data-on="yes"]').count())) errs.push('POST 확정서: 확정했는데 도장이 안 찍힘');
          await rec('POST 확정서(도장)');
          await page.locator('.po-foot .po-btn.main').click(); // 메일함으로
          await page.waitForTimeout(60);
          if (!(await page.locator(`.po-row[data-case="${caseId}"][data-state="booked"]`).count())) errs.push('POST: 확정한 제안이 「확정」 한 줄로 안 남음');
          await rec('POST 메일함(확정 뒤)');
        }
      } else {
        await rec('POST 제안 상세(수락 막힘)');
        await page.locator('.po-back').click();
      }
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
      const hero = await page.locator('.hm-hero').first().boundingBox();
      const goBox = await page.locator('.home-a .mainbtn').first().boundingBox();
      if (h >= 700 && (!hero || hero.y + hero.height > h)) errs.push('홈 A: 대표 사건이 첫 화면에 다 안 들어옴');
      if (h >= 800 && (!goBox || goBox.y + goBox.height > h)) errs.push('홈 A: 하루 시작 버튼이 첫 화면 밖');
      await openRes(page);
      for (const [sel, nm] of [['.hm-sheet .sband', '등급 · 멤버 점수'], ['.hm-sheet .hm-goal', '본업 평균 · 인기'], ['.hm-sheet [data-studio-meter]', '남은 분 · 기력']]) {
        if (!(await page.locator(sel).count())) errs.push(`홈 A 재화 시트: ${nm}이 없음`);
      }
      await closeRes(page);
      await postFlow();
      await homeBack(page);
      // 들어온 제안(대표 사건) → 전체 화면 상세 → 「일정에 넣기」 → 확인 바텀시트(취소하면 그대로) → 넣기(한 번만 반영) → 홈
      if (await page.locator('.hm-hero[data-hero=offer]').count()) {
        const filled0 = await page.locator('.hm-slot.filled').count();
        await page.locator('.hm-hero').first().click(); await page.waitForTimeout(80);
        if (!(await page.locator('.hm-detail').count())) errs.push('홈 A: 제안(대표 사건)을 눌러도 상세 화면이 안 열림');
        else {
          await rec('홈 A 제안 상세');
          if (await page.locator('.hm-detail .mainbtn:not([disabled])').count()) {
            await page.locator('.hm-detail .mainbtn').click(); await page.waitForTimeout(80);
            if (!(await page.locator('.hm-sheet [data-confirm-put]').count())) errs.push('홈 A: 일정에 넣기를 눌러도 확인 시트가 안 열림');
            else {
              await rec('홈 A 일정 넣기 확인 시트');
              await page.locator('.hm-confirm-acts .btn-secondary').click(); await page.waitForTimeout(60); // 취소
              if (await page.locator('.hm-sheet').count()) errs.push('홈 A: 확인 시트 취소가 안 닫힘');
              await homeBack(page);
              if ((await page.locator('.hm-slot.filled').count()) !== filled0) errs.push('홈 A: 확인 시트를 취소했는데 일정이 바뀜');
              await page.locator('.hm-hero').first().click(); await page.waitForTimeout(80);
              await page.locator('.hm-detail .mainbtn').click(); await page.waitForTimeout(80);
              const dropAsk = /연습을 뺄까요/.test(await page.locator('.hm-sheet').first().getAttribute('aria-label') ?? ''); // DEC-171 ③: 긴 카드는 연습을 빼고 넣음
              await page.locator('.hm-confirm-acts .btn-primary').click(); await page.waitForTimeout(100); // 넣기
              if (await page.locator('.hm-sheet').count() || await page.locator('.hm-detail').count()) errs.push('홈 A: 넣은 뒤 시트나 상세가 남음');
              if (dropAsk ? (await page.locator('.hm-slot.filled').count()) < 1 : (await page.locator('.hm-slot.filled').count()) !== filled0 + 1) errs.push(`홈 A: 제안을 넣었는데 일정 칸이 ${filled0}→${await page.locator('.hm-slot.filled').count()}(+1이어야 함)`);
              await rec('홈 A 제안 넣은 뒤');
            }
          } else await homeBack(page);
        }
      }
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
      if(!(await page.locator('.modal:not(.wide)').count()))break;
      await adv();
      const opt = page.locator('.modal .opt:not([disabled])');
      const ok = page.locator('.modal button.primary');
      if (await opt.count()) await opt.first().click();
      else if (await ok.count()) await ok.first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(250);
    }
  };
  // DEC-093 장면(운동대회 초대 · 복면 섭외 · 결과 · 탈퇴 대화)이 저절로 뜨면 쉼 · 확인으로 닫음
  const closeLife = async () => {
    for (let i = 0; i < 8; i++) {
      await adv(); // 비주얼 노벨: 마지막 줄 뒤에야 선택지가 뜸
      if (!(await page.locator('.modal :is(.life-exit, .life-annual)').count())) break;
      const opt = page.locator('.modal .life-exit .opt:not([disabled])');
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
  await rec(!(await page.locator('.modal .wbook').count()) ? '첫 주 보고(안 열림)' : await page.locator('.wbook .wb-growth').count() && await page.locator('.wbook .wb-goal').count() ? '첫 주 보고(성장 · 목표)' : '첫 주 보고(성장 · 목표 안 보임)');
  if (await page.locator('.modal .wbook').count()) await page.locator('.wbook button.primary').click();
  // 보충 후보 카드(DEC-081 규칙: 얼굴 · 첫인상 · 면접 답만): 한 명 빼고 길거리에서 만남
  await dev(page, '보충 후보 시험');
  if (await page.locator('.cand .sel-q').count() && !(await page.locator('.modal').count())) await page.locator('.cand .sel-q').first().click();
  await page.waitForTimeout(80);
  await rec(await page.locator('.cand').count() ? '보충 후보 카드' : '보충 후보 카드(안 열림)');
  await dev(page, '빠른 시작(시험 멤버)');
  // 소식 PULSE · BUZZ에 글이 쌓이게 사흘 넘김(급한 사건 창이 뜨면 첫 답으로 닫음)
  for (let i = 0; i < 3; i++) { await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife(); }
  for (const t of ['HOME', 'LINK', 'PULSE', 'POST', '수첩', 'TEAM']) {
    if (t === '수첩') await openNote(page); else await page.locator('.mtabs button', { hasText: t }).click();
    await page.waitForTimeout(80);
    await rec(`탭 ${t}`);
    const selector = { LINK:'.lk-tabs', PULSE:'.pu-subtabs', POST:'.po-filters', TEAM:'.tm .nb-tabs' }[t];
    if (selector) {
      const tabs = page.locator(selector + ':visible [role=tab]:enabled');
      const n = await tabs.count();
      const selected = () => tabs.evaluateAll(els => els.findIndex(el => el.getAttribute('aria-selected') === 'true'));
      const start = await selected();
      if (start < 0) { errs.push(t + ' 활성 탭 없음'); continue; }
      const rect = await tabs.first().boundingBox();
      if (!rect || Math.abs(rect.height-44)>0.5 || ((t!=='PULSE' && !(w>=1024 && t==='LINK')) && Math.abs(rect.y-140)>0.5))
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
    if (!(await page.locator('.home-a').count())) errs.push('홈 A: 홈 화면(.home-a)이 안 뜸');
    else {
      await rec('홈 A');
      for (const [sel, nm] of [['.hm-head', '윗줄'], ['.hm-res', '재화 줄'], ['.hm-hero', '대표 사건'], ['.hm-slots', '오늘의 일정 두 칸'], ['.home-a .mainbtn', '아래 큰 버튼']]) if (!(await page.locator(sel).count())) errs.push(`홈 A: ${nm}(${sel})이 없음`);
      if (await page.locator('.home-a .home-title, .home-a .hero, .home-a .hero-m, .home-a .tbrief, .home-a .contacts').count()) errs.push('홈 A: 옛 로고 · 상시 연습실 · 브리핑 카드 · 연락 줄이 남아 있음');
      if ((await page.locator('.hm-slot').count()) !== 2) errs.push('홈 A: 오늘의 일정 칸이 둘이 아님');
      await inView('홈 A', '.home-a .mainbtn');
      // 재화 · 능력치 시트(바텀시트 ①): 열기 → 숨김 값 이름 없음 → Esc로 닫으면 홈 그대로
      await page.locator('[data-home-res]:visible, .ph-wallet > button:first-child:visible').click();
      await page.waitForTimeout(80);
      if (!(await page.locator('.hm-sheet [data-res-sheet]').count())) errs.push('홈 A: 재화 줄을 눌러도 시트가 안 열림');
      else {
        await rec('홈 A 재화 · 능력치 시트');
        const inside = () => page.evaluate(() => !!document.activeElement?.closest('dialog.hm-sheet'));
        if (!await inside()) errs.push('재화 시트 열 때 초점 누락');
        for (const key of ['Shift+Tab','Tab']) {
          await page.keyboard.press(key);
          if (!await inside()) errs.push('재화 시트 밖으로 초점 이동 ' + key);
        }
        const hid = await page.evaluate(() => /라포|가드|케미|콤비|크랙|충성|기질|화법|포텐|성공 ?확률/.test(document.querySelector('.hm-sheet')?.textContent ?? ''));
        if (hid) errs.push('홈 A 재화 시트: 숨김 값 이름이 보임');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(60);
        if (await page.locator('.hm-sheet').count()) errs.push('홈 A 재화 시트: Esc로 안 닫힘');
        if (!await page.locator('[data-home-res]:focus').count()) errs.push('재화 버튼 초점 복귀 누락');
      }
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
          if (!(await page.locator('.home-a .hm-scroll').count()) || (await page.locator('.hm-detail').count())) errs.push(`홈 A: ${kind} 상세에서 뒤로 가도 홈으로 안 돌아옴`);
        }
      }
      // 대표 사건 · 일정 칸 → 전체 화면 · 뒤로
      if (await page.locator('[data-home-weekly]').count()) {
        await page.locator('[data-home-weekly]').click(); await page.waitForTimeout(80);
        await rec('홈 A 주간 일정(전체 화면)');
        await homeBack(page);
        if (!(await page.locator('.home-a .hm-scroll').count())) errs.push('홈 A: 주간 일정에서 뒤로 가도 홈이 안 보임');
      }
      // 하단 LINK = 대화 목록(방 안에 있었어도 목록으로)
      await page.locator('.mtabs button', { hasText: 'LINK' }).click();
      await page.waitForTimeout(80);
      if (await page.locator('.chat-log').count()) errs.push('홈 A: 하단 LINK를 눌렀는데 방이 열려 있음(목록이어야 함)');
      await page.locator('.mtabs button', { hasText: 'HOME' }).click();
    }
  }
  // LINK 첫 화면(친구 · 대화 · 사진첩 위 탭) · 전면 프로필 · 새 연락 묶음(미리보기는 읽음 처리 없음) · 사진첩 · 방 안(머리 이름 → 프로필)
  {
    await page.locator('.mtabs button', { hasText: 'LINK' }).click();
    await chatBack(page);
    await page.locator('[data-lk-tab=friends]').click();
    await page.waitForTimeout(80);
    await rec(await page.locator('.lk-friend .pfp').count() >= 3 && await page.locator('.lk-tabs button').count() === 3 ? 'LINK 친구 탭' : 'LINK 친구 탭(줄 · 탭 부족)');
    const bad = await page.evaluate(() => [...document.querySelectorAll('.lk-friend')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.dataset.friend)); // 상태 말풍선이 줄 밖으로 넘치면 안 됨
    if (bad.length) errs.push(`LINK 친구 탭: 줄이 가로로 넘침 — ${bad.join(',')}`);
    if (await page.locator('.lk-friend[data-friend]').count()) {
      const who = await page.locator('.lk-friend[data-friend]').first().getAttribute('data-friend');
      await page.locator(`.lk-friend[data-friend="${who}"]`).click();
      await page.waitForTimeout(120);
      await rec(await page.locator('.lkc [data-rel]').count() === 3 && await page.locator('.lkc-acts button').count() === 2 ? '프로필(전면 이미지)' : '프로필(값 · 버튼 부족)');
      const full = await page.evaluate(() => { const c = document.querySelector('.lkc-sheet'), i = document.querySelector('.lkc-bg'); if (!c || !i) return false; const a = c.getBoundingClientRect(), b = i.getBoundingClientRect(); return Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1; });
      if (!full) errs.push('프로필: 사진이 상세 영역 전체를 채우지 않음');
      for (const o of await page.evaluate(() => [...document.querySelectorAll('.lkc-acts button, .lkc-x, .lkc-plus')].map((e) => [e.className, Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)]))) if (o[1] + 0.5 < TAP) errs.push(`프로필: ${o[0]} ${Math.round(o[1])}px`);
      await page.locator('[data-lk-plus]').click(); await page.waitForTimeout(60);
      await rec('프로필 ＋(펼침)');
      const txt = await page.locator('.lkc').innerText();
      if (/케미|라포|가드|기질|화법|포텐|콤비|크랙|충성|성공 확률|undefined|NaN/.test(txt)) errs.push('프로필: 숨김 값 이름 · 깨진 값이 보임');
      if (await page.locator('.lkc-x').count()) { await page.locator('.lkc-x').click(); await page.waitForTimeout(60); }
    } else errs.push('LINK 친구 탭: 멤버 줄이 없음');
    // 업무 연락처(바깥 인물)도 같은 전면 프로필. 방이 아니라 프로필이 먼저 열려야 함
    const work = page.locator('.lk-friend[data-friend]').filter({ hasNot: page.locator('.stage-icon') });
    if (await work.count()) {
      await work.first().click(); await page.waitForTimeout(100);
      await rec(await page.locator('.lkc-work').count() ? '업무 연락처(프로필)' : '업무 연락처(프로필 안 열림)');
      if (!(await page.locator('.lkc-work').count())) errs.push('업무 연락처: 프로필이 안 열림');
      else { if (await page.locator('.lkc-x').count()) await page.locator('.lkc-x').click(); await page.waitForTimeout(60); }
    }
    await page.locator('[data-lk-tab=chats]').click();
    await page.waitForTimeout(80);
    await rec('LINK 대화 탭');
    // 새 연락 묶음: 줄을 눌러도 읽음 처리 없이 미리보기만 열림 → 「대화 열기」로 방에 들어감 → 배지가 하나 줄어듦
    const tabN = async () => Number((await page.locator('.mtabs button', { hasText: 'LINK' }).locator('.bn').first().textContent().catch(() => '0')) || 0); // 하단 LINK 탭 숫자(미리보기 중에는 위 탭이 안 보임)
    if (await page.locator('[data-lk-fresh] .chat-room').count()) {
      const before = await tabN();
      const head = page.locator('[data-lk-fresh-toggle]');
      await head.click(); await page.waitForTimeout(40);
      const folded = await page.locator('[data-lk-fresh] .chat-room').count() === 0;
      await head.click(); await page.waitForTimeout(40);
      if (!folded || await page.locator('[data-lk-fresh] .chat-room').count() === 0) errs.push('새 연락 묶음: 접기 · 펼치기가 안 됨');
      await rec('LINK 새 연락 묶음');
      page.__keepPreview = true;
      const row = page.locator('[data-lk-fresh] .chat-room').first();
      const room = await row.getAttribute('data-room');
      await row.click(); await page.waitForTimeout(100);
      if (await page.locator('.chat-log').count()) errs.push('새 연락: 줄을 누르자 방이 열려 읽음 처리됨(미리보기여야 함)');
      if (!(await page.locator('[data-lk-preview]').count())) errs.push('새 연락: 미리보기가 안 열림');
      else {
        await rec('LINK 새 연락 미리보기');
        for (const o of await page.evaluate(() => [...document.querySelectorAll('.lk-prev-acts button, .lk-prev-back')].map((e) => [e.className, Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)]))) if (o[1] + 0.5 < TAP) errs.push(`새 연락 미리보기: ${o[0]} ${Math.round(o[1])}px`);
        if (await tabN() !== before) errs.push(`새 연락 미리보기가 배지를 바꿈(${before} → ${await tabN()})`);
        if (await page.locator('.lk-prev-back').count()) { await page.locator('.lk-prev-back').click(); await page.waitForTimeout(60); }
        else await page.locator('[data-lk-fresh] .chat-room').first().click(); // 두 열: 목록으로 돌아갈 단추가 없음
        await page.locator(`[data-lk-fresh] .chat-room[data-room="${room}"]`).first().click().catch(() => {}); await page.waitForTimeout(80);
        await page.locator('[data-lk-act=open]').click(); await page.waitForTimeout(150);
        page.__keepPreview = false;
        if (!(await page.locator('.chat-log').count())) errs.push('새 연락: 「대화 열기」가 방으로 안 감');
        await chatBack(page);
        if (await page.locator('[data-lk-tab=chats]').count()) await page.locator('[data-lk-tab=chats]').click();
      }
    }
    // 사진첩 탭: 얻은 장면만 · 필터 · 중앙 카드
    await page.locator('[data-lk-tab=gallery]').click();
    await page.waitForTimeout(120);
    await rec('LINK 사진첩 탭');
    if (await page.locator('[data-gl-card]').count()) {
      const geo = await page.evaluate(() => { const s = document.querySelector('[data-gl-stage]').getBoundingClientRect(), c = document.querySelector('.gl-card.mid').getBoundingClientRect(); return { sw: s.width, sh: s.height, cw: c.width, ch: c.height }; });
      if (geo.cw > geo.sw * 0.77 || geo.ch > geo.sh * 0.93) errs.push(`사진첩: 중앙 카드가 너무 큼 ${Math.round(geo.cw)}×${Math.round(geo.ch)} / ${Math.round(geo.sw)}×${Math.round(geo.sh)}`);
      for (const o of await page.evaluate(() => [...document.querySelectorAll('.gl-chip, .gl-heart, .gl-arrow')].map((e) => [e.className, Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)]))) if (o[1] + 0.5 < TAP) errs.push(`사진첩: ${o[0]} ${Math.round(o[1])}px`);
      await page.locator('[data-gl-heart]').click(); await page.waitForTimeout(60);
      if (await page.locator('[data-gl-heart][aria-pressed=true]').count() !== 1) errs.push('사진첩: 하트가 안 켜짐');
      await page.locator('[data-gl-filter=heart]').click(); await page.waitForTimeout(60);
      if (!(await page.locator('[data-gl-card]').count())) errs.push('사진첩: 하트 필터에 하트한 장면이 없음');
      await page.locator('[data-gl-heart]').click(); await page.waitForTimeout(60); // 마지막 하트 해제 → 빈 목록
      if (!(await page.locator('[data-gl-empty]').count())) errs.push('사진첩: 마지막 하트를 풀어도 빈 안내가 없음');
      await page.locator('[data-gl-filter=all]').click(); await page.waitForTimeout(60);
      await page.locator('.gl-card.mid .gl-open').click(); await page.waitForTimeout(100);
      await rec('LINK 사진첩 확대');
      if (!(await page.locator('dialog.gl-view[open]').count())) errs.push('사진첩: 중앙 카드를 눌러도 확대가 안 열림');
      else { await page.keyboard.press('Escape'); await page.waitForTimeout(60); if (await page.locator('dialog.gl-view[open]').count()) errs.push('사진첩: Esc로 확대가 안 닫힘'); }
    } else if (!(await page.locator('[data-gl-empty]').count())) errs.push('사진첩: 얻은 장면이 없을 때 빈 안내가 없음');
    await page.locator('[data-lk-tab=chats]').click();
    await page.waitForTimeout(60);
    const plain = page.locator('.chat-room:not([disabled]):not([data-lk-fresh] .chat-room)');
    if (await plain.count()) {
      await plain.first().click();
      await page.waitForTimeout(120);
      await rec('LINK 방 안(머리 · 읽음 1)');
      if (await page.locator('[data-lk-open-card]').count()) {
        await page.locator('[data-lk-open-card]').click();
        await page.waitForTimeout(100);
        if (!(await page.locator('.lkc').count())) errs.push('방 머리 이름을 눌러도 프로필이 안 열림');
        else { await page.locator('.lkc-acts [data-lk-act=talk]').click(); await page.waitForTimeout(80); if (!(await page.locator('.chat-log').count())) errs.push('프로필 「1:1 대화」가 방으로 안 감'); }
      }
      await chatBack(page);
    }
  }
  // 수첩 [멤버][관계][기록] · 나 [현황][회사][설정](W05 · W06, DEC-102): 안쪽 탭마다 한 번씩, 터치 칸 44px 이상
  const tap44 = async (name) => {
    const small = await page.evaluate(() => [...document.querySelectorAll('.nb-tabs button, .nb-seg button, .nb-mcard, .nb-cell, .nb-row, .nb-back, .nb-x, .me-area, .me-more, .pf-acts button, .pf-tag')]
      .filter((e) => e.offsetParent !== null && !e.disabled).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => `${e.className.split(' ')[0]} ${Math.round(e.getBoundingClientRect().height)}px`));
    if (small.length) errs.push(`${name}: 터치 칸 44px 미만 — ${small[0]}`);
  };
  const nbTab = async (label) => { await page.locator('.nb-tabs').filter({ hasText: '업무' }).first().locator('button', { hasText: label }).click(); await page.waitForTimeout(60); };
  // TEAM(DEC-155 이후): 안쪽 탭 그룹 · 멤버 · 매니저 · 회사, 설정은 톱니(.tm-gear)로 열고 닫음
  const teamTab = async (label) => { if (!(await page.locator('.pane-me .nb-tabs').count())) await page.locator('.pane-me .tm-gear').click(); await page.locator('.pane-me .nb-tabs button', { hasText: label }).click(); await page.waitForTimeout(60); };
  const teamSettings = async () => { if (await page.locator('.pane-me .nb-tabs').count()) await page.locator('.pane-me .tm-gear').click(); await page.waitForTimeout(60); };
  await openNote(page);
  await page.waitForTimeout(60);
  // 홈은 인물별 기록, 장면 속은 대본과 업무를 바로 찾는 기존 수첩.
  const people = page.locator('.pane-note .nb-people button');
  const labels = await people.allTextContents();
  if (labels[0] !== '전체' || labels.length < 4 || await people.locator('*').count())
    errs.push('수첩 인물 탭은 전체와 이름만 표시해야 함');
  await tap44('수첩 인물 탭');
  await people.nth(1).click();
  if (await page.locator('.pane-note .nb-body h2').first().textContent() !== labels[1]+'의 기록')
    errs.push('수첩 선택한 멤버의 기록이 아님');
  await rec('인물별 수첩');
  await people.first().click();
  await nbTab('업무');
  const nbTabs = await page.locator('.nb-tabs').filter({ hasText: '업무' }).first().locator('button').allInnerTexts();
  if (nbTabs.map((t) => t.trim().slice(0, 2)).join(',') !== '업무,멤버,관계,기록,대본') errs.push(`수첩 탭 순서가 다름: ${nbTabs.join(',')}`);
  await rec(await page.locator('.nb-task .nb-leaf').count() >= 1 ? '수첩 업무(오늘 장)' : '수첩 업무(장 없음)');
  await tap44('수첩 업무');
  await nbTab('멤버');
  await rec(await page.locator('.nb-cards .nb-mcard').count() >= 3 ? '수첩 멤버(카드)' : '수첩 멤버(카드 수 안 맞음)');
  await tap44('수첩 멤버');
  await page.locator('.nb-mcard').first().click();
  await rec(await page.locator('.nb-detail').count() ? '수첩 멤버 상세' : '수첩 멤버 상세(안 열림)');
  await tap44('수첩 멤버 상세');
  await page.locator('.nb-back').click();
  await nbTab('관계');
  // U7 관계 지도(DEC-150): 지도 · 얼굴 · 선 · 단계 칩 · 공개 세 값, 선(넓은 투명 선) 누르면 상세, 목록 접이(안에 예전 묶음 · 목록)
  const nFaces = await page.locator('.nb-mapbox .nb-face').count();
  await rec(nFaces >= 3 && await page.locator('.nb-hit').count() === nFaces + (nFaces * (nFaces - 1)) / 2 ? `수첩 관계(지도 · 멤버 ${nFaces})` : `수첩 관계(지도 안 맞음 · 얼굴 ${nFaces})`);
  const mapBad = await page.evaluate(() => {
    const box = document.querySelector('.nb-mapbox')?.getBoundingClientRect();
    if (!box) return '지도 칸 없음';
    const bad = [...document.querySelectorAll('.nb-mapbox .nb-face, .nb-mapbox .nb-mchip, .nb-mapbox .nb-nums, .nb-mapbox .nb-ceo')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < box.left - 8 || r.right > box.right + 8 || r.top < box.top - 8 || r.bottom > box.bottom + 8; });
    const faces = [...document.querySelectorAll('.nb-mapbox .nb-face')].map((e) => e.getBoundingClientRect());
    let overlap = 0; for (let i = 0; i < faces.length; i++) for (let j = i + 1; j < faces.length; j++) { const a = faces[i], b = faces[j]; if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) overlap++; }
    const small = [...document.querySelectorAll('.nb-mapbox .nb-face, .nb-mapbox .nb-ceo')].filter((e) => { const r = e.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).length;
    return `${bad.length ? `지도 밖으로 나감 ${bad.length}` : ''}${overlap ? ` 얼굴 겹침 ${overlap}` : ''}${small ? ` 터치 칸 44px 미만 ${small}` : ''}`.trim();
  });
  if (mapBad) errs.push(`수첩 관계 지도: ${mapBad}`);
  const mapTxt = await page.locator('.nb-map').innerText();
  for (const w of ['케미', '라포', '가드', '콤비', '크랙', '충성']) if (mapTxt.includes(w)) errs.push(`수첩 관계 지도에 숨김 값 이름 「${w}」`);
  if (!/호감도/.test(mapTxt) || !/신뢰도/.test(mapTxt) || !/경계심/.test(mapTxt)) errs.push('수첩 관계 지도에 호감도 · 신뢰도 · 경계심이 안 보임');
  // 선 누르기: 투명 선 한가운데(위 칩 · 얼굴이 덮지 않는 곳)를 눌러 상세를 엶
  await page.locator('.nb-hit[data-edge^="pair:"]').first().dispatchEvent('click');
  await rec(await page.locator('.nb-relbox').count() ? '수첩 관계(지도 선 → 상세)' : '수첩 관계(지도 선 → 상세 안 열림)');
  await page.locator('.nb-relbox .nb-x').click();
  await page.locator('.nb-hit[data-edge^="mgr:"]').first().dispatchEvent('click');
  await rec(await page.locator('.nb-relbox').count() ? '수첩 관계(지도 매니저 선 → 상세)' : '수첩 관계(지도 매니저 선 → 상세 안 열림)');
  await page.locator('.nb-relbox .nb-x').click();
  // 얼굴 누르기 → 그 사람의 선 목록(44px 줄) → 상세
  await page.locator('.nb-mapbox .nb-face').first().click();
  const focusRows = await page.locator('.nb-focus .nb-row').count();
  await rec(focusRows === nFaces ? '수첩 관계(얼굴 → 그 사람 선 목록)' : `수첩 관계(얼굴 → 선 목록 수 안 맞음 ${focusRows})`);
  await tap44('수첩 관계 지도');
  await page.locator('.nb-focus .nb-row').first().click();
  if (!(await page.locator('.nb-relbox').count())) errs.push('수첩 관계: 얼굴 → 선 목록 줄이 상세를 못 엶');
  await page.locator('.nb-relbox .nb-x').click();
  await page.locator('.nb-mapbox .nb-face').first().click(); // 고르기 풀기
  // 회사(위 구석): 누르면 회사 칸, 줄 누르면 상세
  await page.locator('.nb-ceo').click();
  await page.locator('.nb-copanel .nb-row').first().click();
  await rec(await page.locator('.nb-relbox').count() ? '수첩 관계(지도 회사 → 상세)' : '수첩 관계(지도 회사 → 상세 안 열림)');
  await page.locator('.nb-relbox .nb-x').click();
  await page.locator('.nb-ceo').click();
  // 목록으로 보기(접이): 예전 묶음 · 목록이 그대로 있음
  if (await page.locator('.nb-maplist[open]').count()) errs.push('수첩 관계: 목록이 처음부터 열려 있음');
  await page.locator('.nb-maplist > summary').click();
  await page.locator('.nb-seg button', { hasText: '멤버 조합' }).click();
  await rec(await page.locator('.nb-seg button').count() === 3 ? '수첩 관계(목록으로 보기 · 멤버 조합)' : '수첩 관계(목록 묶음 안 맞음)');
  if (w >= 640) await page.locator('.nb-cell').first().click(); else await page.locator('.nb-pairs:not(.nb-show) .nb-row').first().click();
  await rec(await page.locator('.nb-relbox').count() ? '수첩 관계(목록 칸 자세히)' : '수첩 관계(목록 자세히 안 열림)');
  await tap44('수첩 관계');
  for (const g of ['매니저', '회사']) {
    await page.locator('.nb-seg button', { hasText: g }).click();
    await page.locator('.nb-maplist .nb-row').first().click();
    await rec(await page.locator('.nb-relbox').count() ? `수첩 관계(목록 ${g})` : `수첩 관계(목록 ${g}, 안 열림)`);
  }
  await nbTab('기록');
  await rec('수첩 기록');
  for (const f of ['미해결', '해결']) { await page.getByRole('tab', { name: f, exact: true }).click(); await rec(`수첩 기록(${f})`); }
  await tap44('수첩 기록');
  await nbTab('대본');
  await rec(await page.locator('.nb-replay-btn').count() ? '수첩 대본(지난 장면 목록)' : '수첩 대본(지난 장면 없음)');
  await tap44('수첩 대본');
  // DEC-153 N6: 지난 장면 다시 읽기 = 같은 VnStage를 읽기만으로(수첩 · 고르기 없음), 닫으면 수첩으로
  if (await page.locator('.nb-replay-btn').count()) {
    await page.locator('.nb-replay-btn').first().click();
    await page.waitForTimeout(120);
    await rec('수첩 대본(다시 읽기)');
    if (await page.locator('.nb-script .sl .sl-leaf, .nb-script .sl .vn-choices').count()) errs.push('다시 읽기 화면에 수첩 장 · 선택지가 보임');
    await page.locator('.nb-script .sl .sl-bar button').click();
    await page.waitForTimeout(60);
    if (await page.locator('.nb-script .sl').count()) errs.push('다시 읽기 닫기가 안 됨');
  }
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click();
  await page.waitForTimeout(60);
  await teamTab('매니저');
  await rec(await page.locator('.me-area').count() === 5 ? '나 현황(분야 5)' : '나 현황(분야 수 안 맞음)');
  await page.locator('.me-area').first().click();
  await rec(await page.locator('.me-skill').count() === 3 ? '나 현황(분야 펼침 · 기술 3)' : '나 현황(펼침 안 맞음)');
  await tap44('나 현황');
  // DEC-139 출석 체크 · 상점(사무실 → 입구 두 줄): 한 번씩 열어 크기 · 눌림 칸 44px 검사
  const shopTap = async (name) => {
    const small = await page.evaluate(() => [...document.querySelectorAll('.sh-page button, .me-entry, .office-store .office-brand button')]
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
  await page.locator('.office-store .office-brand button').click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.sh-day:not(.blank)').count() >= 28 ? '출석 체크(달력)' : '출석 체크(달력 칸 수 안 맞음)');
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
  await rec(await page.locator('.sh-day.on').count() >= 1 && await page.locator('.sh-got').count() ? '출석 체크(출석 뒤)' : '출석 체크(출석 뒤 표시 안 맞음)');
  if (await page.locator('.sh-att .sh-dm').count() !== 2) errs.push('출석 체크: 받은 뒤 멤버 한마디가 안 보임(DEC-152 ⑥)');
  if(await page.locator(".op-ok").count()){await page.locator(".op-ok").click();await page.locator(".op-ok").waitFor({state:"detached"});}
  await shopTap('출석 체크 뒤');
  await page.locator('.sh-back').click(); // 「SHOP으로」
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
  // DEC-146 나이 확인(TEAM → 설정 첫 줄): 안 밝힘 → 17세(불가) → 18세(가능)
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click();
  await teamSettings();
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
  await page.locator('.mtabs button', { hasText: 'POST' }).click(); // POST에서도 같은 상단바 · 하단 STORE 탭을 유지한다.
  await page.locator('.mtabs button', { hasText: 'STORE' }).click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.sh-sec').count() === 4 ? '하단 STORE → 상점' : '하단 STORE → 상점(안 열림)');
  await page.locator('.sh-back').click();
  await page.locator('.sb-vg').click();
  await page.locator('.vg-card .ghost').first().click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.sh-sec').count() === 4 ? '윗줄 재화 칩 창 → 상점' : '윗줄 재화 칩 창 → 상점(안 열림)');
  await page.locator('.sh-back').click();
  const sbSmall = await page.evaluate(() => [...document.querySelectorAll('.sbar button')].filter((e) => e.getBoundingClientRect().height < 43.5 || e.getBoundingClientRect().width < 43.5).length);
  if (sbSmall) errs.push(`윗줄: 눌림 칸 44px 미만 ${sbSmall}개`);
  // 홈 A 재화 시트 안의 대화권 칩도 상점으로 가야 함(시트 → 상점 → 원래 탭)
  await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  await homeBack(page);
  if (await page.locator('[data-home-res]').count()) {
    await openRes(page);
    await page.locator('.hm-sheet .sb-ct').click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.sh-sec').count() === 4 ? '홈 A 재화 시트 대화권 칩 → 상점' : '홈 A 재화 시트 대화권 칩 → 상점(안 열림)');
    await page.locator('.sh-back').click();
    if (await page.locator('[data-res-sheet]').count()) errs.push('상점 복귀 뒤 재화 시트가 남음');
    await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  }
  // 첫 접속 출석 창은 없앰(사용자 확정 2026-12-16): 예전 ?attendpop 주소로 열어도 창이 뜨지 않아야 함
  await page.goto(URL_ + '?dev&attendpop&today=2026-12-30');
  await page.waitForTimeout(300);
  await rec(await page.locator('.modal .sh-cal').count() === 0 ? '앱 열 때 출석 창 없음' : '앱 열 때 출석 창(없어야 함)');
  if (await page.locator('.modal .sh-cal').count()) errs.push('출석 창이 첫 접속에 자동으로 뜸');
  await page.goto(URL_ + '?dev&seed=12345');
  await page.waitForTimeout(100);
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click();
  await page.waitForTimeout(60);
  await teamTab('회사');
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
    const b = page.locator('.mainbtn').first();
    if (!(await b.count())) { errs.push(`${name}: 주 버튼이 없음`); return; }
    const bb = await b.boundingBox();
    if (!bb || bb.y < 0 || bb.y + bb.height > h + 1 || bb.x < 0 || bb.x + bb.width > w + 1) errs.push(`${name}: 주 버튼이 화면 밖`);
    else if (bb.height + 0.5 < 56) errs.push(`${name}: 주 버튼 높이 ${Math.round(bb.height)}px(<56)`);
  };
  if (await page.locator('.wf-home').count()) {
    await rec(await page.locator('.hero').count() ? '오늘 홈(장면 · 두 타일)' : '오늘 홈(장면 안 보임)');
    await mainBtn('오늘 홈');
    if (await page.locator('.hero-m').count()) {
      await page.locator('.hero-m').first().click();
      await page.waitForTimeout(60);
      await rec(await page.locator('.peek').count() ? '오늘 멤버 상세' : '오늘 멤버 상세(안 열림)');
      if (await page.locator('.peek .choice').count()) await page.locator('.peek .choice').first().click();
    } else await rec('오늘 멤버(장면에 없음)');
  } else await rec('오늘 홈(안 보임)');
  // ② 카드 목록: 빈 칸 타일 → 카드(은박 고름) → 주 버튼 · 직접 일정 잡기(DEC-101) · 대상 고르기
  if (await page.locator('.tile:not(.locked)').count()) {
    await page.locator('.tile:not(.locked)').last().click();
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
    await page.locator('.tile.empty').first().click();
    await page.waitForTimeout(60);
    if (await page.locator('.wcard').count()) { await page.locator('.mainbtn:not([disabled])').first().click(); }
    else await page.locator('.choices .choice.k-program').first().click();
    await page.waitForTimeout(60);
    for (let i = 0; i < 8 && !(await page.locator('.wf-home').count()) && (await page.locator('.choices .choice:not([disabled])').count()); i++) {
      await page.locator('.choices .choice:not([disabled])').first().click();
      await page.waitForTimeout(60);
    }
  }
  if (await page.locator('.wf-home').count() && (await page.locator('.tile.filled').count()) > 1) await rec('오늘 홈(두 칸 채움 · 미리 보기)');
  if (await page.locator('.mainbtn.go').count()) {
    await page.locator('.mainbtn.go').first().click();
    await page.waitForTimeout(80);
    await rec(await page.locator('.run').count() ? '오늘 진행 중' : '오늘 진행 중(안 보임)');
    for (let i = 0; i < 4 && (await page.locator('.run').count()); i++) {
      await closeUrgent();
      if (await page.locator('.run').count()) await dev(page, '즉시 진행');
    }
    await closeUrgent(); await closeLife();
    await rec(await page.locator('.night').count() ? '오늘 밤 요약' : '오늘 밤 요약(안 보임)');
    if (await page.locator('.night').count()) await mainBtn('오늘 밤 요약');
    // DEC-152 ② 하루 끝 결과 카드 맨 아래 「내일 예고」 한 줄(사람 이름 · 자리글 → 글자가 있어야 함)
    if (await page.locator('.night .night-tail .pv-line').count() !== 1 || !((await page.locator('.night .pv-line').first().textContent()) ?? '').trim()) errs.push('오늘 밤 요약: 내일 예고 한 줄이 안 보임(DEC-152 ②)');
    // 같은 줄이 기력이 막힌 창에도 뜸: 개발용 ?vigorblock으로 늘 막힘 → 하루 마치기 → 막힘 창(저장은 그대로 이어짐)
    await page.goto(URL_ + '?dev&seed=12345&vigorblock');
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
    if (await page.locator('.wf-night .mainbtn.go').count()) {
      await page.locator('.wf-night .mainbtn.go').click();
      await page.waitForTimeout(100);
      await rec(await page.locator('.vg-card .pv-line').count() === 1 ? '기력 막힘 창(내일 예고)' : '기력 막힘 창(내일 예고 안 보임)');
      if (!(await page.locator('.vg-card .pv-line').count())) errs.push('기력 막힘 창: 내일 예고 한 줄이 안 보임(DEC-152 ②)');
      await page.locator('.vg-card .ghost').last().click();
      await page.waitForTimeout(60);
    } else errs.push('기력 막힘 창: 밤 화면으로 다시 열리지 않음');
    await page.goto(URL_ + '?dev&seed=12345');
    await page.waitForTimeout(200);
    await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife();
  } else await rec('오늘 하루 시작(안 보임)');
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click(); // 아래 저장 칸 검사는 나 탭에서
  await page.waitForTimeout(60);
  await teamSettings(); // 위에서 다시 열었으면(DEC-152 막힘 창 확인) 안쪽 탭이 처음으로 돌아가 있음
  // 나 탭 저장 칸: 글로 불러오기 열고 틀린 글 → 오류 글
  await page.locator('.sv-paste summary').click();
  await page.locator('.sv-paste textarea').fill('{"game":"DEBUT"');
  await page.locator('.sv-paste button').click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.savebox .err').count() ? '나 저장 칸(불러오기 오류)' : '나 저장 칸(오류 안 보임)');
  // 명단 프로필 카드 · 선물 고르기(DEC-092)
  await openNote(page);
  await nbTab('멤버');
  await page.locator('.nb-mcard').first().click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.nb-detail .pf-facts').count() ? '프로필(수첩 상세)' : '프로필(안 열림)');
  if (await page.locator('.pf-acts button.primary:not([disabled])').count()) {
    await page.locator('.pf-acts button.primary').click();
    await rec(await page.locator('.pf-tags').count() ? '선물 고르기' : '선물 고르기(안 열림)');
    await page.locator('.pf-tag:not([disabled])').first().click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.pf-res').count() ? '선물 반응' : '선물 반응(안 보임)');
  } else await rec('선물 고르기(잠김)');
  if (await page.locator('.nb-back').count()) await page.locator('.nb-back').click();
  // 데뷔 단톡 그룹명 투표(DEC-091)
  await dev(page, '그룹명 투표 시험');
  await rec(await page.locator('.nm-card').count() ? '그룹명 투표' : '그룹명 투표(안 열림)');
  if (await page.locator('.nm-cand').count()) await page.locator('.nm-cand').first().click();
  await page.waitForTimeout(60);
  // 데뷔곡 제작(song.ts, 셋째 달): 데모 회의(대화 · 후보) → 편곡 확인(대화 · 원안/수정) → 기존 역할 회의 → 곡 파트(첫 소절 · 엔딩 · 화음) → 녹음 · 테이크(대화 · 그대로/한 번 더) → 정리(리허설 안내) → 첫 결산(관찰 · 가져갈 것 하나) → 콘셉트 회의 추천 표시
  await dev(page, '데뷔곡 제작 시험');
  await rec(await page.locator('[data-step="demo"]').count() ? '데뷔곡 데모 회의(대화)' : '데뷔곡 데모(안 열림)');
  if (await page.locator('.song-opt').count()) {
    await rec('데뷔곡 데모 회의(후보)');
    await page.locator('.song-opt', { hasText: '유리 바닥' }).click();
    await rec('데뷔곡 데모 회의(고름)');
    await page.locator('.song-ok').click();
    await page.waitForTimeout(80);
    await rec(await page.locator('[data-step="arrange"]').count() ? '데뷔곡 편곡 확인(대화)' : '데뷔곡 편곡(안 열림)');
    await rec('데뷔곡 편곡 확인(원안 · 수정)');
    await page.locator('.song-opt').nth(1).click();
    await rec('데뷔곡 편곡 확인(수정 고름)');
    await page.locator('.song-ok').click();
    await page.waitForTimeout(80);
    if (await page.locator('.modal .tm-roles').count()) { // 이어서 기존 역할 회의
      await rec('데뷔곡 → 역할 회의');
      const rowsS = page.locator('.tm-roles .tm-row');
      await rowsS.nth(0).locator('.tm-chip').first().click();
      await rowsS.nth(1).locator('.tm-chip').nth(1).click();
      for (let i = 2; i < 5; i++) for (let k = 0; k < 2; k++) await rowsS.nth(i).locator('.tm-chip').nth(i - 2).click();
      await page.locator('.tm-roles .tm-ok').click();
      await page.waitForTimeout(80);
    } else errs.push('편곡 뒤 역할 회의가 안 열림');
    await rec(await page.locator('.song-card[data-step="parts"]').count() ? '데뷔곡 곡 파트' : '데뷔곡 곡 파트(안 열림)');
    if (await page.locator('.song-card[data-step="parts"]').count()) {
      if (!(await page.locator('.song-card .tm-row').count() === 3)) errs.push('수정안(화음)인데 함께 부르는 사람 줄이 없음');
      await page.locator('.song-card .tm-ok').click();
      await page.waitForTimeout(80);
      await rec(await page.locator('[data-step="take"]').count() ? '데뷔곡 녹음 · 테이크(대화)' : '데뷔곡 녹음(안 열림)');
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
  await rec(await page.locator('.modal .tm-roles').count() ? '역할 회의' : '역할 회의(안 열림)');
  if (await page.locator('.modal .tm-roles').count()) {
    const rowsR = page.locator('.tm-roles .tm-row');
    await rowsR.nth(0).locator('.tm-chip').first().click();
    await rowsR.nth(1).locator('.tm-chip').nth(1).click();
    for (let i = 2; i < 5; i++) for (let k = 0; k < 2; k++) await rowsR.nth(i).locator('.tm-chip').nth(i - 2).click();
    await rec('역할 회의(고름)');
    await page.locator('.tm-roles .tm-ok').click();
    await page.waitForTimeout(60);
  }
  await dev(page, '예보: 잔고 줄이기(크게 잠금)'); // DEC-131: 제작 예산 단계에서 크게가 잠기는 화면
  await dev(page, '콘셉트 회의 시험');
  await rec(await page.locator('.modal .tm-concept').count() ? '콘셉트 회의(센터)' : '콘셉트 회의(안 열림)');
  if (await page.locator('.modal .tm-concept').count()) {
    await page.locator('.tm-concept .tm-row').first().locator('.tm-chip').nth(2).click();
    await page.locator('.tm-redo summary').click();
    await rec('콘셉트 회의(파트 다시 나누기)');
    await page.locator('.tm-concept .tm-ok').click();
    await page.waitForTimeout(60);
    // DEC-129 ② 제작 예산 + DEC-131 크게 잠금: 잔고가 모자라면(앞에서 개발자 도구로 줄임) 크게가 잠기고 이유 한 줄 → 보통으로 결재 흐름을 봄
    if (!(await page.locator('.tm-budget').count())) errs.push('제작 예산 단계가 안 보임');
    else {
      const locked = page.locator('.tm-lvl.locked');
      const isLocked = (await locked.count()) > 0;
      await rec(isLocked ? '콘셉트 회의(제작 예산 · 크게 잠김)' : '제작 예산(고르기)');
      if (isLocked) {
        if (!(await locked.first().locator('[data-lock]').count())) errs.push('콘셉트 회의: 잠긴 크게에 이유 한 줄이 없음');
        if (!(await locked.first().isDisabled())) errs.push('콘셉트 회의: 잠긴 크게가 눌림');
      }
      if ((await page.locator('.tm-lvl').count()) !== 3) errs.push('제작 예산: 단계 버튼이 셋이 아님');
      await page.locator('.tm-lvl').nth(isLocked ? 1 : 2).click();
      await rec(isLocked ? '제작 예산(보통 고름 · 결재 필요)' : '제작 예산(크게 고름 · 결재 필요)');
      await page.locator('.tm-budget ~ .tm-ok').click();
      await page.waitForTimeout(60);
      if (await page.locator('.tm-budget').count()) { // 보류 · 낮춘 결과가 같은 단계에 남음
        await rec('제작 예산(보류)');
        await page.locator('.tm-lvl').nth(0).click();
        await page.locator('.tm-budget ~ .tm-ok').click();
        await page.waitForTimeout(60);
      }
    }
    await rec(await page.locator('.tm-cards').count() ? '콘셉트 회의(단톡 · 카드)' : '콘셉트 회의(카드 안 보임)');
    if (await page.locator('.tm-tag.rec').count() !== 1) errs.push('콘셉트 회의: 첫 결산에서 가져온 추천 표시가 카드 하나에 안 보임');
    await page.locator('.tm-acts button', { hasText: '대표에 맡기기' }).click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.tm-title').count() ? '타이틀곡 고르기' : '타이틀곡(안 보임)');
    if (await page.locator('.tm-title').count()) await page.locator('.tm-title').first().click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.tm-concept .tm-lines').count() ? '콘셉트 회의(결과)' : '콘셉트 회의(결과 안 보임)');
    if (await page.locator('.tm-concept .tm-ok').count()) await page.locator('.tm-concept .tm-ok').click();
    await page.waitForTimeout(60);
  }
  await dev(page, '예보: 막대 채우기'); // 잔고 되돌림(뒤 화면에 영향 없게)
  // 나 탭 플레이 기록 칸: 줄이 쌓였는지 · 「기록 지우기」 확인 창(지우지는 않음) · 끔/켬
  await page.locator('.mtabs button', { hasText: 'TEAM' }).click();
  await teamSettings();
  await page.waitForTimeout(60);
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
  if ((await page.locator('.post .po-filters button').count()) !== 3) errs.push('POST 탭: 필터가 전체 · 회신 필요 · 처리 완료 셋이 아님');
  if (await page.locator('.newspane').count()) errs.push('POST 탭: PULSE 화면(.newspane)이 같이 떠 있음');
  await rec(await page.locator('.po-row').count() ? 'POST 메일함' : 'POST 메일함(메일 없음)');
  for (const f of ['회신 필요', '처리 완료', '전체']) {
    await page.locator('.po-filters button', { hasText: f }).click();
    await page.waitForTimeout(40);
    if (f !== '전체') await rec(`POST 메일함(${f})`);
  }
  await page.locator('.po-ico').click();
  await page.waitForTimeout(40);
  await page.locator('.po-search input').fill('없는낱말없는낱말');
  await page.waitForTimeout(40);
  if (await page.locator('.po-row').count()) errs.push('POST 검색: 없는 낱말인데 메일이 남음');
  await rec('POST 검색(결과 없음)');
  await page.locator('.po-ico').click();
  await page.waitForTimeout(40);
  let postOffer = page.locator('.po-row[data-state="need"][data-case^="h"]');
  for (let i = 0; i < 4 && !(await postOffer.count()); i++) { // 제안 메일이 있는 날까지 하루씩
    await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife();
    await page.locator('.mtabs button', { hasText: 'POST' }).click();
    await page.waitForTimeout(60);
    postOffer = page.locator('.po-row[data-state="need"][data-case^="h"]');
  }
  if (await postOffer.count()) {
    await postOffer.first().click(); await page.waitForTimeout(60);
    await rec('POST 제안 상세(일정 고르기 전 단계는 홈 A 앞 검사에서)');
    await page.locator('.po-back').click(); await page.waitForTimeout(40);
  } else await rec('POST 제안(없음)');
  await page.locator('.mtabs button', { hasText: 'PULSE' }).click();
  await page.waitForTimeout(60);
  // PULSE 통합(2026-12-13): 서비스명 영역(로고 · 프로필 · 사진첩 · +) · 위 한 줄 PULSE · BUZZ · SCOOP · 피드 · 글 상세 · 팬 계정 · 멤버 글 검수 · 공식 글 · 기사
  const pulseTab = async (label) => { await page.locator('.mtabs button', { hasText: 'PULSE' }).click(); await page.waitForTimeout(60); await closePulseLayer(); await (typeof label === 'number' ? page.locator('.pu-subtabs button').nth(label) : page.locator('.pu-subtabs button', { hasText: label }).first()).click(); await page.waitForTimeout(80); };
  const closePulseLayer = async () => { for (let i = 0; i < 4 && (await page.locator('.pu-layer').count()); i++) { await page.locator('.pu-layer .pu-back, .pu-layer .pshelf > header button').first().click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(50); } };
  if ((await page.locator('.pu-subtabs button').count()) !== 3) errs.push('PULSE 탭: 위 한 줄이 PULSE · BUZZ · SCOOP 셋이 아님');
  // 공통 바 아래 서비스 로고, 세 채널, 네 동작이 헤더에 들어간다. 좁은 데스크톱 창은 두 줄.
  const headerOK = await page.locator('.pu-bar').evaluate(bar => {
    const rect = bar.getBoundingClientRect();
    const bounds = document.querySelector('.sbar').getBoundingClientRect();
    const controls = [...bar.querySelectorAll('.pu-logo,button')];
    const compact=matchMedia('(max-height:560px), (max-width:900px)').matches;
    const stacked=matchMedia('(max-width:420px) and (min-height:561px)').matches;
    const tabs=bar.querySelector('.pu-subtabs').getBoundingClientRect();
    const actions=bar.querySelector('.pu-bar-r').getBoundingClientRect();
    if (stacked ? tabs.top < actions.bottom-1 : tabs.right > actions.left+1) return false;
    return Math.abs(rect.height-(stacked?92:compact?48:52))<=1 && rect.top>=bounds.bottom-1 &&
      controls.length===8 && controls.every(el=>{
        const r=el.getBoundingClientRect();
        if (el.matches('.pu-logo') && !r.width) return matchMedia('(max-width:620px)').matches;
        return r.top>=rect.top && r.bottom<=rect.bottom && r.left>=rect.left && r.right<=rect.right &&
          (el.tagName!=='BUTTON' || Math.min(r.width,r.height)>=44);
      });
  });
  if (!headerOK) errs.push('PULSE 탭: 서비스명·채널 영역 또는 로고·버튼 배치 오류');
  await pulseTab(0);
  await rec(await page.locator('.pulse .feed-list').count() ? 'PULSE 탭(피드)' : 'PULSE(안 열림)');
  await page.locator('[data-pulse-hub]').click(); await page.waitForTimeout(60);
  await rec('PULSE 프로필 메뉴');
  await page.locator('.pu-menu button').nth(0).click(); await page.waitForTimeout(60);
  await rec('PULSE 그룹 프로필');
  await closePulseLayer();
  // SCOOP(기사) · 스와이프 · 탭마다 읽음 따로
  const unreadBefore = await page.locator('.pu-subtabs button.t-buzz .cn').count();
  await pulseTab(2);
  await rec(await page.locator('.pu .bf-news').count() ? 'PULSE 탭(SCOOP 기사)' : 'PULSE 탭(SCOOP 기사 없음)');
  await page.evaluate(() => { const el = document.querySelector('.pu-body'); const mk = (t, x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 }); el.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(0, 300)], bubbles: true })); el.dispatchEvent(new TouchEvent('touchend', { changedTouches: [mk(0, 120)], touches: [], bubbles: true })); });
  await page.waitForTimeout(40);
  void unreadBefore;
  await page.evaluate(() => { const el = document.querySelector('.pu-body'); const mk = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 }); el.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(100)], bubbles: true })); el.dispatchEvent(new TouchEvent('touchend', { changedTouches: [mk(300)], touches: [], bubbles: true })); });
  await page.waitForTimeout(40);
  if (!(await page.locator('.pu-subtabs button[aria-selected="true"]', { hasText: 'BUZZ' }).count())) errs.push('PULSE: 오른쪽으로 쓸어도 SCOOP → BUZZ로 안 옮겨 감');
  // 멤버 글 검수 카드: 시한 한 줄 + POST와 PULSE가 동일한 검수 원고를 열어야 함
  for (let i = 0; i < 3 && !(await page.locator('.ftask-deadline').count()); i++) { // 검수 카드는 밤마다 격일로 생김 — 열릴 때까지 하루씩
    await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife();
    await pulseTab(0);
  }
  if (await page.locator('.ftask-deadline').count()) {
    await rec('검수 카드(시한 줄)');
    if (!(await page.locator('.pu-notice.k-review').count())) errs.push('PULSE 피드: 검수할 글이 있는데 위 안내 줄이 검수 안내가 아님');
    await page.locator('.mtabs button', { hasText: 'POST' }).click();
    await page.waitForTimeout(60);
    const mail = page.locator('.po-row[data-state="need"][data-case^="rv:"]').first();
    let uid;
    if (await mail.count()) {
      uid = (await mail.getAttribute('data-case')).slice(3);
      await mail.click();
      const review = page.locator('.wr[data-review]:visible');
      await review.waitFor();
      if (await review.getAttribute('data-review') !== uid) errs.push('POST: 다른 검수 원고가 열림');
      await rec('POST 검수 원고');
      await review.locator('.wr-top button').first().click();
    } else errs.push('검수 요청 메일이 없음');
    await pulseTab(0);
    // 멤버 글 검수 전체 화면: 원문 · 단서 · 세 선택 · 공개될 문구 · 하단 최종 확인. 고르기만으로는 안 올라감 → 최종 확인 한 번
    if(await page.locator('.pl-tasks:not([open])').count()) await page.locator('.pl-tasks summary').click();
    await page.locator(uid ? `[data-task="${uid}"] .primary` : '.ftask .primary').first().click();
    await page.waitForTimeout(80);
    if (!(await page.locator('.pu-layer [data-confirm]').count())) errs.push('멤버 글 검수: 하단 최종 확인 버튼이 없음');
    else {
      await rec('멤버 글 검수(고르기 전)');
      if (!(await page.locator('.pu-layer [data-confirm]').isDisabled())) errs.push('멤버 글 검수: 고르기 전인데 최종 확인이 눌림');
      const posts0 = await page.locator('.pu-post').count();
      const review = page.locator('.pu-layer .wr');
      if (uid && await review.getAttribute('data-review') !== uid) errs.push('PULSE: POST와 다른 원고가 열림');
      const choices = review.locator('.wr-choices button');
      if (!(await choices.nth(1).isDisabled())) errs.push('근거 없이 수정 가능');
      const word = review.locator('[data-word]').first();
      await word.click();
      const sheet = page.locator('dialog.wr-sheet[open]');
      await sheet.waitFor();
      if (await sheet.locator('.wr-token b').textContent() !== await word.textContent()) errs.push('단서 대조: 선택한 단어 불일치');
      await rec('검수 원문 단어 선택 · 단서 대조');
      await sheet.getByRole('button', {name:'닫기'}).click();
      await sheet.waitFor({state:'hidden'});
      if (!(await choices.nth(1).isDisabled())) errs.push('대조 취소 후 수정 잠금이 풀림');
      await choices.nth(0).click();
      await page.waitForTimeout(60);
      await rec('멤버 글 검수(원문 유지 · 공개될 문구)');
      if (!(await page.locator('.pu-publish', { hasText: '「' }).count())) errs.push('멤버 글 검수: 고른 뒤 공개될 문구가 안 보임');
      if (await page.locator('.pu-layer [data-confirm]').isDisabled()) errs.push('멤버 글 검수: 고른 뒤에도 최종 확인이 안 눌림');
      const cb = await page.locator('.pu-layer [data-confirm]').boundingBox();
      if (!cb || cb.y + cb.height > h + 1) errs.push('멤버 글 검수: 최종 확인이 화면 밖');
      await choices.nth(2).click();
      await page.waitForTimeout(40);
      if (!(await page.locator('.pu-publish', { hasText: '공개하지 않고' }).count())) errs.push('멤버 글 검수: 막기를 골랐는데 올리지 않는다는 글이 안 보임');
      await choices.nth(0).click();
      await page.waitForTimeout(40);
      if ((await page.locator('.pu-post').count()) !== posts0) errs.push('멤버 글 검수: 고르기만 했는데 글이 올라감');
      await page.locator('.pu-layer [data-confirm]').click();
      await page.waitForTimeout(100);
      if (await page.locator('.pu-layer').count()) errs.push('멤버 글 검수: 최종 확인 뒤에도 화면이 안 닫힘');
      if (uid && await page.locator(`[data-task="${uid}"]`).count()) errs.push('멤버 글 검수: 처리한 카드가 피드에 남음');
    }
  } else await rec('검수 카드(없음)');
  // 공식 글 화면: 윗줄 + → 사진 · 말투 · 시각 → 같은 화면 미리보기 → 하단 고정 예약
  await clockPause(page); // 예약 시각이 지나 「예약 확인」 줄이 사라지지 않게 이 구간은 시계를 멈춤(아래에서 다시 흘림)
  await pulseTab(0);
  await page.locator('[data-pulse-write]').click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.postsheet').count() ? '공식 글(고르기 전)' : '공식 글(안 열림)');
  if (!(await page.locator('.ps-foot .primary').isDisabled())) errs.push('공식 글: 고르기 전인데 예약이 눌림');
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
  else { await page.locator('.ps-foot .primary').dblclick(); }
  await page.waitForTimeout(80);
  if (await page.locator('.postsheet').count()) errs.push('공식 글: 예약한 뒤에도 안 닫힘');
  // 「예약 확인」 줄은 예약 시각이 오기 전까지만 뜸(feed.ts scheduledOfficial: at > 지금). 게임 시계가 계속 가므로 느린 화면 기록(rec) 뒤에 보면 이미 공개돼 사라질 수 있음 → 예약 직후에 먼저 확인
  // 안내 줄 순서(feed.ts feedNotice): 검수 · 대응이 있으면 그것이 예약 확인보다 먼저 — 그때 예약 확인이 안 보이는 건 맞음
  await page.locator('.pu-notice.k-scheduled, .pu-notice.k-review, .pu-notice.k-response').first().waitFor({ timeout: 2000 }).catch(() => {});
  const noticeOk = !(await page.locator('[data-pulse-write]').isEnabled()) || (await page.locator('.pu-notice.k-scheduled, .pu-notice.k-review, .pu-notice.k-response').count()) > 0;
  await rec('공식 글(예약한 뒤 피드)');
  if (!noticeOk) errs.push('공식 글: 예약했는데 위 안내 줄이 예약 확인이 아님');
  await clockResume(page);
  // 글 상세(반응 보기 → 대표 댓글) · 팬 계정(프로필) · 사진첩 · 뒤로 = 피드 스크롤 그대로
  await pulseTab(0);
  const reactBtn = page.locator('.pu-react').first();
  if (await reactBtn.count()) {
    await page.locator('.pu-list').first().evaluate((e) => { e.scrollTop = 40; });
    const st0 = await page.locator('.pu-list').first().evaluate((e) => e.scrollTop);
    await reactBtn.click(); await page.waitForTimeout(80);
    await rec('PULSE 글 상세(반응 보기)');
    if (await page.locator('.pu-layer .pu-comments li.top').count() === 0 && await page.locator('.pu-layer .pu-comments li').count()) errs.push('글 상세: 대표 댓글 표시가 없음');
    await page.locator('.pu-layer .pu-back').first().click(); await page.waitForTimeout(60);
    const st1 = await page.locator('.pu-list').first().evaluate((e) => e.scrollTop);
    if (st1 !== st0) errs.push(`글 상세: 뒤로 갔는데 피드 스크롤이 ${st0} → ${st1}`);
  } else await rec('PULSE 글 상세(반응 없음)');
  await closePulseLayer();
  await page.locator('[data-pulse-hub]').click(); await page.waitForTimeout(60);
  await page.locator('.pu-menu button').nth(1).click(); await page.waitForTimeout(60);
  await rec('PULSE 관심 팬(목록)');
  if ((await page.locator('.fp-row .pu-fanrow').count()) < 8) errs.push('관심 팬: 기본 팬 8명 누락');
  await page.locator('.pu-fanrow').first().click(); await page.waitForTimeout(80);
  await rec('팬 계정(프로필)');
  if (!(await page.locator('.pu-cover').count()) || !(await page.locator('.pu-av76').count())) errs.push('팬 계정: 커버 · 76px 프사가 없음');
  const av = await page.locator('.pu-av76 .pu-av-f').boundingBox();
  const fanSize = await page.evaluate(()=>matchMedia('(max-height:560px), (max-width:900px)').matches?54:76);
  if (!av || Math.abs(av.width - fanSize)>1) errs.push('팬 계정: 프사 크기 오류');
  await page.locator('.pu-switch').click(); await page.waitForTimeout(60);
  if ((await page.locator('.pu-switch').getAttribute('aria-checked')) !== 'true') errs.push('팬 계정: 관심을 눌러도 안 켜짐');
  await rec('팬 계정(관심 켬)');
  if (!(await page.locator('.fp-row[aria-current=true] .pu-pill').count())) errs.push('관심 팬: 켠 관심 표시가 목록에 안 보임');
  await closePulseLayer();
  await page.locator('[data-pulse-album]').click();
  await page.waitForTimeout(60);
  await rec('사진첩');
  await closePulseLayer();
  await page.locator('.pu-subtabs button', { hasText: 'BUZZ' }).click();
  await page.waitForTimeout(60);
  await rec(await page.locator('.buzz .hot tbody tr').count() >= 5 ? 'BUZZ' : 'BUZZ(핫게 5 아님)');
  await closeUrgent(); await closeLife();
  // 채팅(LINK): 방 하나 열기 → 전화가 걸려 옴(개발자 도구) → 받기
  await clockPause(page); // 방 안 ＋ 확인까지 시계를 멈춤(시간이 흘러 답할 톡 · 사건이 새로 생기지 않게)
  await openLink(page, '.chat-room[data-room^="T"]');
  // 멤버 1:1 방만 고름(＋ 먼저 보내기는 단톡 · 대표 · 졸업 방에 없음). 목록 맨 위 방은 시간 · 안 읽음에 따라 바뀜(새 연락 묶음은 미리보기라 제외)
  await page.locator('.chat-room[data-room^="T"]').first().click();
  await page.waitForTimeout(120);
  await rec(await page.locator('.chat-log').count() ? '채팅 방' : '채팅 방(안 열림)');
  // 먼저 보내기는 멤버 방 안 선택지(DEC-099): 답할 톡 · 사건이 있으면 먼저 답하고(입력 중 연출을 기다림) → 종류 선택지(효과 한 줄) → 하나 보냄
  for (let i = 0; i < 8 && !(await page.locator('.chat-plus').count()); i++) {
    const o = page.locator('.chat-opts:not(.chat-first) .chat-opt:not([disabled])');
    if (!(await o.count())) { await page.waitForTimeout(400); continue; }
    await closeUrgent(); await closeLife(); // 사건 · 생활 창이 떠 있으면 먼저 닫음
    await o.first().click();
    await chatIdle(page);
  }
  // 방 안 사건에 답하면 결과 카드(창)가 곧바로 뜸 — ＋는 그 창 뒤에서도 이미 그려져 있어 위 반복이 끝난 뒤에도 창이 덮고 있을 수 있음(눌러도 가려져 시간 초과). 창을 닫고 ＋가 눌릴 때까지 기다림
  // CI가 느리면 답장 연출 · 결과 창이 늦게 끝나 ＋가 8초 안에 안 보일 때가 있음(같은 커밋에서 통과 · 실패가 갈림) — 보일 때까지 창을 닫고 남은 답을 더 고름
  // ＋는 결과 카드(주사위 → 「확인」) 뒤에서도 visible로 잡히므로 창이 떠 있는 동안도 계속 닫음
  for (let t = 0; t < 6 && (!(await page.locator('.chat-plus').first().isVisible()) || (await page.locator('.modal').count())); t++) {
    const result = page.locator('.modal .dbx-die.major:visible, .modal .rcard:visible').first();
    if (await result.isVisible()) {
      await result.locator('article > button, button.primary').first().click({ timeout: 8000 });
      await result.waitFor({ state: 'hidden', timeout: 8000 });
      continue;
    }
    await closeUrgent(); await closeLife();
    const o = page.locator('.chat-opts:not(.chat-first) .chat-opt:not([disabled])');
    if (await o.count()) { await o.first().click(); await chatIdle(page); } else await page.waitForTimeout(500);
  }
  await page.locator('.chat-plus').first().waitFor({ state: 'visible', timeout: 15000 });
  // 입력줄 하나: ＋를 누르면 먼저 보내기 시트가 아래에서 열림
  await rec('채팅 방(입력줄 · ＋ 닫힘)');
  await page.locator('.chat-plus').first().click(); await page.waitForTimeout(80);
  await clockResume(page);
  await rec(await page.locator('.chat-sheet .chat-first').count() ? '채팅 방(＋ 시트 열림)' : '채팅 방(＋ 시트 안 열림)');
  const sendFx = await page.locator('.chat-first .chat-opt .fx').count();
  await rec(sendFx ? '채팅 방(먼저 보내기)' : '채팅 방(먼저 보내기 안 보임)');
  if (!sendFx) errs.push('채팅 방 안 먼저 보내기 선택지(효과 한 줄)가 안 보임');
  await closeUrgent(); await closeLife();
  if (await page.locator('.chat-first .chat-opt:not([disabled])').count()) {
    await page.locator('.chat-first .chat-opt:not([disabled])').first().click();
    await chatIdle(page);
    await rec('채팅 방(보낸 뒤)');
  }
  if (await page.locator('.chat-sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(40); }
  // DEC-148 AI 자유 대화: 18세 · 출석 대화권 → 보내기(가짜 답 + AI 꼬리표) → 대화권이 떨어지면 출석 · 상점 입구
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
    for (let i = 0; i < 14 && (await page.locator('.chat-ai-btn.primary').count()); i++) {
      await page.locator('.chat-ai-input').fill(`말 ${i}`);
      await page.locator('.chat-ai-btn.primary').click();
      await page.waitForTimeout(80);
    }
    await rec(await page.locator('.chat-ai-chip').count() === 1 && await page.locator('.chat-ai-input:disabled').count() ? 'AI 대화(대화권 없음)' : 'AI 대화(대화권 없음 자리 안 맞음)');
    await shopTap('AI 대화 대화권 없음');
    await page.locator('.chat-ai-chip').click();
    await page.waitForTimeout(60);
    await rec(await page.locator('.sh-back').count() ? 'AI 대화(방 안 출석)' : 'AI 대화(방 안 출석 안 열림)');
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
          if (await page.locator('.chat-plus').count()) { await page.locator('.chat-plus').first().click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(60); }
          const o = page.locator('.chat-first .chat-opt:not([disabled]), .chat-opts:not(.chat-first) .chat-opt:not([disabled])').first();
          if (!(await o.count())) break;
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
        await page.locator('.chat-back').click();
        if (!(await page.locator('.chat-room').first().isVisible())) errs.push(`채팅 여러 번: 방에서 뒤로 가도 방 목록이 안 보임 (${day + 1}일째 · 방 ${r + 1})`);
      }
      await page.locator('.mtabs button', { hasText: 'HOME' }).click();
      await dev(page, '하루 넘기기'); await closeUrgent(); await closeLife();
    }
    if (lastTxt.dup.length) errs.push(`채팅 여러 번: 같은 글이 연달아 나옴 「${lastTxt.dup[0]}」 외 ${lastTxt.dup.length - 1}건`);
    await openLink(page);
  }
  if (!(await page.locator('.chat-left').count())) errs.push('방 목록 위 「먼저 보내기 · 오늘 남은」 줄이 없음');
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
  await page.locator('.mainbtn.go').first().click({ timeout: 5000 });
  for (let i = 0; i < 5 && !(await page.locator('.modal.urgent').count()); i++) {
    if (process.env.LC_DEBUG && !(await page.locator('.run').count())) await page.screenshot({ path: `${process.env.LC_DEBUG}/urgent-${i}.png` });
    await dev(page, '즉시 진행');
  }
  await adv();
  await rec(await page.locator('.modal.urgent').count() ? (await page.locator('.modal.urgent .opt .fx').count() ? '사건 창(효과 한 줄)' : '사건 창(효과 한 줄 없음)') : '사건 창(안 열림)');
  // 월말 노트북
  for (let i = 0; i < 6 && (await adv(), await page.locator('.modal.urgent .opt:not([disabled])').count()); i++) {
    await page.locator('.modal.urgent .opt:not([disabled])').first().click();
    await page.waitForTimeout(150);
    const ok = page.locator('.modal button.primary.wide');
    if (await ok.count()) await ok.click();
  }
  await dev(page, '월말로 건너뛰기'); await closeLife();
  await rec(await page.locator('.modal.wide .mr-sheet').count() ? '월말 결재 보고서(꼭지 고르기)' : '월말 노트북(안 열림)');
  if (await page.locator('.mr-card-btn').count()) { // DEC-137 결재 보고서: 꼭지 3개 고르기 → 포장 한 번 → 결재 올리기 → 도장 · 메모 → 첨부 열기
    for (let i = 0; i < 3; i++) await page.locator('.mr-card:not(.on) .mr-card-btn:not([disabled])').first().click({ timeout: 5000 });
    if (await page.locator('.mr-ways button').count()) await page.locator('.mr-ways button', { hasText: '좋게 포장' }).first().click();
    await rec('결재 보고서(꼭지 3개 고름 · 포장 고르기)');
    await page.locator('.mr-act .primary').click({ timeout: 5000 });
    await page.waitForTimeout(450);
    await rec(await page.locator('.mr-stamp').count() && await page.locator('.mr-memo').count() ? '결재 보고서(도장 · 붉은 펜 메모)' : '결재 보고서(도장 안 보임)');
    for (const label of ['회사 손익', '목표 장부']) { // 첨부 접힘 → 열기
      const sum = page.locator('.mr-att > summary', { hasText: label });
      if (await sum.count()) { await sum.click(); await rec(label === '회사 손익' ? '결재 보고서 첨부(회사 손익 열림)' : (await page.locator('.mr-att-body .alumni .al-list li').count() ? '결재 보고서 첨부(목표 장부 · 거쳐 간 사람)' : '결재 보고서 첨부(목표 장부)')); }
    }
  }
  // 활동기(DEC-085): 활동 하루(고정 일정 머리 줄) · 주간 순위 카드 · 활동 결산
  await dev(page, '활동 첫날로'); await closeLife();
  await page.locator('.mtabs button', { hasText: 'HOME' }).click();
  await rec(await page.locator('.act-head .act-sched').count() ? '활동 하루' : '활동 하루(일정 없음)');
  await dev(page, '활동 한 주 넘기기'); await closeLife();
  await rec(await page.locator('.modal .act-rank').count() ? '순위 카드' : '순위 카드(안 열림)');
  if (await page.locator('.act-ok').count()) await page.locator('.act-ok').click();
  await dev(page, '활동 끝까지(결산)'); await closeLife();
  await rec(await page.locator('.modal .act-settle').count() ? '활동 결산' : '활동 결산(안 열림)');
  // DEC-093: 탈퇴 대화(대화 → 돈 → 결과) · 기사 대응 · 운동대회 초대 · 복면 예능 섭외
  // 탈퇴 조건(life.exit)이 느슨해 위 날짜 건너뛰기에서 멤버가 나가면 남은 멤버가 2명 미만 → 시험 단추가 잠김(밸런스 결과, 화면 문제 아님)
  if (!(await page.locator('details.devdock').evaluate((e) => e.open))) await page.locator('.devdock > summary').click();
  const exitOk = await page.getByRole('button', { name: '탈퇴 대화 시험' }).first().isEnabled();
  await page.locator('.devdock > summary').click();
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
  await rec(await page.locator('.modal .press-note').count() ? '기사 대응' : '기사 대응(안 열림)');
  if (await page.locator('.modal.urgent .opt:not([disabled])').count()) {
    await page.locator('.modal.urgent .opt:not([disabled])').last().click();
    await page.waitForTimeout(150);
    const ok = page.locator('.modal button.primary.wide');
    if (await ok.count()) await ok.first().click();
  }
  // DEC-095 메인의 짐: 라이브 실수 사건 창(감싸기 · 연습 늘리기 · 파트 바꾸자고 말하기)
  await dev(page, '라이브 실수 시험');
  await adv();
  await rec(await page.locator('.modal.urgent .opt').count() ? '라이브 실수' : '라이브 실수(안 열림)');
  if (await page.locator('.modal.urgent .opt:not([disabled])').count()) {
    await page.locator('.modal.urgent .opt:not([disabled])').first().click();
    await page.waitForTimeout(150);
    const ok = page.locator('.modal button.primary.wide');
    if (await ok.count()) await ok.first().click();
  }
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
  const snap = async () => { // 방 목록은 탭(대화 · 새 연락 · 친구)마다 달라 한 탭만 보면 방이 빠질 수 있음 → 세 탭을 다 돌며 모음
    const all = {};
    for (const t of ['chats', 'friends']) {
      const b = page.locator(`[data-lk-tab=${t}]`);
      if (await b.count()) { await b.click(); await settle(page); }
      Object.assign(all, await page.locator('.chat-room').evaluateAll((els) => Object.fromEntries(els.map((e) => [e.getAttribute('data-room'), `${e.classList.contains('has-new')}|${e.querySelector('.chat-prev')?.textContent ?? ''}|${e.textContent}`]))));
    }
    return all;
  };
  // 돌아옴 처리가 끝났다는 신호 = 앱이 기록의 lastDate를 채움(건넸을 때만 채움). 고정 150ms 대신 이 조건을 기다림
  const rtDone = () => page.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('debut-rt') ?? '{}').lastDate != null; } catch { return false; } }, null, { timeout: 4000, polling: 50 }).then(() => true, () => false);
  let before = {};
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.goto(URL_ + '?dev&seed=12345');
    await page.waitForTimeout(200);
    await dev(page, '빠른 시작(시험 멤버)');
    await dev(page, '7일 넘기기'); await closeUrgent(); await closeLife();
    await page.goto(URL_ + '?dev&seed=12345'); // 나가는 쪽 기록(도착 전)은 돌아오면 버려짐 — 그다음에 가짜 기록을 넣음
    await page.waitForTimeout(250);
    await openLink(page, '.chat-room'); await closeUrgent(); await closeLife();
    // 방마다 「안 읽음 · 마지막 말」을 적어 둠 — 7일 넘긴 뒤엔 멤버 방이 이미 다 안 읽음일 수 있어 마지막 말이 바뀐 방으로 찾음
    before = await snap();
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
  // 선톡이 온 방 = 넣기 전엔 안 읽음이 아니던 방(글은 초안이라 낱말로 찾지 않음)
  const mid = await snap();
  const fresh = Object.keys(mid).filter((r) => mid[r].startsWith('true|') && mid[r] !== before[r]);
  if (fresh.length === 1) await openLink(page, `.chat-room.has-new[data-room="${fresh[0]}"]`); // 세 탭을 돌고 난 뒤라 그 방이 있는 탭으로 돌아감
  const dmRoom = page.locator(fresh.length ? fresh.map((r) => `.chat-room.has-new[data-room="${r}"]`).join(', ') : '.chat-room.has-new[data-room="__none__"]');
  await rec(await dmRoom.count() === 1 ? '실시간 선톡(LINK 대화 목록 · 안 읽음)' : '실시간 선톡(LINK에 안 보임)');
  if (await dmRoom.count() !== 1) errs.push(`실시간 선톡: 안 읽음 대화 ${await dmRoom.count()}개(1개여야 함, DEC-152 ①)`);
  else {
    await dmRoom.first().click();
    await page.waitForTimeout(150);
    await rec(await page.locator('.chat-opts .chat-opt').count() >= 2 ? '실시간 선톡(방 안 · 답 고르기)' : '실시간 선톡(방 안 답 안 보임)');
    // 하루 1통: 같은 날 다시 돌아와도(새 기록) 더 안 옴
    await chatBack(page);
    await page.evaluate(() => {
      const n = Date.now();
      localStorage.setItem('debut-rt', JSON.stringify({ version: 1, plan: { leftAt: n - 9 * 3600000, dueAt: n - 4 * 3600000 }, lastDate: JSON.parse(localStorage.getItem('debut-rt')).lastDate }));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(150);
    await openLink(page, '.chat-room');
    await page.waitForTimeout(80);
    const after = await snap();
    const again = Object.keys(after).filter((r) => r !== fresh[0] && after[r] !== mid[r] && after[r].startsWith('true|'));
    if (again.length) errs.push('실시간 선톡: 하루에 두 통이 옴'); // 다른 방이 새로 바뀌었으면 두 번째
  }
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
