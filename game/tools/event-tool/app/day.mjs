// 「타임라인」 보기: 위는 하루 흐름(가로 = 시각, 세로 = 종류 줄), 아래는 같은 차례의 목록(daytable.mjs). 셈은 time.mjs, 옮기기는 seat.mjs, 고르기 · 새 이벤트는 select.mjs를 쓴다.
import { $, h, icon, svg, timeBox, toast } from './dom.mjs';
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
import { dayFacts, drawTable, split, summaryBar, tagsOf, timeSummary } from './daytable.mjs';
import { hooks } from './panel.mjs';

const ZOOMS = [[0, '하루 맞춤'], [60, '1시간'], [30, '30분'], [15, '15분'], [5, '5분']];
/** 눈금 하나의 폭. 1시간은 07~22시가 들어오게 화면에 맞춘다 */
const TICK = { 30: 75, 15: 70, 5: 60 };
const CARD_W = { 0: 150, 60: 170, 30: 190, 15: 210, 5: 210 };
const HOLD = 350;
const CARD_H = 44, GAP = 4, FIRST = 420, LATE = 1320;
/** 한 줄의 넷째 칸부터 개수로 묶는다 · 「있는 구간만」에서 빈 한 시간의 폭 · 이벤트 없는 새벽의 폭 · 띠와 깃발 글자 줄 */
const MAXL = 4, EMPTY_W = 20, DAWN_W = 44, UNDER = 16;
/** 낮은 폰 가로는 흐름과 목록을 하나씩 */
const phone = () => innerHeight < 560 || innerWidth <= 640;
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
// ── 화면 상태. 보던 자리 · 눈금은 ui.scroll.day에, 흐름의 높이와 접기는 브라우저에 남는다
const view = () => { const v = ui.scroll.day ??= {}; v.zoom ??= 0; v.left ??= FIRST; v.top ??= 0; v.pane ??= 'flow'; return v; };
const KEY = 'debut.tool.flow';
const flowPref = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const keepFlow = (more) => { try { localStorage.setItem(KEY, JSON.stringify({ ...flowPref(), ...more })); } catch { /* 저장 못 해도 화면은 그대로 */ } };
const warnsOn = (day) => tagsOf(day, clashList());
hooks.facts = (v) => (ui.view === 'day' ? dayFacts(v) : null);
hooks.head = (v) => (ui.view === 'day' ? timeSummary(v, warnsOn(entry(v.id)?.t.day ?? ui.day).get(v.id)) : null);
/** 채널 차례. 저장된 차례에 없는 채널은 뒤에 붙인다 */
const channels = () => { const o = (view().order ?? []).filter((c) => LANES.includes(c)); return [...o, ...LANES.filter((c) => !o.includes(c))]; };
/**
 * 가로축: 분 → x, x → 분. 새벽(07시 전)에 이벤트가 없으면 좁은 한 칸으로 접는다. busy면 이벤트가 없는 시간도 좁게 접는다.
 */
function axis(px, at, busy, cardW, fold) {
  if (!busy || !at.length) {
    if (!fold) return { x: (m) => Math.round(m * px * 10) / 10, inv: (p) => p / px, width: Math.round(1440 * px), used: null, dawn: 0 };
    return {
      used: null, dawn: DAWN_W, width: Math.round(DAWN_W + (1440 - FIRST) * px),
      x: (m) => Math.round((m < FIRST ? (m / FIRST) * DAWN_W : DAWN_W + (m - FIRST) * px) * 10) / 10,
      inv: (p) => (p < DAWN_W ? (p / DAWN_W) * FIRST : FIRST + (p - DAWN_W) / px),
    };
  }
  const used = Array(24).fill(false);
  for (const { m } of at) for (let k = Math.floor(m / 60); k <= Math.min(23, Math.floor((m + cardW / px) / 60)); k++) used[k] = true;
  const w = used.map((u) => (u ? 60 * px : EMPTY_W)), start = [0];
  for (const n of w) start.push(start.at(-1) + n);
  return {
    used, dawn: 0, width: Math.round(start[24]),
    x: (m) => { const k = Math.min(23, Math.max(0, Math.floor(m / 60))); return Math.round((start[k] + ((m - k * 60) / 60) * w[k]) * 10) / 10; },
    inv: (p) => { let k = 0; while (k < 23 && p >= start[k + 1]) k++; return k * 60 + ((p - start[k]) / w[k]) * 60; },
  };
}
let open = null; // 열린 「시각 없는 것」 · 「이어짐」 칸: { key }
let pend = null; // 글쇠로 옮기는 중: { id, minute }
let drag = null;
let zoomTo = null; // 눈금을 바꾼 뒤 가운데에 둘 시각
let typing = null; // 시각 글자를 눌러 적는 중: { id, x, y }
let lastSel = null, jumpOpen = false, menuOpen = false, geo = null;
let wide = new Set(), wideDay = -1; // 묶음을 펼친 채널(날이 바뀌면 접는다)

/** 가운데에 보이는 시각(분) */
const centerNow = () => (geo ? geo.inv(geo.sc.scrollLeft + geo.viewW() / 2) : null);
function setZoom(z) {
  const v = view(); if (v.zoom === z) return;
  zoomTo = v.zoom ? centerNow() : null; v.zoom = z; paint(); // 하루 맞춤에서 나오면 보던 자리로
}
function goDay(d) { pend = null; open = null; typing = null; setDay(d); paint(); }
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
  return { bad: false, head: `${toTime(minute)} · ${body}`, body: [same && '표시 시각만 바뀌고 나오는 때는 그대로예요', n && `같이 옮겨요 ${n}개`].filter(Boolean).join(' · ') || e.v.title };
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
  toast(`「${e.v.title}」 ${toTime(minute)}${then}${followed ? ` · 같이 옮긴 것 ${followed}개` : ''}`, '되돌리기', undo);
}
function ghost(card, m, x) {
  const e = entry(card.dataset.id), p = preview(e, m);
  let g = $('.dghost', card.parentElement);
  if (!g) { g = h('div.dghost', { role: 'status' }); card.parentElement.append(g); }
  g.className = 'dghost' + (p.bad ? ' bad' : '');
  g.style.cssText = `left:${Math.max(0, x)}px;top:${card.style.top};width:${Math.max(card.offsetWidth, 200)}px`;
  g.replaceChildren(h('b', {}, p.head), h('span', {}, p.body));
  mark(followersOf(e.v.id));
}
/** 같이 옮기는 것을 카드와 줄에 표시 */
function mark(ids) {
  for (const id of ids) for (const el of document.querySelectorAll(`.dayv [data-id="${CSS.escape(id)}"]`)) el.classList.add('follow');
}
const unghost = () => { $('.dghost')?.remove(); $('.dcard.moving')?.classList.remove('moving'); document.querySelectorAll('.dayv .follow').forEach((e) => e.classList.remove('follow')); };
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
    if (e.clientX > sc.right - geo.right - 40) geo.sc.scrollLeft += 16;
    else if (e.clientX < sc.left + geo.sticky + 24) geo.sc.scrollLeft -= 16;
    const rect = track.getBoundingClientRect(), x = e.clientX - rect.left - grab, delta = x - it.x, moved = geo.inv(geo.x(it.m) + delta);
    // 제자리로 돌아오면 09:07 같은 분을 그대로 둔다
    m = Math.abs(moved - it.m) < 2.5 ? it.m : Math.min(1435, Math.max(0, Math.round(moved / 5) * 5));
    const own = track.getBoundingClientRect();
    blocked = e.clientY < own.top - 8 || e.clientY > own.bottom + 8; // 다른 줄로는 못 옮긴다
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

// ── 시각 글자를 눌러 1분 단위로 적기
function editTime(id, at) {
  const r = at.getBoundingClientRect(), base = $('.dayv').getBoundingClientRect();
  typing = { id, x: r.left - base.left, y: r.bottom - base.top }; open = null; paint();
  requestAnimationFrame(() => $('.dtime input')?.select());
}
function timePop() {
  const e = typing && entry(typing.id);
  if (!e || e.t.minute === null) return null;
  const n = followersOf(e.v.id).length, shut = () => { typing = null; paint(); };
  const input = timeBox('새 시각', toTime(e.t.minute), (t) => {
    const m = toMinute(t); if (!typing || m === null) return;
    const id = typing.id; typing = null;
    if (m !== e.t.minute) commit(id, m);
    paint();
  });
  input.onkeydown = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); typing = null; input.value = ''; paint(); } else if (ev.key === 'Enter' && toMinute(input.value) === e.t.minute) shut(); };
  return h('div.dtime', { role: 'dialog', 'aria-label': `「${e.v.title}」 시각 적기` },
    h('label', {}, '시각', input), h('button.btn.main', { onclick: () => input.blur() }, '옮기기'), h('button.ib', { 'aria-label': '시각 적기 닫기', onclick: shut }, icon('x')),
    n > 0 && h('p', {}, `같이 옮겨요 ${n}개`));
}

// ── 카드: 시각 · 제목 한 줄
function timeWord(it) {
  const { e } = it, t = e.t;
  if (t.from === 'text') return `글 속 ${toTime(t.minute)}`;
  if (it.stage) return t.send ? `${toTime(it.m)} 뒤` : '들어가면';
  return `${toTime(t.minute)} ${t.send ? '도착' : '표시'}`;
}
function card(it, ctx) {
  const { e } = it, { v, t, place: p } = e, tags = ctx.tags.get(v.id) ?? [], bad = tags.some((c) => c.bad);
  const kids = ctx.kids.get(v.id), sel = ui.sel === v.id || ui.picks.has(v.id);
  const forked = ctx.forked.has(v.id), check = ctx.checks.has(v.id), why = fixedWhy(e);
  // 발생 기준: exact = 그 시각에 시작(점), 장면은 빈 고리(ring), stage = 분 없음
  const basis = it.stage ? '.stage' : t.send ? '.exact' : '.ref';
  const cls = ['.dcard', '.c-' + e.ch, basis, !t.send && t.from !== 'text' && '.ring', p.type === 'fixed' && '.fixed', t.from === 'text' && '.text', bad && '.clash', sel && '.sel', p.type === 'chain' && '.chain', kids?.some((k) => k.v.id === ui.sel) && '.kidsel'].filter(Boolean).join('');
  const how = t.send ? '' : ` ${SPOTS[t.spot] ?? '밤'}에 들어가면 나와요.`;
  const el = h('div' + cls, {
    role: 'button', tabIndex: 0, 'data-id': v.id, 'aria-pressed': String(sel), title: `${v.title}${how}`,
    'aria-label': `${v.title}. ${it.stage ? '' : toTime(t.minute) + (t.send ? ' 도착. ' : ' 표시. ')}${p.name}${tags.map((x) => `. ${x.name}`).join('')}${forked ? '. 갈림' : ''}${why ? '. 못 옮겨요' : ''}`,
    style: `left:${it.x}px;top:${GAP + it.lane * ctx.pitch}px;width:${it.w}px`,
    onclick: (ev) => { if (ev.target.closest('.place,.kidbtn,.dt')) return; choose(ev, v.id, ctx.ids); },
    onpointerdown: (ev) => startDrag(ev, el, it), onkeydown: (ev) => key(ev, el, it, ctx.ids),
    onblur: () => { if (pend?.id === v.id) setTimeout(() => { if (document.activeElement?.dataset?.id !== v.id) flush(); }, 0); },
    ondragstart: (ev) => ev.preventDefault(), oncontextmenu: (ev) => ev.preventDefault(),
  },
  why || it.stage ? h('span.dt.off', {}, p.type !== 'chain' && !t.edit && pic('lock'), timeWord(it))
    : h('button.dt', { tabIndex: -1, 'aria-label': `${timeWord(it)} · 시각 고치기`, onclick: (ev) => { ev.stopPropagation(); editTime(v.id, ev.currentTarget); } }, timeWord(it)),
  h('span.tt', {}, v.title),
  badge(e) && placeBadge(v, false, true),
  tags.length > 0 && h('span.clashtag' + (bad ? '' : tags.every((x) => x.old) ? '.old' : '.info'), { title: tags.map((x) => `${x.name}: ${x.text}`).join('\n') }, tags[0].name + (tags.length > 1 ? ` +${tags.length - 1}` : '')),
  forked ? h('span.clashtag.fork', {}, '갈림') : check ? h('span.clashtag.info', {}, '확인') : null,
  kids && h('button.kidbtn', { 'aria-expanded': String(open?.key === 'kids|' + v.id), 'aria-label': `이어지는 이벤트 ${kids.length}개 ${open?.key === 'kids|' + v.id ? '접기' : '펼치기'}`, onclick: (ev) => { ev.stopPropagation(); open = open?.key === 'kids|' + v.id ? null : { key: 'kids|' + v.id }; paint(); } }, chevron(open?.key === 'kids|' + v.id ? 'up' : 'down'), String(kids.length)));
  // 긴 누르기가 화면 밀기로 바뀌지 않게, 끄는 동안에만 막는다(누르기 시작할 때 붙어 있어야 막힌다)
  el.addEventListener('touchmove', (ev) => { if (drag) ev.preventDefault(); }, { passive: false });
  return el;
}

/** 나올 수 있는 동안: 장면은 시간대에 들어가면 나온다. 카드 아래 띠와 글자 */
function span(it, x, pitch) {
  const spot = it.e.t.spot, range = !it.e.t.send && HOURS[spot];
  if (!range) return null;
  const [a, b] = range.map((t) => toMinute(t));
  return h('i.dwin.c-' + it.e.ch, { title: `${SPOTS[spot]} ${range[0]}~${range[1]}에 나올 수 있어요`, style: `left:${x(a)}px;width:${x(b) - x(a)}px;top:${GAP + it.lane * pitch + CARD_H}px` }, `${range[0]}~${range[1]} 가능`);
}
function flag(it, x, pitch) {
  const due = dueAt(it);
  if (due === null) return null;
  const text = `답 마감 ${due > 1439 ? '다음 날 ' : ''}${toTime(due % 1440)}`;
  return h('span.dflag', { title: text, style: `left:${x(Math.min(due, 1439))}px;top:${GAP + it.lane * pitch + CARD_H + 1}px` }, pic('flag'), text);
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
    const list = ctx.chips.get(open.key);
    if (!list?.length) return null;
    head = `${laneName(rest[0])} · 시각 없음 ${list.length}개`;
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
/** 위 = 흐름, 아래 = 목록. 낮은 화면에서는 v.pane 하나만 */
function draw(box) {
  const day = ui.day, v = view(), t0 = performance.now(), one = phone(), pref = flowPref();
  // 같은 이벤트가 위아래로 두 번 보이지 않게, 목록은 펴기 전에는 접어 둔다(흐름을 접었으면 목록만)
  const flowOn = one ? v.pane === 'flow' : !pref.shut, listOn = one ? v.pane === 'list' : !!pref.shut || !!pref.list, footOnly = !one && !listOn;
  const focused = document.activeElement?.closest?.('.dcard,.tv-row')?.dataset.id, was = $('.tv-scroll', box);
  if (was) v.ttop = was.scrollTop;
  if (wideDay !== day) {
    if (wideDay >= 0) v.ttop = v.top = 0; // 다른 날은 위에서부터
    wide = new Set(); wideDay = day; typing = null;
  }

  const forked = new Map(), checks = new Map(), data = clashData(), dayForks = data.forks.filter((c) => c.day === day);
  for (const c of dayForks) for (const id of c.ids) (c.level === 'fork' ? forked : checks).set(id, c);
  const got = collect(day), list = split(day, got), allCh = ui.f.ch ? split(day, collect(day, { ...ui.f, ch: '' })).rows : list.rows;
  const tags = warnsOn(day), sel = ui.sel, fresh = sel !== lastSel;
  // 목록의 아래쪽에 있는 것을 고르면 펴서 보인다
  if (fresh && sel && !list.rows.some((r) => r.e.v.id === sel)) {
    if (list.loose.some((e) => e.v.id === sel)) v.foot = true;
  }
  const table = drawTable({
    day, v, data: list, only: footOnly, forks: dayForks, forked, checks, tags, key: rowKey, openParent, goDay, editTime, why: fixedWhy, lockIcon: () => pic('lock'),
    blur: (id) => { if (pend?.id === id) setTimeout(() => { if (document.activeElement?.dataset?.id !== id) flush(); }, 0); },
  });
  const main = h('div.dmain'), root = h('div.dayv' + (narrow() ? '.small' : '') + (one ? '.one' : ''));
  root.append(...[summaryBar({ v, data: list, all: allCh }), table.alarms, flowOn && main].filter(Boolean));
  const tools = toolRow(v, one, pref, main, root);
  if (tools) root.append(tools);
  if (footOnly) table.el.classList.add('only');
  if (listOn || footOnly) root.append(table.el);
  box.replaceChildren(root);
  geo = null;
  const extra = flowOn ? flow(main, root, { day, v, got, forked, checks, tags }) : null;
  if (listOn) {
    const sc = $('.tv-scroll', table.el);
    sc.scrollTop = v.ttop ?? 0;
    sc.addEventListener('scroll', () => { if (sc.isConnected) v.ttop = sc.scrollTop; });
    if (focused && !extra?.focused) $(`.tv-row[data-id="${CSS.escape(focused)}"]`, sc)?.focus({ preventScroll: true });
  }
  if (flowOn) extra.place(focused);
  const pop = timePop();
  if (pop) {
    root.append(pop);
    pop.style.left = `${Math.max(4, Math.min(typing.x, root.clientWidth - pop.offsetWidth - 4))}px`;
    pop.style.top = `${Math.max(4, Math.min(typing.y, root.clientHeight - pop.offsetHeight - 4))}px`;
  }
  if (fresh) {
    lastSel = sel;
    // 옆 칸이 열린 뒤의 폭으로 본다
    if (sel) requestAnimationFrame(() => {
      const id = CSS.escape(sel);
      $(`.tv-row[data-id="${id}"], .tv-card[data-id="${id}"]`, root)?.scrollIntoView({ block: 'nearest' });
      showCard(id);
    });
  }
  draw.ms = performance.now() - t0;
}
/** 고른 것의 카드(앞 카드에 접힌 것은 그 카드)가 흐름 안에 보이게 */
function showCard(id) {
  const el = $(`.dcard[data-id="${id}"]`) ?? $('.dcard.kidsel');
  if (!el || !geo) return;
  const sc = geo.sc, a = el.getBoundingClientRect(), b = sc.getBoundingClientRect(), head = 48;
  const left = b.left + geo.sticky, right = b.left + sc.clientWidth - geo.right;
  if (a.right > right) sc.scrollLeft += a.right - right + 8; else if (a.left < left) sc.scrollLeft -= left - a.left + 8;
  if (a.bottom > b.bottom) sc.scrollTop += a.bottom - b.bottom + 8; else if (a.top < b.top + head) sc.scrollTop -= b.top + head - a.top + 4;
}
/** 흐름과 목록 사이의 줄: 눈금 · 보기 · 높이 끌기 · 접기 */
function toolRow(v, one, pref, main, root) {
  if (one && v.pane !== 'flow') return null;
  const i = ZOOMS.findIndex(([z]) => z === v.zoom), shut = !one && pref.shut;
  const zoom = h('div.dzoom', { role: 'group', 'aria-label': '눈금' },
    h('button.ib', { 'aria-label': '눈금 작게', disabled: i <= 0, onclick: () => setZoom(ZOOMS[i - 1][0]) }, '−'),
    h('b', { 'aria-live': 'polite' }, v.zoom ? ZOOMS[i][1] : '배율'),
    h('button.ib', { 'aria-label': '눈금 크게', disabled: i >= ZOOMS.length - 1, onclick: () => setZoom(ZOOMS[i + 1][0]) }, '+'),
    h('button.btn.soft' + (v.zoom === 0 ? '.on' : ''), { 'aria-pressed': String(v.zoom === 0), onclick: () => setZoom(0) }, '하루 맞춤'));
  const size = (px) => { const max = root.clientHeight - 200, to = Math.round(Math.min(Math.max(96, max), Math.max(96, px))); main.style.height = `${to}px`; return to; };
  const grip = !one && !shut && pref.list && h('div.dgrip', {
    role: 'separator', tabIndex: 0, 'aria-orientation': 'horizontal', 'aria-label': '흐름 높이 바꾸기', title: '끌어서 높이를 바꿔요',
    onkeydown: (ev) => { if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return; ev.preventDefault(); keepFlow({ h: size(main.offsetHeight + (ev.key === 'ArrowUp' ? -24 : 24)) }); },
    onpointerdown: (ev) => {
      ev.preventDefault();
      const y = ev.clientY, from = main.offsetHeight; let to = from;
      const onMove = (e) => { to = size(from + e.clientY - y); };
      const off = () => { removeEventListener('pointermove', onMove); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); if (to !== from) { keepFlow({ h: to }); paint(); } };
      addEventListener('pointermove', onMove); addEventListener('pointerup', off); addEventListener('pointercancel', off);
    },
  }, h('i'));
  return h('div.dtools', {}, !shut && zoom,
    !shut && h('span.dj', {}, h('button.btn.soft' + (v.busy || v.order ? '.on' : ''), { 'aria-expanded': String(menuOpen), 'aria-label': '보기 설정', onclick: () => { menuOpen = !menuOpen; jumpOpen = false; paint(); } }, icon('grip'), '보기'), menuOpen && menu()),
    grip || h('span.sp'),
    !one && h('button.btn.soft.dshut', { 'aria-expanded': String(!shut), onclick: () => { keepFlow({ shut: !shut }); paint(); } }, chevron(shut ? 'down' : 'up'), shut ? '흐름 펴기' : '흐름 접기'),
    !one && !shut && h('button.btn.soft.dlist', { 'aria-expanded': String(!!pref.list), onclick: () => { keepFlow({ list: !pref.list }); paint(); } }, chevron(pref.list ? 'down' : 'up'), pref.list ? '목록 접기' : '목록 펴기'));
}
/** 흐름을 main에 그린다. 돌려주는 것의 place()는 화면에 붙은 뒤 보던 자리를 되살린다 */
function flow(main, root, { day, v, got, forked, checks, tags }) {
  const step = v.zoom, { at, chips, kids } = got, warn = new Map(), data = clashData();
  for (const c of data.list) if (c.day === day) for (const id of c.ids) (warn.get(id) ?? warn.set(id, []).get(id)).push(c);
  const forks = new Map();
  for (const c of data.forks) if (c.day === day && c.level === 'fork') for (const id of c.ids) (forks.get(id) ?? forks.set(id, []).get(id)).push(c);
  const sc = h('div.dsc'); main.append(sc);
  const labW = narrow() ? 76 : 97, untimed = [...chips.keys()].some((k) => k.startsWith('시각 미정')), noneW = untimed ? (narrow() ? 120 : 176) : 0;
  // 옆 칸이 열리고 닫혀도 눈금 폭이 바뀌지 않게 창 폭으로 셈한다. 하루 맞춤만 지금 칸 폭에 맞춘다
  const w = narrow() && step === 0 ? 132 : CARD_W[step];
  // 하루 맞춤: 07~24시(새벽에 있으면 00~24시)와 그날 마지막 카드까지 한 화면에
  const fold = !at.some((it) => it.m < FIRST), room = Math.max(320, (main.clientWidth || root.clientWidth) - labW - noneW - 14), lastAt = Math.max(0, ...at.map((it) => it.m));
  const from = fold ? FIRST : 0, base = fold ? DAWN_W : 0;
  const px = step === 0 ? Math.min((room - base) / (1440 - from), lastAt > from ? (room - base - w - 8) / (lastAt - from) : Infinity) : step === 60 ? Math.max(64, (innerWidth - labW - noneW) / 15) / 60 : TICK[step] / step;
  const ax = axis(px, at, v.busy, w, fold), { x, inv, width } = ax;
  /** 눈금 글자 · 빈 칸 누르기의 단위(분) */
  const unit = step === 0 ? (px * 60 >= 56 ? 60 : px * 120 >= 44 ? 120 : 240) : step;
  geo = { sc, x, inv, sticky: labW, right: noneW, viewW: () => sc.clientWidth - labW - noneW };
  root.style.setProperty('--lab', `${labW}px`);
  main.style.cssText = `--none:${noneW}px;--w:${width}px;--tick:${ax.used ? width * 2 : unit * px}px;--dawn:${ax.dawn}px`;

  const all = channels().map((ch) => {
    const list = at.filter((it) => lane(it.e) === ch);
    let lanes = stack(list, x, w), shown = list, groups = [];
    const over = lanes > MAXL;
    if (over && !wide.has(ch) && !list.some((it) => (it.e.v.id === ui.sel || kids.get(it.e.v.id)?.some((k) => k.v.id === ui.sel)) && it.lane >= MAXL - 1)) { ({ shown, groups } = bundle(list, w, MAXL)); lanes = MAXL; }
    // 뒤에 빈 자리가 있으면 카드를 넓혀 제목을 덜 자른다
    for (const it of shown) {
      const next = Math.min(width, ...shown.filter((o) => o.lane === it.lane && o.x > it.x).map((o) => o.x - GAP), ...groups.filter((g) => it.lane === MAXL - 1 && g.x > it.x).map((g) => g.x - GAP));
      it.w = Math.max(w, Math.min(next - it.x, 260));
    }
    const under = shown.some((it) => dueAt(it) !== null || !it.e.t.send && HOURS[it.e.t.spot]);
    const none = chips.get('시각 미정|' + ch) ?? [];
    return { ch, list: shown, groups, lanes, over, none, pitch: CARD_H + (under ? UNDER : GAP), empty: !list.length && !none.length };
  });
  const nothing = all.every((r) => r.empty), rows = all.filter((r) => !r.empty || v.allCh || nothing);
  const ids = rows.flatMap((r) => r.list.map((it) => it.e.v.id));

  const bands = weekend(day) ? WEEKEND : BANDS;
  const cell = (...kids) => h('span.none', {}, ...kids);
  const stages = h('div.dhead.stages', {}, h('span.lab'), h('div.track', {},
    ax.dawn > 0 && h('span.dawn', { style: `left:0;width:${ax.dawn}px`, title: '00:00~07:00에는 이벤트가 없어 접었어요' }, h('b', {}, '새벽')),
    bands.map(([spot, f], i) => { const wide = x(bands[i + 1]?.[1] ?? 1440) - x(f); return h('span' + (wide < 52 ? '.tight' : ''), { style: `left:${x(f)}px;width:${wide}px` }, h('b', {}, (wide < 34 ? SPOTS[spot].replace(' ', '') : SPOTS[spot]) + (weekend(day) && i === 0 ? ' · 주말' : ''))); })), noneW > 0 && cell(h('b', {}, '시각 없음')));
  const marks = [];
  for (let m = 0; m < 1440; m += unit) if (ax.used ? ax.used[Math.floor(m / 60)] : !ax.dawn || m >= FIRST) marks.push(h('span', { style: `left:${x(m)}px` }, toTime(m)));
  const ruler = h('div.dhead.ruler', {}, h('span.lab'), h('div.track', { 'data-px': String(px), 'data-dawn': String(ax.dawn) }, marks), noneW > 0 && cell());
  const gaps = () => (ax.used ?? []).map((u, k) => !u && h('i.gap', { style: `left:${x(k * 60)}px;width:${EMPTY_W}px`, title: `${toTime(k * 60)}부터 1시간은 비어 있어요` }));

  /** 시각 없는 것: 제목 둘, 더 있으면 「+n」 */
  const noneCell = (ch, list) => {
    const k = '시각 미정|' + ch, one = (e) => h('button.chip', { title: e.v.title, 'data-id': e.v.id, onclick: (ev) => choose(ev, e.v.id, ids) }, e.v.title);
    const rest = list.length > 2 && h('button.chip.dn', { 'aria-expanded': String(open?.key === k), 'aria-label': `${laneName(ch)} 시각 없음 ${list.length}개 모두 보기`, onclick: () => { open = open?.key === k ? null : { key: k }; paint(); } }, `+${list.length - 2}`);
    return cell(list.slice(0, 1).map(one), list.length > 1 && h('span.dtwo', {}, one(list[1]), rest));
  };
  const body = rows.map(({ ch, list, groups, lanes, over, none, pitch, empty }) => {
    const ctx = { tags, forked: forks, checks, kids, ids, pitch };
    const track = h('div.track', {
      onclick: (ev) => {
        if (ev.target !== track) return;
        if (open || typing) { open = typing = null; return paint(); }
        add(ch, Math.min(1439, Math.max(0, Math.floor(inv(ev.clientX - track.getBoundingClientRect().left) / unit) * unit)));
      },
    }, gaps(), list.map((it) => span(it, x, pitch)), list.map((it) => card(it, ctx)), list.map((it) => flag(it, x, pitch)), groups.map((g) => h('button.more', {
      style: `left:${g.x}px;top:${GAP + (MAXL - 1) * pitch}px;width:${w}px`, 'aria-label': `${laneName(ch)} 겹친 ${g.list.length}개 펼치기`,
      onclick: () => { wide.add(ch); paint(); },
    }, `+${g.list.length}`, chevron('down'))));
    return h('div.drow' + (empty ? '.low' : ''), { 'data-ch': ch, style: `height:${Math.max(empty ? 48 : GAP + lanes * pitch, none.length > 1 ? 96 : 0)}px` },
      h('span.lab', {}, h('span.c-' + ch, {}, pic(ch)), h('b', {}, ch === '본편' ? [chName('본편') + '·', h('wbr'), chName('활동')] : chName(ch)), over && wide.has(ch) && h('button.fold', { 'aria-label': `${laneName(ch)} 겹친 것 접기`, onclick: () => { wide.delete(ch); paint(); } }, chevron('up'))),
      track, noneW > 0 && noneCell(ch, none));
  });
  const hidden = all.filter((r) => r.empty);
  const addRow = hidden.length > 0 && !nothing && h('div.dadd', {}, h('button', { 'aria-expanded': String(!!v.allCh), onclick: () => { v.allCh = !v.allCh; paint(); } }, v.allCh ? '빈 줄 접기' : `+ ${hidden.map((r) => laneName(r.ch)).join(' · ')}`));
  const grid = h('div.dgrid', {}, stages, ruler, body, addRow);
  sc.append(grid);

  const out = (test) => at.filter((it) => test(it.m));
  const dawn = out((m) => m < FIRST), late = out((m) => m >= LATE);
  const pill = (list, text, m) => list.length > 0 && h('button.pill', { onclick: () => goTime(m) }, `${text} ${list.length}개 보기`);
  if (step !== 0) main.append(h('div.pills', {}, pill(dawn, '새벽에', Math.min(...dawn.map((i) => i.m)) + 60), pill(late, '늦은 밤에', Math.max(...late.map((i) => i.m)))));
  if (nothing) main.append(h('p.dnone', {}, ui.f && Object.values(ui.f).some(Boolean) ? '거르기에 맞는 이벤트가 없어요.' : '이 날에 정해진 이벤트가 없어요. 빈 칸을 누르면 새로 만들어요.'));
  const pop = popup({ kids, chips }); if (pop) root.append(pop);
  const why = note({ warn, forked: forks, checks: new Map([...checks].map(([id, c]) => [id, [c]])) }); if (why) main.after(why);

  return {
    place(focused) {
      // 높이: 고른 값, 없으면 내용만큼(화면의 40% 안)
      if (root.querySelector('.tv.only>.tv-foot.open')) main.style.height = `${grid.scrollHeight + 2}px`;
      else if (!phone() && flowPref().list) main.style.height = `${Math.round(flowPref().h ? Math.min(flowPref().h, Math.max(96, root.clientHeight - 200)) : Math.min(grid.scrollHeight + 2, root.clientHeight * 0.4))}px`;
      wires(grid, at);
      // 보던 자리. 눈금을 바꾸면 가운데 시각을 지킨다
      if (zoomTo !== null) { sc.scrollLeft = x(zoomTo) - geo.viewW() / 2; if (step !== 0) v.left = inv(sc.scrollLeft); zoomTo = null; }
      else sc.scrollLeft = step === 0 ? 0 : x(v.left);
      sc.scrollTop = v.top;
      let set = sc.scrollLeft;
      sc.addEventListener('scroll', () => { if (!sc.isConnected) return; if (step !== 0 && Math.abs(sc.scrollLeft - set) > 1) { v.left = inv(sc.scrollLeft); set = -1e9; } v.top = sc.scrollTop; });
      if (focused) $(`.dcard[data-id="${CSS.escape(focused)}"]`, sc)?.focus({ preventScroll: true });
      if (pend) { const el = $(`.dcard[data-id="${CSS.escape(pend.id)}"]`, sc); if (el) { el.classList.add('moving'); ghost(el, pend.minute, x(pend.minute)); } }
    },
  };
}
/** 「보기」: 있는 구간만 · 빈 채널 · 채널 차례 */
function menu() {
  const v = view(), list = channels();
  const flag = (key, text) => h('label.vopt', {}, h('input', { type: 'checkbox', checked: !!v[key], onchange: (ev) => { if (key === 'busy') zoomTo = centerNow(); v[key] = ev.target.checked; paint(); } }), h('span', {}, text));
  const swap = (i, d) => { const o = [...list]; [o[i], o[i + d]] = [o[i + d], o[i]]; v.order = o; paint(); };
  const move1 = (i, d, label, dir) => h('button.ib', { 'aria-label': `${laneName(list[i])} ${label}`, title: label, disabled: i + d < 0 || i + d >= list.length, onclick: () => swap(i, d) }, chevron(dir));
  return h('div.djump.dmenu', { role: 'dialog', 'aria-label': '보기 설정' },
    flag('busy', '이벤트가 있는 구간만'),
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
  const pane = (k, text) => h('button' + (v.pane === k ? '.on' : ''), { 'aria-pressed': String(v.pane === k), onclick: () => { if (v.pane === k) return; pend = null; open = null; menuOpen = false; v.pane = k; lastSel = null; paint(); } }, text);
  if (phone()) end.append(h('div.zseg.modes', { role: 'group', 'aria-label': '보기 방식' }, pane('flow', '흐름'), pane('list', '목록')));
  end.append(filterButton(), h('button.btn.main', { 'aria-label': '새 이벤트', onclick: () => openWriter({ day: ui.day }) }, icon('plus'), h('span.long', {}, '새 이벤트')));
}
addEventListener('resize', () => { if (onView('day')) { cancel(); paint(); } });

// 들어올 때마다 고른 이벤트가 보이게 다시 민다
const dayView = { id: 'day', name: '타임라인', draw, bar, enter() { lastSel = null; return false; }, keep() { flush(); open = typing = null; jumpOpen = menuOpen = false; } };
export { dayView };
