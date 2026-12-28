// JSON 글에서 값 하나만 바꾼다. 다시 찍지 않으므로 파일의 순서 · 들여쓰기 · 다른 사람이 고친 곳이 한 글자도 바뀌지 않는다.

/** 글 → 값마다 자리를 적은 나무: { start, end, value } · 객체는 keys(Map), 배열은 items */
export function parse(raw) {
  let i = 0;
  const skip = () => { while (/\s/.test(raw[i] ?? '')) i++; };
  const string = () => { const m = /"(?:[^"\\]|\\.)*"/y; m.lastIndex = i; const t = m.exec(raw)[0]; i += t.length; return JSON.parse(t); };
  const node = () => {
    skip();
    const at = { start: i };
    if (raw[i] === '{') {
      at.keys = new Map(); i++; skip();
      while (raw[i] !== '}') { const k = string(); skip(); i++; at.keys.set(k, node()); skip(); if (raw[i] === ',') { i++; skip(); } }
      i++;
    } else if (raw[i] === '[') {
      at.items = []; i++; skip();
      while (raw[i] !== ']') { at.items.push(node()); skip(); if (raw[i] === ',') { i++; skip(); } }
      i++;
    } else if (raw[i] === '"') string();
    else { const m = /[^\s,\]}]+/y; m.lastIndex = i; i += m.exec(raw)[0].length; }
    at.end = i;
    return at;
  };
  JSON.parse(raw); // 깨진 파일이면 여기서 멈춘다
  return node();
}
/** members에서 이 id의 줄. 자리 번호가 아니라 id로 찾는다. 없거나 둘이면 null */
export function rowOf(raw, id, box = 'members') {
  const rows = parse(raw).keys?.get(box)?.items ?? [], value = (n) => JSON.parse(raw.slice(n.start, n.end));
  const hit = rows.filter((r) => r.keys?.has('id') && value(r.keys.get('id')) === id);
  return hit.length === 1 ? hit[0] : null;
}
/** 줄의 칸 하나를 바꾼 글. 목록은 원래 적힌 모양(한 줄 · 여러 줄)을 따른다 */
export function put(raw, row, field, value) {
  const at = row.keys.get(field);
  if (!at) throw new Error(`칸이 없음: ${field}`);
  const line = raw.lastIndexOf('\n', at.start) + 1, pad = /^[ \t]*/.exec(raw.slice(line))[0], head = raw.lastIndexOf('\n', row.start) + 1;
  const step = pad.slice(/^[ \t]*/.exec(raw.slice(head))[0].length) || ' ', wide = raw.slice(row.start, row.end).includes('\n') && (!at.items?.length || raw.slice(at.start, at.end).includes('\n'));
  const text = wide ? JSON.stringify(value, null, step).replaceAll('\n', '\n' + pad) : JSON.stringify(value);
  return raw.slice(0, at.start) + text + raw.slice(at.end);
}
/** 상자(배열)의 끝에 한 줄을 넣은 글. 앞줄들은 그대로 */
export function add(raw, box, value) {
  const list = parse(raw).keys.get(box), rows = list.items, line = raw.lastIndexOf('\n', list.start) + 1, base = /^[ \t]*/.exec(raw.slice(line))[0], step = base || ' ';
  const text = base + step + JSON.stringify(value, null, step).replaceAll('\n', '\n' + base + step);
  return rows.length ? raw.slice(0, rows.at(-1).end) + ',\n' + text + raw.slice(rows.at(-1).end) : `${raw.slice(0, list.start)}[\n${text}\n${base}]${raw.slice(list.end)}`;
}
/** 한 줄을 뺀 글. add로 넣은 것을 빼면 넣기 전 글과 같다 */
export function cut(raw, box, id) {
  const list = parse(raw).keys.get(box), i = list.items.findIndex((r) => JSON.parse(raw.slice(r.start, r.end)).id === id), at = list.items[i];
  if (list.items.length === 1) return raw.slice(0, list.start) + '[]' + raw.slice(list.end);
  return i ? raw.slice(0, list.items[i - 1].end) + raw.slice(at.end) : raw.slice(0, at.start) + raw.slice(list.items[1].start);
}
