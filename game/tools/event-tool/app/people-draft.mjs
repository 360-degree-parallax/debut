// 인물 명부에서 고친 것(초안). 이벤트 변경(state.mjs의 mine)과 섞지 않고 따로 보관한다: 반영하는 파일과 도구가 다르다.
// 초안 → 파일 만듦 → 다시 빌드한 원본에서 같은 값을 읽으면 「반영 확인」. 파일을 만든 것만으로는 반영됐다고 적지 않는다.
import { clone, isObj } from './dom.mjs';
import { DATA } from './data.mjs';
import { fieldOf, pairRule, same } from '../../character/fields.mjs';

const KEY = 'debut.tool.people', P = DATA.people, ROW = new Map(P.rows.map((r) => [r.id, r]));
const keyOf = (id, field) => `member|${id}|${field}`, split = (key) => { const [entity, id, field] = key.split('|'); return { entity, id, field }; };
const known = (key) => { const { entity, id, field } = split(key); return !!fieldOf(entity, field) && ROW.has(id) && field in ROW.get(id).values; };
const source = (id, field) => ROW.get(id).values[field];
/** 저장된 것 가운데 지금 툴이 아는 칸만. 모르는 칸은 읽지 않는다 */
function stored() {
  let x; try { x = JSON.parse(localStorage.getItem(KEY)); } catch { /* 처음 */ }
  const pick = (o, need) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k, v]) => known(k) && isObj(v) && need.every((n) => n in v)));
  return { items: pick(x?.items, ['before', 'after']), done: pick(x?.done, ['before', 'after']) };
}
let S = stored(), full = false;
const past = [];
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); full = false; } catch { full = true; } return !full; }
/** 새로 빌드한 원본과 견준다. 내 값과 같아졌으면 반영 확인으로 옮기고 초안에서 뺀다 */
function settle() {
  let moved = false;
  for (const [key, c] of Object.entries(S.items)) { const { id, field } = split(key); if (same(source(id, field), c.after)) { if (c.made) S.done[key] = { before: c.before, after: c.after }; delete S.items[key]; moved = true; } }
  for (const [key, c] of Object.entries(S.done)) { const { id, field } = split(key); if (!same(source(id, field), c.after)) { delete S.done[key]; moved = true; } }
  if (moved) save();
}
settle();
function change(fn) { past.push(clone(S)); if (past.length > 100) past.shift(); fn(); return save(); }

const item = (id, field) => S.items[keyOf(id, field)];
/** 화면에 보일 값: 내 초안, 없으면 원본 */
const valueOf = (id, field) => (item(id, field) ? item(id, field).after : source(id, field));
/** 고친 뒤의 한 사람 · 모두 */
const rowNow = (id) => ({ id, ...Object.fromEntries(Object.keys(ROW.get(id).values).map((k) => [k, valueOf(id, k)])) });
/** 이 값을 넣어도 되는가. 문제 한 줄 또는 null */
function check(id, field, value) {
  const bad = fieldOf('member', field).rule(value, { giftTags: P.words }); if (bad) return bad;
  const lock = ROW.get(id).locks[field]; if (lock && !same(value, source(id, field)) && !('only' in lock && same(value, lock.only))) return lock.text;
  const row = { ...rowNow(id), [field]: value }, rows = P.rows.map((r) => (r.id === id ? row : rowNow(r.id)));
  return pairRule('member', row, rows).find((p) => p.fields.includes(field))?.text ?? null;
}
/** 넣는다. 못 넣으면 까닭을 돌려주고 초안은 그대로 */
function put(id, field, value) {
  const why = check(id, field, value); if (why) return why;
  if (same(value, valueOf(id, field))) return null;
  change(() => { const key = keyOf(id, field), before = S.items[key]?.before ?? clone(source(id, field)); if (same(value, source(id, field))) delete S.items[key]; else S.items[key] = { before, after: clone(value) }; });
  return null;
}
const drop = (keys) => change(() => { for (const k of keys) delete S.items[k]; });
/** 충돌을 내 값으로 푼다: 지금 원본을 새 「고치기 전」으로 삼는다 */
const rebase = (key) => change(() => { const { id, field } = split(key); S.items[key] = { before: clone(source(id, field)), after: S.items[key].after }; });
/** 반영된 것을 되돌리는 새 초안 */
const undoDone = (key) => { const { id, field } = split(key), c = S.done[key], why = check(id, field, c.before); if (why) return why; change(() => { S.items[key] = { before: clone(source(id, field)), after: c.before }; delete S.done[key]; }); return null; };
const forget = (key) => change(() => { delete S.done[key]; });
const undo = () => { if (past.length) { S = past.pop(); save(); } };
const list = () => Object.entries(S.items).map(([key, c]) => { const at = split(key), now = source(at.id, at.field); return { key, ...at, ...c, now, clash: !same(now, c.before) }; });
const finished = () => Object.entries(S.done).map(([key, c]) => ({ key, ...split(key), ...c }));
/** 반영기가 받는 묶음(character-edits/v1) */
const bundle = () => ({ format: 'character-edits/v1', base: P.rev, changes: list().map(({ entity, id, field, before, after }) => ({ entity, id, field, before, after })) });
const made = (how) => { for (const c of Object.values(S.items)) c.made = how; save(); };
/** 다른 탭에서 고치면 따라간다 */
const follow = (fn) => addEventListener('storage', (ev) => { if (ev.key === KEY && ev.newValue !== JSON.stringify(S)) { past.length = 0; S = stored(); settle(); fn(); } });

export { P, ROW, bundle, drop, finished, follow, forget, item, keyOf, list, made, past, put, rebase, source, undo, undoDone, valueOf };
export const isFull = () => full;
