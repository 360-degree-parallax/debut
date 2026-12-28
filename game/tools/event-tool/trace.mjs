// 원본의 글마다 「어느 파일 어느 자리」를 보이지 않는 꼬리표로 달아 이벤트 맵까지 따라가게 한다. build.mjs가 따로 한 번 돌려 자리만 가져간다.
// 꼬리표는 글 가운데(한글 · 띄어쓰기 사이)에 넣는다. 글의 처음과 끝을 보는 규칙(조사 · 「이름:글」)이 그대로 돌게 하기 위해서다.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from '@babel/parser';

export const ON = process.env.EVENT_TOOL_TRACE === '1';
const ZERO = 0xe000, BASE = 4096, MARK = /[\ue000-\uefff]{3}/g;
/** 번호 → { file, path } 또는 코드의 { file, start, end } */
export const seats = [];
const code = (n) => String.fromCharCode(ZERO + (n >> 12), ZERO + (n % BASE), ZERO);
/** 글 한 토막에 꼬리표를 넣는다. 토막 = 한 값 안에서 줄 · | · 전각 빈칸으로 나뉜 것 */
function stamp(text, at) {
  let from = 0;
  return text.split(/(\\n|[\n|\u3000])/).map((part, i) => {
    const start = from; from += part.length;
    if (i % 2 || !/[가-힣]/.test(part) || !free(part)) return part;
    const spots = [];
    for (let k = 1, deep = 0; k < part.length; k++) { if (part[k - 1] === '{') deep++; if (part[k - 1] === '}') deep--; if (!deep && /[가-힣 ]/.test(part[k - 1]) && /[가-힣 ]/.test(part[k])) spots.push(k); }
    if (!spots.length) return part;
    const k = spots[spots.length >> 1];
    seats.push({ ...at, part: [start, from] });
    return part.slice(0, k) + code(seats.length - 1) + part.slice(k);
  }).join('');
}
/** 자료 어디서든 칸 이름으로 쓰인 글. 다른 글이 이것으로 칸을 찾으므로 꼬리표를 달지 않는다 */
const KEYS = new Set(), HINTS = [];
if (ON) {
  const dir = resolve(import.meta.dirname, '../../data'), keys = (o) => { if (o && typeof o === 'object') for (const k in o) { if (!Array.isArray(o)) KEYS.add(k); keys(o[k]); } };
  for (const f of readdirSync(dir)) if (f.endsWith('.json')) keys(JSON.parse(readFileSync(join(dir, f), 'utf8')));
  // 추출기가 글로 자리를 찾는 말도 그대로 둔다
  const own = (n) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(own); if (n.type === 'StringLiteral' && /[가-힣].{2}/.test(n.value) && n.value.length > 3) HINTS.push(n.value); for (const k in n) if (k !== 'loc') own(n[k]); };
  for (const f of readdirSync(import.meta.dirname)) if (f.endsWith('.mjs')) own(parse(readFileSync(join(import.meta.dirname, f), 'utf8'), { sourceType: 'module', plugins: ['typescript'] }).program);
}
const free = (t) => !KEYS.has(t) && !HINTS.some((h) => t.includes(h));
const SKIP = /^(_|id$|kind$|type$|member$|who$|stat$|area$)/;
/** 자료 한 파일. 이름표로 쓰는 짧은 값은 견주는 데 쓰이므로 띄어쓰기나 문장 부호가 있는 글에만 단다 */
export function traceData(file, o) {
  const walk = (v, path) => {
    if (typeof v === 'string') return /[ .?!…~,\n]/.test(v) && !KEYS.has(v) ? stamp(v, { file: 'data/' + file, path }) : v;
    if (Array.isArray(v)) return v.map((x, i) => walk(x, [...path, i]));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, SKIP.test(k) && typeof x === 'string' ? x : walk(x, [...path, k])]));
    return v;
  };
  return walk(o, []);
}
/** 게임 코드 한 파일. 따옴표 안의 글에만 단다 */
export function traceCode(file, text) {
  const edits = [], seen = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(seen);
    if (n.type === 'BinaryExpression' || n.type === 'SwitchCase') { if (n.type === 'SwitchCase') n.consequent.forEach(seen); else if (n.operator === '+') { seen(n.left); seen(n.right); } return; }
    if (n.type === 'StringLiteral' || n.type === 'TemplateElement') {
      const a = n.type === 'StringLiteral' ? n.start + 1 : n.start, b = n.type === 'StringLiteral' ? n.end - 1 : n.end, raw = text.slice(a, b);
      if (/[가-힣]/.test(raw) && /[ .?!…~,\n]/.test(raw) && !KEYS.has(raw)) edits.push([a, b, stamp(raw, { file: 'src/' + file, start: a, end: b })]);
      return;
    }
    if (/^(TS|Import)/.test(n.type) && !/^TS(As|Satisfies|NonNull)/.test(n.type)) return;
    for (const k in n) if (!/^(loc|key|leadingComments|trailingComments|innerComments|extra)$/.test(k) || (k === 'key' && n.computed)) seen(n[k]);
  };
  seen(parse(text, { sourceType: 'module', plugins: ['typescript'] }).program);
  for (const [a, b, t] of edits.sort((x, y) => y[0] - x[0])) text = text.slice(0, a) + t + text.slice(b);
  return text;
}
/** 꼬리표를 뗀 글과 거쳐 온 자리들 */
export function peelTrace(t) { const at = []; return { text: t.replace(MARK, (m) => { at.push(((m.charCodeAt(0) - ZERO) << 12) + m.charCodeAt(1) - ZERO); return ''; }), at }; }
/** 글끼리 견줄 때 쓰는, 꼬리표를 뗀 글 */
export const bare = (t) => (typeof t === 'string' ? t.replace(MARK, '') : t);
