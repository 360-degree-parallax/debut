// 이벤트 맵이 품는 원본: data · config의 모든 값과 게임 코드에 적힌 한글 글 전부. 저장해 둔 사본이 아니라 만들 때마다 파일에서 읽는다.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from '@babel/parser';
import { OWNED, cook, places } from '../source-edit.mjs';

const GAME = join(import.meta.dirname, '../..');
const text = (f) => readFileSync(join(GAME, f), 'utf8');
const walk = (d) => readdirSync(join(GAME, d), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${d}/${e.name}`] : []));
export const jsonFiles = () => ['data', 'config'].flatMap((d) => readdirSync(join(GAME, d)).filter((f) => /^[\w-]+\.json$/.test(f)).sort().map((f) => `${d}/${f}`)).filter((f) => !OWNED.includes(f));

/** 글을 견주는 함수. 여기 적힌 글은 화면에 나오는 것이 아니라 다른 글과 같은지 볼 때 쓴다 */
const ASKS = /^(includes|indexOf|startsWith|endsWith|has|get|test|match|search|split|replace|replaceAll|lastIndexOf)$/;
/** 코드 한 파일의 한글 글: [{ raw(기호까지 적힌 그대로), start, nth, of, text, cmp(다른 글과 견주는 곳) }] */
export function codeTexts(file, src = text(file)) {
  if (!/[가-힣]/.test(src)) return [];
  const out = [], asks = new Set(), take = (a, b) => { const raw = src.slice(a, b), at = places(src, raw); out.push({ raw, start: a, nth: at.indexOf(a), of: at.length, text: cook(raw), cmp: asks.has(a) }); };
  const seen = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(seen);
    for (const x of n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator) ? [n.left, n.right] : n.type === 'SwitchCase' ? [n.test] : n.type === 'ObjectProperty' ? [n.key] : /^(Optional)?CallExpression$/.test(n.type) && ASKS.test(n.callee.property?.name) ? n.arguments : []) if (x?.type === 'StringLiteral') asks.add(x.start);
    if (n.type === 'StringLiteral') { if (/[가-힣]/.test(n.value)) take(n.start, n.end); } else if (n.type === 'TemplateElement') { if (/[가-힣]/.test(n.value.cooked)) take(n.start - 1, n.end + (n.tail ? 1 : 2)); } else if (n.type === 'JSXText') { if (/[가-힣]/.test(n.value)) take(n.start - 1, n.end + 1); }
    for (const k in n) if (!/^(loc|extra|.*Comments)$/.test(k)) seen(n[k]);
  };
  seen(parse(src, { sourceType: 'module', plugins: ['typescript', ...(file.endsWith('x') ? ['jsx'] : [])] }).program);
  return out.sort((a, b) => a.start - b.start);
}
/** { json: { 파일: 내용 }, code: { 파일: [[raw, nth, of], …] } } */
export function source() {
  const json = Object.fromEntries(jsonFiles().map((f) => [f, JSON.parse(text(f))])), code = {};
  for (const f of walk('src')) { const list = codeTexts(f); if (list.length) code[f] = list; }
  return { json, code };
}
export const pack = ({ json, code }) => ({ json, code: Object.fromEntries(Object.entries(code).map(([f, l]) => [f, l.map(({ raw, nth, of, cmp }) => [raw, nth, of, ...(cmp ? [1] : [])])])) });
export { text };
