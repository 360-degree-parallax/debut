// 맵 · 가지 · 가지 안의 자리.
import { toast, uniq } from './dom.mjs';
import { DATA, RANK, SPOTS, VIEWS, WEEK, sceneOf } from './data.mjs';
import { DB, edit, editAll, mine, own, undo } from './state.mjs';
import { EV, timed } from './model.mjs';
import { LAST_DAY, check, move, offHours, rangeWhy, chName } from './time.mjs';
import { followersOf, placeFor } from './entries.mjs';
import { NO_PARENT } from './place.mjs';

// ── 맵과 자리
const ORDER = ['본편', 'LINK', '관계', '돌발', 'PULSE', '활동', '데뷔 뒤', '업무', '결산'];
const OLDMAPS = uniq([...ORDER, ...VIEWS.map((v) => v.area)]).filter((a) => VIEWS.some((v) => v.area === a && !v.old));
const maps = () => [...OLDMAPS.map((name) => ({ id: name, name })), ...Object.entries(DB.maps).map(([id, m]) => ({ id, ...m, own: true }))];
const mapName = (id) => chName(DB.maps[id]?.name ?? id);
const placed = (v) => !!v.area;
const inMap = (id) => [...EV.values()].filter((v) => v.area === id && !v.old);
const firstAt = new Map(); 
VIEWS.forEach((v, i) => { for (const k of [v.area + '|' + v.lane, v.area + '|' + v.lane + '|' + (v.sub ?? '')]) if (!firstAt.has(k)) firstAt.set(k, i); });
const byFirst = (key) => (a, b) => (firstAt.get(key(a)) ?? 1e6) - (firstAt.get(key(b)) ?? 1e6);
/** 자료에 없던 주 가지(옮기거나 새로 놓아 생긴 것)는 주 차례로 뒤에 */
const weekNo = (l) => +(/^(\d+)주$/.exec(l)?.[1] ?? 0);
const laneNames = (id) => uniq([...(DB.maps[id]?.lanes ?? []), ...inMap(id).map((v) => v.lane)].filter(Boolean)).sort(DB.maps[id] ? () => 0 : (a, b) => byFirst((l) => id + '|' + l)(a, b) || weekNo(a) - weekNo(b));
const weekday = (s) => (s === '주말' ? 5 : WEEK.indexOf(s));
const isWeekday = (s) => !!s && (s === '주말' || (s.length === 1 && WEEK.includes(s)));
function subNames(id, lane) {
  const l = uniq(inMap(id).filter((v) => v.lane === lane && timed(v)).map((v) => v.sub ?? ''));
  return l.sort((a, b) => (isWeekday(a) && isWeekday(b) ? weekday(a) - weekday(b) : byFirst((s) => `${id}|${lane}|${s}`)(a, b)));
}
/** 본편에서 그날의 가지 */
function seatOf(day) {
  const w = Math.floor(day / 7) + 1, d = WEEK[day % 7];
  if (w > 8 && w <= 12) return { area: '본편', lane: '9~12주', sub: w + '주' };
  return { area: '본편', lane: w + '주', sub: day % 7 > 4 && firstAt.has(`본편|${w}주|주말`) ? '주말' : d };
}
/** 가지가 뜻하는 날. 없으면 undefined = 조건이 맞는 첫날 */
function dayOf({ area, lane, sub }) {
  const w = area === '본편' && /^(\d+)주$/.exec(lane)?.[1];
  if (w && isWeekday(sub)) return (w - 1) * 7 + weekday(sub);
  const s = area === '본편' && lane === '9~12주' && /^(\d+)주$/.exec(sub ?? '')?.[1];
  return s ? (s - 1) * 7 : undefined;
}
const places = new WeakMap(); // DB.days는 index()마다 새 객체
function fileOrder(id) {
  let at = places.get(DB.days);
  if (!at) places.set(DB.days, (at = new Map(Object.keys(DB.days).map((k, i) => [k, i * 10]))));
  return DB.days[id]?.order ?? at.get(id) ?? -10;
}
/** 게임이 조건을 보고 뽑는 있던 이벤트. 자리 표 대신 marks의 at(부터 · 까지)만 옮긴다 */
const MOVABLE = new Set(DATA.move);
const atOf = (v) => (MOVABLE.has(v.id) ? DB.marks[v.id + '#main']?.at ?? null : undefined);
const rowOf = (v) => DB.days[sceneOf(v.id) || v.id] ?? (MOVABLE.has(v.id) ? { ...atOf(v) } : undefined);
/** 한 가지 안의 차례. 있던 것은 자료의 차례대로, 옮기거나 새로 놓은 것은 시간대와 order로 끼운다 */
function itemsOf(area, lane, sub) {
  const all = inMap(area).filter((v) => v.lane === lane && timed(v) && (sub === undefined || (v.sub ?? '') === sub));
  const out = all.filter((v) => !v.own && !v.moved).sort((a, b) => a.order - b.order);
  const key = (v) => { const r = rowOf(v); return r && r.day !== undefined ? [r.day, RANK[r.spot], fileOrder(sceneOf(v.id) || v.id)] : null; };
  const less = (a, b) => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
  const late = all.filter((v) => v.own || v.moved).sort((a, b) => { const x = key(a), y = key(b); return x && y ? (less(x, y) ? -1 : 1) : a.order - b.order; });
  for (const v of late) {
    const k = area === '본편' ? key(v) : null;
    let i = out.findIndex((o) => { const ok = key(o); return k ? ok && less(k, ok) : (rowOf(o)?.day === undefined || !o.own) && o.order > v.order; });
    if (i < 0) i = out.length;
    out.splice(i, 0, v);
  }
  return out;
}
const lockText = (v) => {
  const sc = sceneOf(v.id);
  return v.own || MOVABLE.has(v.id) ? '' : !sc || !DB.days[sc] ? '게임이 정한 때에 나와서 자리를 못 옮겨요.' : DATA.lock?.[sc] ?? '';
};
const weekend = (d) => d !== undefined && d % 7 > 4;
/**
 * 날 · 시간대 · 분을 바꾼 새 행. 옮기는 길은 모두 여기를 거쳐 time.mjs의 check · move를 쓴다. to는 move와 같다.
 * 기간 길이와 분은 지키고, 날이나 시간대가 바뀌면 그날의 맨 뒤로, 본편 맵이면 가지도 따라간다. 안 되면 { why }
 */
function movedRow(v, to) {
  const key = sceneOf(v.id) || v.id, was = DB.days[key], lock = whyStuck(v);
  if (MOVABLE.has(v.id)) return lock ? { why: lock } : movedAt(v, to);
  const why = lock || check(was, to, placeFor(v));
  if (why) return { why };
  const row = move(was, to);
  if (row.day !== was?.day || row.spot !== was?.spot) row.order = orderIn(key, row.day, row.spot);
  if (v.own && row.map === '본편' && row.day !== undefined && row.day !== was?.day) { const s = seatOf(row.day); Object.assign(row, { lane: s.lane, sub: s.sub }); }
  return { key, row };
}
/** 날만 옮긴다. 시간대 · 분은 게임이 정한다. day null = 원래대로, until null = 기한 없음. 기간 길이는 지킨다 */
function movedAt(v, to) {
  const was = atOf(v);
  if (to.day === null) return { key: v.id, at: null };
  const day = to.day ?? was?.day;
  if (day === undefined || (to.day === undefined && to.until === undefined)) return { why: '이 이벤트는 날만 바꿀 수 있어요.' };
  const until = to.until === undefined ? was?.until && was.until + day - was.day : to.until ?? undefined;
  const bad = (d) => !Number.isInteger(d) || d < 0 || d > LAST_DAY;
  if (bad(day) || (until !== undefined && (bad(until) || until < day))) return { why: '1주 월요일부터 108주 일요일까지만 놓을 수 있어요.' };
  const outside = rangeWhy(DATA.range[v.id], day, until);
  if (outside) return { why: outside };
  return { key: v.id, at: { day, ...(until === undefined ? {} : { until }) } };
}
const put = ({ key, row, at }) => {
  if (at === undefined) return putRow(key, row);
  const m = own('marks', key + '#main');
  if (at) m.at = at; else delete m.at;
};
/** 옮기기 전에 알릴 것(날로 말할 수 없는 조건, move의 NOTES). 여러 개면 같은 글은 한 번 */
const noted = (ids) => DATA.notes.filter(([to]) => ids.some((id) => to.includes(id)));
const notesOf = (ids) => uniq(noted(ids).flatMap(([, text]) => text));
/** 원래 오던 다른 이벤트가 밀리거나 빠지는 것(ASK)은 옮기기 전에 묻는다 */
const asks = (ids) => noted(ids).some(([, , ask]) => ask);
/** 옮긴 뒤 알림. 앞말에 알릴 것을 붙인다. 둘 다 없으면 안 띄운다 */
const movedToast = (ids, head) => {
  const text = [head, ...notesOf(ids)].filter(Boolean).join(' ');
  if (text) toast(text, '되돌리기', undo);
};
/** 따로 못 옮기는 까닭. 고정형 · 종속형은 유형의 말로, 그 밖에는 게임이 막는 까닭 */
function whyStuck(v) {
  const p = placeFor(v);
  if (p.type === 'free') return p.why || lockText(v); // 아직 못 옮기는 독립형은 「아직 옮길 수 없어요」가 먼저
  return p.type === 'chain' && !p.from ? NO_PARENT : p.tip;
}
const followed = (ids) => new Set(ids.flatMap(followersOf).filter((x) => !ids.includes(x))).size;
/** 시간대만 바꿔 분과 어긋났으면 알린다 */
const warnHours = (row) => { const off = offHours(row); if (off) toast(off + ' 시각도 고쳐 주세요.'); };
/** 하나 옮기기. 안 되면 까닭을 알리고 false */
function moveEvent(idOrView, to) {
  const v = typeof idOrView === 'string' ? EV.get(idOrView) : idOrView;
  const out = movedRow(v, to);
  if (out.why) { toast(out.why); return false; }
  const n = followed([v.id]);
  if (!editAll(() => put(out))) return false;
  movedToast([v.id], n ? `함께 이동 ${n}개` : out.at ? `${out.at.until === undefined ? '이 날부터' : '이 기간에'} 조건이 맞으면 나올 수 있어요.` : '');
  if (out.row) warnHours(out.row);
  return true;
}
/**
 * 여러 개를 한 번에 옮긴다(되돌리기 한 번). to = move의 { day?, spot?, minute?, until? } 또는 (v, 지금 행) => 그것 | 못 옮기는 까닭 글.
 * 돌려주는 것 { done: [id], skipped: [{ id, why }], followed: 따라 움직인 종속형 수 }. 알림은 부른 쪽이 띄운다
 */
function moveEvents(ids, to) {
  const list = [...ids].map((id) => EV.get(id)).filter(Boolean), toFor = typeof to === 'function' ? to : () => to, done = [], skipped = [];
  const at = (v) => { const r = rowOf(v); return [r?.day ?? 1e6, RANK[r?.spot] ?? 9, r?.order ?? 0]; };
  const sorted = [...list].sort((a, b) => { const x = at(a), y = at(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
  const ok = editAll(() => {
    for (const v of sorted) {
      const next = whyStuck(v) || toFor(v, rowOf(v)), out = typeof next === 'string' ? { why: next } : movedRow(v, next);
      if (out.why) { skipped.push({ id: v.id, why: out.why }); continue; }
      put(out); done.push(v.id);
      if (out.row) DB.days[out.key] = mine.days[out.key]; // 다음 것의 차례를 셈할 때 보이게. 끝나면 다시 만든다
    }
  });
  return ok ? { done, skipped, followed: followed(done) } : { done: [], skipped: done.map((id) => ({ id, why: '저장하지 못했어요.' })).concat(skipped), followed: 0 };
}
/** 끄는 동안의 미리보기: 옮길 수 없으면 까닭, 되면 '' */
const whyNot = (id, to) => { const v = EV.get(id); return v ? movedRow(v, to).why ?? '' : '없는 이벤트예요.'; };
/** 이벤트를 그 가지에 놓는다. before = 이 이벤트 앞에(없으면 맨 뒤). 본편 시간표의 날에 놓으면 그날이 된다(조건 → 메인, 기간은 길이를 지킨다). keep = 나오는 때는 두고 자리만 */
function seat(id, at, before, keep) {
  const v = EV.get(id), key = sceneOf(id) || id, day = keep ? undefined : dayOf(at), was = DB.days[key];
  if (!keep && placeFor(v).type !== 'free') { toast(whyStuck(v)); return false; }
  if (sceneOf(id) && day === undefined) { toast('STORY 장면은 주와 요일이 있는 가지에만 놓을 수 있어요.'); return false; }
  const list = itemsOf(at.area, at.lane, at.sub ?? '').filter((x) => x.id !== id), i = before ? list.findIndex((x) => x.id === before) : list.length;
  const [a, b] = [list[i - 1], list[i]];
  let row;
  if (day === undefined) row = { ...was, spot: was?.spot ?? 'night', order: between(a?.order, b?.order) }; // 날을 정해 둔 것은 맵을 옮겨도 그날에 나온다
  else {
    let spot = pickSpot(was?.spot ?? 'night', a && rowOf(a)?.spot, b && rowOf(b)?.spot);
    if (weekend(day) && ['start', 'noon', 'end'].includes(spot)) spot = was?.spot === 'morning' ? 'morning' : 'night';
    const why = check(was, { day, spot }, keep ? undefined : placeFor(v));
    if (why) { toast(why); return false; }
    row = { ...move(was, { day, spot }), order: orderIn(key, day, spot, a, b) };
  }
  if (v.own) Object.assign(row, { map: at.area, lane: at.lane, sub: at.sub || undefined });
  const n = followed([id]);
  if (!editAll(() => putRow(key, row))) return false;
  movedToast([id], n ? `함께 이동 ${n}개` : '');
  warnHours(row);
  return true;
}
const putRow = (key, row) => { mine.days[key] = JSON.parse(JSON.stringify(row)); }; // 빈 칸은 빠진다
const between = (a, b) => (a === undefined ? (b === undefined ? 10 : b - 1) : b === undefined ? a + 10 : (a + b) / 2);
/** 앞뒤 이벤트 사이에 들어갈 시간대. 지금 시간대가 그 사이면 그대로 */
function pickSpot(now, a, b) {
  const lo = RANK[a] ?? 0, hi = RANK[b] ?? 4;
  if (RANK[now] >= Math.min(lo, 4) && RANK[now] <= hi) return now;
  return [a, b].find((s) => SPOTS[s]) ?? 'night';
}
/** 같은 날 같은 시간대 안의 order */
function orderIn(key, day, spot, a, b) {
  const same = Object.keys(DB.days).filter((k) => k !== key && DB.days[k].day === day && DB.days[k].spot === spot).map((k) => [k, fileOrder(k)]).sort((x, y) => x[1] - y[1]);
  if (!same.length) return 10;
  const of = (v) => same.findIndex(([k]) => v && k === (sceneOf(v.id) || v.id)), ib = of(b), ia = of(a), i = ib >= 0 ? ib : ia >= 0 ? ia + 1 : b && RANK[rowOf(b)?.spot] >= RANK[spot] && !a ? 0 : same.length;
  return between(same[i - 1]?.[1], same[i]?.[1]);
}

export { OLDMAPS, atOf, between, dayOf, inMap, isWeekday, itemsOf, laneNames, lockText, mapName, maps, moveEvent, moveEvents, movedToast, asks, notesOf, orderIn, placed, putRow, rowOf, seat, seatOf, subNames, whyNot, whyStuck };
