// 이벤트 맵의 인물 편집기에서 만든 변경 묶음을 게임 원본(data/roster-profile.json · roster-seeds.json · people.json과 초상화)에 넣고, 다시 빌드해 값이 같은지 읽어 본다.
//   node tools/character-apply.mjs 파일.json            넣기 → 이벤트 맵 재빌드 → 이벤트 맵과 게임이 같은 값을 읽는지 확인
//   node tools/character-apply.mjs --dry 파일.json      넣지 않고 검사만
//   node tools/character-apply.mjs --undo 파일.json     전후를 뒤집어 되돌리기(같은 검사를 다시 거친다)
//   … --root 저장소   --no-build(재빌드를 부르는 쪽이 따로 할 때)   파일이 없으면 04-scenario/character-inbox/*.json 전부
// 묶음 하나는 모두 들어가거나 하나도 안 들어간다. 재빌드가 실패하면 이번 변경만 되돌린다. 같은 파일을 두 번 넣어도 결과가 같다.
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { bytesOf } from './character/image.mjs';
import { flip, plan } from './character/bundle.mjs';
import { lockReader } from './character/locks.mjs';
import { fieldOf, show } from './character/fields.mjs';

export const INBOX = '04-scenario/character-inbox';
const MAX_BYTES = 2e7;
/** 옆에 다 쓴 뒤 이름을 바꿔, 쓰다 멈춰도 원본이 반만 남지 않는다 */
const write = (file, text) => { const tmp = `${file}.${process.pid}.tmp`; writeFileSync(tmp, text); renameSync(tmp, file); };

/** 묶음 하나를 넣는다. rebuild(root, 묶음) = 문제 한 줄 또는 null → { ok, done, kept, bad, files } */
export function apply(root, bundle, { dry = false, rebuild } = {}) {
  const path = (f) => join(root, 'game/data', f), was = new Map(), read = (f) => { if (!was.has(f)) was.set(f, readFileSync(path(f), 'utf8')); return was.get(f); };
  const pic = (p) => join(root, 'game/public', p), put = (l) => { for (const f of l) { mkdirSync(dirname(pic(f.path)), { recursive: true }); write(pic(f.path), bytesOf(f.data)); } }, drop = (l) => { for (const f of l) rmSync(pic(f.path), { force: true }); };
  const r = plan(bundle, read, { locks: lockReader(root), has: (p) => existsSync(pic(p)) });
  if (r.bad.length || dry) return { ok: !r.bad.length, ...r };
  put(r.art.write); drop(r.art.drop);
  for (const [f, text] of r.files) write(path(f), text);
  let why = null;
  try { why = rebuild ? rebuild(root, bundle) : null; } catch (e) { why = e.message; }
  if (!why) return { ok: true, ...r };
  // 재빌드 실패: 우리가 쓴 그대로면 원래 글로, 그사이 다른 사람이 고쳤으면 이번 변경만 뒤집어 뺀다
  drop(r.art.write); put(r.art.drop);
  const mine = { ...bundle, changes: r.done };
  if ([...r.files].every(([f, text]) => readFileSync(path(f), 'utf8') === text)) for (const f of r.files.keys()) write(path(f), was.get(f));
  else {
    const back = plan(flip(mine), (f) => readFileSync(path(f), 'utf8'));
    if (back.bad.length) return { ok: false, ...r, bad: [{ text: why }, { text: '되돌리지 못했어요. 다른 사람이 같은 칸을 고쳤어요.' }, ...back.bad] };
    for (const [f, text] of back.files) write(path(f), text);
  }
  return { ok: false, files: new Map(), done: [], kept: [], bad: [{ text: `다시 빌드하지 못해 이번 변경을 되돌렸어요. ${why}` }] };
}

/** 이벤트 맵을 다시 만들고, 만든 파일과 게임 코드가 새 값을 읽는지 새 프로세스에서 확인한다 */
export function rebuild(root, bundle) {
  const game = join(root, 'game'), run = (args, input) => spawnSync(process.execPath, args, { cwd: game, encoding: 'utf8', input, maxBuffer: 1e8 });
  const tell = (r) => (r.stderr || r.stdout || '').trim().split('\n').slice(-4).join(' ');
  const check = run(['tools/event-tool/build.mjs', '--check']); if (check.status !== 0) return `이벤트 맵 검사: ${tell(check)}`;
  const page = join(root, 'play/events.html'), old = existsSync(page) ? readFileSync(page) : null; // 실패하면 앞의 이벤트 맵으로 돌려놓는다
  const fail = (why) => { if (old) writeFileSync(page, old); else rmSync(page, { force: true }); return why; };
  const made = run(['tools/event-tool/build.mjs']); if (made.status !== 0) return fail(`이벤트 맵 만들기: ${tell(made)}`);
  const seen = run(['tools/character/reread.mjs'], JSON.stringify(bundle)); return seen.status === 0 ? null : fail(`다시 읽은 값: ${tell(seen)}`);
}

function open(file) {
  if (!lstatSync(file).isFile() || lstatSync(file).size > MAX_BYTES) throw 0; // 다른 곳을 가리키는 링크와 너무 큰 파일은 읽지 않는다
  return JSON.parse(readFileSync(file, 'utf8'));
}
function main() {
  const args = process.argv.slice(2), env = process.env, take = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1]; }, flag = (k) => { const i = args.indexOf(k); return i >= 0 && !!args.splice(i, 1); };
  const root = resolve(take('--root') ?? join(import.meta.dirname, '../..')), dry = flag('--dry'), undo = flag('--undo'), quick = flag('--no-build'), inbox = join(root, INBOX);
  const odd = args.find((a) => a.startsWith('--')); if (odd) { console.error('모르는 선택: ' + odd); process.exitCode = 2; return; }
  const files = args.length ? args.map((f) => resolve(f)) : existsSync(inbox) ? readdirSync(inbox).filter((f) => f.endsWith('.json')).sort().map((f) => join(inbox, f)) : [];
  const flat = (t) => String(t).replace(/\s+/g, ' '), safe = (t) => flat(t).replace(/%/g, '%25'), out = ['## 인물 반영', ''], titles = [];
  let failed = false;
  for (const file of files) {
    const rel = relative(root, file); let r;
    try { const b = open(file); r = apply(root, undo ? flip(b) : b, { dry, rebuild: quick ? undefined : rebuild }); } catch { r = { ok: false, done: [], kept: [], bad: [{ text: '파일을 읽지 못했어요. 인물 편집기에서 다시 만들어 주세요.' }] }; }
    out.push(`### ${flat(rel)} · ${r.ok ? (dry ? '넣을 수 있음' : '넣음') : '넣지 않음'}`);
    for (const c of r.done) out.push(flat(`- ${c.id} ${fieldOf(c.entity, c.field).label}: ${show(c.before)} → ${show(c.after)}`));
    for (const c of r.kept) out.push(flat(`- ${c.id} ${fieldOf(c.entity, c.field).label}: 이미 같은 값`));
    for (const b of r.bad) { out.push('- ' + flat(b.text)); if (env.GITHUB_ACTIONS) console.log(`::error file=${safe(rel).replace(/:/g, '%3A').replace(/,/g, '%2C')}::${safe(b.text)}`); }
    if (!r.ok) { failed = true; continue; }
    titles.push(basename(file, '.json').normalize('NFC').replace(/^\d{4}-\d\d-\d\d(-\d{4})?(?!\d)/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 60) || '고친 내용');
    if (!dry && dirname(file) === resolve(inbox)) rmSync(file);
  }
  if (!files.length) out.push('넣을 파일이 없어요.');
  console.log(out.join('\n'));
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, out.join('\n') + '\n');
  if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `failed=${failed}\ntitle=${titles[0] ? titles[0] + (titles.length > 1 ? ` 외 ${titles.length - 1}개` : '') : ''}\n`);
  else if (failed) process.exitCode = 1;
}
if (import.meta.main ?? process.argv[1]?.endsWith('character-apply.mjs')) main();
