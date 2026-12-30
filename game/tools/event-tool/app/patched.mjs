// 게임 자료의 값을 툴에서 고친 것(event-db.json patch)을 읽는다. 어떤 값을 고칠 수 있는지도 여기서 정한다. 고치는 길은 edit.mjs
import { BASE, DATA } from './data.mjs';
import { DB } from './state.mjs';

const AXIS = { c: 'chemi', r: 'rapport', g: 'guard' };
/** 자리 하나를 함께 쓰는 이벤트 수 */
let uses;
const sharedBy = (id) => {
  if (!uses) { uses = new Map(); for (const [k, list] of Object.entries(DATA.src ?? {})) for (const s of list) if (s) (uses.get(s.id) ?? uses.set(s.id, new Set()).get(s.id)).add(k.split('|')[0]); }
  return uses.get(id)?.size ?? 1;
};
/** 관계 점수 셋의 지금 값(덮어쓰기 표 · 답 데이터의 rel) */
export function relNow(s) {
  const at = (id) => DB.patch[id] ?? BASE.patch[id];
  if (s.id.startsWith('talk-rewards.json#')) return { ...(DB.patch[s.id]?.v ?? at(s.id)?.was ?? s.was) };
  const base = s.id.slice(0, s.id.lastIndexOf('|'));
  return Object.fromEntries(Object.entries(s.rel).map(([k, n]) => [k, DB.patch[`${base}|${k}`]?.v ?? at(`${base}|${k}`)?.was ?? n]));
}
/** 자료의 값 하나. key를 setValue에 돌려주면 고친다 */
function field(seat, j, x, s) {
  // 저장해 둔 것(BASE)을 걷은 것은 다시 만들기 전까지 원래 값으로 보인다
  const row = DB.patch[s.id], kept = row ?? BASE.patch[s.id], table = s.id.startsWith('talk-rewards.json#');
  const pick = (v) => (table ? v?.[s.axis] : v);
  const value = row ? pick(row.v) : kept ? pick(kept.was) : x.n, orig = kept ? pick(kept.was) : x.n;
  const max = (s.rel !== undefined || s.axis !== undefined) && s.axis !== 'g' ? s.max : 20;
  return { key: `${seat}|${j}`, who: x.who, stat: x.stat ?? AXIS[s.axis], value, orig, min: -20, max, shared: sharedBy(s.id) };
}
/** 게임 변화까지 시험한 자리만 켠다. chat.json · activity.json은 시험 전이라 보기만 */
export const ON = /^(incidents|talk-rewards)\.json#/;
/** DATA.src의 칸과 DATA.vals의 칸은 같은 차례(수치 칸이 아닌 것은 build에서 같이 빠진다) */
export const fieldsOf = (seat, text) => (DATA.src?.[seat] ?? []).flatMap((s, j) => (s && ON.test(s.id) && DATA.vals[text]?.[j] ? [field(seat, j, DATA.vals[text][j], s)] : []));

const signed = (n) => (n < 0 ? '−' : '+') + Math.abs(n);
/**
 * 답의 수치 글을 지금 값으로. 고친 것이 없으면 글 그대로. 새 글에 딸린 칸은 DATA.vals에 넣어 목록 · 지표 · 멤버의 셈이 모두 같은 값을 읽는다.
 * 글의 부호 붙은 숫자와 칸은 같은 차례다(tests/event-patch-view.test.ts)
 */
export function fxNow(seat, text) {
  const was = DATA.vals[text], fields = fieldsOf(seat, text), now = was?.map((x) => x.n);
  for (const f of fields) now[+f.key.slice(f.key.lastIndexOf('|') + 1)] = f.value;
  if (!fields.length || now.every((n, j) => n === was[j].n)) return text;
  let j = 0;
  const next = text.replace(/[+−]\d+(\.\d+)?/g, () => signed(now[j++]));
  DATA.vals[next] ??= was.map((x, k) => ({ ...x, n: now[k] }));
  return next;
}
let seats;
/** 고친 값이 있을 수 있는 이벤트 */
export function patchedEvents() {
  const on = new Set([...Object.keys(DB.patch), ...Object.keys(BASE.patch)]);
  if (!on.size) return new Set();
  if (!seats) { seats = new Map(); for (const [k, list] of Object.entries(DATA.src ?? {})) for (const s of list) if (s) (seats.get(s.id) ?? seats.set(s.id, new Set()).get(s.id)).add(k.split('|')[0]); }
  // 관계 점수 셋은 한 줄에 함께 적혀 있어 값의 주소가 같다
  return new Set([...on].flatMap((id) => [...(seats.get(id) ?? [])]));
}
/** 고친 자리 하나를 쓰는 답들 [{ id, beat, ans, i }] */
export const usersOf = (seat) => Object.entries(DATA.src ?? {}).flatMap(([k, list]) => { if (!list.some((s) => s?.id === seat)) return []; const [id, ...parts] = k.split('|'), i = Number(parts.pop()), ans = parts.pop(); return [{ id, beat: parts.join('|'), ans, i }]; });
