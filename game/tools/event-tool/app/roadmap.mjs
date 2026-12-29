// 로드맵 보기: 108주를 한 줄로. 막대(필수 원고 · 조건부 후보), 아래 줄(멤버 · 종류 · 배치 유형), 게임의 경계선, 고른 달의 네 주.
// 셈은 stats.mjs, 지표 값 읽기는 week.mjs의 fxOf. 날은 캘린더와 같은 기준(byWeek).
import { h, icon, iconBtn, svg } from './dom.mjs';
import { DATA, MEMBERS, NAME, WEEK, optsOf } from './data.mjs';
import { setWeek, ui } from './state.mjs';
import { entries, passes } from './entries.mjs';
import { findings } from './check-page.mjs';
import { filterButton } from './weekbar.mjs';
import { setView } from './views.mjs';
import { paint } from './frame.mjs';
import { openWriter } from './writer.mjs';
import { fxOf } from './week.mjs';
import { CHANNELS, clashes, inWeek, chName } from './time.mjs';
import { CHARS_PER_MINUTE, WEEKS, byWeek, cast, chainByWeek, counts, memberStats, summary, timeText, weeksOf, widestFx } from './stats.mjs';

const MONTHS = WEEKS / 4;
const METRICS = [['must', '필수 원고', '예상 읽는 시간'], ['count', '이벤트 수', '카드와 기간'], ['time', '읽는 시간', '모든 채널 · 예상'], ['main', 'STORY 분량', '예상 읽는 시간'], ['lines', '대사 수', '가장 많을 때'], ['answers', '답 수', '가장 많을 때'], ['issues', '겹침 · 오류', '검수에서 센 수']];
const ROWS = [['who', '멤버'], ['ch', '종류'], ['type', '배치 유형']];
const TYPES = [['free', '독립형'], ['fixed', '고정형'], ['chain', '종속형']];
/** 후보 막대는 이 수까지만 높이로 그린다(넘으면 ▲) */
const CAND_CAP = 40;
/** 이 주 수 이상 안 나오면 공백으로 적는다 */
const GAP = 3;
const SPEEDKEY = 'debut.tool.read';
/** 1분에 읽는 글자 수. 이 브라우저에만 남는 값 */
function readSpeed() {
  let n = 0; try { n = +localStorage.getItem(SPEEDKEY); } catch { /* 저장 칸을 못 쓰면 처음 값 */ }
  return n >= 100 && n <= 3000 ? n : CHARS_PER_MINUTE;
}
/** 보기 안에서 고른 것. ui.scroll에 담아 캘린더에 갔다 오거나 새로 고쳐도 남는다 */
function state() {
  const st = (ui.scroll.road ??= {});
  if (st.week === undefined) Object.assign(st, { week: ui.week, unit: 'w', rows: 'who', metric: 'must', multi: false, picks: [], pop: '', view: false, y: 0 });
  return st;
}
/** 폭: [열쇠, 글, 넓게 보는 주 수, 그 구간이 차지하는 몫]. 뒤는 좁게 다 보인다 */
const SPANS = [['12', '1~12주', 12, .7], ['24', '24주', 24, .75], ['108', '108주', WEEKS, 1]];
/** x(w) = 1..w주가 차지하는 몫(0~1), grow(w) = 그 주의 폭 */
function scale(st) {
  const [, , focus, share] = SPANS.find(([k]) => k === (st.span ?? '12'));
  const near = focus < WEEKS ? share / focus : 1 / WEEKS, far = focus < WEEKS ? (1 - share) / (WEEKS - focus) : 0;
  const x = (w) => (w <= focus ? w * near : focus * near + (w - focus) * far);
  const grow = (w) => +(((w <= focus ? near : far) * WEEKS).toFixed(4));
  return { x, grow, sum: (ws) => ws.reduce((n, w) => n + grow(w), 0), far: (w) => w > focus };
}
const monthOf = (w) => Math.floor((w - 1) / 4);
const monthWeeks = (m) => [1, 2, 3, 4].map((i) => m * 4 + i);
const uniq = (list) => [...new Map(list.map((e) => [e.v.id, e])).values()];
const isMust = (e) => e.t.how === 'main' || e.place.type === 'fixed';
/** 게임 규칙의 평가일과 무료 구간(build.mjs가 config/rules.json에서 심는다) */
function marks() {
  const r = DATA.road;
  if (!r) return [];
  const free = Math.floor((r.freeThroughDay + 1) / 7);
  return r.checks.map((c, i) => {
    const week = Math.floor(c.day / 7) + 1;
    return { week, mark: '①②③④⑤'[i], name: c.name, free: week === free, debut: c.debut, text: `${week}주 ${c.name}${week === free ? ' · 여기까지 무료' : ''}${c.debut ? '(떨어지면 데뷔는 뒤로 밀려요)' : ''}` };
  });
}

// ── 셈. 이벤트 · 거르기 · 읽기 속도가 바뀔 때만 다시
let cache = {};
function data() {
  const all = entries(), cpm = readSpeed(), key = JSON.stringify(ui.f) + cpm;
  if (cache.all === all && cache.key === key) return cache;
  const list = all.filter((e) => passes(e, ui.f, ''));
  const fresh = Array.from({ length: WEEKS + 1 }, () => []);
  // 주를 정할 수 없는 조건부 가운데 이 주부터 열리는 것(1주부터 열려 있는 것은 따로)
  for (const e of list) {
    const { how, day } = e.t, w = Math.floor(day / 7) + 1;
    if (e.place.type !== 'chain' && !e.v.old && how !== 'none' && how !== 'chain' && day !== null && !weeksOf(e).length && w > 1 && w <= WEEKS) fresh[w].push(e);
  }
  const members = memberStats(list, MEMBERS.map((m) => m.id), cpm);
  return (cache = { all, key, cpm, list, weeks: byWeek(list), chains: chainByWeek(list), fresh, members, bins: new Map(), issues: null, pool: null, n: counts(all, list) });
}
/** 늘 열려 있는 조건부 후보의 가장 적은 수와 가장 많은 수 */
function pool(d) {
  if (!d.pool) {
    const own = d.list.filter((e) => e.place.type !== 'chain' && !e.v.old);
    const n = Array.from({ length: WEEKS }, (_, i) => inWeek(own, i + 1).open.length);
    d.pool = [Math.min(...n), Math.max(...n)];
  }
  return d.pool;
}
/** 주마다의 겹침(clashes)과 저장을 막는 오류. 처음 볼 때 센다 */
function issuesByWeek(d) {
  if (d.issues) return d.issues;
  const n = Array(WEEKS + 1).fill(0), ids = new Map(d.list.map((e) => [e.v.id, e]));
  for (const c of clashes(d.all)) { const w = Math.floor(c.day / 7) + 1; if (w >= 1 && w <= WEEKS && c.ids.some((id) => ids.has(id))) n[w]++; }
  for (const f of findings()) if (f.group === 'error') for (const w of new Set(f.ids.flatMap((id) => (ids.has(id) ? weeksOf(ids.get(id)) : [])))) n[w]++;
  return (d.issues = n);
}
/** 주 여럿(한 주 · 달 · 고른 주)의 수와 분량. 두 주에 걸친 것은 한 번만 */
function sumOf(d, weeks) {
  const key = weeks.join();
  let s = d.bins.get(key);
  if (!s) {
    const all = uniq(weeks.flatMap((w) => d.weeks[w])), chain = uniq(weeks.flatMap((w) => d.chains[w]));
    const must = all.filter(isMust), fresh = uniq(weeks.flatMap((w) => d.fresh[w]));
    d.bins.set(key, (s = { ...summary(all, d.cpm), all, events: uniq([...all, ...chain]), chain: chain.length, mustCount: must.length, mustTime: summary(must, d.cpm).time, cand: all.length - must.length + fresh.length }));
  }
  return s;
}
/** 막대 값 { min, max } */
function value(d, weeks, metric) {
  if (metric === 'issues') { const n = weeks.reduce((a, w) => a + issuesByWeek(d)[w], 0); return { min: n, max: n }; }
  const s = sumOf(d, weeks);
  if (metric === 'count') return { min: s.count, max: s.count };
  return { must: s.mustTime, time: s.time, main: s.main, lines: s.lines, answers: s.answers }[metric];
}
const range = ({ min, max }, unit) => (min === max ? `${max}${unit}` : `${min}~${max}${unit}`);
const valueText = (v, metric) => (['must', 'time', 'main'].includes(metric) ? timeText(v) : range(v, metric === 'lines' ? '줄' : '개'));
const keyOf = (e, rows) => (rows === 'ch' ? e.ch : e.place.type);
/** 아래 줄 한 칸의 수. key = 멤버 id · 채널 · 배치 유형 */
function laneCount(d, weeks, rows, key) {
  if (rows === 'who') { const m = d.members.find((x) => x.id === key); return weeks.reduce((n, w) => n + m.weeks[w], 0); }
  const s = sumOf(d, weeks); // 종류는 종속형을 빼고 센다(캘린더와 같은 수)
  return (rows === 'ch' ? s.all : s.events).filter((e) => keyOf(e, rows) === key).length;
}
const lanes = (rows) => (rows === 'who' ? MEMBERS.filter((m) => !ui.f.who || ui.f.who === m.id).map((m) => [m.id, m.name])
  : rows === 'ch' ? CHANNELS.filter((c) => !ui.f.ch || ui.f.ch === c).map((c) => [c, chName(c)]) : TYPES.filter(([k]) => !ui.f.place || ui.f.place === k));
/** 주의 이벤트 수. 종속형은 따로(캘린더와 같은 꼴) */
const countText = (s) => `${s.count}개${s.chain ? ` · 종속형 ${s.chain}` : ''}`;
/** 고른 칸의 한 줄 설명. 올리거나 누르면 바뀐다 */
function infoText(d, st, weeks) {
  const s = sumOf(d, weeks), name = weeks.length > 1 ? `${monthOf(weeks[0]) + 1}달(${weeks[0]}~${weeks.at(-1)}주)` : `${weeks[0]}주`;
  const extra = st.metric === 'must' ? '' : ` · ${METRICS.find(([k]) => k === st.metric)[1]} ${valueText(value(d, weeks, st.metric), st.metric)}`;
  const rows = lanes(st.rows).map(([k, t]) => [t, laneCount(d, weeks, st.rows, k)]).filter(([, n]) => n).map(([t, n]) => `${t} ${n}`);
  const mark = weeks.length === 1 && marks().find((m) => m.week === weeks[0]);
  return [h('b', {}, name), mark ? ` ${mark.mark} ${mark.name}${mark.free ? ' · 여기까지 무료' : ''} ·` : '', ` ${countText(s)} · 필수 ${s.mustCount}개 ${timeText(s.mustTime)} · 후보 ${s.cand}개${extra}${rows.length ? ' │ ' + rows.join(' · ') : ''}`];
}

// ── 가기
function toWeek(w) { setWeek(w); ui.scroll.week = 0; setView('week'); }
function toList(f) { state().pop = ''; Object.assign(ui.f, f); ui.lmode = 'table'; ui.scroll.list = 0; setView('list'); }

// ── 그리기
let box = null;
/** 상태를 바꾸고 다시 그린다. 같은 단추에 초점을 돌려 둔다 */
function change(more) {
  const at = document.activeElement?.closest?.('[data-at]')?.dataset.at;
  if (more) Object.assign(state(), more);
  paint();
  if (at) document.querySelector(`[data-at="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
}
const seg = (label, list, on, pick) => h('div.rd-seg', { role: 'group', 'aria-label': label }, list.map(([k, t]) => h('button' + (k === on ? '.on' : ''), { 'data-at': label + k, 'aria-pressed': String(k === on), onclick: () => pick(k) }, t)));
function selectWeek(w, shift) {
  const st = state();
  if (!st.multi) return change({ week: w });
  let picks = st.picks.includes(w) ? st.picks.filter((x) => x !== w) : [...st.picks, w];
  if (shift && st.picks.length) {
    const from = st.picks.at(-1), between = Array.from({ length: Math.abs(w - from) + 1 }, (_, i) => Math.min(from, w) + i);
    picks = [...new Set([...st.picks, ...between])].filter((x) => x !== w).concat(w);
  }
  change({ week: w, picks });
}

/** 막대 한 줄. 진한 몸통 = 가장 적을 때, 빗금 = 가장 많을 때까지의 폭 */
function bars(cls, values, cap, grows) {
  const top = Math.max(1, cap ?? Math.max(...values.map((v) => v.max)));
  const pct = (n) => (n ? Math.max(4, (Math.min(n, top) / top) * 100) : 0);
  return h('div.rd-bars.' + cls, {}, values.map((v, k) => h('i' + (v.max > top ? '.clip' : '') + (grows[k].far ? '.far' : ''), { style: `flex:${grows[k].grow} 1 0` },
    v.min ? h('b', { style: `height:${pct(v.min)}%` }) : null, v.max > v.min ? h('s', { style: `bottom:${pct(v.min)}%;height:${pct(v.max) - pct(v.min)}%` }) : null,
    v.max > top ? h('em', {}, String(v.max)) : null)));
}
/** 멤버 줄: 접어도 주 단위 그대로(공백의 주 수가 같게). 나온 주는 채우고, 오래 비면 「n주 공백」 */
function presence(d, id, sc) {
  const m = d.members.find((x) => x.id === id), out = [];
  for (let w = 1; w <= WEEKS;) {
    let next = w; while (next <= WEEKS && !m.weeks[next] === !m.weeks[w]) next++;
    if (m.weeks[w]) for (let k = w; k < next; k++) out.push(h('i.on', { style: `grid-column:${k}` }));
    else if (next - w >= GAP) out.push(h('i.gap', { style: `grid-column:${w}/${next}` }, h('span', {}, `${next - w}주 공백`)));
    w = next;
  }
  return h('div.rd-pres', { style: `grid-template-columns:${Array.from({ length: WEEKS }, (_, i) => `minmax(0,${sc.grow(i + 1)}fr)`).join(' ')}` }, out);
}
const row = (cls, label, sub, body, img) => h('div.rd-r.' + cls, {}, h('span.rd-l', {}, h('b', {}, img && h('img.rd-face', { src: img, alt: '' }), label), sub && h('small', {}, sub)), h('div.rd-p', {}, body));

function timeline(d, st, info, width) {
  const size = st.unit === 'w' ? 1 : 4, bins = Array.from({ length: WEEKS / size }, (_, i) => (size === 1 ? [i + 1] : monthWeeks(i)));
  const metric = METRICS.find(([k]) => k === st.metric);
  const binOf = (w) => Math.floor((w - 1) / size), sc = scale(st);
  /** 칸 i의 왼쪽 몫 */
  const left = (i) => sc.x(Math.min(WEEKS, i * size));
  const at = (w) => `${left(binOf(w) + 1) * 100}%`;
  const grows = bins.map((ws) => ({ grow: sc.sum(ws), far: sc.far(ws[0]) }));
  const kind = (m) => (m.free ? '.free' : m.debut ? '.debut' : '');
  const cand = bins.map((ws) => { const n = sumOf(d, ws).cand; return { min: n, max: n }; });
  const lane = lanes(st.rows).map(([k, name]) => {
    if (st.rows === 'who') {
      const m = d.members.find((x) => x.id === k);
      return row('mem', name, m.gap >= GAP ? `공백 최장 ${m.gap}주` : '', presence(d, k, sc), DATA.faces?.[k]);
    }
    const n = bins.map((ws) => laneCount(d, ws, st.rows, k));
    return row('mem', name, `최대 ${Math.max(...n)}개`, bars('lane', n.map((x) => ({ min: x, max: x })), undefined, grows));
  });
  const plot = h('div.rd-tl', {},
    h('div.rd-r.flags', { 'aria-hidden': 'true' }, h('span.rd-l'), h('div.rd-p', {}, marks().map((m) => h('em' + kind(m), { style: `left:${at(m.week)}` }, m.mark)))),
    row('big.must', metric[1], metric[2], bars('must', bins.map((ws) => value(d, ws, st.metric)), undefined, grows)),
    row('big.cand', '조건부 후보', '그 주에 걸리는 것', bars('cand', cand, Math.max(1, Math.min(CAND_CAP * size, Math.max(...cand.slice(1).map((v) => v.max)))), grows)),
    lane,
    h('div.rd-lines', { 'aria-hidden': 'true' }, marks().map((m) => h('i' + kind(m), { style: `left:${at(m.week)}` }))));
  // 그림 위 한 장: 올리면 수가 보이고, 누르면 그 달을 편다
  const place = (el, i, n = 1) => { el.style.left = `${left(i) * 100}%`; el.style.width = `${(left(i + n) - left(i)) * 100}%`; };
  const cursor = h('i.rd-cur', { hidden: true }), sel = h('i.rd-sel');
  const picks = st.picks.map((w) => { const el = h('i.rd-pick'); place(el, binOf(w)); return el; });
  place(sel, binOf(monthWeeks(monthOf(st.week))[0]), 4 / size);
  let hover = binOf(st.week);
  const show = (i) => { hover = i; place(cursor, i); cursor.hidden = false; info.replaceChildren(...infoText(d, st, bins[i])); };
  const indexAt = (ev) => { const r = hit.getBoundingClientRect(), p = (ev.clientX - r.left) / r.width; const i = bins.findIndex((_, k) => p < left(k + 1)); return p < 0 ? 0 : i < 0 ? bins.length - 1 : i; };
  const hit = h('div.rd-hit', {
    tabIndex: 0, role: 'group', 'aria-label': '108주 그림. 좌우 화살표로 옮기고 Enter로 골라요', 'data-at': 'hit',
    onpointermove: (ev) => show(indexAt(ev)), onpointerdown: (ev) => show(indexAt(ev)),
    onclick: (ev) => selectWeek(bins[ev.detail ? indexAt(ev) : hover][0], ev.shiftKey),
    onkeydown: (ev) => {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4 / size, ArrowDown: 4 / size }[ev.key];
      if (step) { ev.preventDefault(); show(Math.min(bins.length - 1, Math.max(0, hover + step))); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); selectWeek(bins[hover][0], ev.shiftKey); }
    },
  }, sel, picks, cursor);
  plot.append(hit);
  // 달 단추. 좁은 달은 묶어 누르는 자리를 44px로 지킨다
  const month = monthOf(st.week), groups = [];
  const px = (from, to) => (sc.x((to + 1) * 4) - sc.x(from * 4)) * width;
  for (let from = 0; from < MONTHS;) {
    let to = from;
    while (to < MONTHS - 1 && px(from, to) < 44.1) to++;
    if (px(from, to) < 44.1 && groups.length) { groups.at(-1)[1] = to; break; }
    groups.push([from, to]); from = to + 1;
  }
  const months = groups.map(([from, to], i) => {
    const on = month >= from && month <= to;
    const name = from === to ? `${from + 1}달` : `${from + 1}~${to + 1}달`;
    // 고른 묶음을 다시 누르면 묶음 안의 다음 달
    const next = on && month < to ? month + 1 : from;
    const grow = sc.sum(Array.from({ length: (to - from + 1) * 4 }, (_, k) => from * 4 + k + 1));
    return h('button' + (on ? '.on' : ''), { 'data-at': 'mo' + i, style: `flex:${grow} 1 0`, 'aria-pressed': String(on), 'aria-label': on && from !== to ? `${name}, 지금 ${month + 1}달. 누르면 ${next + 1}달` : name, onclick: () => change({ week: monthWeeks(next)[0] }) },
      from === to ? name : `${from + 1}~${to + 1}`, on && from !== to && h('small', {}, `지금 ${month + 1}달`));
  });
  return [plot, h('div.rd-r.axis', {}, h('span.rd-l'), h('div.rd-months', { role: 'group', 'aria-label': '달' }, months))];
}

/** 지표 이름과 폭. 여러 답 · 여러 이벤트는 더하지 않는다 */
const STAT_NAME = { rapport: '신뢰', chemi: '호감', guard: '경계', cash: '잔고', boss: '대표 신임', combi: '콤비', crack: '크랙' };
const statName = (id) => STAT_NAME[id] ?? DATA.stats.find((s) => s.id === id)?.name ?? '지운 지표';
const signed = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + -n : '0');
function changes(list, max) {
  const size = (x) => Math.max(Math.abs(x.min), Math.abs(x.max));
  const top = widestFx(list.map((e) => fxOf(e.v))).sort((a, b) => !!a.later - !!b.later || size(b) - size(a));
  const who = { all: '모두 ', each: '그 멤버 ', two: '둘 ' };
  const one = (x) => `${x.later ? `나중에 ${x.later}% ` : ''}${NAME[x.who] ? NAME[x.who].slice(1) + ' ' : who[x.who] ?? ''}${statName(x.stat)} ${x.min === x.max ? signed(x.max) : `${signed(x.min)}~${signed(x.max)}`}${x.stat === 'cash' ? '만' : ''}`;
  return { rows: (max ? top.slice(0, max) : top).map(one), rest: max ? Math.max(0, top.length - max) : 0 };
}
const tallyText = (events, rows, list) => list.map(([k, t]) => [t, events.filter((e) => keyOf(e, rows) === k).length]).filter(([, n]) => n).map(([t, n]) => `${t} ${n}`).join(' · ');
const asksOf = (e) => !!e.v.pages && optsOf(e.v).some((o) => o.id !== 'line');
/** 이 주에 비어 있는 날, 안 나오는 멤버 */
function emptyOf(d, w, s) {
  const days = [...WEEK].filter((_, i) => { const day = (w - 1) * 7 + i; return !s.all.some((e) => e.t.day <= day && (e.t.until ?? e.t.day) >= day); });
  const who = d.members.filter((m) => (!ui.f.who || ui.f.who === m.id) && !m.weeks[w]).map((m) => NAME[m.id]);
  return [days.length > 0 && days.length < 7 && `빈 날 ${days.join('·')}`, who.length > 0 && `안 나옴 ${who.join('·')}`].filter(Boolean).join(' · ');
}

/** 고른 달의 네 주: 주차와 분량 / 종류 상자 / 답 · 조건부 · 빈 곳. 나머지는 눌러서 */
function zoom(d, st, info) {
  const month = monthOf(st.week), checks = marks();
  const cards = monthWeeks(month).map((w) => {
    const s = sumOf(d, [w]), m = checks.find((x) => x.week === w), picked = st.picks.includes(w), asks = s.all.filter(asksOf).length, empty = emptyOf(d, w, s);
    const show = () => info.replaceChildren(...infoText(d, st, [w]));
    const text = `${w}주, ${countText(s)}, 필수 ${s.mustCount}개 ${timeText(s.mustTime)}, 후보 ${s.cand}개, 답 필요 ${asks}개${m ? `, ${m.name}` : ''}. ${st.multi ? (picked ? '골랐음' : '누르면 비교에 넣어요') : '누르면 캘린더'}`;
    const click = (ev) => {
      if (st.multi || ev.shiftKey || ev.ctrlKey || ev.metaKey) { st.multi = true; selectWeek(w, ev.shiftKey); } else { st.week = w; toWeek(w); }
    };
    const kinds = CHANNELS.map((c) => [c, s.all.filter((e) => e.ch === c).length]).filter(([, n]) => n);
    return h(`button.rd-z${w === st.week ? '.on' : ''}${w === ui.week ? '.now' : ''}${picked ? '.pick' : ''}`, { 'data-at': 'w' + w, 'data-w': w, 'aria-label': text, 'aria-pressed': st.multi ? String(picked) : null, onclick: click, onpointerenter: show, onfocus: show },
      h('b', {}, `${picked ? '✓ ' : ''}${w}주`, h('span', {}, `필수 ${s.mustCount}개 ${timeText(s.mustTime)}`), m && h('em', {}, m.mark, h('span', {}, ` ${m.name}`))),
      h('span.rd-k', {}, h('span.rd-all', {}, `${s.count}개`), kinds.map(([c, n]) => h('span.kbox.c-' + c, { title: `${chName(c)} ${n}개` }, h('i', {}, chName(c) + ' '), String(n)))),
      h('span.rd-x', {}, [`답 필요 ${asks}`, `조건부 최대 ${s.cand}`, empty].filter(Boolean).join(' · ')));
  });
  return h('div.rd-zoom', { role: 'group', 'aria-label': `${month + 1}달의 네 주` }, cards,
    h('button.btn.main.rd-more', { 'data-at': 'detail', onclick: () => change({ pop: 'detail' }) }, icon('next'), h('span', {}, `${month + 1}달 자세히`)));
}

const HEAD = ['주', '이벤트', '필수', '후보', '읽는 시간(예상)', 'STORY(예상)', '대사', '답', '겹침 · 오류'];
function table(d, weeks, label) {
  const issues = issuesByWeek(d);
  const cells = (s, n) => [s.chain ? `${s.count} · 종속형 ${s.chain}` : s.count, `${s.mustCount} · ${timeText(s.mustTime)}`, s.cand, timeText(s.time), timeText(s.main), range(s.lines, ''), range(s.answers, ''), n].map((x) => h('td', {}, String(x)));
  return h('div.rd-wide', {}, h('table.rd-table', {}, h('thead', {}, h('tr', {}, HEAD.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', {}, weeks.map((w) => h('tr', {}, h('th', { scope: 'row' }, h('button.rd-link', { onclick: () => { state().pop = ''; toWeek(w); }, 'aria-label': `${w}주 캘린더` }, `${w}주`)), cells(sumOf(d, [w]), issues[w]))),
      weeks.length > 1 && h('tr.all', {}, h('th', { scope: 'row' }, label), cells(sumOf(d, weeks), weeks.reduce((n, w) => n + issues[w], 0))))));
}
/** 고른 달의 표 · 고른 주의 종류 · 배치 유형 · 멤버별 수(누르면 목록) · 바뀌는 수치 */
function detailPanel(d, st) {
  const month = monthOf(st.week), w = st.week, { events, all } = sumOf(d, [w]);
  // 수는 종속형을 빼고 세고, 있으면 따로 적는다
  const chips = (title, list, has, filter, base = all) => h('div.rd-chips', { role: 'group', 'aria-label': title }, h('span', {}, title), list.map(([k, t]) => {
    const n = base.filter((e) => has(e, k)).length, extra = base === all ? events.filter((e) => has(e, k)).length - n : 0;
    const text = `${t} ${n}${extra ? ` · 종속형 ${extra}` : ''}`;
    return n + extra > 0 && h('button.rd-chip', { onclick: () => toList(filter(k)), 'aria-label': `${w}주 ${text} 목록` }, text);
  }));
  const note = (label, list) => h('p.rd-note', {}, h('b', {}, label + ' '), changes(list).rows.join(' · ') || '없음');
  return [`${month + 1}달 자세히`, [
    table(d, monthWeeks(month), `${month + 1}달`),
    h('div.rd-weeks', {}, seg('주', monthWeeks(month).map((x) => [x, `${x}주`]), w, (x) => change({ week: x }))),
    chips('종류', CHANNELS.map((c) => [c, chName(c)]), (e, k) => e.ch === k, (ch) => ({ ch, week: w })),
    chips('배치 유형', TYPES, (e, k) => e.place.type === k, (place) => ({ place, week: w }), events),
    chips('멤버', MEMBERS.map((m) => [m.id, m.name]), (e, k) => cast(e.v).named.includes(k), (who) => ({ who, week: w })),
    note(`${w}주 바뀌는 수치`, events),
    note(`${month + 1}달 바뀌는 수치`, sumOf(d, monthWeeks(month)).events),
    h('p.rd-note', {}, '수치는 한 이벤트에서 가장 크게 바뀌는 폭이에요. 여러 답과 여러 이벤트를 더하지 않았어요.'),
  ]];
}
/** 멤버마다의 전체 수 */
function memberPanel(d) {
  const all = d.members.reduce((n, m) => n + m.lines, 0);
  const cols = ['멤버', '등장', '대사 있는 것', '이름만', '개인', '단체', '답 있는 것', '대사', '대사 몫', '말하는 시간(예상)', '마지막 등장', '가장 긴 공백'];
  const rows = d.members.filter((m) => !ui.f.who || ui.f.who === m.id).map((m) => h('tr', {},
    h('th', { scope: 'row' }, h('button.rd-link', { onclick: () => toList({ who: m.id, week: '' }), 'aria-label': `${NAME[m.id]} 이벤트 목록` }, NAME[m.id])),
    [m.events, m.spoke, m.silent, m.solo, m.group, m.asks, m.lines, `${all ? Math.round((m.lines / all) * 100) : 0}%`, timeText({ min: m.seconds, max: m.seconds }), m.last ? `${m.last}주` : '없음', m.gap ? `${m.gap}주 (${m.gapFrom}주부터)` : '없음'].map((x) => h('td', {}, String(x)))));
  return ['멤버 수치', [
    h('div.rd-wide', {}, h('table.rd-table', {}, h('thead', {}, h('tr', {}, cols.map((c) => h('th', { scope: 'col' }, c)))), h('tbody', {}, rows))),
    h('p.rd-note', {}, '대사 수와 말하는 시간은 갈림을 모두 가장 길게 지났을 때예요. 마지막 등장과 공백은 주가 정해진 것만 셌어요.'),
  ]];
}
function panel(d, st) {
  const [title, body] = st.pop === 'members' ? memberPanel(d) : detailPanel(d, st);
  const shut = () => change({ pop: '' });
  return h('div.rd-pop', { role: 'dialog', 'aria-label': title, onkeydown: (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); shut(); } } },
    h('div.rd-ph', {}, h('h2', {}, title), iconBtn('x', '자세히 닫기', shut, 'btn.sq', { 'data-at': 'shut' })), h('div.rd-pb', {}, body));
}

function draw(el) {
  box = el;
  const st = state(), d = data();
  const width = el.clientWidth - (el.clientWidth < 1000 ? 60 + 16 : 132 + 32);
  const info = h('p.rd-info', { role: 'status' }, infoText(d, st, [st.week]));
  const [plot, axis] = timeline(d, st, info, width);
  const n = d.n, filtered = n.shown !== n.total, num = (x) => x.toLocaleString('ko');
  const none = d.list.filter((e) => !e.v.old && !weeksOf(e).length).length; // 날이 없거나 이레보다 긴 것
  const top = h('div.rd-top', {},
    seg('폭', SPANS.map(([k, t]) => [k, t]), st.span ?? '12', (span) => change({ span })),
    h('button.btn.soft' + (st.multi ? '.on' : ''), { 'data-at': 'multi', 'aria-pressed': String(st.multi), onclick: () => change({ multi: !st.multi, picks: [] }) }, '여러 주 비교'),
    h('button.rd-help', { 'data-at': 'help', 'aria-label': '그림 설명', 'aria-expanded': String(!!st.help), onclick: () => change({ help: !st.help }) }, h('b', {}, '?')),
    h('button.rd-open', { onclick: () => toList({ week: 'none' }) }, `주를 정할 수 없는 것 ${num(none)}개`));
  // 색 설명만 늘 보이고, 나머지는 「?」로 편다
  const key = h('div.rd-key' + (st.help ? '.all' : ''), {},
    h('span.k', {}, h('i.must'), METRICS.find(([k]) => k === st.metric)[1]), h('span.k', {}, h('i.hatch'), '갈림의 폭'), h('span.k', {}, h('i.cand'), '조건부 후보(▲ 더 많음)'),
    marks().map((m) => h('span.mk.more', {}, `${m.mark} ${m.text}`)),
    st.rows === 'who' && h('span.more', {}, '공백 = 주가 정해진 이벤트가 없는 기간(조건부 후보는 있어요)'),
    h('span.total' + (filtered ? '' : '.more'), {}, `전체 ${num(n.total)}개 = 게임에 나오는 ${num(n.live)} + 옛 저장 ${n.old}${filtered ? ` · 거른 결과 ${num(n.shown)}개` : ''} · 늘 열려 있는 후보 ${pool(d).map(num).join('~')}개는 막대에 없어요`));
  const scroll = h('div.rd-scroll', { onscroll: () => { st.y = scroll.scrollTop; } }, top, key, plot, axis);
  const cmp = st.multi && h('div.rd-cmp', { role: 'region', 'aria-label': '고른 주 비교' }, st.picks.length
    ? table(d, [...st.picks].sort((a, b) => a - b), `합계 ${st.picks.length}주`)
    : h('p.rd-note', {}, '비교할 주를 그림이나 아래 네 주에서 골라 주세요. Shift를 누르면 사이의 주까지 골라요.'));
  el.replaceChildren(h('div.rd', {}, scroll, cmp, info, zoom(d, st, info), st.pop && panel(d, st)));
  scroll.scrollTop = st.y ?? 0;
}

const eye = () => { const s = svg('svg', { viewBox: '0 0 24 24', class: 'i', 'aria-hidden': 'true' }); s.append(svg('path', { d: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z' })); return s; };
/** 보기 줄 오른쪽: 거르기 · 보기 설정 · 새 이벤트 */
function bar(mid, end) {
  const st = state();
  const settings = h('div.fwrap', {},
    h('button.btn.soft', { 'data-at': 'view', 'aria-label': '보기 설정', 'aria-expanded': String(!!st.view), onclick: () => change({ view: !st.view }) }, eye(), h('span.long', {}, '보기 설정')),
    st.view && h('div.fpop', { role: 'dialog', 'aria-label': '보기 설정' }, h('div.sh', {}, h('b', {}, '보기 설정'), iconBtn('x', '보기 설정 닫기', () => change({ view: false }))),
      h('div.rd-set', {}, '한 칸', seg('단위', [['w', '주마다'], ['m', '달로 접기']], st.unit, (unit) => change({ unit }))),
      h('div.rd-set', {}, '아래 줄', seg('아래 줄', ROWS, st.rows, (rows) => change({ rows }))),
      h('label.rd-set', {}, '위 막대에 보일 것', h('select', { 'aria-label': '막대 기준', 'data-at': 'metric', onchange: (ev) => change({ metric: ev.target.value }) }, METRICS.map(([k, t]) => h('option', { value: k, selected: k === st.metric }, t)))),
      h('label.rd-set', {}, '1분에 읽는 글자 수', h('input', { type: 'number', min: 100, max: 3000, step: 50, value: readSpeed(), 'aria-label': '1분에 읽는 글자 수', 'data-at': 'speed', onchange: (ev) => { try { localStorage.setItem(SPEEDKEY, ev.target.value); } catch { /* 못 남기면 처음 값 */ } change(); } })),
      h('button.btn.soft.rd-mem', { 'data-at': 'members', onclick: () => change({ pop: 'members', view: false }) }, '멤버 수치 보기')));
  end.append(filterButton(), settings, h('button.btn.main', { onclick: () => openWriter({ day: (state().week - 1) * 7 }), 'aria-label': '새 이벤트' }, icon('plus'), h('span.long', {}, '새 이벤트')));
}
addEventListener('resize', () => { if (box?.isConnected && ui.page === '이벤트' && ui.view === 'road') paint(); });

const roadView = { id: 'road', name: '로드맵', draw, bar };

export { readSpeed, roadView };
