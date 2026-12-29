// 「원본 자료」와 이벤트의 원본 글: 고침 → 저장 파일 → 원본 반영 → 다시 뽑은 이벤트 → 복구를 진짜 파일의 사본에서 끝까지 본다.
// 실행(game/에서): node tests/event-tool-source.mjs [이미 만든 html]  (SHOT=폴더 를 주면 그림을 남김)
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { apply } from '../tools/event-apply.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const html = resolve(process.argv[2] ?? '../play/events.html');
if (!process.argv[2]) execFileSync(process.execPath, ['tools/event-tool/build.mjs'], { stdio: 'inherit' });
const root = mkdtempSync(join(tmpdir(), 'event-source-')), game = join(root, 'game');
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  const open = async (width, height) => {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), p = await c.newPage();
    p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    await p.goto(pathToFileURL(html).href + '#v=week'); await p.waitForFunction(() => window.TOOL);
    return { c, p, by: (name, role = 'button') => p.getByRole(role, { name, exact: true }), mine: () => p.evaluate(() => TOOL.mine), shot: (name) => process.env.SHOT && p.screenshot({ path: `${process.env.SHOT}/source-${width}x${height}-${name}.png` }) };
  };
  const { c, p, by, mine, shot } = await open(1363, 800);
  const write = async (loc, text) => { const el = await loc.elementHandle(); await el.click(); await el.fill(text); await el.press('Enter'); await p.waitForTimeout(60); };
  // 1. 이벤트 화면: 전에는 못 고치던 짧은 글과 코드에 적힌 글
  await p.evaluate(() => TOOL.openItem('이벤트', 'FOLLOW/practice_fail'));
  const line = p.locator('.say p[contenteditable]', { hasText: /^지우진 마세요$/ });
  await p.evaluate(() => document.querySelectorAll('.arm details').forEach((d) => { d.open = true; }));
  await write(line, "지우진 말아 '주세요'");
  const code = (await mine()).src['src/core/link-scenes.ts'];
  assert.equal(code.length, 1); assert.match(code[0].v, /근데 오늘 거\|지우진 말아 \\'주세요\\'/);
  await shot('event');
  // 2. 그 글의 원본으로 갔다가, 되돌리기와 다시 하기
  await p.locator('.say', { hasText: '지우진 말아' }).locator('.toseat').click();
  assert.match(await p.locator('.srrow.at').textContent(), /지우진 말아 '주세요'.*원래: 네\|근데 오늘 거\|지우진 마세요/s);
  await shot('seat');
  await by('되돌리기').click(); assert.deepEqual((await mine()).src, {}); assert.equal(await p.locator('.srrow.now').count(), 0);
  await by('다시 하기').click(); assert.equal(await p.locator('.srrow.now').count(), 1);
  // 3. 원본 자료: 숫자 · 켬끔 · 자료 글
  const go = (file, at) => p.evaluate(([f, a]) => TOOL.openSource(f, a), [file, at]);
  const rules = JSON.parse(readFileSync('config/rules.json', 'utf8')), days = rules.groupLevel.value.prepDays;
  await go('config/rules.json', ['groupLevel', 'value', 'prepDays']);
  const n = p.locator('.srrow.at input'); assert.equal(await n.inputValue(), String(days)); await n.fill(String(days + 1)); await n.press('Tab');
  const FEED = 'data/return-loop.json', pick = (o, path) => path.reduce((v, k) => v[k], o), first = (v, path = []) => { if (typeof v === 'string') return /^[가-힣 .?!]{13,40}$/.test(v) ? path : null; if (v && typeof v === 'object') for (const k of Object.keys(v)) { const hit = first(v[k], [...path, Array.isArray(v) ? +k : k]); if (hit) return hit; } return null; };
  const feed = JSON.parse(readFileSync(FEED, 'utf8')), at = first(feed), text = pick(feed, at);
  await go(FEED, at); assert.equal(await p.locator('.srrow.at .srv p').textContent(), text);
  await write(p.locator('.srrow.at .srv p'), text + ' 시험');
  await p.fill('.srx .list input', text + ' 시험'); await p.waitForFunction(() => document.querySelectorAll('.srrow').length === 1);
  assert.equal(await p.locator('.srrow.now').count(), 1); await shot('find');
  assert.equal(await p.getByText('false', { exact: true }).count(), 0);
  // 추출 코드가 일부만 옮겨 적은 글(회사 투자)과, 댓글 자료의 이름표로도 쓰는 팬 글 제목
  const title0 = '오늘 {그룹} 공식 사진 본 사람', feeds = JSON.parse(readFileSync('data/feed.json', 'utf8')), where = (v, path = []) => { if (v === title0) return path; if (v && typeof v === 'object') for (const k of Object.keys(v)) { const hit = where(v[k], [...path, Array.isArray(v) ? +k : k]); if (hit) return hit; } return null; };
  await go('data/feed.json', where(feeds)); await write(p.locator('.srrow.at .srv p'), '오늘 {그룹} 새 사진 본 사람');
  assert.ok((await mine()).src['data/buzz-threads.json'].some((r) => r.key && r.v === '오늘 {그룹} 새 사진 본 사람'));
  await p.fill('.srx .list input', '돈 넣겠다는 데가 있어'); await p.waitForFunction(() => document.querySelectorAll('.srrow').length === 1);
  await write(p.locator('.srrow .srv p'), '「투자하겠다는 곳이 나왔어. 숫자는 매달 달래. 어때?」');
  // 말하는 사람 표시를 지운 톡은 까닭을 알리고 넣지 않는다
  assert.match((await p.evaluate(() => { const l = JSON.parse(document.getElementById('source').textContent).code['src/core/contact-w09.ts']; return TOOL.setSource('src/core/contact-w09.ts', l.findIndex(([t]) => /^.29:승 /.test(t)), '표시 없는 글').bad; })), /말하는 사람 표시/);
  // 4. 저장 파일이 원본에 그 세 곳만 넣는다
  const part = await mine(); assert.equal(Object.values(part.src).flat().length, 6);
  for (const d of ['data', 'config', 'src', 'tools', 'studio']) if (existsSync(d)) cpSync(d, join(game, d), { recursive: true });
  for (const f of ['package.json', 'node_modules', 'public', 'docs', 'fixtures']) if (existsSync(f)) symlinkSync(resolve(f), join(game, f));
  for (const d of ['00-bible', '01-database', '02-reference', '04-scenario']) if (existsSync('../' + d)) cpSync('../' + d, join(root, d), { recursive: true });
  const inbox = join(root, '04-scenario/event-inbox'), send = (x) => { mkdirSync(inbox, { recursive: true }); const f = join(inbox, 'a.json'); writeFileSync(f, JSON.stringify(x)); return apply(root, [f]); };
  const FILES = Object.keys(part.src).sort(), was = FILES.map((f) => readFileSync(f, 'utf8'));
  assert.deepEqual(send(part).failed, []);
  const now = FILES.map((f) => readFileSync(join(game, f), 'utf8'));
  now.forEach((t, i) => { const a = was[i].split('\n'), b = t.split('\n'); assert.equal(a.length, b.length); assert.equal(a.filter((l, k) => l !== b[k]).length, 1, FILES[i] + ' 한 줄만'); });
  assert.equal(JSON.parse(now[FILES.indexOf('config/rules.json')]).groupLevel.value.prepDays, days + 1); assert.equal(pick(JSON.parse(now[FILES.indexOf(FEED)]), at), text + ' 시험');
  // 5. 고친 원본에서 이벤트를 다시 뽑으면 그 글이 나온다
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', "const { default: l } = await import('./tools/event-tool/after.mjs'), { default: t } = await import('./tools/event-tool/talk.mjs'); process.stdout.write(JSON.stringify([...l, ...t].find((e) => e.id === 'FOLLOW/practice_fail')));"], { cwd: game, encoding: 'utf8', maxBuffer: 1e8 });
  const more = execFileSync(process.execPath, ['--input-type=module', '-e', "const l = (await Promise.all(['main', 'talk', 'after', 'post'].map((f) => import(`./tools/event-tool/${f}.mjs`)))).flatMap((m) => m.default); process.stdout.write(JSON.stringify([l.length, l.find((e) => e.id === 'COMPANY/invest'), l.filter((e) => JSON.stringify(e).includes('새 사진 본 사람')).length]));"], { cwd: game, encoding: 'utf8', maxBuffer: 1e8 });
  assert.match(more, /투자하겠다는 곳이 나왔어/); assert.ok(JSON.parse(more)[2] > 0, '고친 팬 글이 이벤트에 나옴');
  assert.match(out, /지우진 말아 '주세요'/); assert.doesNotMatch(out, /지우진 마세요/);
  // 6. 옛 원본을 보고 고친 것은 넣지 않고, 되돌리면 파일이 처음과 한 글자도 다르지 않다
  const stale = structuredClone(part); stale.src['config/rules.json'][0].v = days + 9;
  assert.equal(send(stale).failed.length, 1); assert.deepEqual(FILES.map((f) => readFileSync(join(game, f), 'utf8')), now);
  const back = Object.fromEntries(Object.entries(part.src).map(([f, l]) => [f, l.map((r) => ({ ...r, was: r.v, v: r.was, ...(r.key ? { at: [...r.at.slice(0, -1), r.v] } : {}) }))]));
  assert.deepEqual(send({ src: back }).failed, []);
  assert.deepEqual(FILES.map((f) => readFileSync(join(game, f), 'utf8')), was);
  assert.equal(readFileSync(join(game, 'tools/event-tool/after.mjs'), 'utf8').replaceAll('\\', ''), readFileSync('tools/event-tool/after.mjs', 'utf8').replaceAll('\\', ''), '따라 고친 추출 코드도 처음으로');
  await c.close();
  // 7. 가로 화면 크기마다 넘치지 않는다
  for (const [w, height] of [[720, 406], [844, 390], [932, 430], [1024, 768]]) {
    const s = await open(w, height); await s.p.evaluate(() => TOOL.openSource('config/rules.json', ['groupLevel', 'value', 'prepDays']));
    assert.ok(await s.p.locator('.srrow.at').isVisible()); assert.ok(await s.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.srx .detail,.srx .items')].every((x) => x.scrollWidth <= x.clientWidth + 1)), `${w} 가로로 넘침`);
    await s.shot('rules'); await s.c.close();
  }
  assert.deepEqual(errors, []);
  console.log('원본 자료 통과');
} finally { await browser?.close(); rmSync(root, { recursive: true, force: true }); }
