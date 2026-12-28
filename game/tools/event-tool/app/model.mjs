import { limitKey } from '../grades.mjs';
import { describeLimits } from '../original.mjs';
// 셈: 바탕 + 내 변경 = EV. index()가 다시 셈한다. 본편 줄 고치기도 여기.
import { h, uniq } from './dom.mjs';
import { shown, touchedBySource } from './source.mjs';
import { DATA, MEMBERS, SPOTS, VIEWS, WEEK, deep, optsOf, sceneOf, textAt } from './data.mjs';
import { DB, drafts, edit, liveDB, mine, own } from './state.mjs';
import { STAT, atoms, inFor, kindOf, link, readable, rows, setText, startOf, statIndex, statText, statsIn, textOf, tokenStats } from './text.mjs';
import { laneNames, seatOf } from './seat.mjs';
import { fxNow, patchedEvents } from './patched.mjs';

// ── 갈래. 자리 표의 행에서 읽고, 표에 없는 있던 이벤트는 날 범위와 조건으로 가른다
const BRANCH = { main: '메인', period: '기간', cond: '조건' };
function branchOf(v) {
  const at = !v.own && DB.marks[v.id + '#main']?.at; // 날만 옮긴 있던 이벤트
  if (at) return at.until > at.day ? 'period' : 'cond';
  const r = DB.days[v.own ? v.id : sceneOf(v.id)];
  if (r) return r.day === undefined ? 'cond' : r.until > r.day ? 'period' : 'main';
  if (v.own || v.old) return null; // 안 놓은 것 · 이어지기만 하는 것 · 옛 저장
  const [a, b] = v.day ?? [];
  return b > a ? 'period' : a !== undefined && a === b && !v.cond ? 'main' : 'cond';
}
const branchTag = (v) => { const b = branchOf(v); return b && h('span.tag.br-' + b, {}, BRANCH[b]); };
/** 본편 시간표에 들어가는 것. 새 기간 · 조건 이벤트는 흐린 가지로만 보인다 */
const timed = (v) => v.area !== '본편' || !v.own || branchOf(v) === 'main';
const ANYTIME = '조건이 맞는 날';
const weekSpan = (lane) => { const w = /^(\d+)주$/.exec(lane)?.[1]; return w ? [(w - 1) * 7, w * 7 - 1] : lane === '9~12주' ? [56, 83] : null; };
/** 본편 맵의 흐린 가지가 걸리는 주. 기한 없는 것은 한 곳에 모은다 */
function faintLanes(v) {
  const r = DB.days[v.id], l = branchOf(v) === 'period' ? laneNames('본편').filter((x) => { const s = weekSpan(x); return s && r.day <= s[1] && r.until >= s[0]; }) : [];
  return l.length ? l : [ANYTIME];
}
const faints = () => [...EV.values()].filter((v) => v.own && ['period', 'cond'].includes(branchOf(v))).sort((a, b) => (DB.days[a.id].day ?? 1e6) - (DB.days[b.id].day ?? 1e6));
// ── 셈: 바탕 + 내 변경
const EV = new Map(), byAns = new Map(), bySeen = new Map(), statUse = new Map(), oldUse = new Map();
const put = (m, k, v) => { const l = m.get(k); if (!l) m.set(k, [v]); else if (!l.includes(v)) l.push(v); };
/** 게임이 적는 대목. 본편과 돌발은 쪽이 나뉘어 있어도 하나다 */
const beatOf = (id, beat) => (/^(TUT|INC)\//.test(id) ? 'main' : beat);
const markKey = (id, beat = 'main') => `${id}#${beatOf(id, beat)}`;
const gatePage = (v) => v.pages.find((p) => p.id === 'main') ?? v.pages[0];
/** 「이 답을 고름」 조건. 같은 답이 여러 대목에 있을 때만 대목을 적는다. CONTACT는 넘기기 단추도 답으로 적혀 늘 적는다 */
const picked = (v, o) => ({ ev: v.id, ...(v.id.startsWith('CONTACT/') || uniq(optsOf(v).filter((x) => x.id === o.id).map((x) => beatOf(v.id, x.beat))).length > 1 ? { beat: o.beat } : {}), ans: o.id });
/** 게임이 따로 적지 않는 것(check-db.mjs의 DEAF). 지표를 더하거나 조건으로 고를 수 없다 */
const DEAF = (DATA.deaf ?? []).map((r) => new RegExp(r));
const deafEnd = (id) => DEAF.some((r) => r.test(id + '#main'));
const deafAns = (id, beat, ans) => DEAF.some((r) => r.test(`${id}#${beatOf(id, beat)}=${ans}`));
const answersOf = (v) => optsOf(v).filter((o) => o.id !== 'line' && !deafAns(v.id, o.beat, o.id));
/** 고친 줄 · 더한 지표 · 옮긴 날을 입힌 이벤트. 바뀐 것이 없으면 바탕 그대로 */
function dress(v, touched, patched) {
  const sc = sceneOf(v.id), lines = sc && DB.lines[sc], moved = sc && mine.days[sc];
  const marks = v.pages.map((p) => DB.marks[markKey(v.id, p.id)]), gate = DB.marks[markKey(v.id)];
  if (!lines && !moved && !touched.has(v.id) && !patched.has(v.id) && !gate && !marks.some(Boolean)) return v;
  const swap = (at, text) => (typeof at === 'number' ? mine.texts[DATA.files[at]]?.find(([a]) => a === text)?.[1] : undefined);
  const say = (c) => {
    const s = shown(c, c.text);
    if (typeof c.at === 'string') return sceneRows(c, lines).map((x) => (s !== undefined && x.i === undefined && x.was === undefined && !x.gone ? { ...x, text: s, base: c.text } : x));
    const t = s ?? swap(c.at, c.text); return [t === undefined ? c : { ...c, text: t, was: c.text }];
  };
  const opt = (o, m, beat) => {
    const st = typeof o.at === 'string' ? lineState(lines, o).first : undefined, label = st ? st.slice(2).replace(/\s*(\{[^{}]*\}\s*)+$/, '') : shown(o, o.label) ?? swap(o.at, o.label);
    return { ...o, ...(label === undefined ? {} : { label, was: o.label }), ...(patched.has(v.id) && o.fx ? { fx: o.fx.map((f, i) => (typeof f === 'string' ? fxNow(`${v.id}|${beat}|${o.id}|${i}`, f) : f)) } : {}), more: m?.fx?.[o.id], list: o.list.flatMap(say) };
  };
  const pages = v.pages.map((p, i) => ({ ...p, end: p === gatePage(v) ? gate?.fx?.[''] : undefined, list: p.list.flatMap((c) => (c.c === 'say' ? say(c) : [{ ...c, opts: c.opts.map((o) => opt(o, marks[i], p.id)) }])) }));
  const at = gate?.at;
  const limits = DB.marks[limitKey(v.id)]?.limits;
  const condition = limits ? { originalCond:v.cond, cond:describeLimits(v.cond,limits,DATA.stats) } : {};
  return { ...v, ...condition, pages, add: gate?.if, ...(at ? { when: `${spanText(at)}${at.until === undefined ? '부터' : ''} 조건이 맞으면` } : {}), ...(moved ? { ...seatOf(moved.day), when: whenText(moved), day: [moved.day, moved.until ?? moved.day], moved: true } : {}) };
}
/** 관계 이벤트가 열리는 때 */
const bondText = (b) => `매니저와 ${b.stage}단계${b.stage ? '가 되면' : '부터'}`;
function ownView(id) {
  const e = DB.events[id], r = DB.days[id], kind = e.kind === 'LINK' && e.room === 'group' ? '단톡' : e.kind ?? '장면';
  const seat = r && (r.map ? { area: r.map, lane: r.lane, sub: r.sub } : seatOf(r.day));
  return { id, own: true, title: e.title || '제목 없는 이벤트', kind, for: e.for, room: e.room, who: e.for ? uniq([...e.for, ...(e.who ?? []).filter((x) => x !== 'me')]) : e.who ?? [], cond: e.cond, order: r?.order ?? 0, ...seat, when: e.bond && r?.day === undefined ? bondText(e.bond) : r ? whenText(r) : fed.has(id) ? '바로 이어서 나와요' : '아직 안 놓음', pages: [{ id: 'main', kind, first: true, list: e.cmds ?? [] }] };
}
let fed = new Set(); // 다른 이벤트에서 바로 넘어오는 이벤트
const weekOf = (d) => Math.floor(d / 7) + 1, dayText = (d) => `${weekOf(d)}주 ${WEEK[d % 7]}`;
const spanText = (r) => dayText(r.day) + (r.until > r.day ? '~' + (weekOf(r.until) === weekOf(r.day) ? WEEK[r.until % 7] : dayText(r.until)) : '');
const whenText = (r) => (r.day === undefined ? '조건이 맞는 날' : spanText(r)) + ' ' + (r.time ?? SPOTS[r.spot] ?? '밤');
/** 새 이벤트와 덧붙인 것 안에서 지표를 바꾸거나 보는 자리 모두 */
function statRefs() {
  const out = [];
  const see = (id, c) => atoms(c).forEach((a) => a.stat && [a, ...(a.to ? [a.to] : [])].forEach((ref) => out.push({ id, how: 'see', ref, text: textOf(a) })));
  const up = (id, c, pre = '') => { out.push({ id, how: 'up', ref: c, text: pre + setText(c) }); if (c.a?.stat) out.push({ id, how: 'see', ref: c.a, text: pre + setText(c) }); };
  for (const id of Object.keys(DB.events)) {
    const e = drafts.get(id) ?? DB.events[id]; see(id, e.cond);
    for (const c of deep(e.cmds ?? [])) {
      for (const text of [c, ...(c.opts ?? [])].flatMap((x) => [x.text, x.label, ...Object.values(x.by ?? {})])) for (const stat of tokenStats(text)) out.push({ id, how: 'see', ref: { stat }, text: readable(text) });
      see(id, c.only);
      if (c.c === 'set') up(id, c);
      if (c.c === 'if' && c.stat) out.push({ id, how: 'see', ref: c, text: `${statText(c)} 값에 따라 ${c.arms.length}갈래` });
      for (const a of c.arms ?? []) see(id, a.if);
      for (const o of c.opts ?? []) { see(id, o.if); (o.fx ?? []).forEach((f) => up(id, f, `${o.label || '답'} → `)); }
    }
  }
  for (const [key, m] of Object.entries(DB.marks)) {
    const id = key.slice(0, key.lastIndexOf('#')); see(id, m.if);
    for (const [ans, list] of Object.entries(m.fx ?? {})) for (const f of list) up(id, f, `${ans ? EV.has(id) ? optsOf(EV.get(id)).find((o) => o.id === ans)?.label ?? '답' : '답' : '다 보면'} → `);
  }
  return out;
}
/** 자료에 글로 적힌 지표는 바뀌지 않으니 한 번만 찾는다. 첫 index() 앞에서 부른다 */
function scanOld() {
  for (const v of VIEWS) {
    const use = (s, how, text, more) => { const u = oldUse.get(s) ?? { up: [], see: [] }; u[how].push({ id: v.id, text, ...more }); oldUse.set(s, u); };
    for (const c of rows(v.cond)) if (atoms(c)[0]?.t && kindOf(c) === '지표') { const t = textOf(c); uniq(statsIn(t)).forEach((s) => use(s, 'see', t)); }
    for (const o of optsOf(v)) for (const f of o.fx ?? []) for (const x of DATA.vals[f] ?? []) if (DATA.stats.some((s) => s.id === x.stat)) use(x.stat, 'up', `${o.label} → ${f}`, { dir: (x.n ?? 1) < 0 ? 'down' : 'up' });
  }
}
/** index()가 돌 때마다 는다. 찾기 색인 · 검수 목록을 이 값으로 다시 만든다 */
let REV = 0;
function index() {
  REV++;
  liveDB();
  statIndex();
  fed = new Set(Object.values(DB.events).flatMap((e) => deep(e.cmds ?? []).flatMap((c) => [...(c.opts ?? []), ...(c.arms ?? [])].map((o) => o.go))).filter(Boolean));
  const touched = new Set(Object.entries(mine.texts).flatMap(([f, l]) => l.map(([a]) => textAt.get(f + '\n' + a))));
  for (const id of touchedBySource()) touched.add(id);
  const patched = patchedEvents();
  for (const m of [EV, byAns, bySeen, statUse]) m.clear();
  for (const v of VIEWS) EV.set(v.id, dress(v, touched, patched));
  for (const id of Object.keys(DB.events)) EV.set(id, ownView(id));
  for (const v of EV.values()) {
    for (const a of [...atoms(v.cond), ...atoms(v.add)]) { const f = link(a); if (f && !a.not) f.ans === undefined ? put(bySeen, f.ev, v.id) : put(byAns, f.ev + '|' + f.ans, v.id); }
    if (v.own) for (const c of deep(v.pages[0].list)) for (const o of [...(c.opts ?? []), ...(c.arms ?? [])]) if (o.go) put(byAns, v.id + '|' + o.id, o.go);
  }
  for (const [s, u] of oldUse) statUse.set(s, { up: [...u.up], see: [...u.see] });
  for (const { id, how, ref, text } of statRefs()) { const u = statUse.get(ref.stat) ?? { up: [], see: [] }; u[how].push({ id, text, made: true }); statUse.set(ref.stat, u); }
}
/** 조건 분기 앞까지의 값이 나올 비율(처음 값 기준). 너무 넓으면 셈하지 않는다 */
function spread(list, until) {
  const now = new Map(), key = (c) => c.who + '.' + c.stat, get = (c) => now.get(key(c)) ?? new Map([[startOf(c.stat, c.who), 1]]);
  for (const c of list.flatMap((x) => (x === until ? [x] : x.who === 'all' && x.c === 'set' ? MEMBERS.map((m) => ({ ...x, who: m.id })) : [x]))) {
    if (c === until) break;
    if (c.c !== 'set') continue;
    const s = STAT.get(c.stat), cut = (v) => Math.min(s?.max ?? Infinity, Math.max(s?.min ?? -Infinity, v));
    const [lo, hi] = c.a.rand ? [Math.min(...c.a.rand), Math.max(...c.a.rand)] : [];
    if (hi - lo > 5000) return null;
    const b = c.a.rand ? new Map(Array.from({ length: hi - lo + 1 }, (_, i) => [lo + i, 1 / (hi - lo + 1)])) : c.a.stat ? get(c.a) : new Map([[c.a, 1]]);
    const a = c.op === '=' ? new Map([[0, 1]]) : get(c), out = new Map();
    if (a.size * b.size > 300000) return null;
    for (const [x, p] of a) for (const [y, q] of b) {
      const v = cut(c.op === '=' ? y : c.op === '+' ? x + y : c.op === '-' ? x - y : c.op === '*' ? x * y : !y ? x : c.op === '/' ? Math.trunc(x / y) : x % y);
      out.set(v, (out.get(v) ?? 0) + p * q);
    }
    now.set(key(c), out);
  }
  return get(until);
}
function oddsOf(list, c) {
  if (!c.stat || c.arms.some((a) => a.if) || inFor()) return null; // 확률은 지표 갈래만일 때. 멤버마다 처음 값이 다르면 셈하지 않는다
  const d = spread(list, c), out = c.arms.map(() => 0);
  if (!d) return null;
  for (const [v, p] of d) { const i = c.arms.findIndex((a) => a.min === undefined || Math.round(v) >= a.min); if (i >= 0) out[i] += p; }
  return out;
}
const pct = (p) => `${Math.round(p * 100)}%`;
// ── 본편 줄 고치기(event-db.json의 lines). 원래 줄 at의 n번째를 add로 바꾸거나(keep이면 뒤에 넣거나) 뺀다
/** first = 그 줄(undefined 그대로 · null 뺌), more = 뒤에 넣은 줄 */
function lineState(list, { at, n }) {
  const e = list?.find((x) => x.at === at && (x.n ?? 0) === n);
  return !e ? { more: [] } : e.keep ? { more: [...e.add] } : { first: e.add[0] ?? null, more: e.add.slice(1) };
}
const ROW = /^(〔.+?〕)?(?:([^　]{1,24})　)?([\s\S]*)$/;
const readRow = (t) => { const [, only, who = '', text] = ROW.exec(t); return { only: only?.slice(1, -1), who, text }; };
function sceneRows(c, lines) {
  const { first, more } = lineState(lines, c), key = { at: c.at, n: c.n }, out = [];
  if (first === undefined) out.push(c);
  else if (first === null) out.push({ ...c, gone: true });
  else { const now = readRow(first), was = readRow(c.at); out.push({ ...c, text: now.text, who: now.who === was.who ? c.who : now.who, was: c.text }); }
  return [...out, ...more.map((t, i) => ({ c: 'say', ...readRow(t), ...key, i }))];
}
/** 본편 줄 하나를 고친다. fn(state)가 first · more를 바꾼다 */
function editLine(id, c, fn, soft) {
  const sc = sceneOf(id);
  edit(() => {
    const st = lineState(DB.lines[sc], c); fn(st);
    const list = own('lines', sc, []).filter((x) => x.at !== c.at || (x.n ?? 0) !== c.n), first = st.first === c.at ? undefined : st.first;
    if (first !== undefined || st.more.length) list.push({ at: c.at, ...(c.n ? { n: c.n } : {}), ...(first === undefined ? { keep: true } : {}), add: [...(first == null ? [] : [first]), ...st.more] });
    mine.lines[sc] = list.sort((a, b) => (b.n ?? 0) - (a.n ?? 0)); // 같은 줄이 여럿이면 뒤에서부터 바꿔야 차례가 안 밀린다
  }, soft);
}
const rowText = (at, who, text) => { const was = readRow(at); return (was.only ? `〔${was.only}〕` : '') + (who ? who + '　' : '') + text; };
function editText(c, text) {
  const f = DATA.files[c.at], from = c.was ?? c.text ?? c.label;
  edit(() => { mine.texts[f] = [...(mine.texts[f] ?? []).filter(([a]) => a !== from), [from, text]]; }, true);
}

export { bondText, spanText, dayText, ANYTIME, BRANCH, EV, REV, answersOf, branchOf, branchTag, byAns, bySeen, deafAns, deafEnd, editLine, editText, faintLanes, faints, fed, gatePage,
  index, markKey, oddsOf, pct, picked, put, readRow, rowText, scanOld, statRefs, statUse, timed, weekOf, whenText };
