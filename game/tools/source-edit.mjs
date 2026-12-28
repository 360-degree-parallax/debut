// 원본 파일의 값 하나를 자리로 찾아 바꾼다. 그 값 말고는 한 글자도 바꾸지 않는다. 이벤트 맵 화면과 event-apply.mjs가 같이 쓴다(설치 없이 돈다).
// 고친 것 한 줄 = { at, was, v, near? }
//   자료(data · config의 .json)  at = 칸 이름의 길, was · v = 값, near = 그 자리를 알아보는 표시(둘러싼 id와 목록의 길이)
//   코드(src의 .ts · .tsx)        at = [몇 번째, 모두 몇 개], was · v = 따옴표까지 적힌 그대로
//   자료의 이름표(칸 이름)       key = true, at = 그 칸까지의 길, was · v = 칸 이름. 다른 자료의 글로 찾는 칸은 그 글과 함께 바뀌어야 한다
// 고치기 전 값이나 표시가 다르면 넣지 않는다. 비슷한 자리를 대신 고르지 않는다.
export const isData = (f) => /^(data|config)\/[\w-]+\.json$/.test(f);
export const isCode = (f) => /^src\/(?:[\w-]+\/)*[\w.-]+\.tsx?$/.test(f) && !f.includes('..');
/** 이벤트 맵의 다른 칸이 맡는 파일 */
export const OWNED = ['data/event-db.json', 'data/event-days.json'];
export const canEdit = (f) => (isData(f) || isCode(f)) && !OWNED.includes(f);

/** JSON 글에서 path에 있는 값(key면 그 칸 이름)의 [시작, 끝]. 없으면 undefined */
export function spanOf(raw, path, key) {
  let i = 0;
  const skip = () => { while (/\s/.test(raw[i] ?? '')) i++; };
  const string = () => { const m = /"(?:[^"\\]|\\.)*"/y; m.lastIndex = i; const t = m.exec(raw)[0]; i += t.length; return t; };
  /** 값 하나를 지나간다. want가 있으면 그 안의 자리를 찾아 돌려준다 */
  const walk = (want) => {
    skip();
    const from = i, here = want && !want.length;
    let hit;
    if (raw[i] === '{' || raw[i] === '[') {
      const list = raw[i] === '[', end = list ? ']' : '}';
      i++; skip();
      for (let n = 0; raw[i] !== end; n++) {
        const at = i, k = list ? n : JSON.parse(string());
        if (key && !list && want?.length === 1 && want[0] === k) hit = [at, i];
        if (!list) { skip(); i++; }
        const got = walk(want?.length && want[0] === k ? want.slice(1) : undefined);
        if (got && !(key && want.length === 1)) hit = got;
        skip(); if (raw[i] === ',') { i++; skip(); }
      }
      i++;
    } else if (raw[i] === '"') string();
    else { const m = /[^\s,\]}]+/y; m.lastIndex = i; i += m.exec(raw)[0].length; }
    return here ? [from, i] : hit;
  };
  return walk(path);
}
export const pick = (o, path) => path.reduce((v, k) => (v !== null && typeof v === 'object' && Object.hasOwn(v, k) ? v[k] : undefined), o);
/** 둘러싼 것들의 id와 바로 위 목록의 길이. 목록에 줄이 끼어들어 차례가 밀린 것을 알아본다 */
export function nearOf(o, path) {
  const ids = [];
  let v = o;
  for (const [i, k] of path.entries()) {
    if (v === null || typeof v !== 'object') break;
    if (Array.isArray(v)) { if (i === path.length - 1) ids.push(v.length); } else if (typeof v.id === 'string' && !(i === path.length - 1 && k === 'id')) ids.push(v.id);
    v = v[k];
  }
  return ids;
}
const plain = (v) => v === null || ['string', 'number', 'boolean'].includes(typeof v);
/** 바꿔 넣어도 되는 값인가. 종류가 바뀌면 게임이 읽지 못한다 */
export const fits = (was, v) => plain(v) && plain(was) && (was === null || typeof v === typeof was) && (typeof v !== 'number' || Number.isFinite(v));

/** 화면 코드의 태그 사이에 바로 적힌 글. > 또는 } 로 열고 < 또는 { 로 닫는다 */
const inTag = (raw) => /^[>}][\s\S]*[<{]$/.test(raw) && !raw.endsWith('${');
const TAG = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '{': '&#123;', '}': '&#125;' }, UNTAG = Object.fromEntries(Object.entries(TAG).map(([a, b]) => [b, a]));
/** 코드에 적힌 글: 앞뒤 기호까지의 모양이 그대로이고 안에서 끊기지 않아야 한다 */
export function codeFits(was, v) {
  if (typeof was !== 'string' || typeof v !== 'string' || v.length < 2) return false;
  if (inTag(was)) return v[0] === was[0] && v.at(-1) === was.at(-1) && !/[<>{}]/.test(v.slice(1, -1)) && !!v.slice(1, -1).trim();
  if (/^(['"])/.test(was)) return new RegExp(`^${was[0]}(?:[^${was[0]}\\\\\\n\\r]|\\\\[^\\n\\r])*${was[0]}$`).test(v);
  if (/^[`}]/.test(was)) { // 이어지는 글 토막: ` 또는 } 로 열고 ` 또는 ${ 로 닫는다
    const end = was.endsWith('${') ? '${' : '`';
    return v[0] === was[0] && v.endsWith(end) && /^(?:[^`\\$]|\\[\s\S]|\$(?!\{))*$/.test(v.slice(1, -end.length));
  }
  return false;
}
const ESC = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };
const edges = (raw) => [raw[0], raw.endsWith('${') ? '${' : raw.at(-1)];
/** 적힌 그대로 → 읽는 글 */
export function cook(raw) {
  if (inTag(raw)) return raw.slice(1, -1).trim().replace(/\s*\n\s*/g, ' ').replace(/&(?:amp|lt|gt|#123|#125);/g, (c) => UNTAG[c]);
  const [a, b] = edges(raw);
  return raw.slice(a.length, -b.length).replace(/\\(?:u\{([\da-fA-F]+)\}|u([\da-fA-F]{4})|x([\da-fA-F]{2})|\r?\n|([\s\S]))/g, (_, p, u, x, c) => (p || u || x ? String.fromCodePoint(parseInt(p ?? u ?? x, 16)) : c === undefined ? '' : ESC[c] ?? c));
}
/** 읽는 글 → was와 같은 기호로 적은 것 */
export function code(was, text) {
  if (inTag(was)) { const [, a, b] = /^([>}]\s*)[\s\S]*?(\s*[<{])$/.exec(was); return a + text.replace(/\s*\n\s*/g, ' ').replace(/[&<>{}]/g, (c) => TAG[c]) + b; }
  const [a, b] = edges(was), tick = a === '`' || a === '}';
  const body = text.replace(/\\/g, '\\\\').replace(tick ? /`|\$(?=\{)/g : new RegExp(a, 'g'), (c) => '\\' + c);
  return a + (tick ? body : body.replace(/\n/g, '\\n').replace(/\r/g, '\\r')) + b;
}
/** 글 was가 v로 바뀌었을 때, was 안의 토막 [i, j)가 v의 어디가 되는가. 앞뒤로 같은 부분은 그대로 두고 바뀐 부분에 걸친 끝은 바뀐 글의 끝으로 넓힌다 */
export function moved(was, v, i, j, cut) {
  const a0 = was.split('\n'), b0 = v.split('\n');
  if (a0.length > 1 && a0.length === b0.length && !was.slice(i, j).includes('\n')) { const n = was.slice(0, i).split('\n').length - 1, from = was.lastIndexOf('\n', i - 1) + 1; return moved(a0[n], b0[n], i - from, j - from, cut); }
  let p = 0, s = 0;
  const least = Math.min(was.length, v.length);
  while (p < least && was[p] === v[p]) p++;
  while (s < least - p && was[was.length - 1 - s] === v[v.length - 1 - s]) s++;
  const a = i <= p ? i : i >= was.length - s ? i + v.length - was.length : p, b = j >= was.length - s ? j + v.length - was.length : j <= p ? j : v.length - s;
  return v.slice(a, cut && j > p && j < was.length - s ? b - 1 : b); // cut = 바뀐 부분 안에서 끝나면 한 글자를 남긴다
}
/** 톡과 통화의 글은 줄마다 「승 」 「나 」 「_ 」(때로는 앞에 「27:」)로 말하는 사람을 적는다. 고친 글에서 그 표시가 빠지면 게임이 못 읽는다 */
const VOICE = /^(\d+:)?([가-힣_]) \S/, SURE = /^(?:\d+:\S|[승태도_] )/;
export function voiceFits(was, v) {
  const a = was.split('\n').map((l) => VOICE.exec(l)), b = v.split('\n'), TAGGED = /^(?:\d+:)?_ @[^\u3000]+\u3000/;
  if (a.length === b.length && was.split('\n').some((l, i) => TAGGED.test(l) && !TAGGED.test(b[i]))) return false; // 댓글: 「_ @이름　글」
  if (a.includes(null) || (a.length === 1 && !SURE.test(was))) return true;
  const who = new Set(['승', '태', '도', '안', '나', '_', ...a.map((m) => m[2])]);
  return b.every((l) => { const m = VOICE.exec(l); return m && who.has(m[2]) && !m[1] === !a[0][1]; });
}
export const places = (raw, what) => { const at = []; for (let i = raw.indexOf(what); i >= 0; i = raw.indexOf(what, i + 1)) at.push(i); return at; };

/** 고친 줄 하나가 들어갈 [시작, 끝, 새 글]. 이미 들어가 있으면 [], 못 넣으면 null */
function seatOf(raw, o, file, row) {
  if (!row || !Array.isArray(row.at)) return null;
  if (isCode(file)) {
    const [n, of] = row.at, at = codeFits(row.was, row.v) ? places(raw, row.was) : [];
    if (at.length === of && at[n] !== undefined) return [at[n], at[n] + row.was.length, row.v];
    return codeFits(row.was, row.v) && at.length < of && places(raw, row.v).length ? [] : null;
  }
  if (row.key) {
    const box = pick(o, row.at.slice(0, -1)), has = (k) => typeof k === 'string' && Object.hasOwn(box, k);
    if (!box || typeof box !== 'object' || Array.isArray(box) || row.at.at(-1) !== row.was || typeof row.v !== 'string' || !row.v.trim() || row.v === '__proto__' || has(row.was) === has(row.v)) return null;
    return has(row.v) ? [] : [...spanOf(raw, row.at, true), JSON.stringify(row.v)];
  }
  const now = pick(o, row.at);
  if (now === undefined || !fits(row.was, row.v)) return null;
  if (now === row.v) return [];
  if (now !== row.was || JSON.stringify(nearOf(o, row.at)) !== JSON.stringify(row.near ?? [])) return null;
  return [...spanOf(raw, row.at), JSON.stringify(row.v)];
}
/** 한 파일에 고친 줄들을 모두 넣는다. 자리는 모두 고치기 전 글에서 찾는다. → { text, bad: [못 넣은 줄] } */
export function putSource(raw, file, rows) {
  const o = isCode(file) ? null : JSON.parse(raw), bad = [], cuts = [];
  for (const row of rows) { const s = seatOf(raw, o, file, row); if (!s) bad.push(row); else if (s.length) cuts.push([...s, row]); }
  cuts.sort((a, b) => a[0] - b[0]);
  cuts.forEach((c, i) => { if (i && c[0] < cuts[i - 1][1]) bad.push(c[3]); }); // 같은 자리를 두 번 고침
  if (bad.length) return { text: raw, bad };
  let text = '', from = 0;
  for (const [a, b, t] of cuts) { text += raw.slice(from, a) + t; from = b; }
  return { text: text + raw.slice(from), bad };
}
