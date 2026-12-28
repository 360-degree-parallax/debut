// 원본의 값: 어느 파일 어느 자리에 무엇이 있는가, 내가 고친 값은 무엇인가. 고친 것은 mine.src(파일 → 줄)에 모이고 event-apply.mjs가 그 자리에만 넣는다.
import { code, codeFits, cook, fits, isCode, moved, nearOf, pick, voiceFits } from '../../source-edit.mjs';
import { DATA } from './data.mjs';
import { edit, mine } from './state.mjs';

let kit;
export const src = () => (kit ??= JSON.parse(document.getElementById('source').textContent));
/** 원본에 적힌 그대로(코드의 글은 따옴표까지) */
const written = (file, at) => (isCode(file) ? src().code[file]?.[at]?.[0] : pick(src().json[file], at));
const read = (file, v) => (isCode(file) && typeof v === 'string' ? cook(v) : v);
export const orig = (file, at) => read(file, written(file, at));
const spot = (file, at) => (isCode(file) ? src().code[file][at].slice(1, 3) : at);
const rowOf = (file, at, key) => { const list = mine.src[file]; if (!list) return; const w = written(file, at), k = JSON.stringify(spot(file, at)); return list.find((r) => !r.key === !key && JSON.stringify(r.at) === k && (!isCode(file) || r.was === w)); };
export const now = (file, at) => { const r = rowOf(file, at); return r ? read(file, r.v) : orig(file, at); };
/** 고친 줄이 원본에 아직 그대로 있는 자리를 가리키는가. 'done' = 이미 원본에 들어감 */
export function rowState(file, r) {
  if (r.key) { const box = pick(src().json[file], r.at.slice(0, -1)); return box && Object.hasOwn(box, r.was) ? 'ok' : box && Object.hasOwn(box, r.v) ? 'done' : 'lost'; }
  const v = isCode(file) ? src().code[file]?.find(([raw, n]) => raw === r.was && n === r.at[0])?.[0] : pick(src().json[file], r.at);
  if (v !== undefined && v === r.was) return 'ok';
  return (isCode(file) ? src().code[file]?.some(([raw]) => raw === r.v) : v === r.v) ? 'done' : 'lost';
}
function put(file, at, value) {
  const was = written(file, at), v = isCode(file) ? code(was, value) : value;
  if (was === undefined) return '원본에 없는 자리예요.';
  if (!(isCode(file) ? codeFits(was, v) : fits(was, v))) return typeof was === 'number' ? '숫자만 적을 수 있어요.' : '이 자리에는 넣을 수 없는 값이에요.';
  if (typeof v === 'string' && !voiceFits(read(file, was), read(file, v))) return '줄 앞의 말하는 사람 표시(「승 」 「나 」 「@이름　」)는 그대로 두어야 해요.';
  const list = (mine.src[file] ?? []).filter((r) => r !== rowOf(file, at));
  if (v !== was) list.push({ at: spot(file, at), was, v, ...(isCode(file) ? {} : { near: nearOf(src().json[file], at) }) });
  if (list.length) mine.src[file] = list; else delete mine.src[file];
  return '';
}
function putKey(file, at, value) {
  const was = at.at(-1), list = (mine.src[file] ?? []).filter((r) => r !== rowOf(file, at, true));
  if (value !== was) list.push({ key: true, at, was, v: value });
  if (list.length) mine.src[file] = list; else delete mine.src[file];
}
let texts, tags, asks;
/** 이 글을 이름표(칸 이름)로 쓰는 자료의 자리들. head = 「T01:」처럼 이름표 앞에 더 붙은 것. 게임은 글이 이름표와 똑같아야 짝(댓글 · 연습 대사 …)을 찾는다 */
export function tagsOf(text) {
  if (!tags) {
    tags = new Map();
    for (const [file, o] of Object.entries(src().json)) { const go = (v, at) => { if (v && typeof v === 'object') for (const k of Object.keys(v)) { const to = [...at, Array.isArray(v) ? +k : k]; if (!Array.isArray(v) && /[가-힣]/.test(k)) for (const head of ['', /^.*[:|](?=[^:|]+$)/.exec(k)?.[0]]) if (head !== undefined) { const t = k.slice(head.length); (tags.get(t) ?? tags.set(t, []).get(t)).push({ file, at: to, head }); } go(v[k], to); } }; go(o, []); }
  }
  return tags.get(text) ?? [];
}
/** 게임 코드가 이 글의 한 토막을 찾는 곳. 그 토막이 다른 글에도 있으면 어느 글을 찾는지 몰라 뺀다 */
function partsOf(text) {
  asks ??= leaves().filter((x) => x.cmp && x.v.length >= 6);
  return asks.filter((x) => x.v !== text && text.includes(x.v) && !leaves().some((y) => !y.cmp && typeof y.v === 'string' && y.v !== text && y.v.includes(x.v)));
}
/** 똑같은 글이 적힌 자리들 [{ file, at, cmp }]. cmp = 게임 코드가 그 글인지 견주는 곳이라 따로 바뀌면 안 된다 */
export function twins(text) {
  if (!texts) { texts = new Map(); for (const x of leaves()) if (typeof x.v === 'string' && /[가-힣]/.test(x.v)) { const l = texts.get(x.v); if (l) l.push(x); else texts.set(x.v, [x]); } }
  return texts.get(text) ?? [];
}
const same = (a, b) => a.file === b.file && JSON.stringify(a.at) === JSON.stringify(b.at);
/** 이보다 짧은 말(실력 · 보컬 …)은 우연히 이름표와 같을 수 있어, 함께 고칠지 사람이 고른다 */
const SURE = 5;
/** 값 하나를 고친다. 게임이 견주거나 이름표로 찾는 같은 글은 언제나 함께, all이면 똑같은 글을 모두.
 *  → { bad, also: 함께 고친 수, left: 남은 같은 글의 수, tag: 따로 바뀐 이름표가 있음 } */
export function setValue(file, at, value, { all, soft } = {}) {
  const first = orig(file, at), others = typeof first === 'string' ? twins(first).filter((x) => !same(x, { file, at })) : [], names = typeof first === 'string' ? tagsOf(first) : [], tied = names.length > 0 && (all || first.length >= SURE), go = others.filter((x) => all || tied || x.cmp);
  if (tied && value !== first && names.some((x) => x.head + value in x.at.slice(0, -1).reduce((v, k) => v[k], src().json[x.file]))) return { bad: '같은 이름표가 이미 있어요. 다른 글로 적어 주세요.' };
  let bad = '';
  edit(() => { bad = put(file, at, value); if (!bad) { for (const x of go) put(x.file, x.at, value); if (tied) for (const x of names) putKey(x.file, x.at, x.head + value); if (typeof first === 'string') for (const x of partsOf(first)) { const i = first.indexOf(x.v); put(x.file, x.at, moved(first, value, i, i + x.v.length)); } } }, soft);
  return { bad, also: go.length, left: others.length - go.length, tag: names.length > 0 && !tied };
}
let flat;
/** 원본의 값 전부. json은 칸의 길, 코드는 몇 번째 글인가가 자리 */
export function leaves() {
  if (flat) return flat;
  flat = [];
  for (const [file, o] of Object.entries(src().json)) { const go = (v, at) => { if (v && typeof v === 'object') for (const k of Object.keys(v)) go(v[k], [...at, Array.isArray(v) ? +k : k]); else flat.push({ file, at, v }); }; go(o, []); }
  for (const [file, list] of Object.entries(src().code)) list.forEach(([raw, , , cmp], at) => flat.push({ file, at, v: cook(raw), ...(cmp ? { cmp: true } : {}) }));
  return flat;
}

// ── 이벤트의 글과 원본 자리(DATA.seats). 자리 = [파일, 칸 또는 몇 번째 글, 토막]. 토막은 줄 · | · 전각 빈칸으로 나눈 차례, -1은 통째
const CUT = /([\n|\u3000])/, cutOf = (t, part) => (part < 0 ? t : t.split(CUT)[part * 2]);
export function seat(n) {
  const [f, at, part] = DATA.seats.rows[n], file = DATA.seats.files[f], was = cutOf(orig(file, at), part);
  return { file, at, part, was: was ?? orig(file, at), now: was === undefined ? now(file, at) : cutOf(now(file, at), part) ?? now(file, at), whole: was === undefined || part < 0 };
}
const list = (s) => (Array.isArray(s) ? s : s >= 0 ? [s] : []);
export const seatsOf = (c) => list(c.seat ?? -1);
/** 이벤트에 보이는 글 text가 지금 원본에서는 무엇인가. 고친 것이 없으면 undefined */
export function shown(c, text) {
  if (!Object.keys(mine.src).length) return;
  let out = text;
  for (const n of seatsOf(c)) {
    const s = seat(n);
    if (s.now === s.was) continue;
    const i = s.was.indexOf(text);
    if (i >= 0) { const a = s.was.slice(0, i), b = s.was.slice(i + text.length); out = s.now.startsWith(a) && s.now.endsWith(b) ? s.now.slice(a.length, s.now.length - b.length) : s.now; } else out = out.includes(s.was) ? out.replace(s.was, () => s.now) : s.now;
  }
  return out === text ? undefined : out;
}
/** 그 글을 이벤트 화면에서 바로 고칠 수 있는가: 원본 한 자리에 그 글이 그대로 들어 있을 때 */
export function inline(c, text) { const l = seatsOf(c); if (l.length !== 1) return false; const s = seat(l[0]); return s.was.split(text).length === 2; }
export function setShown(c, text, value) {
  const s = seat(seatsOf(c)[0]), i = s.was.indexOf(text), clean = s.whole ? value : value.replace(/[\n|\u3000]+/g, ' ');
  const next = s.was.slice(0, i) + clean + s.was.slice(i + text.length), all = now(s.file, s.at);
  if (s.whole) return setValue(s.file, s.at, next, { soft: true });
  const cuts = all.split(CUT); cuts[s.part * 2] = next;
  return setValue(s.file, s.at, cuts.join(''), { soft: true });
}
let users;
const keyOf = (file, at) => file + '#' + JSON.stringify(at);
/** 자리 하나를 쓰는 이벤트들 */
export function eventsAt(file, at) {
  if (!users) { users = new Map(); for (const [id, l] of Object.entries(DATA.seats.seat)) for (const s of l) for (const n of list(s)) { const [f, a] = DATA.seats.rows[n], k = keyOf(DATA.seats.files[f], a); (users.get(k) ?? users.set(k, new Set()).get(k)).add(id); } }
  return [...(users.get(keyOf(file, at)) ?? [])];
}
const indexOf = (file, r) => (r.key ? r.at : isCode(file) ? src().code[file]?.findIndex(([raw, n]) => raw === r.was && n === r.at[0]) : r.at);
/** 고친 값들 [{ file, at, was, now, state, back }] */
/** 글을 따라 함께 바뀐 이름표는 그 글에 딸린 것이라 뺀다 */
export const edited = () => Object.entries(mine.src).flatMap(([file, l]) => l.filter((r) => !r.key || rowState(file, r) === 'lost').map((r) => ({ file, at: indexOf(file, r), was: read(file, r.was), now: read(file, r.v), state: rowState(file, r), row: r })));
export const dropRow = (file, r) => edit(() => { mine.src[file] = (mine.src[file] ?? []).filter((x) => x !== r && JSON.stringify(x) !== JSON.stringify(r)); if (!mine.src[file].length) delete mine.src[file]; });
export const touchedBySource = () => (Object.keys(mine.src).length ? edited().filter((x) => x.state === 'ok').flatMap((x) => eventsAt(x.file, x.at)) : []);
