// 틀: 위 줄, 세 칸, 보기 전환, 다시 그리기(paint · repaint), 글쇠.
import { $, app, h, icon, iconBtn } from './dom.mjs';
import { next, past, redo, ui, undo } from './state.mjs';
import { onView, setView, view, views } from './views.mjs';
import { applyLayout, makeHandles, narrow, toggle } from './layout.mjs';
import { hitList } from './search.mjs';
import { MAC, openPalette } from './palette.mjs';
import { home, render } from './map.mjs';
import { close, openPane, panel } from './panel.mjs';
import { database } from './database.mjs';
import { undoKey } from './people.mjs';
import { drawSave, play, toggleSave } from './changes.mjs';
import { checkPage } from './check-page.mjs';
import { dashPage } from './dash.mjs';
import { dayStepper, filterButton, weekNav, weekStepper } from './weekbar.mjs';
import { openWriter, painted } from './writer.mjs';

const PAGES = ['대시보드', '이벤트', '데이터베이스', '검수'];
const top = {};
function frame() {
  const q = h('input', { type: 'search', placeholder: '이벤트를 찾아 보세요', 'aria-label': '이벤트 찾기' }), hits = h('div.hits', { hidden: true }), find = h('div.find', {}, icon('find'), q, h('button.allkey', { 'aria-label': '모두에서 찾기', title: '멤버 · 지표 · 대사 · 작업까지 모두에서 찾기', onclick: () => openPalette(onView('list') ? '' : q.value) }, MAC ? '⌘K' : 'Ctrl K'), hits);
  const shut = () => { if (!onView('list')) q.value = ''; hits.hidden = true; head.classList.remove('finding'); };
  const find_ = () => {
    if (onView('list')) { hits.hidden = true; if (ui.q !== q.value) { Object.assign(ui, { q: q.value, detail: false, peek: null }); ui.scroll.list = 0; paintRest(); } return; }
    hits.hidden = !q.value.trim(); if (hits.hidden) return;
    hits.replaceChildren(...hitList(q.value, shut));
  };
  q.addEventListener('input', find_);
  q.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing) $('button', hits)?.click(); if (ev.key === 'Escape') { ev.stopPropagation(); shut(); top.find.focus(); } });
  find.addEventListener('focusout', (ev) => { if (!find.contains(ev.relatedTarget)) setTimeout(() => { if (!find.contains(document.activeElement)) { hits.hidden = true; head.classList.remove('finding'); } }, 150); });
  q.addEventListener('focus', find_);
  Object.assign(top, {
    q,
    nav: iconBtn('menu', '탐색 칸', () => toggle('l'), 'btn.sq.tonav'), side: iconBtn('side', '속성 칸', () => toggle('r'), 'btn.sq.toside'),
    tabs: PAGES.map((p) => h('button', { onclick: () => show(p) }, p)), find: iconBtn('find', '이벤트 찾기', () => { if (!onView('list')) return openPalette(); head.classList.add('finding'); q.focus(); }, 'btn.sq.tofind'),
    undo: iconBtn('undo', '되돌리기', undo, 'btn.sq'), redo: iconBtn('redo', '다시 하기', redo, 'btn.sq'), said: h('span.savesr', { role: 'status' }),
    save: h('button.btn.savebtn', { onclick: toggleSave, 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }),
  });
  const head = h('header.top', {}, top.nav, h('h1', {}, 'DEBUT'), h('nav.tabs', { 'aria-label': '페이지' }, top.tabs), h('span.sp'), find, top.find, top.undo, top.redo, top.save, top.said, h('button.btn.line.play', { onclick: () => play(), 'aria-label': '테스트 플레이' }, icon('play'), h('span', {}, '테스트 플레이')), top.side);
  const rail = h('nav.rail', { onscroll: () => { ui.scroll['nav' + ui.page] = rail.scrollTop; } });
  app.replaceChildren(head, rail, h('div.center', {}, h('div.viewbar'), h('div.box')));
  makeHandles(); applyLayout();
}
function syncTop() {
  top.tabs.forEach((b) => { const on = b.textContent === ui.page; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  top.undo.disabled = !past.length; top.redo.disabled = !next.length;
  const want = onView('list') ? ui.q : ''; if (document.activeElement !== top.q) top.q.value = want;
  drawSave(top.save, top.said);
}
function rail() {
  const r = $('.rail'); r.setAttribute('aria-label', ui.page); r.replaceChildren();
  if (ui.page === '이벤트') (view().nav ?? (TIMED.has(ui.view) ? weekNav : null))?.(r);
  if (r.childElementCount) r.scrollTop = ui.scroll['nav' + ui.page] ?? 0; // 빈 칸에 적으면 자리 계산만 한 번 더 한다
}
const TIMED = new Set(['week', 'day']);
/** 보기 줄: 보기 탭 | 가운데(주 · 날 이동) | 오른쪽(거르기 · 새 이벤트). 보기가 bar(mid, end)를 주면 가운데 · 오른쪽을 그것이 채운다 */
function viewbar(bar) {
  const mid = h('div.mid'), end = h('div.end'), v = view();
  if (v.bar) v.bar(mid, end);
  else if (TIMED.has(v.id)) { (v.id === 'week' ? weekStepper : dayStepper)(mid); end.append(filterButton(), h('button.btn.main', { onclick: () => openWriter({ day: ui.day }), 'aria-label': '새 이벤트' }, icon('plus'), h('span.long', {}, '새 이벤트'))); }
  else if (v.id === 'list') end.append(filterButton());
  bar.replaceChildren(h('div.vtabs', { role: 'group', 'aria-label': '보기' }, views.map((x) => h('button' + (x.id === ui.view ? '.on' : ''), { 'data-v': x.id, 'aria-pressed': String(x.id === ui.view), onclick: () => (x.id !== ui.view || x.id === 'list') && setView(x.id) }, x.name))), mid, end);
}
/** 화면을 지금 상태로 다시 그린다. 초점과 보던 자리는 지킨다 */
function paint() { draw(true); }
/** 속성 칸은 그대로 두고 나머지만: 방금 openPane이 그렸거나(이벤트 열기), 칸과 상관없는 것(목록 검색)이 바뀌었을 때 */
function paintRest() { draw(false); }
function draw(side) {
  const back = holdFocus(); syncTop(); applyLayout(); rail();
  document.body.classList.toggle('norail', ui.page !== '이벤트' || !view().nav && !TIMED.has(ui.view));
  const bar = $('.viewbar'), box = $('.box'), key = ui.page === '이벤트' ? ui.view : ui.page;
  bar.hidden = ui.page !== '이벤트';
  if (!bar.hidden) viewbar(bar);
  if (box.dataset.for !== key) { box.replaceChildren(); box.dataset.for = key; }
  if (ui.page === '이벤트') view().draw(box); else if (ui.page === '검수') checkPage(box); else if (ui.page === '대시보드') dashPage(box); else database(box);
  if (side) panel(); back(); painted();
}
function holdFocus() {
  const el = document.activeElement, box = el?.closest?.('.detail,.pane,.stage,.items,.rail,.viewbar,.checks,.ds'), name = (x) => x.tagName + '|' + (x.getAttribute('aria-label') ?? x.textContent);
  const cls = box && '.' + box.classList[0], n = box ? [...box.querySelectorAll(el.tagName)].filter((x) => name(x) === name(el)).indexOf(el) : 0, key = box && name(el);
  return () => {
    const want = ui.want !== null && $(`[data-at="${CSS.escape(ui.want)}"] :is(p,.cmd b)[contenteditable]`); ui.want = null;
    if (want) { want.focus(); want.scrollIntoView({ block: 'nearest' }); return; }
    if (ui.focusItem) { ui.focusItem = false; const b = $('.backto'); return (b?.offsetParent ? b : $('.items .on'))?.focus({ preventScroll: true }); }
    if (box && document.activeElement === document.body) [...($(cls)?.querySelectorAll(el.tagName) ?? [])].filter((x) => name(x) === key)[n]?.focus({ preventScroll: true });
  };
}
/** 누르고 있는 동안에는 다시 그리기를 미룬다. 적던 칸을 떠나며 화면이 바뀌면 누른 단추가 사라지기 때문 */
let held = false, waiting = false;
const repaint = () => { if (held) waiting = true; else paint(); };
const letGo = (ev) => setTimeout(() => { held = false; if (waiting) { waiting = false; paint(); } }, ev.pointerType === 'mouse' ? 0 : 80);
addEventListener('pointerdown', () => { held = true; }, true);
addEventListener('click', () => { held = false; }, true); // 누른 단추가 일을 시작하면 바로 그린다
addEventListener('pointerup', letGo, true); 
addEventListener('pointercancel', letGo, true);
function show(page) {
  ui.lo = false;
  if (ui.page === page) return paint();
  if (ui.page === '이벤트') view().keep?.();
  ui.page = page; openPane(null);
  if (page !== '이벤트' || !view().enter?.()) paint();
}
addEventListener('keydown', (ev) => {
  const write = ev.target.closest?.('input:not([type=button]),textarea,[contenteditable]');
  if ((ev.ctrlKey || ev.metaKey) && !write && !ev.altKey && 'zy'.includes(ev.key.toLowerCase())) { ev.preventDefault(); const redoing = ev.shiftKey || ev.key.toLowerCase() === 'y'; if (!undoKey(!redoing)) (redoing ? redo : undo)(); }
  if (ev.key !== 'Escape') return;
  if (ui.filters) { ui.filters = false; paint(); } else if (narrow() && ui.lo) { ui.lo = false; paint(); } else if (ui.panel) close();
});
addEventListener('resize', () => {
  applyLayout(); syncTop();
  if (ui.page !== '이벤트' || ui.view !== 'map') return;
  if (ui.map === '전체' && !ui.sel) home(); else render();
});

export { frame, paint, paintRest, repaint, show, syncTop };
