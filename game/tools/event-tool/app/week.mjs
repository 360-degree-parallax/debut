// 캘린더: 시간대 줄 × 요일. 요일 머리(개수 · 예상 분량) · 나올 수 있는 기간 띠 · 시간대 칸의 카드 · 보관함(drawer.mjs). 분량은 stats.mjs, 옮기기는 move.mjs.
import { openWriter } from './writer.mjs';
import { P, h, icon, svg } from './dom.mjs';
import { DATA, MEMBERS, NAME, SPOTS, WEEK } from './data.mjs';
import { DB, setDay, setWeek, ui } from './state.mjs';
import { limitKey } from '../grades.mjs';
import { EV, REV } from './model.mjs';
import { entries, passes } from './entries.mjs';
import { CHANNELS, check, chName, clashes, inWeek, toTime } from './time.mjs';
import { cast, effects, parseFx, reading, timeText, widestFx } from './stats.mjs';
import { reader, tone } from './db-count.mjs';
import { rows, setText, textOf } from './text.mjs';
import { TIPS } from './place.mjs';
import { drawer, drawerButton } from './drawer.mjs';
import { spanOf } from './span.mjs';
import { readSpeed } from './roadmap.mjs';
import { choose, clearPicks, openEvent } from './select.mjs';
import { placeBadge } from './badge.mjs';
import { rowOf } from './seat.mjs';
import { openPane, panel } from './panel.mjs';
import { setView } from './views.mjs';
import { paint } from './frame.mjs';
import { filterButton } from './weekbar.mjs';
import { narrow, toggle } from './layout.mjs';
import { atomsOf } from './flow-layout.mjs';
import { chevron, copyWeek, counter, dragMove, duplicate, openMenu, pickDay, setValues, stuck } from './move.mjs';

const MORE = {
  POST: 'M3.5 6h17v12h-17zM4 7l8 6.5L20 7',
  서브: 'M7 4v10a3 3 0 0 0 3 3h6M7 4a1.8 1.8 0 1 0 0 .1M18 17a1.8 1.8 0 1 0 0 .1',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  chain: 'M7 5v7a3 3 0 0 0 3 3h8M15 11.5l4 3.5-4 3.5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  view: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5',
  warn: 'M12 3l9.5 17h-19zM12 10v4.5M12 17.2v.1',
  weeks: 'M4 5h16v14H4zM10 5v14M6 9h2M6 12h2M6 15h2',
};
const mark = (n) => { const s = svg('svg', { viewBox: '0 0 24 24', class: 'i', 'aria-hidden': 'true' }); s.append(svg('path', { d: MORE[n] ?? P[n] ?? P.이벤트 })); return s; };
const chIcon = (ch) => h('span.wk-ci.c-' + ch, { title: chName(ch) }, mark(ch));

// ── 수치: 셈은 stats.mjs, 글 읽기는 db-count.mjs. 여기는 이름 · 색 · 얼굴만 ──
/** 지표 목록에 없지만 답의 효과에 적히는 값 */
const EXTRA = [['boss', '대표 신임', 'company'], ['combi', '콤비', 'pair'], ['crack', '크랙', 'pair'], ['cash', '회사 잔고', 'company']].map(([id, name, who]) => ({ id, name, who }));
let kit = null;
/** 읽는 틀은 처음 쓸 때 만든다(자료가 먼저 준비돼야 한다) */
function tools() {
  if (!kit) {
    const all = [...DATA.stats, ...EXTRA], by = new Map(all.map((s) => [s.id, s]));
    const read = reader(all, MEMBERS, DATA.vals), kindOf = (id) => by.get(id)?.who ?? 'team';
    kit = { read, kindOf, by };
  }
  return kit;
}
const fxOf = (v) => { const k = tools(); return effects(v, k.read, k.kindOf); };
const SHORT = { rapport: '신뢰', chemi: '호감', guard: '경계', cash: '잔고', boss: '대표 신임' };
const statName = (id) => SHORT[id] ?? tools().by.get(id)?.name ?? '지운 지표';
const whoName = { all: '모두', each: '그 멤버', two: '둘' };
const signed = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + -n : '0');
const spread = ({ min, max, stat }) => `${min === max ? signed(max) : `${signed(min)}~${signed(max)}`}${stat === 'cash' ? '만' : ''}`;
/** 좋아지면 good, 나빠지면 bad. 매니저 값과 양쪽으로 갈리는 것은 회색. 경계심 · 크랙은 내려가야 좋다 */
function toneOf({ stat, min, max }) {
  if (tools().kindOf(stat) === 'manager' || (min < 0 && max > 0)) return 'mix';
  const dir = max > 0 ? 'up' : 'down';
  return tone(stat === 'crack' ? 'guard' : stat, dir) > 0 ? 'good' : 'bad';
}
const face = (id) => DATA.faces?.[id] && h('img.wk-face', { src: DATA.faces[id], alt: NAME[id], title: NAME[id], loading: 'lazy' });
const faces = (ids) => ids.length > 0 && h('span.wk-faces', {}, ids.slice(0, 4).map(face), ids.length > 4 && h('i', {}, `+${ids.length - 4}`));
/** 값 하나: 멤버 지표면 얼굴(이름 없는 것은 「그 멤버」), 나머지는 이름만 */
function chip(x) {
  const who = /^T\d+$/.test(x.who) ? face(x.who) || h('em', {}, NAME[x.who]) : x.who && h('em', {}, whoName[x.who]);
  return h('span.wk-v.' + toneOf(x), { 'aria-label': `${NAME[x.who] ?? whoName[x.who] ?? ''} ${statName(x.stat)} ${spread(x)}`.trim() }, who, h('span', {}, statName(x.stat)), h('b', {}, spread(x)));
}
const order = (x) => (/^T\d+$/.test(x.who) ? 0 : x.who ? 1 : tools().kindOf(x.stat) === 'manager' ? 3 : 2);
const ranked = (rows) => [...rows].sort((a, b) => order(a) - order(b) || Math.max(Math.abs(b.min), Math.abs(b.max)) - Math.max(Math.abs(a.min), Math.abs(a.max)));
const askText = (asks) => (!asks.length || (asks.length === 1 && asks[0] < 2) ? '' : asks.length === 1 ? `답 ${asks[0]}개 중 하나` : `고르기 ${asks.length}번`);
const castOf = (v) => (v.who ?? []).filter((x) => NAME[x]);

// ── 펼친 것 기억
const KEY = 'debut.tool.week';
const stored = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
const fold = { ...stored() };
const isOpen = (k) => !!fold[k];
function flip(k) {
  fold[k] = !fold[k];
  try { sessionStorage.setItem(KEY, JSON.stringify(fold)); } catch { /* 못 남기면 이번에만 */ }
  paint();
}

// ── 보기 설정: 밀도와 하루 권장 분량(분). 이 기기에만 둔다
const VIEWKEY = 'debut.tool.view';
const read = () => { try { return JSON.parse(localStorage.getItem(VIEWKEY)); } catch { return null; } };
const pref = { density: 'basic', rec: 0, ...read() };
function setPref(x) {
  Object.assign(pref, x);
  try { localStorage.setItem(VIEWKEY, JSON.stringify(pref)); } catch { /* 못 남기면 이번에만 */ }
  paint();
}

// ── 자료: 종속형은 앞 이벤트를 따라 접는다(날은 entries가 센다)
let cache = { rev: -1 };
function chains() {
  if (cache.rev !== REV) {
    const byId = new Map(entries().map((e) => [e.v.id, e])), list = [];
    for (const e of entries()) {
      if (e.place.type !== 'chain' || e.v.old) continue;
      const seen = new Set([e.v.id]);
      let up = e;
      while (up.place.type === 'chain' && byId.has(up.place.from?.id) && !seen.has(up.place.from.id)) { seen.add(up.place.from.id); up = byId.get(up.place.from.id); }
      list.push({ e, root: up === e ? null : up });
    }
    cache = { rev: REV, byId, list };
  }
  return cache;
}
const placeable = (t) => t.day !== null && (t.until === null ? false : t.until - t.day < 7);
/** 이 주에 보일 것: 카드 · 띠 · 열린 것 · 앞 카드 안에 접을 것. f = 거르기(위쪽 종류 상자는 종류만 빼고 센다) */
function weekData(week, f = ui.f) {
  const start = week * 7 - 7, end = start + 6, { byId, list } = chains();
  const { cards, bands, open } = inWeek(entries().filter((e) => e.place.type !== 'chain' && passes(e, f, '')), week);
  const shown = new Map([...cards, ...bands].map((e) => [e.v.id, e]));
  const kids = new Map(), loose = [];
  for (const { e, root } of list) {
    const day = e.t.day;
    if (day === null || day < start || day > end || !passes(e, f, '')) continue;
    // 앞 카드와 같은 날(띠면 그 기간)일 때만 안에 접는다
    const up = root && shown.get(root.v.id);
    if (up && day >= up.t.day && day <= (up.t.until ?? up.t.day)) (kids.get(up.v.id) ?? kids.set(up.v.id, []).get(up.v.id)).push(e);
    // 앞 이벤트가 길거나 기한이 없으면 함께 「나올 수 있는 것」이라 표에 놓지 않는다
    else if (!root || placeable(root.t)) loose.push({ ...e, t: { ...e.t, until: day } });
  }
  const at = ({ t }) => t.day * 1440 + (t.minute ?? 1440);
  return { start, cards: [...cards, ...loose].sort((a, b) => at(a) - at(b)), bands, open, kids, byId };
}

// ── 카드
const when = (t) => (t.minute !== null && t.minute !== undefined ? (t.from === 'text' ? '글 ' : '') + toTime(t.minute) : SPOTS[t.spot] ?? '시각 미정');
let shownIds = [];
const picked = (id) => ui.picks.has(id) || ui.sel === id && !ui.picks.size;
/** 누른 카드의 날을 함께 고른다. 타임라인으로 가면 그 날이 열린다(지난 주부터 걸친 띠는 이 주의 첫날) */
function pickOwnDay(id) {
  const day = entries().find((e) => e.v.id === id)?.t.day;
  if (day !== null && day !== undefined) setDay(Math.max(day, ui.week * 7 - 7));
}
function press(ev, id) {
  pickOwnDay(id);
  const multi = choose(ev, id, shownIds);
  // 좁은 화면에서 여러 개를 고르는 동안은 오른쪽 칸이 표를 가리지 않게
  if (multi && narrow()) { openPane(null); paint(); }
}
function draggable(el, id, day) {
  const ids = () => (ui.picks.has(id) ? [...ui.picks] : [id]), menu = (ev) => openMenu(ev, id, ids());
  dragMove(el, { id, day, ids, menu });
  el.addEventListener('contextmenu', menu);
  return el;
}
/** 자세히: 멤버 · 조건 · 예상 시간 */
function info(e) {
  const who = (e.v.who ?? []).map((x) => NAME[x]).filter(Boolean);
  return h('span.wk-info', {}, [who.join(' · '), (e.v.cond || e.v.add) && '조건 있음', `예상 ${timeText(reading([e], readSpeed()))}`].filter(Boolean).join(' · '));
}
/** 원래 조건을 등급에 연동한 것: 「신뢰 B」. 가까운 주차만 연동하면 그 카드의 주에 해당하는 등급 */
/** → [{ stat, grade }]. 원래 조건의 연동(limits)과 툴에서 넣은 등급 조건 */
function gradesOf(v, day) {
  const week = Math.floor((day ?? ui.week * 7 - 7) / 7) + 1;
  const limits = Object.entries(DB.marks[limitKey(v.id)]?.limits ?? {}).map(([stat, r]) => ({ stat, grade: r.grade ?? r.weeks?.[week] }));
  return [...limits, ...[v.cond, v.add].flatMap(atomsOf).filter((c) => c?.grade)].filter((x) => x.grade).map((x) => ({ stat: x.stat, grade: x.grade }));
}
const gradeLinks = (v, day) => gradesOf(v, day).map((g) => `${statName(g.stat)} ${g.grade}`);
const subText = (place) => place.sub && place.sub !== '메인' && h('span.wk-sub', {}, place.sub);
/** 카드 첫 줄: 종류 상자 · 고정 · 종속 · 시각 · 등급 · 얼굴 */
function metaLine(e, kids) {
  const { v, t, place } = e, links = gradeLinks(v, t.day);
  return h('span.wk-meta', {}, h('span.kbox.wk-chl.c-' + e.ch, {}, chName(e.ch)), place.type !== 'free' && placeBadge(v, false, true), place.type === 'fixed' && mark('lock'),
    (t.spot || t.minute !== null && t.minute !== undefined) && h('b', {}, when(t)),
    place.type === 'free' && place.why && h('span.wk-notyet', { role: 'img', 'aria-label': '아직 옮길 수 없음', title: `아직 옮길 수 없음 · ${place.why}` }, mark('lock')),
    kids > 0 && h('span.wk-follow', { title: `뒤에 이어지는 이벤트 ${kids}개` }, `↳${kids}`),
    links.length > 0 && h('span.wk-grade', { title: links.join(' · ') }, links[0] + (links.length > 1 ? ` +${links.length - 1}` : '')),
    faces(castOf(v)));
}
/** 큰 값 둘 · 고르는 자리 · 남은 수 */
function valueLines(v) {
  const { rows, asks } = fxOf(v), ask = askText(asks), more = rows.length - 2;
  return [rows.length > 0 && h('span.wk-vals', {}, ranked(rows).slice(0, 2).map(chip)),
    (ask || more > 0) && h('span.wk-ask', {}, [ask, more > 0 && `수치 ${more}개 더`].filter(Boolean).join(' · '))];
}
function card(e, data) {
  const { v, t } = e, on = picked(v.id), kids = data.kids.get(v.id) ?? [], key = 'kid:' + v.id;
  shownIds.push(v.id);
  const el = draggable(h(`button.wk-card.how-${t.how}.ch-${e.ch}${e.place.type === 'fixed' ? '.fixed' : ''}${on ? '.sel' : ''}`, { 'data-id': v.id, 'aria-pressed': String(on), onclick: (ev) => press(ev, v.id) },
    pref.density !== 'brief' && metaLine(e, kids.length),
    h('span.wk-tt', { title: v.title }, v.title),
    pref.density === 'detail' && [valueLines(v), info(e), subText(e.place)], on && h('span.wk-ck', {}, mark('check'))), v.id);
  return h('div.wk-stack', {}, el, kids.length > 0 && [
    h('button.wk-chn', { 'aria-expanded': String(isOpen(key) || ui.f.place === 'chain'), onclick: () => flip(key) }, mark('chain'), `종속형 ${kids.length}`, h('span', { 'aria-label': isOpen(key) ? '접기' : '펼치기' }, chevron(isOpen(key) ? 'up' : 'down'))),
    (isOpen(key) || ui.f.place === 'chain') && kids.map((k) => kid(k, data))]);
}
/** 종속형 한 줄: 이름 · 배지 · 앞 이벤트(누르면 그 상세) */
function kid(e, data) {
  const from = e.place.from, up = from && data.byId.get(from.id);
  shownIds.push(e.v.id);
  return h('div.wk-kid', {},
    draggable(h('button.wk-kname' + (picked(e.v.id) ? '.sel' : ''), { 'data-id': e.v.id, title: TIPS.chain, onclick: (ev) => press(ev, e.v.id) }, chIcon(e.ch), h('span', {}, e.v.title), placeBadge(e.v), subText(e.place), pref.density !== 'brief' && valueLines(e.v)), e.v.id),
    h('button.wk-from', { onclick: () => up && openEvent(from.id), disabled: !up }, up ? `앞 이벤트: ${up.v.title}` : '앞 이벤트를 확인할 수 없어요'));
}

// ── 기간 띠
function bandRows(bands, start) {
  const rows = [];
  for (const b of [...bands].sort((a, c) => a.t.day - c.t.day)) {
    const s = Math.max(b.t.day, start) - start, e = Math.min(b.t.until, start + 6) - start;
    let row = rows.find((r) => r.end < s);
    if (!row) rows.push((row = { end: -1, list: [] }));
    row.list.push({ b, s, e }); row.end = e;
  }
  return rows;
}
function bandEl({ b, s, e }, start) {
  const { v, t } = b, fixed = b.place.type === 'fixed', on = picked(v.id);
  shownIds.push(v.id);
  const prev = t.day < start, next = t.until > start + 6, span = `${WEEK[(start + s) % 7]}~${WEEK[(start + e) % 7]}`;
  const long = spanOf(v, (id) => EV.get(id));
  const tip = `${v.title} · ${dayText(t.day)}~${dayText(t.until)} 가운데 한 번 ${long ? '시작할 수 있어요. ' + long.text : '나올 수 있어요.'}`;
  const el = h(`button.wk-band${fixed ? '.fixed' : ''}${on ? '.sel' : ''}${prev ? '.from-prev' : ''}${next ? '.to-next' : ''}`, { 'data-id': v.id, style: `grid-column:${s + 1}/${e + 2}`, title: tip, 'aria-label': `${v.title}, 나올 수 있는 기간 ${dayText(t.day)}부터 ${dayText(t.until)}까지`, onclick: (ev) => press(ev, v.id) },
    prev && chevron('left'), chIcon(b.ch), fixed && mark('lock'), h('span.wk-bt', {}, v.title), h('small', {}, `${prev ? '지난 주부터 ' : ''}${span} 중 한 번${next ? ' · 다음 주로' : ''}`), ranked(fxOf(v).rows).slice(0, 2).map(chip), b.place.type !== 'free' && placeBadge(v), next && chevron('right'));
  // 띠는 잡은 칸의 날을 기준으로 옮긴다
  return draggable(el, v.id, (ev) => { const r = el.parentElement.getBoundingClientRect(); return start + Math.max(0, Math.min(6, Math.floor((ev.clientX - r.left) / (r.width / 7)))); });
}

// ── 요일 머리: 「월 20개 · 23~25분」 한 줄 + 접힌 것이 있으면 「+13」
const dayText = (d) => `${Math.floor(d / 7) + 1}주 ${WEEK[d % 7]}`;
/** 그날 칸에 보이는 것(접힌 종속형까지). 여러 날짜리는 날마다 세지 않는다 */
const inDay = (data, day) => { const own = data.cards.filter((e) => e.t.day === day); return [...own, ...own.flatMap((e) => data.kids.get(e.v.id) ?? [])]; };
function dayHead(day, items, time, scale, flags, more) {
  // 개수는 로드맵 · 주차 목록과 같이 종속형을 따로 센다. 읽는 시간에는 모두 들어간다
  const tail = items.filter((e) => e.place.type === 'chain').length, n = items.length - tail, rec = pref.rec * 60;
  const pct = (x) => `${Math.min(100, (x / scale) * 100)}%`, name = WEEK[day % 7], key = 'day:' + day, open = isOpen(key);
  return h('div.wk-dhw', {},
    h('button.wk-dh', { 'data-drop-day': day, onclick: () => { setDay(day); setView('day'); }, title: flags.join(' · '), 'aria-label': `${name}요일 DAY ${day + 1}, ${n}개${tail ? `, 종속형 ${tail}개` : ''}, 예상 ${timeText(time)}${flags.length ? ', ' + flags.join(', ') : ''}. 타임라인 열기` },
      h('b', {}, name),
      h('small', { title: tail ? `종속형 ${tail}개는 따로 셌어요.` : '' }, items.length ? `${n}개 · ${timeText(time)}` : '비어 있음'),
      flags.length > 0 && h('span.wk-flags', { 'aria-hidden': 'true' }, mark('warn')),
      h('span.wk-load' + (rec && time.max > rec ? '.over' : ''), { 'aria-hidden': 'true', title: rec ? `권장 ${pref.rec}분` : '' }, h('i.max', { style: `width:${pct(time.max)}` }), h('i.min', { style: `width:${pct(time.min)}` }), rec > 0 && h('i.rec', { style: `left:${pct(rec)}` }))),
    more.any && h('button.wk-plus', { 'aria-expanded': String(open), 'aria-label': open ? `${name}요일 접기` : `${name}요일 ${more.hidden}개 더 보기`, onclick: () => flip(key) }, open ? '접기' : `+${more.hidden}`));
}

// ── 시간대 줄 × 요일 ──
const SLOTS = [['morning', '아침'], ['start', '연습 전'], ['noon', '점심'], ['end', '연습 끝'], ['night', '밤'], ['none', '시각 없음']];
/** 놓을 줄. 시간대가 없으면 시각으로, 둘 다 없으면 「시각 없음」. 외부 이야기는 밤 줄 */
const slotOf = ({ spot, minute }) => (spot ? (spot === 'side' ? 'night' : spot) : minute === null || minute === undefined ? 'none' : minute < 600 ? 'morning' : minute < 660 ? 'start' : minute < 900 ? 'noon' : minute <= 1080 ? 'end' : 'night');
const LIMIT = 2;
/** 접었을 때 한 칸에 남는 것: 처음 몇 장. 고른 것과 잠깐 보이는 것은 접지 않는다. 시각 없는 줄은 고정형 · 값이 있는 것부터 */
function shownOf(day, key, list) {
  const rank = (e) => (e.place.type === 'fixed' ? 0 : fxOf(e.v).rows.length ? 1 : 2);
  const sorted = key === 'none' ? [...list].sort((a, b) => rank(a) - rank(b)) : list;
  return isOpen('day:' + day) ? sorted : sorted.filter((e, i) => i < LIMIT || e.v.id === ui.sel || e.v.id === ui.peek || ui.picks.has(e.v.id));
}
function cell(day, [key, name], list, data) {
  return h('div.wk-slot.s-' + key, key === 'none' ? {} : { 'data-drop-day': day, 'data-drop-slot': key }, // 「시각 없음」 줄에 놓으면 요일 칸이 받아 날만 바뀐다
    shownOf(day, key, list).map((e) => card(e, data)),
    !list.length && key !== 'none' && !check(undefined, { day, spot: key }) && h('button.wk-empty', { onclick: () => openWriter({ day, spot: key }), 'aria-label': `${WEEK[day % 7]}요일 ${name}에 새 이벤트` }, icon('plus')));
}
/** 요일 머리 · 기간 자리 · 시간대 칸. 세로 줄은 subgrid로 요일끼리 맞춘다 */
function column(day, head, bySlot, data) {
  // 기간 띠와 겹쳐 놓이므로 칸 번호를 적는다(자동 배치는 띠를 피해 밖으로 밀린다)
  return h('div.wk-col', { 'data-drop-day': day, style: `grid-column:${(day % 7) + 2}` }, head, h('div.wk-gap'), SLOTS.map((s, i) => cell(day, s, bySlot[i], data)));
}

// ── 여러 개 고른 것
function actBar() {
  const n = ui.picks.size;
  if (n < 2 && !ui.multi) return null;
  return h('div.wk-act', { role: 'toolbar', 'aria-label': '고른 것' }, h('b', {}, n ? `${n}개 골랐어요` : '카드를 눌러 골라 주세요'),
    h('button.on', { disabled: !n, onclick: () => pickDay([...ui.picks]) }, '옮기기'),
    h('button', { disabled: !n, onclick: () => { duplicate([...ui.picks]); } }, '복제'),
    h('button', { onclick: clearPicks }, '취소'));
}

// ── 이번 주 합계: 한 줄(종류 상자 · 멤버 · 빈 날 · 주의)과, 「수치 보기」로 펴는 자세한 숫자 ──
const tally = (list, key) => list.reduce((m, x) => m.set(key(x), (m.get(key(x)) ?? 0) + 1), new Map());
/** all = 이번 주 카드 + 기간 + 접힌 종속형 */
const everything = (data) => [...data.cards, ...data.bands, ...[...data.kids.values()].flat()];
/** 종류 상자: 하나만 거르고, 다시 누르면 모두 */
function pickKind(ch) {
  ui.peek = null; ui.f.ch = ui.f.ch === ch ? '' : ch; ui.scroll.list = 0; paint();
}
/** base = 종류만 안 거른 이번 주. 다른 종류로 바로 바꿀 수 있게 개수가 모두 남는다 */
function weekSum(data, base, warns, extra) {
  // 개수는 로드맵 · 요일 머리와 같이 종속형을 따로 센다
  const basic = everything(base).filter((e) => e.place.type !== 'chain'), kinds = tally(basic, (e) => e.ch), open = isOpen('sum');
  const boxes = CHANNELS.filter((c) => kinds.has(c) || ui.f.ch === c);
  return h('div.wk-sum' + (open ? '.open' : ''), { role: 'group', 'aria-label': '이번 주 합계' },
    h('div.wk-bar', {},
      h('div.wk-facts', {},
        h('div.wk-kinds' + (ui.f.ch ? '.on' : ''), { role: 'group', 'aria-label': '종류' }, boxes.map((c) => h('button.wk-kind', { 'data-ch': c, 'aria-pressed': String(ui.f.ch === c), onclick: () => pickKind(c) }, h('span.kbox', {}, `${chName(c)} ${kinds.get(c) ?? 0}`)))),
        MEMBERS.map((m) => { const n = basic.filter((e) => cast(e.v).named.includes(m.id)).length; return n > 0 && h('span.wk-mn', { title: `${m.name}이 나오는 이벤트 ${n}개` }, face(m.id), `${m.name.slice(1)} ${n}`); }),
        warns.map((t) => h('span.wk-warn', {}, t))),
      extra,
      h('button.wk-sumb', { 'aria-expanded': String(open), onclick: () => flip('sum') }, open ? '수치 접기' : '수치 보기')),
    open && sumDetail(everything(data)));
}
function sumDetail(all) {
  const fx = all.map((e) => fxOf(e.v)), top = widestFx(fx), named = top.filter((x) => /^T\d+$/.test(x.who)), other = top.filter((x) => !/^T\d+$/.test(x.who));
  const own = all.filter((e) => e.place.type !== 'chain'), tail = all.length - own.length;
  const channels = tally(own, (e) => e.ch), types = tally(own, (e) => e.place.type);
  const typeText = (k, name) => {
    const subs = [...tally(all.filter((e) => e.place.type === k && e.place.sub), (e) => e.place.sub)].map(([s, n]) => `${s} ${n}`).join(' · ');
    return types.has(k) && h('span.wk-type.p-' + k, {}, `${name} ${types.get(k)}`, subs && h('small', {}, ` (${subs})`));
  };
  return h('div.wk-sumc', {},
    h('p', {}, h('b', {}, `이번 주 ${own.length}개${tail ? ` · 종속형 ${tail}` : ''}`), CHANNELS.filter((c) => channels.has(c)).map((c) => h('span.wk-chc.c-' + c, {}, `${chName(c)} ${channels.get(c)}`)),
      typeText('free', '독립형'), typeText('fixed', '고정형')),
    h('p', {}, h('span.wk-lab', {}, '한 이벤트에서 가장 크게'), MEMBERS.map((m) => {
      const rows = ranked(named.filter((x) => x.who === m.id));
      return rows.length > 0 && h('span.wk-mem', {}, face(m.id), h('b', {}, m.name.slice(1)), rows.map((x) => h('span.wk-v.' + toneOf(x), {}, `${statName(x.stat)} ${spread(x)}`)));
    }), !named.length && h('span.wk-lab', {}, '이름이 붙은 값은 없어요')),
    h('p', {}, h('span.wk-lab', {}, `수치가 바뀌는 이벤트 ${fx.filter((r) => r.rows.length).length}개`), ranked(other).map(chip)));
}

// ── 오른쪽 칸의 요약(캘린더에서 연 이벤트) ──
/** 답마다 바뀌는 값. 자료에 글로 적힌 그대로, 숫자가 있으면 좋고 나쁨을 색으로 */
function fxLine(f) {
  const k = tools(), text = typeof f === 'string' ? f : setText(f), x = parseFx(f, k.read, k.kindOf)[0];
  return h('span.wk-v.' + (x ? toneOf({ stat: x.stat, min: x.delta, max: x.delta }) : 'mix'), {}, text);
}
/** 「날짜 옮기기」를 눌러 자리 바꾸기 칸을 연 이벤트 */
let seatFor = null;
const condText = (c) => (c.any?.length > 1 ? c.any.map(textOf).join(' 또는 ') : textOf(c));
/** placing = 오른쪽 칸의 자리 바꾸기 칸(panel.mjs). 옮길 수 있으면 눌렀을 때만, 아니면 까닭이 바로 보인다 */
function weekDetail(v, placing) {
  const e = entries().find((x) => x.v.id === v.id);
  if (!e) return null;
  const day = e.t.day, why = stuck(v.id), asks = v.pages.flatMap((p) => p.list.filter((c) => c.c === 'ask').map((c) => c.opts.filter((o) => o.id !== 'line'))).filter((l) => l.length);
  const conds = [...rows(v.cond), ...rows(v.add)], free = e.place.type === 'free' && !why, open = free && seatFor === v.id;
  const end = v.pages.flatMap((p) => [...(p.end ?? []), ...p.list.filter((c) => c.c === 'set')]);
  const row = (k, ...kids) => [h('dt', {}, k), h('dd', {}, kids)];
  return h('section.wk-detail', { 'aria-label': '캘린더 요약' },
    h('dl', {},
      row('언제', day === null ? '날이 정해지지 않았어요' : `${dayText(day)}${e.t.until > day ? '~' + dayText(e.t.until) : ''} · ${when(e.t)}`),
      conds.length > 0 && row('나오는 때', conds.map((c) => h('span', {}, condText(c)))),
      row('멤버', castOf(v).length ? castOf(v).map((id) => h('span.wk-mem', {}, face(id), NAME[id])) : '정해지지 않음')),
    h('h3', {}, '답마다 수치'),
    asks.length ? asks.map((opts, i) => h('ul', { 'aria-label': `고르기 ${i + 1}` }, opts.map((o) => {
      const fx = [...(o.fx ?? []), ...(o.more ?? [])];
      return h('li', {}, h('b', {}, o.label || '빈 답'), h('span', {}, fx.length ? fx.map(fxLine) : h('small', {}, '바뀌는 값 없음')));
    }))) : h('p.none', {}, '고르는 답이 없어요.'),
    end.length > 0 && h('p.wk-end-fx', {}, h('b', {}, '지나가면'), end.map(fxLine)),
    h('div.wk-acts', {}, h('button.btn.main', { disabled: !free, title: why || null, 'aria-expanded': String(open), onclick: () => { seatFor = open ? null : v.id; panel(); } }, '날짜 옮기기'),
      h('button.btn.line', { onclick: () => { ui.acc.add('body'); panel(); document.querySelector('.pane details[data-key="body"]')?.scrollIntoView({ block: 'start' }); } }, '전문 열기')),
    (open || !free) && placing?.());
}

// ── 그리기
function draw(box) {
  const data = weekData(ui.week), { start, cards, bands } = data;
  const warns = new Map();
  for (const c of clashes([...cards, ...bands])) if (c.level === 'warn') warns.set(c.day, (warns.get(c.day) ?? 0) + 1);
  shownIds = [];
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => start + i);
  const low = innerHeight < 560, lines = bandRows(bands, start), MAX = isOpen('bands') ? lines.length : low ? 0 : 1, hidden = lines.slice(MAX).reduce((n, r) => n + r.list.length, 0);
  const scroll = ui.scroll.week && typeof ui.scroll.week === 'object' && ui.scroll.week.week === ui.week ? ui.scroll.week : { week: ui.week, all: 0, left: 0 };
  ui.scroll.week = scroll;
  const items = days.map((d) => inDay(data, d)), times = items.map((l) => reading(l, readSpeed()));
  // 위 한 줄과 주의는 종류 거르기와 상관없이 그 주 그대로를 말한다
  const base = ui.f.ch ? weekData(ui.week, { ...ui.f, ch: '' }) : data, whole = days.map((d) => inDay(base, d)), rec = pref.rec * 60;
  const over = times.map((t) => (rec && t.min > rec ? '분량 초과' : rec && t.max > rec ? '답에 따라 초과' : ''));
  const noMain = whole.map((l) => l.length > 0 && !l.some((e) => e.ch === '본편' || e.place.type === 'fixed'));
  const flags = days.map((d, i) => [warns.get(d) && `겹침 ${warns.get(d)}`, over[i], noMain[i] && `${chName('본편')} 없음`].filter(Boolean));
  const names = (hit) => days.filter((d, i) => hit(i)).map((d) => WEEK[d % 7]).join(' · ');
  const total = days.reduce((n, d) => n + (warns.get(d) ?? 0), 0), empty = names((i) => !whole[i].length);
  const notes = [empty && `비어 있는 날 ${empty}`, total && `겹침 ${total}`, over.some(Boolean) && `분량 초과 ${names((i) => over[i])}`, noMain.some(Boolean) && `${chName('본편')} 없음 ${names((i) => noMain[i])}`].filter(Boolean);
  const scale = Math.max(60, pref.rec * 90, ...times.map((x) => x.max));
  const bandBox = bands.length > 0 && h('div.wk-bands', {}, lines.slice(0, MAX).map((r) => h('div.wk-bl', {}, r.list.map((x) => bandEl(x, start)))));
  // 낮은 화면에서는 접힌 기간 줄과 보관함을 요약 줄의 단추로 옮겨 표를 더 보인다
  const bandMore = (...kids) => h('button.wk-morel', { 'aria-expanded': String(isOpen('bands')), 'aria-label': hidden ? `기간 ${hidden}개 더 보기` : '기간 접기', onclick: () => flip('bands') }, kids);
  const short = low && [bands.length > 0 && bandMore(hidden ? `기간 ${hidden}개` : '기간 접기'), drawerButton()];
  const label = h('div.wk-axis', {}, h('span.wk-corner'),
    h('div.wk-gap', {}, bands.length > 0 && (low ? MAX > 0 && h('b', {}, '기간') : lines.length > 1
      ? bandMore(h('b', {}, '기간'), h('small', {}, hidden ? `${hidden}개 더` : '접기'))
      : h('b', {}, '기간'))),
    SLOTS.map(([key, name]) => h('span.s-' + key, {}, name)));
  const grid = h('div.wk-grid', {}, label,
    days.map((d, i) => {
      const bySlot = SLOTS.map(([key]) => cards.filter((e) => e.t.day === d && slotOf(e.t) === key));
      const hidden = SLOTS.reduce((n, [key], j) => n + bySlot[j].length - shownOf(d, key, bySlot[j]).length, 0);
      return column(d, dayHead(d, items[i], times[i], scale, flags[i], { hidden, any: hidden > 0 || isOpen('day:' + d) && bySlot.some((l) => l.length > LIMIT) }), bySlot, data);
    }),
    bandBox);
  const scroller = h('div.wk-scroll', {}, weekSum(data, base, notes, short), grid);
  const root = h(`div.wkv.d-${pref.density}`, { onkeydown: arrows }, h('div.wk-main', {}, scroller, actBar()), drawer(data));
  scroller.addEventListener('scroll', () => { scroll.all = scroller.scrollTop; scroll.left = scroller.scrollLeft; });
  box.replaceChildren(root);
  scroller.scrollTop = scroll.all; scroller.scrollLeft = scroll.left;
}

/** 화살표로 카드 사이를 옮긴다. 위아래는 같은 요일, 좌우는 옆 요일 */
function arrows(ev) {
  const CARDS = 'button:not([disabled]):not(.wk-dh):not(.wk-plus)';
  const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[ev.key], el = ev.target.closest('.wk-slot button');
  if (!d || !el || ev.ctrlKey || ev.metaKey) return;
  const cols = [...ev.currentTarget.querySelectorAll('.wk-col')].map((c) => [...c.querySelectorAll(CARDS)]);
  const i = cols.findIndex((c) => c.includes(el)), j = cols[i].indexOf(el);
  let next;
  if (d[1]) next = cols[i][j + d[1]];
  else for (let k = i + d[0]; k >= 0 && k < 7 && !next; k += d[0]) next = cols[k][Math.min(j, cols[k].length - 1)];
  ev.preventDefault();
  next?.focus();
}

/** 왼쪽 주차 목록: 캘린더에서는 접힌 채 시작한다(layout.mjs) */
const railOpen = () => (narrow() ? !!ui.lo : !!ui.wrail);
function weekStepper(mid) {
  const go = (w) => { setWeek(w); ui.lo = false; ui.scroll.week = 0; paint(); };
  const step = (cls, label, dir, to) => h('button.ib.' + cls, { onclick: () => go(to), 'aria-label': label, title: label, disabled: to < ui.week ? ui.week === 1 : ui.week === 108 }, chevron(dir));
  mid.append(h('button.ib.wk-rail' + (railOpen() ? '.on' : ''), { onclick: () => toggle('l'), 'aria-label': '주차 목록', title: '주차 목록', 'aria-expanded': String(railOpen()) }, mark('weeks')));
  mid.append(step('wk-far-prev', '4주 앞으로', 'back', ui.week - 4), step('wk-prev', '이전 주', 'left', ui.week - 1), h('b.week', {}, `${ui.week}주차`),
    step('wk-next', '다음 주', 'right', ui.week + 1), step('wk-far-next', '4주 뒤로', 'skip', ui.week + 4));
}
const DENSITY = [['brief', '간략히'], ['basic', '기본'], ['detail', '자세히']];
function viewButton(dated) {
  return h('div.fwrap', {}, h('button.btn.soft.wk-view', { 'aria-expanded': String(!!ui.viewset), 'aria-label': '보기 설정', title: '보기 설정', onclick: () => { ui.viewset = !ui.viewset; ui.filters = false; paint(); } }, mark('view'), h('span.long', {}, '보기 설정')),
    ui.viewset && h('div.fpop', { role: 'dialog', 'aria-label': '보기 설정', onkeydown: (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); ui.viewset = false; paint(); } } },
      h('h3', {}, '카드에 보일 것'), h('div.chips.side', { role: 'group', 'aria-label': '보기 밀도' }, DENSITY.map(([k, name]) => h('button' + (pref.density === k ? '.on' : ''), { 'aria-pressed': String(pref.density === k), onclick: () => setPref({ density: k }) }, name))),
      h('h3', {}, '하루 권장 분량(분)'), h('input.wk-rec', { type: 'number', min: 0, max: 120, value: pref.rec || '', placeholder: '정하지 않음', 'aria-label': '하루 권장 분량(분)', onchange: (ev) => setPref({ rec: Math.max(0, Math.round(+ev.target.value || 0)) }) }),
      h('h3', {}, '이 주'), h('button.btn.line.wk-copy', { onclick: () => { ui.viewset = false; paint(); copyWeek(ui.week, dated()); } }, icon('copy'), '주차 복제'),
      h('button.btn.line', { onclick: () => { ui.viewset = false; paint(); } }, '닫기')));
}
/** 보기 줄: 주 옮기기 | 여러 개 · 거르기 · 보기 설정 · 새 이벤트 */
function bar(mid, end) {
  weekStepper(mid);
  const dated = () => entries().filter((e) => { const r = rowOf(e.v); return r?.day !== undefined && Math.floor(r.day / 7) + 1 === ui.week; }).map((e) => e.v.id);
  end.append(
    h('button.btn.soft.wk-multi' + (ui.multi ? '.on' : ''), { 'aria-pressed': String(!!ui.multi), onclick: () => { if (ui.multi) clearPicks(); else { ui.multi = true; if (ui.sel) ui.picks.add(ui.sel); openPane(null); paint(); } } }, mark('check'), h('span.long', {}, '여러 개')),
    filterButton(),
    viewButton(dated),
    h('button.btn.main', { onclick: () => openWriter({ day: ui.day }), 'aria-label': '새 이벤트' }, icon('plus'), h('span.long', {}, '새 이벤트')));
}

setValues((v) => ranked(fxOf(v).rows).slice(0, 3).map((x) => `${NAME[x.who]?.slice(1) ?? whoName[x.who] ?? ''} ${statName(x.stat)} ${spread(x)}`.trim()).join(', '));
// 옮기기 미리보기의 개수도 요일 머리와 같은 셈
counter.day = (d) => inDay(weekData(Math.floor(d / 7) + 1), d).filter((e) => e.place.type !== 'chain').map((e) => e.v.id);
/** 다른 보기에서 고른 것을 풀고 돌아오면 캘린더에서 고르던 이벤트를 다시 연다. 거르기(ui.f)와 보던 자리(ui.scroll.week)는 그대로 남는다 */
let kept = null;
function keep() { kept = ui.sel; }
function enter() {
  if (ui.sel || ui.picks.size || !EV.has(kept)) return false;
  openEvent(kept);
  return true;
}
const weekView = { id: 'week', name: '캘린더', draw, bar, keep, enter };

export { chIcon, fxOf, gradesOf, mark, weekData, weekDetail, weekView };
