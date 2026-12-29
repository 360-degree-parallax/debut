// 캘린더 아래 보관함: 날이 없거나 따로 봐야 하는 이벤트. 접으면 갈래 줄만 남고, 펴면 찾기 · 거르기 · 높이 조절.
// 보이는 줄만 그린다. 날을 정할 수 있는 것은 요일 · 주차로 끌어 놓는다(move.mjs).
import { comma, h, icon } from './dom.mjs';
import { MEMBERS, NAME } from './data.mjs';
import { ui } from './state.mjs';
import { entries, passes } from './entries.mjs';
import { CHANNELS, chName } from './time.mjs';
import { choose } from './select.mjs';
import { placeBadge } from './badge.mjs';
import { spanOf } from './span.mjs';
import { EV } from './model.mjs';
import { findings } from './check-page.mjs';
import { setView } from './views.mjs';
import { paint } from './frame.mjs';
import { chevron, dragMove, openMenu, stuck } from './move.mjs';
import { chIcon, mark } from './week.mjs';

const ROW = 44;
const KEY = 'debut.tool.drawer';
const stored = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
const st = { open: false, full: false, h: 240, tab: 'cond', q: '', ch: '', who: '', place: '', ...stored() };
const at = {};
const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch { /* 못 남기면 이번에만 */ } };
const set = (x) => { Object.assign(st, x); keep(); paint(); };

const TABS = [['unplaced', '일정 미배치', '미배치'], ['cond', '조건부 이벤트', '조건부'], ['week', '이번 주 관련', '이번 주'], ['review', '검수 필요', '검수'], ['sel', '선택한 이벤트', '선택']];
/** 갈래마다의 [{ e, note }] */
function lists(data) {
  const all = entries().filter((e) => !e.v.old && passes(e, ui.f, '')), row = (e) => ({ e });
  const weekIds = new Set([...data.cards, ...data.bands, ...data.open.filter((e) => e.t.day !== null), ...[...data.kids.values()].flat()].map((e) => e.v.id));
  const byId = new Map(all.map((e) => [e.v.id, e])), notes = new Map();
  // 저장을 막는 오류는 어느 주든, 나머지는 이 주의 것
  for (const f of findings()) for (const id of f.ids) if (byId.has(id) && (f.group === 'error' || weekIds.has(id)) && !notes.has(id)) notes.set(id, f.text);
  const picks = ui.picks.size ? [...ui.picks] : ui.sel ? [ui.sel] : [], every = new Map(entries().map((e) => [e.v.id, e]));
  return {
    // 날 없이 조건으로 나오는 것은 빠진 일정이 아니다
    unplaced: all.filter((e) => e.t.how === 'none' && e.place.type !== 'chain').map(row),
    cond: all.filter((e) => e.t.how !== 'none' && e.t.day === null && e.place.type !== 'chain').map(row),
    week: data.open.filter((e) => e.t.day !== null).map(row),
    review: [...notes].map(([id, note]) => ({ e: byId.get(id), note })),
    sel: picks.map((id) => every.get(id)).filter(Boolean).map(row),
  };
}
const narrowed = (list) => { const word = st.q.trim().toLowerCase(), f = { ch: st.ch, who: st.who, place: st.place }; return list.filter((x) => passes(x.e, f, word)); };
const whenText = ({ t, v }) => (t.day === null ? v.when || '조건이 맞는 날' : `${Math.floor(t.day / 7) + 1}주${t.until === null ? '부터' : t.until > t.day ? `~${Math.floor(t.until / 7) + 1}주` : ''} ${v.when ?? ''}`);

let shown = [];
function rowEl({ e, note }, i) {
  const { v } = e, span = spanOf(v, (id) => EV.get(id)), why = stuck(v.id), on = ui.picks.has(v.id) || ui.sel === v.id && !ui.picks.size;
  const el = h('button.wk-row' + (on ? '.sel' : '') + (why ? '' : '.can'), { 'data-id': v.id, 'data-i': i, style: `top:${i * ROW}px`, title: why || '끌어서 요일이나 주차에 놓을 수 있어요.', onclick: (ev) => choose(ev, v.id, shown) },
    h('span.wk-hold', {}, why ? mark('lock') : icon('grip')), chIcon(e.ch), h('b', {}, v.title), h('small', { title: span?.text }, note ?? (span ? `${span.text} · ${whenText(e)}` : whenText(e))), placeBadge(v));
  if (!why) dragMove(el, { id: v.id, menu: (ev) => openMenu(ev, v.id) });
  el.addEventListener('contextmenu', (ev) => openMenu(ev, v.id));
  return el;
}
function body(list) {
  const box = h('div.wk-list', { role: 'group', 'aria-label': '보관함 이벤트' }), space = h('div', { style: `height:${list.length * ROW}px` });
  box.append(list.length ? space : h('p.wk-none', {}, st.tab === 'unplaced' ? '날을 정해야 하는데 빠진 것은 없어요.' : st.tab === 'sel' ? '고른 이벤트가 없어요.' : '보일 것이 없어요.'));
  shown = list.map((x) => x.e.v.id);
  let first = -1;
  const draw = (top) => {
    const from = Math.max(0, Math.floor(top / ROW) - 4);
    if (from === first) return;
    first = from;
    space.replaceChildren(...list.slice(from, from + Math.ceil(innerHeight / ROW) + 8).map((x, i) => rowEl(x, from + i)));
  };
  const saved = at[st.tab] ?? 0;
  draw(saved);
  box.addEventListener('scroll', () => { at[st.tab] = box.scrollTop; draw(box.scrollTop); });
  queueMicrotask(() => { box.scrollTop = saved; });
  box.addEventListener('keydown', (ev) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[ev.key], now = ev.target.closest('.wk-row');
    if (!step || !now) return;
    ev.preventDefault();
    const i = Math.max(0, Math.min(list.length - 1, +now.dataset.i + step));
    if (i * ROW < box.scrollTop) box.scrollTop = i * ROW; else if ((i + 1) * ROW > box.scrollTop + box.clientHeight) box.scrollTop = (i + 1) * ROW - box.clientHeight;
    draw(box.scrollTop);
    box.querySelector(`.wk-row[data-i="${i}"]`)?.focus();
  });
  return box;
}

/** 높이 손잡이: 끌거나 위아래 화살표 */
function grip(root) {
  const size = (px) => { st.h = Math.round(Math.max(132, Math.min(innerHeight - 160, px))); st.full = false; root.classList.remove('full'); root.style.height = st.h + 'px'; keep(); };
  return h('button.wk-size', { 'aria-label': '보관함 높이 조절(위아래 화살표)', title: '끌어서 높이를 바꿔요', 'data-h': '1',
    onkeydown: (ev) => { const d = { ArrowUp: 40, ArrowDown: -40 }[ev.key]; if (!d) return; ev.preventDefault(); ev.stopPropagation(); size(root.offsetHeight + d); },
    onpointerdown: (ev) => {
      ev.preventDefault();
      const y = ev.clientY, was = root.offsetHeight, move = (e) => size(was + y - e.clientY), end = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
      addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    } }, h('i'));
}

/** 낮은 화면에서 접힌 보관함은 요약 줄의 작은 단추가 대신한다 */
const drawerButton = () => !st.open && h('button.wk-drawer-btn', { 'aria-expanded': 'false', onclick: () => set({ open: true }) }, '보관함', chevron('up'));

function drawer(data) {
  if (!st.open && innerHeight < 560) return null;
  const all = lists(data), tab = all[st.tab] ? st.tab : 'cond';
  st.tab = tab;
  const root = h('section.wk-drawer' + (st.open ? '.open' : '') + (st.open && st.full ? '.full' : ''), { 'aria-label': '보관함', style: st.open && !st.full ? `height:${st.h}px` : '' });
  const tabs = h('div.wk-open', {}, h('div.wk-tabs', { role: 'group', 'aria-label': '보관함 갈래' }, TABS.map(([k, name, short]) => h('button' + (k === tab && st.open ? '.on' : ''), { 'data-tab': k, 'aria-pressed': String(k === tab && st.open), 'aria-label': `${name} ${all[k].length}개`, onclick: () => set({ tab: k, open: !(st.open && st.tab === k) }) },
    h('span.long', {}, name), h('span.short', {}, short), h('b', {}, comma(all[k].length))))),
    st.open && h('button.wk-ib', { 'aria-pressed': String(st.full), onclick: () => set({ full: !st.full }) }, st.full ? '원래 높이' : '전체'),
    h('button.wk-ib.fold', { 'aria-expanded': String(st.open), 'aria-label': st.open ? '보관함 접기' : '보관함 펴기', onclick: () => set({ open: !st.open }) }, chevron(st.open ? 'down' : 'up')));
  if (!st.open) { root.append(tabs); return root; }
  const list = h('div.wk-fill'), count = h('span.wk-n', { role: 'status' });
  const fill = () => { const l = narrowed(all[tab]).map((x) => ({ ...x, locked: !!stuck(x.e.v.id) })).sort((a, b) => a.locked - b.locked); count.textContent = l.length === all[tab].length ? '' : `${comma(l.length)}개 보임`; list.replaceChildren(body(l)); };
  const pick = (label, key, opts) => h('select', { 'aria-label': label, value: st[key], onchange: (ev) => { st[key] = ev.target.value; at[tab] = 0; keep(); fill(); } }, h('option', { value: '' }, label), opts.map(([k, name]) => h('option', { value: k }, name)));
  const picks = [pick('종류', 'ch', CHANNELS.map((c) => [c, chName(c)])), pick('멤버', 'who', MEMBERS.map((m) => [m.id, NAME[m.id]])), pick('배치 유형', 'place', [['free', '독립형'], ['fixed', '고정형'], ['chain', '종속형']])];
  for (const [i, key] of ['ch', 'who', 'place'].entries()) picks[i].value = st[key];
  root.append(tabs, h('div.wk-find', {}, grip(root), h('input', { type: 'search', placeholder: '보관함에서 찾기', 'aria-label': '보관함에서 찾기', value: st.q, oninput: (ev) => { st.q = ev.target.value; at[tab] = 0; keep(); fill(); } }), picks, count,
    h('button.wk-ib', { onclick: () => { ui.f = { ...ui.f, ch: st.ch || ui.f.ch }; ui.lmode = 'table'; ui.scroll.list = 0; setView('list'); } }, '이벤트 목록에서 보기')), list);
  fill();
  return root;
}

export { drawer, drawerButton };
