// 이벤트 번호 장부(codes.json): 이벤트 id → 번호. 만들어진 차례대로 하나씩 붙고, 제목이나 글을 고쳐도 바뀌지 않는다. 지운 이벤트의 번호는 다시 쓰지 않는다.
//   이벤트 맵에서 만든 이벤트는 event-apply.mjs가 넣을 때, 게임 자료에 새로 생긴 이벤트는 `node tools/event-tool/build.mjs --codes`가 번호를 붙인다.
export const CODES = 'tools/event-tool/codes.json';
export const codeText = (n) => (n ? 'E' + String(n).padStart(4, '0') : '');
/** 장부에 없는 id에 다음 번호를 붙인 글. 이미 있는 줄은 그대로 둔다 */
export function numbered(raw, ids) {
  const book = JSON.parse(raw);
  let last = Math.max(0, ...Object.values(book)), added = false;
  for (const id of ids) if (!Object.hasOwn(book, id)) { book[id] = ++last; added = true; }
  return added ? `{\n${Object.entries(book).map(([id, n]) => ` ${JSON.stringify(id)}: ${n}`).join(',\n')}\n}\n` : raw;
}
/** 장부가 어긋난 것: 번호 없는 이벤트, 겹치거나 이상한 번호 */
export function codeProblems(book, ids) {
  const seen = new Map(), out = [];
  for (const [id, n] of Object.entries(book)) {
    if (!Number.isInteger(n) || n < 1) out.push(`${id}　이벤트 번호가 이상함: ${n}`);
    else if (seen.has(n)) out.push(`${id}　이벤트 번호 ${codeText(n)}가 ${seen.get(n)}와 겹침`);
    seen.set(n, id);
  }
  for (const id of ids) if (!Object.hasOwn(book, id)) out.push(`${id}　이벤트 번호가 없음. node tools/event-tool/build.mjs --codes 로 붙이기`);
  return out;
}
