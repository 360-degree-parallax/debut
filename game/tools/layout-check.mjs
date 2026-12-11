// 한 화면 규칙(DEC-082) 검사: 여러 화면 크기에서 페이지 전체가 가로 · 세로로 넘치지 않는지.
// 쓰는 법: npm run build && npx vite preview --port 4173 &  →  node tools/layout-check.mjs [주소]
// Playwright가 필요(전역 설치도 찾음). 결과: 화면 × 크기 표(가로 OK · 세로 OK · 안에서 스크롤하는 칸).
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const require = createRequire(import.meta.url);
function loadPlaywright() {
  try { return require('playwright'); } catch { /* 전역에서 찾음 */ }
  const root = execSync('npm root -g').toString().trim();
  return require(`${root}/playwright`);
}
const { chromium } = loadPlaywright();
const URL_ = process.argv[2] ?? 'http://localhost:4173/';
const SIZES = [[320, 640], [360, 740], [390, 844], [430, 844], [768, 1024], [1280, 800]];

async function measure(page) {
  return page.evaluate(() => {
    const d = document.documentElement;
    const inner = [...document.querySelectorAll('main, .pane-today, .modal-card, .choices')]
      .filter((el) => el.offsetParent !== null && el.scrollHeight > el.clientHeight + 1)
      .map((el) => el.className.split(' ')[0] || el.tagName.toLowerCase());
    return { w: d.scrollWidth <= d.clientWidth, h: d.scrollHeight <= innerHeight, sw: d.scrollWidth, cw: d.clientWidth, sh: d.scrollHeight, ih: innerHeight, inner };
  });
}

async function dev(page, label) {
  const dock = page.locator('details.devdock');
  if (!(await dock.evaluate((e) => e.open))) await page.locator('.devdock > summary').click();
  await page.getByRole('button', { name: label }).first().click();
  await page.locator('.devdock > summary').click();
  await page.waitForTimeout(120);
}

const rows = [];
const browser = await chromium.launch();
for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: w < 720, hasTouch: w < 720 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(URL_ + '?dev');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(200);
  const rec = async (name) => rows.push({ size: `${w}×${h}`, name, ...(await measure(page)) });
  await rec('프롤로그');
  await dev(page, '빠른 시작(시험 멤버)');
  for (const t of ['오늘', '채팅', '소식', '수첩', '나']) {
    await page.locator('.mtabs button', { hasText: t }).click();
    await page.waitForTimeout(80);
    await rec(`탭 ${t}`);
  }
  await page.locator('.mtabs button', { hasText: '오늘' }).click();
  // 급한 사건 창: 멤버 체력을 낮춘 뒤 하루 시작 → 오전이 끝나면 아프다는 톡(급한 사건)
  await dev(page, '멤버1 체력 10(사건 시험)');
  const choice = (t) => page.locator('.choices .choice', { hasText: t }).first();
  await choice('연습 맡기기').click();
  await choice('연습 맡기기').click();
  await choice('하루 시작').click();
  for (let i = 0; i < 5 && !(await page.locator('.modal.urgent').count()); i++) { await dev(page, '즉시 진행'); }
  await rec(await page.locator('.modal.urgent').count() ? '사건 창' : '사건 창(안 열림)');
  // 월말 노트북
  for (let i = 0; i < 6 && (await page.locator('.modal.urgent .opt:not([disabled])').count()); i++) {
    await page.locator('.modal.urgent .opt:not([disabled])').first().click();
    await page.waitForTimeout(150);
    const ok = page.locator('.modal button.primary.wide');
    if (await ok.count()) await ok.click();
  }
  await dev(page, '월말로 건너뛰기');
  await rec(await page.locator('.modal.wide').count() ? '월말 노트북' : '월말 노트북(안 열림)');
  if (errs.length) rows.push({ size: `${w}×${h}`, name: '오류', w: false, h: false, inner: errs });
  await ctx.close();
}
await browser.close();

const bad = rows.filter((r) => !r.w || !r.h);
console.log('| 크기 | 화면 | 가로 | 세로 | 안에서 스크롤 |');
console.log('|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.size} | ${r.name} | ${r.w ? 'OK' : `넘침 ${r.sw}/${r.cw}`} | ${r.h ? 'OK' : `넘침 ${r.sh}/${r.ih}`} | ${r.inner?.join(', ') || '-'} |`);
console.log(bad.length ? `\n안 맞는 화면 ${bad.length}곳` : '\n모든 화면 통과');
process.exit(bad.length ? 1 : 0);
