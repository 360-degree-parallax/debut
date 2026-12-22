// UX 지도 실화면 다시 찍기 — 01-database/screens.json 에서 capture 가 있는 화면을 1024×480 으로 찍어 같은 경로에 덮어쓴다.
// 실행(game/에서): node tests/map-captures.mjs [id,id,...]   (환경: Chromium, Pillow 또는 sharp)
// 테스트 저장(feedback-routes.mjs 와 같은 방식)과 개발용 사건을 쓴다. 한 번의 플레이를 이은 기록이 아니다(그건 play-walk.mjs).
// 못 찍은 화면은 옛 파일을 건드리지 않고 마지막에 이름과 까닭을 적는다. 저장 · 피드백 전송은 하지 않는다.
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync, execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import { locatePage } from '../infra/feedback/admin/map.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
const db = JSON.parse(readFileSync('../01-database/screens.json', 'utf8'));
const targets = new Map(db.screens.filter(s => s.capture).map(s => [s.id, s]));
const only = process.argv[2] ? new Set(process.argv[2].split(',')) : null;
const LIMIT = 80 * 1024;

const toWebp = png => {
  try { return require('sharp')(png).webp({ quality: 70 }).toBuffer(); } catch { /* Pillow로 */ }
  const code = `import sys,io
from PIL import Image
im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGB')
for q in (82,74,66,58,50,42,34,26):
    b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=6)
    if b.tell()<=${LIMIT}: break
sys.stdout.buffer.write(b.getvalue())`;
  return execFileSync('python3', ['-I', '-c', code], { input: png, maxBuffer: 1 << 26 });
};

const server = await createServer({ server: { host: '127.0.0.1', port: 5192, strictPort: false } });
await server.listen();
const t0 = Date.now();
const done = [], failed = [];
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const p = await browser.newPage({ viewport: { width: 1024, height: 480 }, reducedMotion: 'reduce' });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.setDefaultTimeout(10000);
  // 기본은 지금 내는 유료판(아래 다섯 칸, DEC-202). STORE(패스 · 대화권 · 출석)는 무료판에만 있어 그 구간만 &edition=free
  const url = new URL('?dev&layoutProbe&freeze&seed=12345', server.resolvedUrls.local[0]);
  const hideDev = () => p.addStyleTag({ content: '.devdock{display:none!important}' });
  const button = label => p.locator('button:visible').filter({ hasText: label }).first().click();
  const tab = name => p.locator('.mtabs button').filter({ hasText: name }).click();
  const read = () => p.evaluate(async () => {
    const { page, scene } = (await import('/src/feedback.ts')).readReportContext();
    return { page, scene };
  });

  // 처음 화면(시작 양식)부터. 저장을 지우고 새로 연다.
  async function fresh(save) {
    await p.goto(url.href, { timeout: 90000 });
    await p.evaluate(s => { localStorage.clear(); if (s != null) localStorage.setItem('debut-save', s); }, save ?? null);
    await p.reload({ timeout: 60000 });
  }
  // feedback-routes.mjs 의 start 와 같은 시험 저장(+ LINK 대화 한 줄). mode: day | weekend | night | eval | call
  async function start(mode) {
    await p.goto(url.href, { timeout: 90000 });
    await p.evaluate(async mode => {
      localStorage.clear();
      const { act, newStoryGame, R } = await import('/src/game.ts');
      const { serialize } = await import('/src/core/save.ts');
      const { ensureHand } = await import('/src/core/hand.ts');
      const { prepareMissions, chooseMission } = await import('/src/core/mission-flow.ts');
      const { ensureFeed } = await import('/src/core/feed.ts');
      const { devCall } = await import('/src/core/chat.ts');
      const { default: data } = await import('/data/feed.json');
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획');
      act.prologue(s, '매니저', 'f', 'nerve');
      act.t4.done(s, true);
      act.t4.nameGroup(s, 'OVERTIME');
      act.t4.done(s, false);
      s.day = 7; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
      ensureHand(s, R);
      prepareMissions(s, R);
      chooseMission(s, s.studio.mission.slate.ids[0], R);
      s.studio.mission.intro = null;
      s.calendar = { comebacks: [], day0Weekday: 0 };
      s.firstWeek08 = { personal: [] };
      s.mode = 'active';
      if (mode === 'weekend') s.day = 12;
      if (mode === 'night') { s.phase = 'night'; s.minute = 1260; }
      const uid = 'draft:d7:T03';
      ensureFeed(s, R).tasks = [{ uid, member: 'T03', item: data.drafts.findIndex(d => d.topic === 'word:2'),
        day: 7, kind: 'draft', status: 'open', chosen: null }];
      s.inbox.push({ id: 'feed:' + uid, day: 7, minute: 480, channel: 'mail', from: 'T03', to: 'manager', text: 'PULSE에서 검수', read: false });
      s.inbox.push({ id: 'dm:T01:1', day: 7, minute: 490, channel: 'dm', from: 'T01', to: 'manager', text: '매니저님, 오늘 연습 끝나고 잠깐 봐요', read: false });
      if (mode === 'call') devCall(s, R);
      if (mode === 'eval' || mode === 'debut') {
        (s.opening.evals ??= []).push({ step: s.opening.step ?? 0, name: '월말 평가', day: s.day, pass: true, avg: 4200, target: 4100, debut: mode === 'debut', seen: false });
      }
      localStorage.setItem('debut-save', serialize(s));
    }, mode);
    await p.reload({ timeout: 30000 });
    await hideDev();
    await p.locator('.mtabs, .eval-cinema, .call-modal, .vn').first().waitFor();
  }
  async function shot(id, wantPage = true) {
    const rec = targets.get(id);
    let actual;
    for (let i = 0; i < 40; i++) {
      actual = await read();
      if (locatePage(actual.page, actual.scene)?.id === id) break;
      await p.waitForTimeout(50);
    }
    const got = locatePage(actual.page, actual.scene)?.id;
    if (wantPage && got !== id) throw new Error(`키가 다름: 기대 ${id}, 실제 ${JSON.stringify(actual)} → ${got}`);
    await p.evaluate(() => document.fonts.ready.then(() => true));
    await p.waitForTimeout(250);
    await p.evaluate(() => document.querySelectorAll('.devdock').forEach(e => e.style.setProperty('display', 'none', 'important')));
    const png = await p.screenshot({ animations: 'disabled' });
    const webp = await toWebp(png);
    writeFileSync('../' + rec.capture, webp);
    done.push({ id, kb: Math.round(webp.length / 102.4) / 10 });
  }
  // 화면 하나를 시도. 실패하면 옛 파일은 그대로 두고 까닭을 적는다.
  async function attempt(id, fn) {
    if (only && !only.has(id)) return;
    if (!targets.has(id)) return;
    try { await fn(); } catch (e) { if (process.env.MAP_DEBUG) await p.screenshot({ path: process.env.MAP_DEBUG + '/' + id + '.png' }).catch(() => {}); failed.push({ id, reason: String(e.message).split('\n').slice(0, process.env.MAP_DEBUG ? 8 : 1).join(' ⏎ ').slice(0, process.env.MAP_DEBUG ? 900 : 160) }); }
  }
  const compare = async origin => {
    await attempt(origin + '-review', () => shot(origin + '-review'));
    await button('낮잠 자는 사진을');
    await button('준희의 부탁');
    await attempt(origin + '-compare', () => shot(origin + '-compare'));
    await button('수첩 목록');
  };

  // ── 시작 · 복구 · 대본 ──
  await attempt('onboarding', async () => { await fresh(); await p.locator('.start-photo').waitFor(); await hideDev(); await shot('onboarding'); });
  await attempt('visual-novel', async () => {
    await fresh(); await p.locator('.start-photo').waitFor(); await hideDev();
    await p.locator('.start-go').click();
    await p.locator('.vn-next').first().waitFor();
    await shot('visual-novel');
  });
  await attempt('save-recovery', async () => {
    await fresh('{손상된 저장'); await p.locator('.solo [role="alert"]').waitFor(); await hideDev(); await shot('save-recovery');
  });

  // ── HOME · 주간표 ──
  await start('day');
  await attempt('home', () => shot('home'));
  await attempt('weekly-blocks', async () => { await button('주간표'); await shot('weekly-blocks'); });
  await attempt('weekly-activity', async () => { await p.locator('.wb-card.week-art.is-empty').first().click(); await shot('weekly-activity'); await p.locator('.wb-back').click(); });
  await attempt('weekly-grid', async () => { await p.locator('.wkd-menu summary').click(); await p.locator('.wb-link').click(); await shot('weekly-grid'); });

  // ── 탭 화면(LINK · PULSE · POST · TEAM · 설정 · 메뉴) ──
  await start('day');
  await attempt('link-chats', async () => { await tab('LINK'); await shot('link-chats'); });
  await attempt('link-room', async () => { await p.locator('.chat-room').first().click(); await shot('link-room'); await p.locator('.chat-back').click(); });
  await attempt('link-friends', async () => { await p.locator('.lkx-facecard:not([disabled])').first().click(); await p.locator('[data-lk-open-card]').click(); await shot('link-friends'); await p.locator('.lkc-x').click(); await p.locator('.chat-back').click(); });
  await attempt('link-gallery', async () => { await p.locator('[data-lk-album]').click(); await shot('link-gallery'); await p.locator('.lkx-back').click(); });
  await attempt('pulse-feed', async () => { await tab('PULSE'); await shot('pulse-feed'); });
  await attempt('pulse-buzz', async () => { await button('BUZZ'); await shot('pulse-buzz'); });
  await attempt('pulse-scoop', async () => { await button('SCOOP'); await shot('pulse-scoop'); });
  await start('day');
  await attempt('team', async () => { await tab('TEAM'); await shot('team'); });
  await attempt('settings', async () => { await p.locator('.tm-gear').click(); await shot('settings'); });
  // 홈 「수첩」은 TEAM으로 옮김(DEC-201). 'notebook' 화면 키는 장면 속 수첩만 남아 여기서는 다시 찍지 않음
  await start('day');
  await attempt('menu', async () => { await p.locator('button[aria-label^="전체 메뉴"]:visible').first().click(); await shot('menu'); });

  // ── STORE(무료판) ──
  url.searchParams.set('edition', 'free');
  await start('day');
  await tab('STORE');
  await attempt('store-shop', async () => { await shot('store-shop'); });
  await attempt('store-pass', async () => { await button('실버 매'); await shot('store-pass'); await p.keyboard.press('Escape'); });
  await attempt('store-costume', async () => { await button('코스튬 상점'); await shot('store-costume'); });
  await attempt('store-tickets', async () => { await button('LINK 대화권'); await shot('store-tickets'); });
  await attempt('store-topup', async () => { await button('3,000원'); await shot('store-topup'); await p.keyboard.press('Escape'); });
  await attempt('store-attend', async () => { await button('출석 도장'); await shot('store-attend'); });
  url.searchParams.delete('edition');

  // ── 글 검수(POST · PULSE · HOME) ──
  await start('day');
  await tab('POST');
  await p.locator('[data-case^="rv:"]').first().click();
  await attempt('post-inbox', () => shot('post-inbox'));
  await attempt('post-detail', async () => { await button('본문 확대'); await shot('post-detail'); });
  await button('원문 검수');
  await compare('post');
  await start('day');
  await tab('PULSE');
  await button('멤버 글 검수');
  await compare('pulse');
  await start('night');
  await button('하루 마치기');
  await attempt('overlay', () => shot('overlay'));
  await p.locator('.end-day [data-end=review] button').first().click();
  await compare('home');

  // ── 주말 ──
  await start('weekend');
  await attempt('weekend-room', () => shot('weekend-room'));
  await attempt('weekend-activity', async () => { await p.locator('.wke-tabs button').filter({ hasText: '조사' }).click(); await p.locator('.wke-card').filter({ hasText: '준희의 부탁' }).click(); await button('조사 일정 담기'); await button('조사 시작하기'); await shot('weekend-activity'); await p.keyboard.press('Escape'); });
  await attempt('weekend-evidence', async () => { await button('검수 자료'); await shot('weekend-evidence'); });

  // ── 전화 · 평가 ──
  await start('call');
  await attempt('call', () => shot('call'));
  await start('eval');
  if (await p.locator('.call-modal').count()) await button('나중에 걸기').catch(() => {});
  await attempt('evaluation-monthly', () => shot('evaluation-monthly'));
  await start('debut');
  if (await p.locator('.call-modal').count()) await button('나중에 걸기').catch(() => {});
  await attempt('evaluation-result', async () => { await p.locator('.evs-primary').first().click(); await shot('evaluation-result'); });

  if (errors.length) console.log('page errors:', errors);
} finally {
  await browser?.close();
  await server.close();
}
const secs = Math.round((Date.now() - t0) / 1000);
const left = [...targets.keys()].filter(id => (!only || only.has(id)) && !done.some(d => d.id === id));
console.log(`찍음 ${done.length} / ${targets.size} · ${secs}s`);
for (const d of done) console.log('  ok', d.id, d.kb + ' KB');
for (const id of left) console.log('  못 찍음', id, failed.find(f => f.id === id)?.reason ?? '(시도 안 함)');
