// 이벤트 글의 퀄리티(S~D). 기준은 00-bible/03-scenario.md#review, 사람이 읽고 매긴다. 스탯 등급(grades.mjs)과는 다른 것.
// quality.json: { 이벤트: [등급, [까닭], 적어 둔 말, 읽은 때의 글 식별값] }. 글이 달라지면 식별값이 어긋나 툴이 「다시 볼 것」으로 보인다.
// 게임 자료가 아니라 관리 기록이라 game/data에 두지 않는다. 고칠 때는 build.mjs --grade 파일
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { GRADES, KINDS } from './app/quality-names.mjs';
import { linesOf } from './lines-of.mjs';

const FILE = join(import.meta.dirname, 'quality.json');
const hash = (t) => { let n = 5381; for (let i = 0; i < t.length; i++) n = ((n * 33) ^ t.charCodeAt(i)) >>> 0; return n.toString(36); };
/** 띄어쓰기만 바뀐 것은 같은 글로 본다 */
export const sumOf = (e) => hash(linesOf(e).join('\n').replace(/\s+/g, ''));
export const graded = () => JSON.parse(readFileSync(FILE, 'utf8'));
export function qualityProblems(book, has) {
  const out = [];
  for (const [id, [g, kinds, note]] of Object.entries(book)) {
    if (!has(id)) out.push(`${id}　퀄리티 기록만 있고 이벤트가 없음`);
    if (!(g in GRADES)) out.push(`${id}　모르는 퀄리티 등급: ${g}`);
    for (const k of kinds) if (!(k in KINDS)) out.push(`${id}　모르는 퀄리티 까닭: ${k}`);
    if (typeof note !== 'string') out.push(`${id}　퀄리티 메모가 글이 아님`);
  }
  return out;
}
/** 툴에 싣는 꼴: 글이 달라진 것은 끝에 1 */
export const shown = (book, sums) => Object.fromEntries(Object.entries(book).map(([id, [g, kinds, note, sum]]) => [id, sum === sums.get(id) ? [g, kinds, note] : [g, kinds, note, 1]]));
/** 매긴 것 { 이벤트: [등급, [까닭], 메모] }을 지금 글의 식별값과 함께 적는다. null이면 지운다 */
export function grade(list, sums) {
  const book = graded();
  for (const [id, x] of Object.entries(list)) { if (!sums.has(id)) throw new Error('없는 이벤트: ' + id); if (x) book[id] = [x[0], x[1] ?? [], x[2] ?? '', sums.get(id)]; else delete book[id]; }
  const bad = qualityProblems(book, (id) => sums.has(id)); if (bad.length) throw new Error(bad.join('\n'));
  const rows = Object.keys(book).sort().map((id) => `${JSON.stringify(id)}:${JSON.stringify(book[id])}`);
  writeFileSync(FILE, `{\n${rows.join(',\n')}\n}\n`);
  return rows.length;
}
