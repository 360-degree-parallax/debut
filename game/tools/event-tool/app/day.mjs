// 「타임라인」 보기: 가로 = 시각, 세로 = 채널 줄. 셈은 time.mjs, 옮기기는 seat.mjs, 고르기 · 새 이벤트는 select.mjs를 쓴다.
import { $, h, icon, svg, toast } from './dom.mjs';
import { SPOTS, WEEK } from './data.mjs';
import { setDay, ui, undo } from './state.mjs';
import { REV } from './model.mjs';
import { entries, entry, followersOf, passes } from './entries.mjs';
import { moveEvents, rowOf, whyNot } from './seat.mjs';
import { choose, openEvent } from './select.mjs';
import { openWriter } from './writer.mjs';
import { placeBadge } from './badge.mjs';
import { filterButton } from './weekbar.mjs';
import { chevron } from './move.mjs';
import { paint } from './frame.mjs';
import { onView } from './views.mjs';
import { AT, BAND_START, CHANNELS, HOURS, before, bundle, clashes, conditional, forks, move, onDay, stack, toMinute, toTime, chName } from './time.mjs';
import { orderPanel } from './order.mjs';
import { dayFacts, drawTable, split } from './daytable.mjs';
import { hooks } from './panel.mjs';

const ZOOMS = [[0, '하루 맞춤'], [60, '1시간'], [30, '30분'], [15, '15분'], [5, '5분']];
/** 눈금 하나의 폭. 1시간은 07~22시가 들어오게 화면에 맞춘다 */
const TICK = { 30: 75, 15: 70, 5: 60 };
const CARD_W = { 0: 140, 60: 160, 30: 180, 15: 210, 5: 210 };
const HOLD = 350;
const CARD_H = 48, GAP = 4, FIRST = 420, LATE = 1320;
/** 한 줄에 이보다 많이 겹치면 개수로 묶는다 · 「있는 구간만」에서 빈 한 시간의 폭 */
const MAXL = 3, EMPTY_W = 20;
/** 시간대 띠의 시작. time.mjs의 spotFor가 분을 시간대로 가르는 자리와 같다 */
const BANDS = [['morning', FIRST], ['start', 600], ['noon', 660], ['end', 900], ['night', 1080]];
const WEEKEND = [['morning', FIRST], ['night', 1080]];
const weekend = (d) => d % 7 > 4;
const dayName = (d) => `${Math.floor(d / 7) + 1}주 ${WEEK[d % 7]}요일`;
const narrow = () => innerWidth < 1000;
const PATHS = {
  POST: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 7l8 6 8-6',
  flag: 'M6 21V4M6 4.5h12l-3 4 3 4H6',
  서브: 'M6 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M18 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M6 9v3a6 6 0 0 0 6 6h3',
  lock: 'M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM8 11V7a4 4 0 0 1 8 0v4',
  warn: 'M12 3L2 20h20zM12 10v4M12 17v.1',
};
const pic = (n) => (PATHS[n] ? Object.assign(svg('svg', { viewBox: '0 0 24 24', class: 'i', 'aria-hidden': 'true' }), { innerHTML: `<path d="${PATHS[n]}"/>` }) : icon(n));

let clashCache = { rev: -1 };
function clashData() {
  if (clashCache.rev !== REV) clashCache = { rev: REV, list: clashes(entries()), forks: forks(entries()) };
  return clashCache;
}
const clashList = () => clashData().list;

// ── 무엇을 어디에
const isChain = (e) => e.place.type === 'chain';
// 시간축의 줄: STORY와 WORK는 한 줄에서 본다(상자로 가른다)
const LANES = CHANNELS.filter((c) => c !== '활동');
const lane = (e) => (e.ch === '활동' ? '본편' : e.ch);
const laneName = (ch) => (ch === '본편' ? `${chName('본편')}·${chName('활동')}` : chName(ch));
const badge = (e) => e.place.type !== 'free' && placeBadge(e.v);
/** 답에 게임 속 마감이 있으면 그 분(「4시간 안에 답」). 넘기면 다음 날 */
const dueAt = (it) => { const h = /(\d+)시간 안에 답/.exec(it.e.v.when ?? ''); return h ? it.m + +h[1] * 60 : null; };
/** 이 날의 것: at = 시간축 카드, chips = 시각 없이 나오는 것, kids = 앞 카드에 접힌 것 */
function collect(day, f = ui.f) {
  const all = entries().filter((e) => !e.v.old && passes(e, f, '')), { cards, bands } = onDay(all, day);
  const here = new Set([...cards, ...bands].map((e) => e.v.id)), kids = new Map(), at = [], chips = new Map();
  const chip = (e, kind) => { const k = kind + '|' + lane(e); (chips.get(k) ?? chips.set(k, []).get(k)).push(e); };
  // 종속형은 거슬러 올라가 이 날에 보이는 독립형 · 고정형 카드에 접는다. 없으면 제 카드로
  const shownParent = (e) => {
    for (let p = e.place.from?.id, i = 0; p && i < 20; i++) { const up = entry(p); if (!up) break; if (here.has(p) && !isChain(up)) return p; p = up.place.from?.id; }
    return null;
  };
  const nest = (e) => { const p = isChain(e) && shownParent(e); if (p) (kids.get(p) ?? kids.set(p, []).get(p)).push(e); return !!p; };
  for (const e of cards) {
    if (nest(e)) continue;
    const { minute, spot } = e.t;
    if (minute !== null) at.push({ e, m: minute, stage: false });
    else if (spot) at.push({ e, m: e.t.send ? AT[spot] : BAND_START[spot] ?? BAND_START.night, stage: true });
    else chip(e, '시각 미정');
  }
  for (const e of bands) if (!nest(e)) chip(e, '기간');
  // 이레보다 긴 기간도 이 날에 걸쳐 있으면 기간이다. 날 없이 조건만 있는 것은 따로 모은다
  const cond = [];
  for (const e of all) {
    if (isChain(e)) continue;
    const { how, day: from, until, spot } = e.t;
    if (how !== 'none' && from !== null && from <= day && until - from > 6 && until >= day) chip(e, '기간');
    else if (how === 'cond' && from === null && spot) cond.push(e);
  }
  // 날이 없는 종속형도 앞 카드에 접는다
  for (const id of here) {
    if (isChain(entry(id))) continue;
    const have = new Set((kids.get(id) ?? []).map((e) => e.v.id));
    for (const f of followersOf(id)) { const e = entry(f); if (e && !have.has(f) && !here.has(f) && e.t.day === null && passes(e, f, '')) (kids.get(id) ?? kids.set(id, []).get(id)).push(e); }
  }
  return { at, chips, kids, cond };
}
// ── 화면 상태. 보던 자리 · 눈금은 ui.scroll.day에 남는다
const view = () => { const v = ui.scroll.day ??= {}; v.mode ??= 'table'; v.zoom ??= 0; v.left ??= FIRST; v.top ??= 0; return v; };
const axisOn = () => view().mode === 'axis';
hooks.facts = (v) => (ui.view === 'day' ? dayFacts(v) : null);
/** 채널 차례. 저장된 차례에 없는 채널은 뒤에 붙인다 */
const channels = () => { const o = (view().order ?? []).filter((c) => LANES.includes(c)); return [...o, ...LANES.filter((c) => !o.includes(c))]; };
/**
 * 가로축: 분 → x, x → 분. busy면 이벤트가 없는 시간은 좁게 접는다(at의 카드가 덮는 시간만 제 폭).
 */
function axis(px, at, busy, cardW) {
  if (!busy || !at.length) return { x: (m) => Math.round(m * px * 10) / 10, inv: (p) => p / px, width: Math.round(1440 * px), used: null };
  const used = Array(24).fill(false);
  for (const { m } of at) for (let k = Math.floor(m / 60); k <= Math.min(23, Math.floor((m + cardW / px) / 60)); k++) used[k] = true;
  const w = used.map((u) => (u ? 60 * px : EMPTY_W)), start = [0];
  for (const n of w) start.push(start.at(-1) + n);
  return {
    used, width: Math.round(start[24]),
    x: (m) => { const k = Math.min(23, Math.max(0, Math.floor(m / 60))); return Math.round((start[k] + ((m - k * 60) / 60) * w[k]) * 10) / 10; },
    inv: (p) => { let k = 0; while (k < 23 && p >= start[k + 1]) k++; return k * 60 + ((p - start[k]) / w[k]) * 60; },
  };
}
let open = null; // 열린 「시각 없는 것」 · 「이어짐」 칸: { key }
let pend = null; // 글쇠로 옮기는 중: { id, minute }
let drag = null;
let zoomTo = null; // 눈금을 바꾼 뒤 가운데에 둘 시각
let lastSel = null, jumpOpen = false, menuOpen = false, geo = null;
let wide = new Set(), wideDay = -1; // 묶음을 펼친 채널(날이 바뀌면 접는다)

/** 가운데에 보이는 시각(분) */
const centerNow = () => (geo ? geo.inv(geo.sc.scrollLeft + geo.viewW() / 2) : null);
function setZoom(z) {
  const v = view(); if (v.zoom === z) return;
  zoomTo = v.zoom ? centerNow() : null; v.zoom = z; paint(); // 하루 맞춤에서 나오면 보던 자리로
}
function goDay(d) { pend = null; open = null; setDay(d); paint(); }
function goTime(minute) {
  if (!geo) return;
  geo.sc.scrollLeft = geo.x(minute) - geo.viewW() / 2;
}

// ── 옮기기
const spotAfter = (e, minute) => move(rowOf(e.v), { minute }).spot;
/** 끌기 · 글쇠 미리보기 글. 장면의 분은 보이는 시각일 뿐이라 언제 나오는지를 함께 적는다 */
function preview(e, minute) {
  const spot = spotAfter(e, minute), why = whyNot(e.v.id, { minute });
  if (why) return { bad: true, head: toTime(minute), body: why };
  const n = followersOf(e.v.id).length;
  const body = e.t.send ? `${toTime(minute)}이 지나면 도착해요` : `${SPOTS[spot] ?? '밤'}에 나와요`;
  const same = !e.t.send && spot === rowOf(e.v)?.spot;
  return { bad: false, head: `${toTime(minute)} · ${body}`, body: [same && '표시 시각만 바뀌고 나오는 때는 그대로예요', n && `따라오는 이벤트 ${n}개`].filter(Boolean).join(' · ') || e.v.title };
}
/** 못 옮기면 까닭, 되면 '' */
function fixedWhy(e) {
  if (e.place.type !== 'free') return e.place.tip;
  if (e.t.from === 'text') return '글에 적힌 시각이라 여기서 옮길 수 없어요.';
  return e.t.edit ? '' : e.place.why ?? e.t.why ?? '아직 옮길 수 없어요.';
}
function commit(id, minute) {
  const e = entry(id); if (!e) return;
  const spot = rowOf(e.v)?.spot;
  const { done, skipped, followed } = moveEvents([id], { minute });
  if (!done.length) return toast(skipped[0]?.why ?? '옮기지 못했어요.');
  const now = entry(id);
  const then = now.t.send ? '' : now.t.spot === spot ? ` · 표시 시각만 바뀌었어요. 나오는 때는 그대로 ${SPOTS[spot]}이에요` : ` · ${SPOTS[now.t.spot]}에 나와요`;
  toast(`「${e.v.title}」 ${toTime(minute)}${then}${followed ? ` · 따라오는 것 ${followed}개` : ''}`, '되돌리기', undo);
}
function ghost(card, m, x) {
  const e = entry(card.dataset.id), p = preview(e, m);
  let g = $('.dghost', card.parentElement);
  if (!g) { g = h('div.dghost', { role: 'status' }); card.parentElement.append(g); }
  g.className = 'dghost' + (p.bad ? ' bad' : '');
  g.style.cssText = `left:${Math.max(0, x)}px;top:${card.style.top};width:${Math.max(card.offsetWidth, 200)}px`;
  g.replaceChildren(h('b', {}, p.head), h('span', {}, p.body));
}
const unghost = () => { $('.dghost')?.remove(); $('.dcard.moving')?.classList.remove('moving'); };
function cancel() {
  if (drag) { drag.off(); drag = null; }
  pend = null; unghost();
}
/** 끌고 난 뒤의 누름은 빈 칸 누르기도 고르기도 아니다(누른 곳과 뗀 곳이 다르면 누름이 빈 칸에 간다) */
function swallow() {
  const eat = (e) => { e.stopPropagation(); e.preventDefault(); };
  addEventListener('click', eat, { capture: true, once: true });
  setTimeout(() => removeEventListener('click', eat, true), 0);
}
function startDrag(ev, card, it) {
  if (ev.button > 0 || ev.target.closest('.place,.kidbtn')) return;
  const touch = ev.pointerType === 'touch', sx = ev.clientX, sy = ev.clientY, grab = sx - card.getBoundingClientRect().left, why = fixedWhy(it.e);
  let on = false, timer = null, m = it.m, blocked = false;
  const track = card.parentElement, noscroll = (e) => e.preventDefault();
  const begin = () => {
    if (why) { off(); toast(why); return; }
    on = true; drag = { off }; card.classList.add('moving'); addEventListener('touchmove', noscroll, { passive: false }); ghost(card, m, it.x);
  };
  const onMove = (e) => {
    const dx = e.clientX - sx, dy = e.clientY - sy, far = Math.hypot(dx, dy) >= 6;
    // 누르자마자 밀었으면 화면을 미는 것. 바쁠 때는 타이머와 움직임의 처리 차례가 뒤바뀌므로 누른 시간은 사건의 시각으로 잰다
    if (far && touch && e.timeStamp - ev.timeStamp < HOLD) return onCancel();
    if (!on) {
      if (!far) return;
      clearTimeout(timer);
      begin(); if (!on) return;
    }
    e.preventDefault();
    const sc = geo.sc.getBoundingClientRect();
    if (e.clientX > sc.right - 40) geo.sc.scrollLeft += 16;
    else if (e.clientX < sc.left + geo.sticky + 24) geo.sc.scrollLeft -= 16;
    const rect = track.getBoundingClientRect(), x = e.clientX - rect.left - grab, delta = x - it.x, moved = geo.inv(geo.x(it.m) + delta);
    // 제자리로 돌아오면 09:07 같은 분을 그대로 둔다
    m = Math.abs(moved - it.m) < 2.5 ? it.m : Math.min(1435, Math.max(0, Math.round(moved / 5) * 5));
    const row = document.elementFromPoint(e.clientX, e.clientY)?.closest('.drow');
    blocked = !!row && row.dataset.ch !== lane(it.e);
    ghost(card, m, x);
    if (blocked) { const g = $('.dghost', track); g.classList.add('bad'); g.replaceChildren(h('b', {}, '여기에 놓을 수 없어요'), h('span', {}, '채널을 바꾸면 이벤트 종류가 달라져요')); }
  };
  const onUp = () => {
    const was = on; off(); if (!was) return;
    drag = null; unghost(); swallow();
    if (blocked) return toast('채널을 바꾸면 이벤트 종류가 달라져서 여기서 못 옮겨요.');
    if (m !== it.m) commit(it.e.v.id, m);
  };
  const onCancel = () => { off(); drag = null; unghost(); };
  const onKey = (e) => { if (e.key === 'Escape' && on) { e.stopPropagation(); cancel(); addEventListener('pointerup', swallow, { capture: true, once: true }); } };
  function off() {
    clearTimeout(timer); removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onCancel);
    removeEventListener('keydown', onKey, true); removeEventListener('touchmove', noscroll);
  }
  addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onCancel); addEventListener('keydown', onKey, true);
  if (touch) timer = setTimeout(begin, HOLD);
}
function key(ev, card, it, ids) {
  if (ev.target !== card) return;
  const id = it.e.v.id;
  if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
    ev.preventDefault();
    const why = fixedWhy(it.e); if (why) return toast(why);
    const step = (ev.shiftKey ? 1 : 5) * (ev.key === 'ArrowLeft' ? -1 : 1), from = pend?.id === id ? pend.minute : it.m;
    pend = { id, minute: Math.min(1439, Math.max(0, from + step)) };
    card.classList.add('moving'); ghost(card, pend.minute, geo.x(pend.minute));
  } else if (ev.key === 'Escape' && pend) { ev.preventDefault(); ev.stopPropagation(); cancel(); }
  else if (ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault();
    if (pend?.id === id) flush(); else choose(ev, id, ids);
  }
}
/** 글쇠로 옮기던 것을 놓는다 */
function flush() {
  if (!pend) return;
  const { id, minute } = pend, was = entry(id); pend = null; unghost();
  if (was && minute !== was.t.minute) commit(id, minute);
}

// ── 카드
const clashOf = (id, day) => clashList().filter((c) => c.day === day && c.ids.includes(id));
function meta(it) {
  const { e } = it, t = e.t;
  if (t.from === 'text') return [pic('lock'), `글 속 ${toTime(t.minute)}`];
  if (t.send) return [it.stage ? `${toTime(it.m)} 뒤 도착` : `${toTime(t.minute)} 도착`];
  return [it.stage ? '단계에 들어가면' : `${toTime(t.minute)} 표시`];
}
function card(it, ctx) {
  const { e } = it, { v, t, place: p } = e, found = ctx.warn.get(v.id) ?? [], bad = found.some((c) => c.level === 'warn');
  const kids = ctx.kids.get(v.id), sel = ui.sel === v.id || ui.picks.has(v.id);
  const forked = ctx.forked.has(v.id), check = ctx.checks.has(v.id);
  // 발생 기준: exact = 그 시각에 시작(점), ref = 시간대로 나오고 분은 참고, stage = 분 없음
  const basis = it.stage ? '.stage' : t.send ? '.exact' : '.ref';
  const cls = ['.dcard', '.c-' + e.ch, basis, p.type === 'fixed' && '.fixed', t.from === 'text' && '.text', bad && '.clash', sel && '.sel', p.type === 'chain' && '.chain'].filter(Boolean).join('');
  const el = h('div' + cls, {
    role: 'button', tabIndex: 0, 'data-id': v.id, 'aria-pressed': String(sel),
    'aria-label': `${v.title}. ${it.stage ? '' : toTime(t.minute) + (t.send ? ' 도착. ' : ' 표시. ')}${p.name}${bad ? '. 겹쳐요' : ''}${forked ? '. 갈림' : ''}${fixedWhy(e) ? '. 못 옮겨요' : ''}`,
    style: `left:${it.x}px;top:${GAP + it.lane * (CARD_H + GAP)}px;width:${ctx.w}px`,
    onclick: (ev) => { if (ev.target.closest('.place,.kidbtn')) return; choose(ev, v.id, ctx.ids); },
    onpointerdown: (ev) => startDrag(ev, el, it), onkeydown: (ev) => key(ev, el, it, ctx.ids),
    onblur: () => { if (pend?.id === v.id) setTimeout(() => { if (document.activeElement?.dataset?.id !== v.id) flush(); }, 0); },
    ondragstart: (ev) => ev.preventDefault(), oncontextmenu: (ev) => ev.preventDefault(),
  },
  h('span.dmeta', {}, p.type !== 'chain' && !t.edit && t.from !== 'text' && pic('lock'), h('b', {}, meta(it)), h('span.kbox.c-' + e.ch, {}, chName(e.ch)), badge(e),
    found.length ? h('span.clashtag' + (bad ? '' : '.info'), {}, pic('warn'), bad ? '겹침' : '주의') : null,
    forked ? h('span.clashtag.fork', {}, '갈림') : check ? h('span.clashtag.info', {}, '확인 필요') : null,
    !forked && !found.length && conditional(v) && p.type !== 'chain' ? h('small.condtag', {}, '조건') : null),
  h('span.tt', {}, v.title),
  kids && h('button.kidbtn', { 'aria-expanded': String(open?.key === 'kids|' + v.id), 'aria-label': `이어지는 이벤트 ${kids.length}개 ${open?.key === 'kids|' + v.id ? '접기' : '펼치기'}`, onclick: (ev) => { ev.stopPropagation(); open = open?.key === 'kids|' + v.id ? null : { key: 'kids|' + v.id }; paint(); } }, chevron(open?.key === 'kids|' + v.id ? 'up' : 'down'), String(kids.length)));
  // 긴 누르기가 화면 밀기로 바뀌지 않게, 끄는 동안에만 막는다(누르기 시작할 때 붙어 있어야 막힌다)
  el.addEventListener('touchmove', (ev) => { if (drag) ev.preventDefault(); }, { passive: false });
  return el;
}

/** 나올 수 있는 동안: 장면은 시간대에 들어가면 나온다. 카드 아래 띠 */
function span(it, x) {
  const spot = it.e.t.spot, range = !it.e.t.send && HOURS[spot];
  if (!range) return null;
  const [a, b] = range.map((t) => toMinute(t));
  return h('i.dwin.c-' + it.e.ch, { title: `${SPOTS[spot]} ${range[0]}~${range[1]}에 나올 수 있어요`, style: `left:${x(a)}px;width:${x(b) - x(a)}px;top:${GAP + it.lane * (CARD_H + GAP) + CARD_H}px` });
}
function flag(it, x) {
  const due = dueAt(it);
  if (due === null) return null;
  const text = `답 마감 ${due > 1439 ? '다음 날 ' : ''}${toTime(due % 1440)}`;
  return h('span.dflag', { title: text, style: `left:${x(Math.min(due, 1439))}px;top:${GAP + it.lane * (CARD_H + GAP)}px` }, pic('flag'), text);
}

// ── 뜨는 칸
function popRow(e, extra) {
  return h('button.prow', { onclick: (ev) => { if (!ev.target.closest('.place')) openEvent(e.v.id); } }, h('span.tt', {}, e.v.title), badge(e), extra);
}
function popup(ctx) {
  if (!open) return null;
  const [kind, ...rest] = open.key.split('|'), id = rest.join('|');
  let head, rows;
  if (kind === 'kids') {
    const list = ctx.kids.get(id);
    if (!list) return null;
    head = `이어지는 이벤트 ${list.length}개`;
    rows = list.map((e) => {
      const from = e.place.from;
      return h('div.kid', {}, popRow(e), from && h('button.upl', { onclick: () => openEvent(from.id) }, `앞 이벤트: ${from.name}`));
    });
  } else {
    const list = kind === '조건부' ? ctx.cond : ctx.chips.get(open.key);
    if (!list?.length) return null;
    head = kind === '조건부' ? `조건이 맞으면 나와요 · ${list.length}개` : `${laneName(rest[0])} · ${kind} ${list.length}개`;
    rows = [list.slice(0, 100).map((e) => popRow(e, h('small', {}, e.v.when))), list.length > 100 && h('p.more', {}, `앞의 100개만 보여요. 거르기로 좁혀 주세요.`)];
  }
  return h('div.dpop', { role: 'dialog', 'aria-label': head },
    h('div.dph', {}, h('b', {}, head), h('button.ib', { 'aria-label': '닫기', onclick: () => { open = null; paint(); } }, icon('x'))), h('div.dpl', {}, rows));
}
/** 고른 것이 겹치면 까닭을 아래에 */
function note(ctx) {
  const list = ui.sel && [...(ctx.warn.get(ui.sel) ?? []), ...(ctx.forked.get(ui.sel) ?? []), ...(ctx.checks.get(ui.sel) ?? [])];
  if (!list?.length || ctx.noteShut === ui.sel + REV) return null;
  return h('div.dnote' + (list.some((c) => c.level === 'warn') ? '.warn' : list.every((c) => c.level === 'fork') ? '.fork' : ''), { role: 'status' }, pic('warn'), h('div', {}, list.map((c) => h('p', {}, c.text))),
    h('button.ib', { 'aria-label': '까닭 닫기', onclick: (ev) => { noteShut = ui.sel + REV; ev.target.closest('.dnote').remove(); } }, icon('x')));
}
let noteShut = '';

// ── 표
/** 표의 줄 글쇠: 좌우로 분, Enter로 놓기 · 열기 */
function rowKey(ev, row, e, ids) {
  if (ev.target !== row) return;
  const id = e.v.id;
  if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
    ev.preventDefault();
    const why = fixedWhy(e); if (why) return toast(why);
    if (e.t.minute === null) return toast('시각이 없는 이벤트예요. 오른쪽 칸에서 적어 주세요.');
    const by = (ev.shiftKey ? 1 : 5) * (ev.key === 'ArrowLeft' ? -1 : 1), from = pend?.id === id ? pend.minute : e.t.minute;
    pend = { id, minute: Math.min(1439, Math.max(0, from + by)) };
    const p = preview(e, pend.minute);
    let tip = $('.tv-pre', row) ?? row.appendChild(h('span.tv-pre', { role: 'status' }));
    tip.className = 'tv-pre' + (p.bad ? ' bad' : ''); tip.textContent = `${p.head} · ${p.body}`;
  } else if (ev.key === 'Escape' && pend) { ev.preventDefault(); ev.stopPropagation(); pend = null; $('.tv-pre', row)?.remove(); }
  else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (pend?.id === id) flush(); else choose(ev, id, ids); }
}
/** 앞 이벤트로: 다른 날이면 그 날로 가서 연다 */
function openParent(id) {
  const e = entry(id);
  if (e && e.t.how === 'main' && e.t.day !== ui.day) setDay(e.t.day);
  openEvent(id);
}
function drawList(box) {
  const day = ui.day, v = view(), t0 = performance.now();
  const focused = document.activeElement?.closest?.('.tv-row')?.dataset.id, was = $('.tv-scroll', box);
  if (was) v.ttop = was.scrollTop;
  const forked = new Map(), checks = new Map(), list = clashData().forks.filter((c) => c.day === day);
  for (const c of list) for (const id of c.ids) (c.level === 'fork' ? forked : checks).set(id, c);
  const data = split(day, collect(day)), all = ui.f.place ? split(day, collect(day, { ...ui.f, place: '' })).rows : data.rows;
  const el = drawTable({ day, v, data, all, forks: list, forked, checks, key: rowKey, openParent, goDay, blur: (id) => { if (pend?.id === id) setTimeout(() => { if (document.activeElement?.dataset?.id !== id) flush(); }, 0); } });
  box.replaceChildren(h('div.dayv.tbl' + (narrow() ? '.small' : ''), {}, el));
  const sc = $('.tv-scroll', el);
  sc.scrollTop = v.ttop ?? 0;
  sc.addEventListener('scroll', () => { if (sc.isConnected) v.ttop = sc.scrollTop; });
  if (focused) $(`.tv-row[data-id="${CSS.escape(focused)}"]`, sc)?.focus({ preventScroll: true });
  if (ui.sel !== lastSel) {
    lastSel = ui.sel;
    if (ui.sel) requestAnimationFrame(() => $(`.tv-row[data-id="${CSS.escape(ui.sel)}"]`, sc)?.scrollIntoView({ block: 'nearest' }));
  }
  draw.ms = performance.now() - t0;
}

// ── 그리기
/** 앞서 봐야 하는 카드에서 뒤 카드로 선을 긋는다 */
function wires(grid, items) {
  const cards = new Map([...grid.querySelectorAll('.dcard')].map((c) => [c.dataset.id, c]));
  const base = grid.getBoundingClientRect(), lines = svg('svg', { class: 'wires', 'aria-hidden': 'true', width: grid.scrollWidth, height: grid.scrollHeight });
  for (const { e } of items) {
    const to = cards.get(e.v.id); if (!to) continue;
    for (const id of before(e.v)) {
      const from = cards.get(id); if (!from || from === to) continue;
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      const x1 = a.left - base.left + 10, y1 = (b.top > a.top ? a.bottom : a.top) - base.top, x2 = b.left - base.left, y2 = b.top - base.top + b.height / 2;
      const d = Math.abs(a.top - b.top) < 4 ? `M${a.right - base.left} ${y2}H${x2}` : `M${x1} ${y1}V${y2}H${x2}`;
      lines.append(svg('path', { d, 'data-from': id, 'data-to': e.v.id }));
    }
  }
  if (lines.childNodes.length) grid.append(lines);
}
function draw(box) {
  if (!axisOn()) return drawList(box);
  const day = ui.day, v = view(), step = v.zoom, t0 = performance.now();
  if (wideDay !== day) { wide = new Set(); wideDay = day; }
  const focused = document.activeElement?.closest?.('.dcard')?.dataset.id;
  const sc = h('div.dsc'), main = h('div.dmain', {}, sc), root = h('div.dayv' + (narrow() ? '.small' : ''), {}, main);
  box.replaceChildren(root);
  const labW = narrow() ? 76 : 97, noneW = narrow() ? 92 : 148, sticky = labW + noneW;
  const { at, chips, kids, cond } = collect(day), warn = new Map(), forked = new Map(), checks = new Map();
  const data = clashData();
  for (const [list, map] of [[data.list, warn], [data.forks, forked], [data.forks, checks]]) {
    for (const c of list) if (c.day === day && (map === warn || (c.level === 'fork') === (map === forked))) for (const id of c.ids) (map.get(id) ?? map.set(id, []).get(id)).push(c);
  }
  const panel = v.panel && orderPanel(at, {
    kids, forked, sel: ui.sel, untimed: [...chips.values()].flat(), onOpen: openEvent, onClose: () => { v.panel = false; paint(); },
  });
  if (panel) root.append(panel);
  // 옆 칸이 열리고 닫혀도 눈금 폭이 바뀌지 않게 창 폭으로 셈한다. 하루 맞춤만 지금 칸 폭에 맞춘다
  const w = CARD_W[step];
  // 하루 맞춤: 00~24시와 그날 마지막 카드까지 한 화면에
  const room = Math.max(320, main.clientWidth - sticky - 12), lastAt = Math.max(0, ...at.map((it) => it.m));
  const px = step === 0 ? Math.min(room / 1440, lastAt ? (room - w - 8) / lastAt : Infinity) : step === 60 ? Math.max(64, (innerWidth - sticky) / 15) / 60 : TICK[step] / step;
  const ax = axis(px, at, v.busy, w), { x, inv, width } = ax;
  /** 눈금 글자 · 빈 칸 누르기의 단위(분) */
  const unit = step === 0 ? (px * 120 >= 44 ? 120 : 240) : step;
  geo = { sc, x, inv, sticky, viewW: () => sc.clientWidth - sticky };
  root.style.cssText = `--lab:${labW}px;--none:${noneW}px;--w:${width}px;--tick:${ax.used ? width * 2 : unit * px}px`;

  const rows = channels().map((ch) => {
    const list = at.filter((it) => lane(it.e) === ch);
    let lanes = stack(list, x, w), shown = list, groups = [];
    const over = lanes > MAXL;
    if (over && !wide.has(ch) && !list.some((it) => it.e.v.id === ui.sel && it.lane >= MAXL - 1)) { ({ shown, groups } = bundle(list, w, MAXL)); lanes = MAXL; }
    return { ch, list: shown, groups, lanes, over, empty: !list.length && !chips.has('시각 미정|' + ch) && !chips.has('기간|' + ch) };
  }).filter((r) => !(v.hide && r.empty));
  const ids = rows.flatMap((r) => r.list.map((it) => it.e.v.id));
  const ctx = { day, warn, forked, checks, kids, chips, cond, w, ids, noteShut };

  const bands = weekend(day) ? WEEKEND : BANDS;
  const stages = h('div.dhead.stages', {}, h('span.lab'), h('span.none'), h('div.track', {}, bands.map(([spot, from], i) =>
    h('span', { style: `left:${x(from)}px;width:${x(bands[i + 1]?.[1] ?? 1440) - x(from)}px` }, h('b', {}, SPOTS[spot] + (weekend(day) && i === 0 ? ' · 주말' : ''))))));
  const marks = [];
  for (let m = 0; m < 1440; m += unit) if (!ax.used || ax.used[Math.floor(m / 60)]) marks.push(h('span', { style: `left:${x(m)}px` }, toTime(m)));
  const ruler = h('div.dhead.ruler', {}, h('span.lab'), h('span.none', {}, narrow() ? '시각 없음' : '시각 없이 나오는 것'), h('div.track', {}, marks));
  const gaps = () => (ax.used ?? []).map((u, k) => !u && h('i.gap', { style: `left:${x(k * 60)}px;width:${EMPTY_W}px`, title: `${toTime(k * 60)}부터 1시간은 비어 있어요` }));

  const chipBtn = (ch, kind) => {
    const k = kind + '|' + ch, list = chips.get(k);
    return list && h('button.chip', { 'aria-expanded': String(open?.key === k), onclick: () => { open = open?.key === k ? null : { key: k }; paint(); } }, `${kind} ${list.length}`);
  };
  const body = rows.map(({ ch, list, groups, lanes, over, empty }) => {
    const track = h('div.track', {
      onclick: (ev) => {
        if (ev.target !== track) return;
        if (open) { open = null; return paint(); }
        add(ch, Math.min(1439, Math.max(0, Math.floor(inv(ev.clientX - track.getBoundingClientRect().left) / unit) * unit)));
      },
    }, gaps(), list.map((it) => span(it, x)), list.map((it) => card(it, ctx)), list.map((it) => flag(it, x)), groups.map((g) => h('button.more', {
      style: `left:${g.x}px;top:${GAP + (MAXL - 1) * (CARD_H + GAP)}px;width:${w}px`, 'aria-label': `${laneName(ch)} 겹친 ${g.list.length}개 펼치기`,
      onclick: () => { wide.add(ch); paint(); },
    }, `${g.list.length}개 더`, chevron('down'))));
    return h('div.drow' + (empty ? '.low' : ''), { 'data-ch': ch, style: `height:${empty ? 44 : GAP + lanes * (CARD_H + GAP)}px` },
      h('span.lab', {}, h('span.c-' + ch, {}, pic(ch)), h('b', {}, ch === '본편' ? [chName('본편') + '·', h('wbr'), chName('활동')] : chName(ch)), over && wide.has(ch) && h('button.fold', { 'aria-label': `${laneName(ch)} 겹친 것 접기`, onclick: () => { wide.delete(ch); paint(); } }, chevron('up'))),
      h('span.none', {}, chipBtn(ch, '시각 미정'), chipBtn(ch, '기간')), track);
  });
  const condRow = cond.length > 0 && h('div.drow.dcond', {}, h('span.lab', {}, h('b', {}, '조건부')),
    h('span.none', {}, h('button.chip', { 'aria-expanded': String(open?.key === '조건부|'), onclick: () => { open = open?.key === '조건부|' ? null : { key: '조건부|' }; paint(); } }, `조건 ${cond.length}`)),
    h('div.track', {}, h('small', {}, '날을 정하지 않았고, 조건이 맞으면 나와요.')));
  const grid = h('div.dgrid', {}, stages, ruler, body, condRow);
  sc.append(grid);

  const out = (test) => at.filter((it) => test(it.m));
  const dawn = out((m) => m < FIRST), late = out((m) => m >= LATE);
  const pill = (list, text, m) => list.length > 0 && h('button.pill', { onclick: () => goTime(m) }, `${text} ${list.length}개 보기`);
  if (step !== 0) main.append(h('div.pills', {}, pill(dawn, '새벽에', Math.min(...dawn.map((i) => i.m)) + 60), pill(late, '늦은 밤에', Math.max(...late.map((i) => i.m)))));
  const extra = [popup(ctx), note(ctx)].filter(Boolean);
  main.append(...extra);
  if (!at.length && !chips.size) main.append(h('p.dnone', {}, ui.f && Object.values(ui.f).some(Boolean) ? '거르기에 맞는 이벤트가 없어요.' : '이 날에 정해진 이벤트가 없어요. 빈 칸을 누르면 새로 만들어요.'));
  wires(grid, at);

  // 보던 자리. 눈금을 바꾸면 가운데 시각을 지킨다
  if (zoomTo !== null) { sc.scrollLeft = x(zoomTo) - geo.viewW() / 2; if (step !== 0) v.left = inv(sc.scrollLeft); zoomTo = null; }
  else sc.scrollLeft = step === 0 ? 0 : x(v.left);
  sc.scrollTop = v.top;
  let set = sc.scrollLeft;
  sc.addEventListener('scroll', () => { if (!sc.isConnected) return; if (step !== 0 && Math.abs(sc.scrollLeft - set) > 1) { v.left = inv(sc.scrollLeft); set = -1e9; } v.top = sc.scrollTop; });
  if (focused) $(`.dcard[data-id="${CSS.escape(focused)}"]`, sc)?.focus({ preventScroll: true });
  const sel = ui.sel;
  if (sel !== lastSel) {
    lastSel = sel;
    // 옆 칸이 열린 뒤의 폭으로 본다
    if (sel) requestAnimationFrame(() => {
      const el = $(`.dcard[data-id="${CSS.escape(sel)}"]`, sc); if (!el) return;
      const left = el.offsetLeft, over = left + el.offsetWidth - (sc.scrollLeft + geo.viewW());
      if (over > 0) sc.scrollLeft += over + 8; else if (left < sc.scrollLeft) sc.scrollLeft = left - 8;
    });
  }
  if (pend) { const el = $(`.dcard[data-id="${CSS.escape(pend.id)}"]`, sc); if (el) { el.classList.add('moving'); ghost(el, pend.minute, x(pend.minute)); } }
  draw.ms = performance.now() - t0;
}
/** 「보기」: 있는 구간만 · 빈 채널 · 채널 차례 */
function menu() {
  const v = view(), list = channels();
  const flag = (key, text) => h('label.vopt', {}, h('input', { type: 'checkbox', checked: !!v[key], onchange: (ev) => { if (key === 'busy') zoomTo = centerNow(); v[key] = ev.target.checked; paint(); } }), h('span', {}, text));
  const swap = (i, d) => { const o = [...list]; [o[i], o[i + d]] = [o[i + d], o[i]]; v.order = o; paint(); };
  const move1 = (i, d, label, dir) => h('button.ib', { 'aria-label': `${laneName(list[i])} ${label}`, title: label, disabled: i + d < 0 || i + d >= list.length, onclick: () => swap(i, d) }, chevron(dir));
  return h('div.djump.dmenu', { role: 'dialog', 'aria-label': '보기 설정' },
    flag('busy', '이벤트가 있는 구간만'), flag('hide', '빈 채널 숨기기'),
    h('h4', {}, '채널 차례'), list.map((ch, i) => h('div.ord', { 'data-ch': ch }, h('span', {}, laneName(ch)), move1(i, -1, '위로', 'up'), move1(i, 1, '아래로', 'down'))),
    h('div.foot', {}, h('button.btn.soft', { onclick: () => { delete v.order; paint(); } }, '처음 차례'), h('button.btn.soft', { onclick: () => { menuOpen = false; paint(); } }, '닫기')));
}
function add(channel, minute) {
  if (channel === '돌발') return toast('돌발은 게임이 정한 때에 나와서 여기서 만들 수 없어요.');
  if (channel === '서브') return toast('서브 줄에는 새로 만들 수 없어요. STORY나 LINK 줄에서 만들어 주세요.');
  open = null;
  lastSel = null;
  openWriter({ day: ui.day, channel, minute, spot: move(undefined, { day: ui.day, minute }).spot });
}

// ── 보기 줄
function bar(mid, end) {
  const v = view();
  const step = (label, mark, to) => h('button.ib', { 'aria-label': label, title: label, disabled: to < 0 || to > 755, onclick: () => goDay(to) }, mark);
  const jump = () => {
    const week = h('input', { type: 'number', min: 1, max: 108, value: ui.week, 'aria-label': '주차', onchange: () => week.value && goDay((Math.min(108, Math.max(1, Math.round(+week.value))) - 1) * 7 + (ui.day % 7)) });
    const time = h('input', { type: 'time', 'aria-label': '시각으로 가기', onchange: () => { const m = toMinute(time.value); if (m !== null) { jumpOpen = false; paint(); goTime(m); } } });
    return h('div.djump', { role: 'dialog', 'aria-label': '날과 시각 바로 가기' },
      h('label', {}, '주차', week),
      h('div.wd', { role: 'group', 'aria-label': '요일' }, [...WEEK].map((d, i) => h('button' + (ui.day % 7 === i ? '.on' : ''), { 'aria-pressed': String(ui.day % 7 === i), onclick: () => goDay(ui.day - (ui.day % 7) + i) }, d))),
      h('label', {}, '시각으로 가기', time),
      h('button.btn.soft', { onclick: () => { jumpOpen = false; paint(); } }, '닫기'));
  };
  mid.append(step('전날', chevron('left'), ui.day - 1),
    h('span.dj', {}, h('button.week', { 'aria-expanded': String(jumpOpen), 'aria-label': `${dayName(ui.day)} · 날 바로 가기`, onclick: () => { jumpOpen = !jumpOpen; menuOpen = false; paint(); } }, narrow() ? `${ui.week}주 ${WEEK[ui.day % 7]}` : dayName(ui.day), chevron('down')), jumpOpen && jump()),
    step('다음 날', chevron('right'), ui.day + 1));
  const sel = h('select.zsel', { 'aria-label': '눈금', onchange: () => setZoom(+sel.value) }, ZOOMS.map(([z, t]) => h('option', { value: String(z), selected: z === v.zoom }, t)));
  const axisOnly = v.mode === 'axis';
  if (axisOnly) end.append(h('div.zseg', { role: 'group', 'aria-label': '눈금' }, ZOOMS.map(([z, t]) => h('button' + (z === v.zoom ? '.on' : ''), { 'aria-pressed': String(z === v.zoom), onclick: () => setZoom(z) }, t))), sel);
  const mode = (m, text) => h('button' + (v.mode === m ? '.on' : ''), { 'aria-pressed': String(v.mode === m), onclick: () => { if (v.mode === m) return; pend = null; open = null; menuOpen = false; v.mode = m; paint(); } }, text);
  end.prepend(h('div.zseg.modes', { role: 'group', 'aria-label': '보기 방식' }, mode('table', '표'), mode('axis', '시간축')));
  end.append(...[
    axisOnly && h('span.dj', {}, h('button.btn.soft' + (v.busy || v.hide || v.order ? '.on' : ''), { 'aria-expanded': String(menuOpen), 'aria-label': '보기 설정', onclick: () => { menuOpen = !menuOpen; jumpOpen = false; paint(); } }, icon('grip'), h('span.long', {}, '보기')), menuOpen && menu()),
    ...(axisOnly ? [h('button.btn.soft.ordbtn' + (v.panel ? '.on' : ''), { 'aria-pressed': String(!!v.panel), 'aria-label': '예상 플레이 순서', title: '예상 플레이 순서', onclick: () => { v.panel = !v.panel; paint(); } }, icon('menu'), h('span.long', {}, '예상 순서'))] : []),
    filterButton(), h('button.btn.main', { 'aria-label': '새 이벤트', onclick: () => openWriter({ day: ui.day }) }, icon('plus'), h('span.long', {}, '새 이벤트'))].filter(Boolean));
}
addEventListener('resize', () => { if (onView('day')) { cancel(); paint(); } });

// 들어올 때마다 고른 이벤트가 보이게 다시 민다
const dayView = { id: 'day', name: '타임라인', draw, bar, enter() { lastSel = null; return false; }, keep() { flush(); open = null; jumpOpen = menuOpen = false; } };
export { dayView };
