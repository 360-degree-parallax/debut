import { AXES, classify, emptyTags } from './content-tags.mjs';
// 이벤트 목록의 줄과 거르기. 수치 글은 time.mjs readFx · db-count.mjs reader로만 읽는다.
import { kindOf } from './dash-count.mjs';
import { canAddCondition } from './list-can.mjs';
import { plain } from './dom.mjs';
import { DATA, MEMBERS, NAME, SPOTS, WEEK, deep, optsOf } from './data.mjs';
import { ui } from './state.mjs';
import { REV } from './model.mjs';
import { STAT, atoms, readable, rows, setText, textOf } from './text.mjs';
import { entries } from './entries.mjs';
import { cast, measure, weeksOf } from './stats.mjs';
import { readFx, toTime, chName } from './time.mjs';
import { reader } from './db-count.mjs';
import { groupName, inGroup } from './list-groups.mjs';
import { GRADES, KINDS, qualityOf, version as qver } from './quality.mjs';

export const SCHEDS = ['날짜 지정', '기간 지정', '선행 이벤트 연동', '날짜 없음'];
export const TRIGS = ['시각', '시간대', '기간', '조건', '선택', '행동'];
export const ASKS = [['0', '답 없음'], ['1', '답 1번'], ['2', '답 2번 이상']];
export const LENS = [['s', '대사 10줄 이하'], ['m', '11~40줄'], ['l', '41줄 이상']];
export const QS = [...Object.entries(GRADES).map(([g, t]) => [g, `${g} ${t}`]), ['low', 'C · D'], ['stale', '글이 바뀌어 다시 볼 것'], ['none', '등급 없음']];
export const QKINDS = Object.entries(KINDS);
export const SUBS = ['메인', '기간', '조건', '날짜 고정', '주기 고정', '선택 연계', '행동 연계'];

let rev = '', rd = null, cached = [];
const facts = new WeakMap();
/** 「잘되면 그 멤버 체력 +15」 → 칩. 멤버가 한 명뿐이면 「그 멤버」와 이름은 뺀다. 숫자가 아닌 글은 없다 */
function chipOf(f, one) {
  const c = readFx(typeof f === 'string' ? f : setText(f));
  if (!c) return null;
  let body = c.body.replace(/^그 멤버 /, '');
  if (one && body.startsWith(NAME[one] + ' ')) body = body.slice(NAME[one].length + 1);
  return { body: c.note ? `${c.note} ${body}` : body, tone: c.tone };
}
/** 필터에 쓰는 「누구의 무엇이 어느 쪽」 */
function movesOf(f, one) {
  if (typeof f === 'string') return rd.effects(f).map((x) => ({ stat: x.stat, who: x.who ?? (one ? [one] : null), dir: x.dir, delta: x.delta }));
  const n = typeof f.a === 'number' ? f.a : null, dir = f.op === '+' ? (n !== null && n < 0 ? 'down' : 'up') : f.op === '-' ? (n !== null && n < 0 ? 'up' : 'down') : null;
  const who = f.who === 'all' ? MEMBERS.map((m) => m.id) : f.who && NAME[f.who] ? [f.who] : f.who === 'me' && one ? [one] : null;
  return [{ stat: f.stat, who, dir, delta: n === null ? null : f.op === '-' ? -n : n }];
}
const shortCond = (c) => (c.any?.length > 2 ? `${textOf(c.any[0])} 등 ${c.any.length}개 중 하나` : textOf(c));
function read(v) {
  const who = cast(v).named, one = who.length === 1 ? who[0] : null;
  const conds = [...rows(v.cond), ...rows(v.add)];
  const condStats = new Set();
  for (const a of conds.flatMap(atoms)) {
    if (a.stat) { condStats.add(a.stat); if (a.to) condStats.add(a.to.stat); }
    else if (a.t) for (const x of rd.conds(a.t)) condStats.add(x.stat);
  }
  const groups = [], seen = new Set(), add = (label, list) => {
    const all = list.filter(Boolean), key = label + plain(all);
    if (seen.has(key)) return;
    seen.add(key); groups.push({ label, chips: all.map((f) => chipOf(f, one)).filter(Boolean), moves: all.flatMap((f) => movesOf(f, one)) });
  };
  const opts = v.pages ? optsOf(v).filter((o) => o.id !== 'line') : [];
  for (const o of opts) add(readable(o.label), [...(o.fx ?? []), ...(o.more ?? [])]);
  const asked = groups.length;
  const tail = (v.pages ?? []).flatMap((p) => [...(p.end ?? []), ...(v.own ? deep(p.list).filter((c) => c.c === 'set') : [])]);
  if (tail.length) add('', tail);
  return { who, cond: conds.map(shortCond).join(' · '), plainCond: conds.filter((c) => !c.grade).map(shortCond).join(' · '), condStats, groups, asks: asked, lines: measure(v).max.l ?? 0 };
}

/** 때 칸: [굵은 글, 옅은 글] */
export function whenCell(t, v) {
  if (t.day === null || t.day === undefined) return ['날 없음', ''];
  const w = Math.floor(t.day / 7) + 1, end = t.until ?? t.day;
  if (end <= t.day) return [`${w}주 ${WEEK[t.day % 7]}`, t.minute !== null ? toTime(t.minute) : SPOTS[t.spot] ?? (t.spot ? '밤' : '')];
  const e = Math.floor(end / 7) + 1;
  return [e === w ? `${w}주` : `${w}~${e}주`, /평일/.test(v.when ?? '') ? '평일' : ''];
}
/** 모든 이벤트의 줄. 바뀌었을 때만 다시 만든다 */
export function allRows() {
  const key = REV + '.' + qver();
  if (rev === key) return cached;
  rev = key;
  rd = reader([...STAT.values()], MEMBERS);
  const R = window.FLOW?.refs(), broken = new Set((R?.broken ?? []).map((b) => b.id));
  cached = entries().map((e) => {
    const v = e.v, t = e.t;
    let f = facts.get(v);
    if (!f) facts.set(v, (f = read(v)));
    const p = e.place, sched = p.type === 'chain' ? SCHEDS[2] : t.day === null ? SCHEDS[3] : (t.until ?? t.day) > t.day ? SCHEDS[1] : SCHEDS[0];
    const trig = p.type === 'chain' ? (p.sub === '선택 연계' ? '선택' : p.sub === '행동 연계' ? '행동' : '') : t.minute !== null ? '시각' : t.spot ? '시간대' : sched === SCHEDS[1] ? '기간' : f.cond ? '조건' : '';
    const links = R ? new Set([...(R.out.get(v.id) ?? []).map((x) => x.to), ...(R.inn.get(v.id) ?? []).map((x) => x.from)]).size : 0;
    return { id: v.id, e, v, tags: classify(v,t,links), sched, trig, spot: t.spot, weeks: weeksOf(e), sub: p.sub, links, broken: broken.has(v.id), q: qualityOf(v.id), ...f };
  });
  return cached;
}

// ── 거르기. ui.f(다른 화면과 함께 씀: how · place · ch · who · week)와 ui.lf(목록만)
export const EMPTY_LF = { ...emptyTags, gate: false, kind: '', sub: '', sched: '', trig: '', spot: '', wk: '', cs: '', fx: '', fxWho: '', fxDir: '', asks: '', len: '', q: '', qk: '', grp: '', nocond: false, broken: false, noold: false, old: false, any: false };
export const lf = () => (ui.lf ??= { ...EMPTY_LF });
/** 낡은 자리에 남은 저장된 값이 모자라도 채운다 */
export const fillLf = (x) => ({ ...EMPTY_LF, ...x });
const bandOk = (b, n) => (b === 's' ? n <= 10 : b === 'm' ? n > 10 && n <= 40 : n > 40);
/** 걸려 있는 거르기마다 [열쇠, 이름, 값 글, 줄이 맞는지, 지우는 법] */
export function active(f = ui.f, l = lf()) {
  const out = [], add = (key, name, label, test, clear) => out.push({ key, name, label, test, clear }), L = (k) => () => { l[k] = EMPTY_LF[k]; };
  const F = (k) => () => { f[k] = k === 'edit' ? false : ''; };
  if (f.place) add('place', '배치 유형', { free: '독립형', fixed: '고정형', chain: '종속형' }[f.place], (r) => r.e.place.type === f.place, F('place'));
  if (f.how) add('how', '세부', { main: '메인', period: '기간', cond: '조건' }[f.how], (r) => r.e.cat === f.how, F('how'));
  if (l.sub) add('sub', '세부', l.sub, (r) => r.sub === l.sub, L('sub'));
  if (f.ch) add('ch', '종류', chName(f.ch), (r) => r.e.ch === f.ch, F('ch'));
  if (f.who) add('who', '멤버', NAME[f.who], (r) => r.who.includes(f.who), F('who'));
  if (f.edit) add('edit', '옮길 수 있는 것', '만', (r) => r.e.t.edit, F('edit'));
  if (f.week) add('week', '주', f.week === 'none' ? '없는 것' : `${f.week}주`, (r) => (f.week === 'none' ? !r.v.old && !r.weeks.length : r.weeks.includes(f.week)), F('week'));
  if (l.kind) add('kind', '제작 갈래', l.kind, (r) => kindOf(r.e) === l.kind, L('kind'));
  if (l.gate) add('gate', '조건 추가', '가능', (r) => canAddCondition(r.v), L('gate'));
  for (const {key,label,values} of AXES) {
    const choice=l[key];
    if (values.includes(choice)) add(key,label,choice,(r)=>tagsOf(r,key).includes(choice),L(key));
  }
  if (l.sched) add('sched', '일정 방식', l.sched, (r) => r.sched === l.sched, L('sched'));
  if (l.trig) add('trig', '발생 기준', l.trig, (r) => r.trig === l.trig, L('trig'));
  if (l.wk !== '') add('wk', '주차', `${l.wk}주`, (r) => r.weeks.includes(+l.wk), L('wk'));
  if (l.spot) add('spot', '시간대', SPOTS[l.spot], (r) => r.spot === l.spot, L('spot'));
  if (l.cs) add('cs', '조건 지표', STAT.get(l.cs)?.name ?? '지운 지표', (r) => r.condStats.has(l.cs), L('cs'));
  if (l.fx) add('fx', '바꾸는 지표', [NAME[l.fxWho], STAT.get(l.fx)?.name ?? '지운 지표', { up: '▲', down: '▼' }[l.fxDir]].filter(Boolean).join(' '),
    (r) => r.groups.some((g) => g.moves.some((m) => m.stat === l.fx && (!l.fxWho || m.who?.includes(l.fxWho)) && (!l.fxDir || m.dir === l.fxDir))), () => { l.fx = l.fxWho = l.fxDir = ''; });
  if (l.asks) add('asks', '답', ASKS.find((x) => x[0] === l.asks)[1], (r) => (l.asks === '2' ? r.asks >= 2 : r.asks === +l.asks), L('asks'));
  if (l.len) add('len', '원고', LENS.find((x) => x[0] === l.len)[1], (r) => bandOk(l.len, r.lines), L('len'));
  if (l.q) add('q', '퀄리티', QS.find((x) => x[0] === l.q)[1], (r) => (l.q === 'none' ? !r.q : l.q === 'stale' ? !!r.q?.stale : l.q === 'low' ? 'CD'.includes(r.q?.g ?? '-') : r.q?.g === l.q), L('q'));
  if (l.qk) add('qk', '낮은 까닭', KINDS[l.qk], (r) => !!r.q?.kinds.includes(l.qk), L('qk'));
  if (l.grp && l.grp !== 'all') add('grp', '묶음', groupName(l.grp), (r) => inGroup(l.grp, r), L('grp'));
  if (l.nocond) add('nocond', '조건', '없음', (r) => !r.cond, L('nocond'));
  if (l.broken) add('broken', '연결', '끊김', (r) => r.broken, L('broken'));
  if (l.noold) add('noold', '옛 저장 전용', '빼기', (r) => !r.v.old, L('noold'));
  return out;
}
/** 모두 맞음 · 하나라도. 「옛 저장 전용 빼기」 · 묶음 · 찾는 말 · 잠깐 보는 것은 늘 따로 */
export function filterRows(list, match, f = ui.f, l = lf()) {
  const on = active(f, l), own = on.filter((x) => ['noold', 'week', 'grp'].includes(x.key)), rest = on.filter((x) => !own.includes(x));
  // 옛 저장 전용은 「옛 저장 n 보기」를 눌러야 보인다(고른 것은 늘 보인다)
  return list.filter((r) => r.id === ui.peek || (l.old || !r.v.old || r.id === ui.sel) && own.every((x) => x.test(r)) && (!rest.length || rest[l.any ? 'some' : 'every']((x) => x.test(r))) && match(r));
}
export function clearAll() { for (const x of active()) x.clear(); }

// ── 정렬
const NO = 1e9;
/** 낮은 것부터. 등급이 없으면 맨 뒤 */
const qrank = (r) => (r.q ? 'DCBAS'.indexOf(r.q.g) : 9);
export const SORTS = {
  no: (a, b) => (DATA.codes[a.v.id] ?? 1e9) - (DATA.codes[b.v.id] ?? 1e9),
  when: (a, b) => (a.e.t.day ?? NO) - (b.e.t.day ?? NO) || (a.e.t.minute ?? NO) - (b.e.t.minute ?? NO),
  title: (a, b) => a.v.title.localeCompare(b.v.title, 'ko'),
  ch: (a, b) => a.e.ch.localeCompare(b.e.ch, 'ko'),
  place: (a, b) => a.e.place.type.localeCompare(b.e.place.type) || (a.sub ?? '').localeCompare(b.sub ?? '', 'ko'),
  asks: (a, b) => a.asks - b.asks,
  lines: (a, b) => a.lines - b.lines,
  links: (a, b) => a.links - b.links,
  q: (a, b) => qrank(a) - qrank(b),
  who: (a, b) => a.who.join().localeCompare(b.who.join()),
};
/** ''이면 지금까지의 차례(새로 만든 것 먼저). 내림은 '-열' */
export function sortRows(list, sort) {
  if (!sort) return [...list].sort((a, b) => !!b.v.own - !!a.v.own);
  const dir = sort[0] === '-' ? -1 : 1, by = SORTS[sort.replace('-', '')];
  return by ? [...list].sort((a, b) => dir * by(a, b)) : list;
}

// 제작자별 보정은 이 브라우저에서만 적용한다. 실행 조건과 저장한 보기에는 섞지 않는다.
const tagKey='debut.content-tags.v1';
function readTags(){
  try { return new Map(JSON.parse(localStorage.getItem(tagKey)??'[]')); }
  catch { return new Map(); }
}
const edits=readTags();
export function overrideOf(id,key){
  const value=edits.get(id)?.[key];
  return AXES.find(a=>a.key===key)?.values.includes(value)?value:'';
}
export const tagsOf=(r,key)=>edits.has(r.id)&&overrideOf(r.id,key)?[overrideOf(r.id,key)]:r.tags[key];
export function setTag(id,key,value){
  const next=new Map(edits),row={...next.get(id)};
  if(value)row[key]=value;else delete row[key];
  if(Object.keys(row).length)next.set(id,row);else next.delete(id);
  localStorage.setItem(tagKey,JSON.stringify([...next]));
  if(next.has(id))edits.set(id,row);else edits.delete(id);
}
