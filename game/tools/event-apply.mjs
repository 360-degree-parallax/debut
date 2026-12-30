// 이벤트 툴에서 저장한 변경(04-scenario/event-inbox/*.json)을 게임 자료에 넣는다. 쓰는 법: 04-scenario/event-inbox/README.md
//   node tools/event-apply.mjs             받은 파일을 모두 넣고, 넣은 파일은 지운다(.github/workflows/event-apply.yml)
//   node tools/event-apply.mjs 파일.json    고른 파일만 넣는다. event-inbox 밖에 있는 파일은 지우지 않는다
//   node tools/event-apply.mjs --check     넣지 않고 지금 자료만 검사한다
// 문제가 있는 파일은 그대로 두고 나머지를 넣는다. 같은 파일을 두 번 넣어도 결과가 같다.
import { applyPatch, parts } from './data-patch.mjs';
import { canEdit, cook, isCode, moved, putSource } from './source-edit.mjs';
import { appendFileSync, existsSync, lstatSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { check } from './event-tool/check-db.mjs';
import { CODES, numbered } from './event-tool/codes.mjs';

const DB = 'event-db.json', DAYS = 'event-days.json';
import { validTags } from './event-tool/app/content-tags.mjs';
const BOXES = { tags: '콘텐츠 분류', stats: '지표', maps: '맵', events: '이벤트', start: '시작값', marks: '더한 조건 · 지표', lines: '본편 글', days: '자리', texts: '다른 글', patch: '고친 수치', src: '원본' };
const isBox = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const one = (text) => [{ where: '', text }];
/** 게임에 있던 이벤트 → 답 id. 넘기면 없는 이벤트 · 답을 가리키는 내용을 막는다.
 *  추출기는 npm 설치가 있어야 해서 여기서 부를 때만 읽는다(잠금 검사는 설치 없이 apply를 쓴다) */
export async function oldIds() {
  const { events, DATA } = await import('./event-tool/build.mjs');
  const ids = Object.fromEntries(events.map((e) => [e.id, e.beats.flatMap((b) => b.ask ?? []).map((o) => o.id)]));
  return Object.defineProperties(ids, { move: { value: DATA.move }, range: { value: DATA.range } }); // 날을 옮길 수 있는 것과 범위(check-db.mjs가 본다)
}
/** 지금 자료의 문제. 알릴 때 보기 좋게 이벤트 제목을 붙인다 */
const look = (db, days, old) => check(db, days.scenes, old).map((x) => ({ ...x, name: db.events[x.where]?.title || x.where }));

/** 칸마다 { id: 값 }, id 하나가 한 줄. 바뀐 것만 비교에 나온다 */
export const format = (file) => `{\n${Object.entries(file).map(([k, v]) => {
  const rows = isBox(v) ? Object.entries(v).map(([id, x]) => `  ${JSON.stringify(id)}: ${JSON.stringify(x)}`) : [];
  return ` ${JSON.stringify(k)}: ${rows.length ? `{\n${rows.join(',\n')}\n }` : JSON.stringify(v)}`;
}).join(',\n')}\n}\n`;

/** 툴은 긴 내용을 gzip + base64url 한 줄로 줄여 보낸다 */
export function open(raw) {
  const text = raw.trim();
  return JSON.parse(text.startsWith('H4sI') ? gunzipSync(Buffer.from(text.replace(/\s/g, ''), 'base64url'), { maxOutputLength: 2e7 }).toString() : text);
}

/** 글이 시작되고 끝나는 곳. 「이름　글」이나 여러 줄로 붙어 있는 값에서도 그 글만 찾는다(테스트 플레이의 src/dev/mine.ts와 같은 규칙) */
const finder = (text) => new RegExp(`(?<=^|[\\n|\\u3000])${text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')}(?=$|[\\n|])`, 'g');
/** 자료 파일에 딱 한 번 나오는 글을 바꾼다. 그 글 말고는 한 글자도 바꾸지 않는다. 이미 바뀌어 있으면 그대로, 못 바꾸면 null */
export function swap(raw, from, to) {
  const at = [], old = finder(from), now = finder(to);
  let done = false;
  for (const m of raw.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?/g)) {
    if (m[1]) continue; // 칸 이름
    const text = JSON.parse(m[0]), made = [...text.matchAll(now)];
    done ||= made.length > 0;
    for (const { index: i } of text.matchAll(old)) if (!made.some((x) => i >= x.index && i + from.length <= x.index + to.length)) at.push([m, i]);
  }
  if (at.length !== 1) return done && !at.length ? raw : null;
  // 글자 하나가 \n · \" · \u2026처럼 여러 글자로 적혀 있을 수 있어, 적힌 그대로 세어 자리를 찾는다
  const [[m, i]] = at, marks = m[0].slice(1, -1).match(/\\u[\da-fA-F]{4}|\\.|[^\\]/g), size = (a, b) => marks.slice(a, b).join('').length;
  const start = m.index + 1 + size(0, i), end = start + size(i, i + from.length);
  return raw.slice(0, start) + JSON.stringify(to).slice(1, -1) + raw.slice(end);
}

/** 문자열 · 틀 문자열 · 정규식 어디에 넣어도 같은 글이 되게 적는다: 기호마다 앞에 \를 붙인다 */
const quoted = (t) => t.replace(/[!-/:-@[-`{-~]/g, '\\$&').replaceAll('\n', '\\n');
/**
 * 이벤트를 뽑는 코드(tools/event-tool)가 옮겨 적었거나 찾는 데 쓰는 글도 같이 고친다. 안 그러면 게임은 새 글, 이벤트 맵은 옛 글이 되거나 글을 못 찾아 멈춘다.
 * 코드에 적힌 글이 원본의 일부여도 그 일부가 바뀐 만큼 따라간다. 옛 글이 게임 어디에도 남아 있지 않을 때만 고치고, 한글이 두 글자도 안 되는 말은 건드리지 않는다
 */
function follow(root, src, get, put) {
  const turned = Object.entries(src).flatMap(([f, rows]) => rows.filter((r) => typeof r.v === 'string').flatMap((r) => (isCode(f) ? [[cook(r.was), cook(r.v), true], [r.was, r.v, true]] : [[r.was, r.v]]))).filter(([a, b]) => a !== b && /[가-힣]/.test(a));
  const dir = 'tools/event-tool', home = (d) => join(root, 'game', d), files = existsSync(home(dir)) ? readdirSync(home(dir)).filter((f) => f.endsWith('.mjs')).map((f) => `${dir}/${f}`) : [];
  if (!turned.length || !files.length) return;
  const all = ['data', 'config', 'src'].flatMap((d) => (existsSync(home(d)) ? readdirSync(home(d), { recursive: true }).map((f) => String(f).replaceAll('\\', '/')).filter((f) => /\.(json|tsx?)$/.test(f)).map((f) => (d === 'data' ? f : `${d}/${f}`)) : [])).filter((f) => f !== DB && f !== DAYS);
  const kept = new Map(), left = (t) => { if (!kept.has(t)) { const j = JSON.stringify(t).slice(1, -1); kept.set(t, all.some((f) => { const x = get(f); return x.includes(t) || x.includes(j); })); } return kept.get(t); };
  for (const file of files) {
    let text = get(file);
    const swaps = [], free = (a, b) => swaps.every((x) => b <= x.a || a >= x.b);
    const find = (a, b, t, whole) => {
      if ((t.match(/[가-힣]/g) ?? []).length < 2 || !free(a, b)) return;
      for (const [was, v, inCode] of turned) {
        const i = was.indexOf(t);
        // 자료의 글은 칸으로 읽으므로, 긴 글 속의 짧은 말이 추출 코드에도 있는 것은 우연이다
        if (i < 0 || (!inCode && t !== was && t.length < 12) || (t !== was && v.includes(t))) continue;
        if (left(t)) return;
        // 정규식은 이 글 뒤의 나머지를 이어 읽으므로 한 글자는 남겨 둔다
        const to = moved(was, v, i, i + t.length, !whole);
        if (to.trim() && to !== t) swaps.push({ a, b, to: quoted(to) });
        return;
      }
    };
    // 따옴표로 묶인 글 통째, 그다음 정규식과 틀 문자열 속의 토막
    for (const m of text.matchAll(/(?=(['"])((?:(?!\1)[^\\\n]|\\.)*)\1)/g)) if (/[가-힣]/.test(m[2])) find(m.index + 1, m.index + 1 + m[2].length, cook(m[1] + m[2] + m[1]), true);
    for (const m of text.matchAll(/[^/()'"`<>${}\\[\]^|.*+?\n]*[가-힣][^/()'"`<>${}\\[\]^|.*+?\n]*/g)) find(m.index, m.index + m[0].length, m[0], false);
    for (const x of swaps.sort((x, y) => y.a - x.a)) text = text.slice(0, x.a) + x.to + text.slice(x.b);
    if (swaps.length) put(file, text);
  }
}
/** 파일 하나를 넣는다. get(자료 이름) = 지금 글, put = 고친 글. 문제가 있으면 목록을 돌려준다(부른 쪽이 고친 글을 버린다) */
function merge(part, data, get, put, old) {
  if (!isBox(part)) return one('이벤트 툴에서 저장한 파일이 아니에요.');
  for (const [name, box] of Object.entries(part)) {
    if (!Object.hasOwn(BOXES, name) || !isBox(box)) return one(`이벤트 툴에 없는 칸이 있어요: ${name}`);
    const odd = Object.keys(box).find((id) => !/^[\p{L}\d][\p{L}\d+./:_|#-]*$/u.test(id));
    if (odd !== undefined) return one(`쓸 수 없는 이름이 있어요: ${odd}`);
  }
  const db = JSON.parse(get(DB)), days = JSON.parse(get(DAYS)), was = JSON.stringify([db, days]);
  const bad = [];
  // 원본의 값: 적힌 자리에 고치기 전 값이 그대로 있을 때만, 그 값만 바꾼다
  for (const [file, rows] of Object.entries(part.src ?? {})) {
    const name = file.replace(/^data\//, '');
    if (!canEdit(file) || !existsSync(join(data, '..', file)) || !lstatSync(join(data, '..', file)).isFile()) { bad.push(...one(`고칠 수 없는 원본 파일이에요: ${file}`)); continue; }
    if (!Array.isArray(rows)) { bad.push(...one(`${file}에 고친 값의 모양이 맞지 않아요. 툴에서 다시 저장해 주세요.`)); continue; }
    const next = putSource(get(name), file, rows);
    for (const row of next.bad) bad.push(...one(`원본이 그사이 달라졌거나 넣을 수 없는 값이에요. 툴을 새로 열어 다시 고쳐 주세요: ${file} ${isCode(file) ? '' : (row?.at ?? []).join(' › ')} “${String(row?.was).slice(0, 60)}”`));
    if (!next.bad.length) put(name, next.text);
  }
  if (part.src && !bad.length) follow(join(data, '../..'), part.src, get, put);
  for (const [name, rows] of Object.entries(part)) if (name !== 'texts' && name !== 'src' && name !== 'tags') {
    const to = name === 'days' ? days.scenes : (db[name] ??= {});
    for (const [id, v] of Object.entries(rows)) if (v === null) delete to[id]; else to[id] = v;
  }
  const tagFile = 'tools/event-tool/content-overrides.json';
  const removed = Object.keys(part.events ?? {}).filter(id=>part.events[id]===null);
  if (Object.keys(part.tags ?? {}).length || (removed.length && existsSync(join(data,'..',tagFile)))) {
    const tags = JSON.parse(get(tagFile));
    for (const [id,row] of Object.entries(part.tags ?? {})) {
      // 실제 반영은 oldIds()로 검사한다. 잠금 검사에서 과거 커밋을 재현할 때는 당시 색인이 없다.
      if (old && !Object.hasOwn(old,id) && !Object.hasOwn(db.events,id) && !removed.includes(id)) return one('없는 이벤트 분류: '+id);
      if (row===null) delete tags[id];
      else if (validTags(row)) tags[id]=row;
      else return one('잘못된 콘텐츠 분류: '+id);
    }
    for(const id of removed) delete tags[id];
    put(tagFile,JSON.stringify(tags,null,2)+'\n');
  }
  if (db.patch && !Object.keys(db.patch).length) delete db.patch;
  // 고친 수치는 적힌 자리에 고치기 전 값이 그대로 있어야 덮인다
  for (const [id, row] of Object.entries(db.patch ?? {})) {
    const file = parts(id).file;
    if (!/^[\w-]+\.json$/.test(file) || file === DB || !existsSync(join(data, file)) || !applyPatch(file, JSON.parse(get(file)), { [id]: row })) bad.push(...one(`고치려는 수치의 자리가 달라졌어요. 툴을 새로 열어 다시 고쳐 주세요: ${id}`));
  }
  if (JSON.stringify([db, days]) !== was) { put(DB, format(db)); put(DAYS, format(days)); }
  if (part.events && existsSync(join(data, '..', CODES))) { const book = get(CODES), next = numbered(book, Object.keys(db.events)); if (next !== book) put(CODES, next); }
  bad.push(...look(db, days, old));
  for (const [file, pairs] of Object.entries(part.texts ?? {})) {
    if (!/^[\w-]+\.json$/.test(file) || file === DB || file === DAYS || !existsSync(join(data, file))) { bad.push(...one(`글을 고칠 수 없는 파일이에요: ${file}`)); continue; }
    if (!Array.isArray(pairs) || !pairs.every((p) => Array.isArray(p) && p.length === 2 && p.every((t) => typeof t === 'string' && t.trim()))) { bad.push(...one(`${file}에 고친 글의 모양이 맞지 않아요. 툴에서 다시 저장해 주세요.`)); continue; }
    for (const [from, to] of pairs) {
      const next = swap(get(file), from, to);
      if (next === null) bad.push(...one(`${file}에서 고칠 글을 찾지 못했어요. 게임의 글이 달라졌거나 같은 글이 여러 곳에 있어요. 툴을 새로 열어 다시 고쳐 주세요: “${from.slice(0, 60)}”`));
      else put(file, next);
    }
  }
  return bad;
}

/** 무엇을 넣었는지 한 칸에 한 줄 */
const tell = (part) => Object.entries(part).filter(([, box]) => Object.keys(box).length)
  .map(([name, box]) => `${BOXES[name]}: ${Object.entries(box).map(([id, v]) => (name === 'src' ? `${id} ${v.length}곳` : v === null ? `${id} 지움` : v.title ?? v.name ?? part.events?.[id]?.title ?? id)).join(', ')}`);

/** 파일을 차례로 넣는다. root = 저장소 폴더, old = oldIds() → { done: [{file, rows, soft}], failed: [{file, bad}] } */
export function apply(root, files, old) {
  const data = join(root, 'game/data'), inbox = join(root, '04-scenario/event-inbox'), done = [], failed = [];
  const at = (name) => (name.includes('/') ? join(root, 'game', name) : join(data, name)); // data 밖의 원본은 폴더까지 적힌다
  let now = new Map();
  for (const file of files) {
    const next = new Map(now), get = (name) => next.get(name) ?? readFileSync(at(name), 'utf8');
    let part, bad;
    try {
      if (!lstatSync(file).isFile()) throw 0; // 다른 곳을 가리키는 링크는 읽지 않는다
      part = open(readFileSync(file, 'utf8'));
    } catch { bad = one('파일을 읽지 못했어요. 이벤트 툴에서 다시 저장해 주세요.'); }
    bad ??= merge(part, data, get, (name, text) => next.set(name, text), old);
    if (bad.some((x) => !x.soft)) failed.push({ file, bad });
    else { now = next; done.push({ file, rows: tell(part), soft: bad }); }
  }
  for (const [name, text] of now) if (text !== readFileSync(at(name), 'utf8')) writeFileSync(at(name), text);
  for (const { file } of done) if (dirname(resolve(file)) === resolve(inbox)) rmSync(file);
  return { done, failed };
}

/** 파일 이름 2026-12-27-1530-승재의-첫-녹음.json → 승재의 첫 녹음 */
export const titleOf = (files) => {
  const [first, ...rest] = files.map((f) => basename(f, '.json').normalize('NFC').replace(/^\d{4}-\d\d-\d\d(-\d{4})?(?!\d)/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 60) || '고친 내용');
  return first === undefined ? '' : first + (rest.length ? ` 외 ${rest.length}개` : '');
};

async function main() {
  const root = resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), env = process.env, old = await oldIds();
  // 깃허브 화면에 뜨는 알림. 파일에서 온 글이 깃허브 명령으로 읽히지 않게 한 줄로 만들고 기호를 바꾼다
  const flat = (t) => String(t).replace(/\s+/g, ' '), safe = (t) => flat(t).replace(/%/g, '%25'), prop = (t) => safe(t).replace(/:/g, '%3A').replace(/,/g, '%2C');
  const say = (file) => ({ name, text, soft }) => {
    const line = (name ? `「${name}」 ` : '') + text;
    console.log(env.GITHUB_ACTIONS ? `::${soft ? 'warning' : 'error'} file=${prop(file)}::${safe(line)}` : `${soft ? '알림' : '문제'}　${flat(line)}`);
    return line;
  };
  if (args.includes('--check')) {
    const json = (name) => JSON.parse(readFileSync(join(root, 'game/data', name), 'utf8')), bad = look(json(DB), json(DAYS), old);
    bad.forEach(say('game/data/' + DB));
    const n = bad.filter((x) => !x.soft).length;
    console.log(n ? `고칠 것이 ${n}개 있어요.` : '이벤트 자료에 문제가 없어요.');
    process.exitCode = n ? 1 : 0;
    return;
  }
  const inbox = join(root, '04-scenario/event-inbox');
  const files = args.length ? args.map((f) => resolve(f)) : readdirSync(inbox).filter((f) => f.endsWith('.json')).sort().map((f) => join(inbox, f));
  const { done, failed } = apply(root, files, old), rel = (f) => relative(root, f);
  const part = (file, how, rows) => [`### ${rel(file)} · ${how}`, ...rows.map((x) => '- ' + x)];
  const out = ['## 이벤트 반영', '', ...failed.flatMap(({ file, bad }) => part(file, '넣지 않음', bad.filter((x) => !x.soft).map(say(rel(file))))),
    ...done.flatMap(({ file, rows, soft }) => part(file, '넣음', [...rows, ...soft.map(say(rel(file)))])), ...(files.length ? [] : ['넣을 파일이 없어요.'])].map(flat).join('\n') + '\n';
  console.log('\n' + out);
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, out);
  if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `failed=${failed.length > 0}\ntitle=${titleOf(done.map((x) => x.file))}\n`);
  else if (failed.length) process.exitCode = 1;
}
if (import.meta.main ?? process.argv[1]?.endsWith('event-apply.mjs')) await main();
