// 이벤트 목록 화면: 거르기 줄 · 표(보이는 줄만 그림) · 크게 보기.
import { chName } from './time.mjs';
import { reading, timeText } from './stats.mjs';
import { $, comma, h, icon, toast } from './dom.mjs';
import { DATA, MEMBERS, NAME, SPOTS } from './data.mjs';
import { ui } from './state.mjs';
import { fed } from './model.mjs';
import { placed } from './seat.mjs';
import { STAT } from './text.mjs';
import { CATS, MEMBER_IDS, passes } from './entries.mjs';
import { TYPES } from './place.mjs';
import { placeBadge } from './badge.mjs';
import { choose, clearPicks, openEvent } from './select.mjs';
import { paint } from './frame.mjs';
import { eventPage } from './event-page.mjs';
import { backToStat } from './database.mjs';
import { openWriter } from './writer.mjs';
import { ASKS, EMPTY_LF, LENS, SCHEDS, SUBS, TRIGS, active, allRows, clearAll, fillLf, filterRows, lf, sortRows, whenCell } from './list-data.mjs';

const FEW = 100;
/** 낮은 화면(폰 가로)은 머리줄과 줄을 낮춰 두 줄 이상 보이게 한다. 거르기 줄은 「거르기」로 펼친다. list.css의 같은 조건과 맞춘다 */
const short = () => innerHeight <= 480;
let ROW_H = 84, HEAD_H = 44;
/** [열쇠, 머리, 폭, 정렬 열쇠] */
const COLS = [
  ['ch', '채널', '76px', 'ch'], ['pc', '배치 유형', '92px', 'place'], ['sc', '일정 · 기준', '108px'], ['wh', '때', '76px', 'when'], ['nm', '제목', 'minmax(150px,1.4fr)', 'title'],
  ['fa', '멤버', '92px', 'who'], ['co', '나오는 조건', 'minmax(140px,1fr)'], ['fx', '바뀌는 수치', '236px'], ['asks', '선택', '48px', 'asks'], ['lines', '원고', '48px', 'lines'], ['links', '연결', '48px', 'links'],
];
/** 오른쪽 칸이 열렸거나 좁으면 채널과 배치를 한 칸에 */
const SIDE = [['ch', '채널 · 배치', '84px', 'ch'], ['wh', '때', '68px', 'when'], ['nm', '제목', 'minmax(96px,1fr)', 'title'], ['fa', '멤버', '56px', 'who'], ['fx', '바뀌는 수치', 'minmax(130px,1fr)']];
const minOf = (w) => Number(/\d+/.exec(w)[0]);
const minWidth = (cols) => cols.reduce((n, c) => n + minOf(c[2]), 0) + (cols.length - 1) * 8 + 20;
/** 지금 보이는 차례(오른쪽 칸의 ‹ ›와 ↑↓) */
let order = [];
export const listOrder = () => order;

const VIEWKEY = 'debut.tool.views';
const savedViews = () => { try { const l = JSON.parse(localStorage.getItem(VIEWKEY)); return Array.isArray(l) ? l : []; } catch { return []; } };
const keepViews = (l) => { try { localStorage.setItem(VIEWKEY, JSON.stringify(l)); } catch { toast('저장한 보기를 이 브라우저에 남기지 못했어요.'); } };

function changed() { ui.peek = null; ui.scroll.list = 0; paint(); }
/** 누른 단추 아래에 여는 칸. 다시 그려도 열려 있다 */
let pop = null;
function togglePop(key) { pop = pop === key ? null : key; paint(); }
addEventListener('pointerdown', (ev) => { if (pop && !ev.target.closest?.('.lpop, [data-pop], .toast')) { pop = null; paint(); } });
addEventListener('keydown', (ev) => {
  if (pop && ev.key === 'Escape') { ev.stopImmediatePropagation(); pop = null; paint(); return; }
  if (ui.page !== '이벤트' || ui.view !== 'list' || ui.detail || !ui.sel || !['ArrowUp', 'ArrowDown'].includes(ev.key)) return;
  if (ev.target.closest?.('input,select,textarea,[contenteditable],[role=separator],.lpop,dialog') || ev.altKey || ev.ctrlKey || ev.metaKey) return;
  const i = order.indexOf(ui.sel), to = order[i + (ev.key === 'ArrowUp' ? -1 : 1)];
  if (i < 0 || !to) return;
  ev.preventDefault(); ui.reveal = true; openEvent(to);
}, true);

const pick = (label, value, opts, on) => h('select', { 'aria-label': label, onchange() { on(this.value); } }, opts.map(([k, t]) => h('option', { value: k, selected: k === value }, t)));
const field = (label, el) => h('label.fld', {}, h('span', {}, label), el);

function howSelect() {
  const f = ui.f, l = lf(), now = f.how || (l.sub && 'sub:' + l.sub) || '';
  const opts = [['', '세부 전체'], ...SUBS.map((s) => [Object.keys(CATS).find((k) => CATS[k] === s) ?? 'sub:' + s, s])];
  return pick('세부', now, opts, (v) => { f.how = v.startsWith('sub:') ? '' : v; l.sub = v.startsWith('sub:') ? v.slice(4) : ''; changed(); });
}
const statOpts = (first) => [['', first], ...[...STAT.values()].map((s) => [s.id, s.name])];
function fxPop() {
  const l = lf();
  return [field('바뀌는 지표', pick('바꾸는 지표', l.fx, statOpts('고르지 않음'), (v) => { l.fx = v; if (!v) l.fxWho = l.fxDir = ''; changed(); })),
    field('누구', pick('바꾸는 지표의 누구', l.fxWho, [['', '누구든'], ...MEMBERS.map((m) => [m.id, m.name])], (v) => { l.fxWho = v; changed(); })),
    field('어느 쪽', pick('올림 내림', l.fxDir, [['', '올림 · 내림'], ['up', '올림'], ['down', '내림']], (v) => { l.fxDir = v; changed(); }))];
}
function morePop() {
  const l = lf(), f = ui.f, set = (k) => (v) => { l[k] = v; changed(); };
  const check = (label, on, fn) => h('label.check', {}, h('input', { type: 'checkbox', checked: on, onchange() { fn(this.checked); changed(); } }), label);
  return [check('조건을 추가할 수 있는 이벤트', l.gate, (x) => { l.gate = x; }), field('일정 방식', pick('일정 방식', l.sched, [['', '모두'], ...SCHEDS.map((x) => [x, x])], set('sched'))),
    field('발생 기준', pick('발생 기준', l.trig, [['', '모두'], ...TRIGS.map((x) => [x, x])], set('trig'))),
    field('주차', pick('주차', String(l.wk), [['', '모두'], ...Array.from({ length: 108 }, (_, i) => [String(i + 1), `${i + 1}주`])], set('wk'))),
    field('시간대', pick('시간대 거르기', l.spot, [['', '모두'], ...Object.entries(SPOTS)], set('spot'))),
    field('조건에 쓰는 지표', pick('조건에 쓰는 지표', l.cs, statOpts('모두'), set('cs'))),
    field('답', pick('답 개수', l.asks, [['', '모두'], ...ASKS], set('asks'))),
    field('원고 길이', pick('원고 길이', l.len, [['', '모두'], ...LENS], set('len'))),
    h('div.checks3', {}, check('조건 없음', l.nocond, (x) => { l.nocond = x; }), check('연결 끊김', l.broken, (x) => { l.broken = x; }), check('옛 저장 전용 빼기', l.noold, (x) => { l.noold = x; }), check('옮길 수 있는 것만', !!f.edit, (x) => { f.edit = x; }))];
}
function viewsPop() {
  const views = savedViews(), name = h('input', { type: 'text', 'aria-label': '보기 이름', placeholder: '보기 이름', maxLength: 24 });
  const apply = (v) => { clearAll(); Object.assign(ui.f, v.f); ui.lf = fillLf(v.lf); ui.lsort = v.sort ?? ''; pop = null; changed(); };
  const save = () => {
    const n = name.value.trim(); if (!n) return name.focus();
    const f = Object.fromEntries(['how', 'place', 'ch', 'who', 'edit', 'week'].map((k) => [k, ui.f[k]]));
    keepViews([...views.filter((v) => v.name !== n), { name: n, f, lf: { ...lf() }, sort: ui.lsort ?? '' }]); toast('보기를 저장했어요.'); paint();
  };
  name.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing) save(); });
  return [h('button.row1', { onclick: () => { clearAll(); ui.lf = { ...EMPTY_LF }; ui.lsort = ''; pop = null; changed(); } }, '전체'),
    views.map((v) => h('div.viewrow', {}, h('button.row1', { onclick: () => apply(v) }, v.name), h('button.ib', { 'aria-label': `${v.name} 보기 지우기`, onclick: () => { keepViews(views.filter((x) => x.name !== v.name)); paint(); } }, icon('x')))),
    h('div.viewrow', {}, name, h('button.btn.soft', { onclick: save }, '지금 보기 저장'))];
}
function colsPop() {
  const off = new Set(ui.lcols ?? []);
  return COLS.map(([k, t]) => h('label.check', {}, h('input', { type: 'checkbox', checked: !off.has(k), disabled: k === 'nm', onchange() { this.checked ? off.delete(k) : off.add(k); ui.lcols = [...off]; paint(); } }), t));
}
const POPS = { views: viewsPop, cols: colsPop, fx: fxPop, more: morePop };

function popButton(key, label, on) {
  return h('span.anchor', {}, h('button.btn.soft' + (on || pop === key ? '.on' : ''), { 'data-pop': key, 'aria-expanded': String(pop === key), onclick: () => togglePop(key) }, label, icon('chev')),
    pop === key && h('div.lpop.p-' + key, { role: 'group', 'aria-label': typeof label === 'string' ? label : '열', onclick: (ev) => ev.stopPropagation() }, POPS[key]()));
}
function filterRow() {
  const f = ui.f, l = lf();
  const places = h('div.chips.only', { role: 'group', 'aria-label': '배치 유형' }, [['', '전체'], ...Object.entries(TYPES)].map(([k, t]) => h('button' + (f.place === k ? '.on' : ''), { 'aria-pressed': String(f.place === k), onclick: () => { f.place = k; changed(); } }, t)));
  const more = ['gate', 'sched', 'trig', 'wk', 'spot', 'cs', 'asks', 'len', 'nocond', 'broken', 'noold'].filter((k) => l[k]).length + (f.edit ? 1 : 0);
  return h('div.howrow', {}, places, howSelect(),
    pick('채널', f.ch, [['', '채널 전체'], ...['본편', '활동', 'PULSE', 'LINK', 'POST', '돌발', '서브'].map((c) => [c, chName(c)])], (v) => { f.ch = v; changed(); }),
    pick('멤버', f.who, [['', '멤버 전체'], ...MEMBER_IDS.map((id) => [id, NAME[id]])], (v) => { f.who = v; changed(); }),
    popButton('fx', '바꾸는 지표', !!l.fx), popButton('more', more ? `거르기 더 ${more}` : '거르기 더', !!more));
}
function chipRow() {
  const on = active(), l = lf();
  if (!on.length) return null;
  return h('div.chiprow', {}, on.map((x) => h('button.fchip' + (x.key === 'week' ? '.weekchip' : ''), { 'aria-label': x.key === 'week' ? '주 거르기 풀기' : `${x.name} ${x.label} 거르기 풀기`, onclick: () => { x.clear(); changed(); } },
    x.key === 'week' ? (ui.f.week === 'none' ? '주가 없는 것만' : `${ui.f.week}주만`) : [h('small', {}, x.name), x.label], icon('x'))),
    on.length > 1 && h('div.seg', { role: 'group', 'aria-label': '거르기를 맞추는 방법' }, [[false, '모두 맞음'], [true, '하나라도']].map(([k, t]) => h('button' + (l.any === k ? '.on' : ''), { 'aria-pressed': String(l.any === k), onclick: () => { l.any = k; changed(); } }, t))),
    h('button.btn.soft', { onclick: () => { clearAll(); changed(); } }, '모두 지우기'));
}

const CIRC = '①②③④⑤⑥⑦⑧⑨';
function fxCell(r) {
  const g = r.groups, chips = (x) => (x.chips.length ? [x.chips.slice(0, 2).map((c) => h('span.c.' + c.tone, {}, c.body)), x.chips.length > 2 && h('em', {}, `+${x.chips.length - 2}`)] : h('span.mute', {}, '수치 없음'));
  if (!g.length) return h('span.mute', {}, '—');
  const max = g.length > 3 ? 2 : 3;
  return [g.slice(0, max).map((x, i) => h('span.al', {}, r.asks > 1 && x.label && h('i', {}, CIRC[i] ?? i + 1), chips(x))), g.length > max && h('span.al.rest', {}, `${r.asks > max ? '답' : '수치'} ${g.length - max}개 더`)];
}
const faces = (r) => (r.who.length ? h('span.stack', {}, r.who.slice(0, 4).map((id) => h('img', { src: DATA.faces[id], alt: NAME[id] }))) : h('span.mute', {}, '—'));
function cell(key, r, side) {
  const v = r.v, p = r.e.place;
  if (key === 'ch') return h('span.cch', {}, h('span.chname.c-' + r.e.ch, {}, chName(r.e.ch)), side && [placeBadge(v), sub(r)]);
  if (key === 'pc') return h('span.cpc', {}, placeBadge(v), sub(r));
  if (key === 'sc') return h('span.csc', {}, h('span', {}, r.sched), h('small', {}, r.trig), p.type === 'free' && p.why && h('small', { title: p.why }, '아직 못 옮김'));
  if (key === 'wh') { const [a, b] = whenCell(r.e.t, v); return h('span.cwh', {}, h('strong', {}, a), h('small', {}, b)); }
  if (key === 'nm') {
    const mark = v.old ? '옛 저장' : !placed(v) && !fed.has(v.id) && '안 놓음';
    return h('span.cnm', {}, h('b', {}, v.title), h('small', {}, `${v.when} · ${v.kind}`), v.for && h('span.tag.for', {}, `${v.for.length}명`), mark && h('span.tag' + (mark === '옛 저장' ? '' : '.k-지표'), {}, mark));
  }
  if (key === 'fa') return faces(r);
  if (key === 'co') return h('span.cco' + (r.cond ? '' : '.mute'), { title: r.cond || null }, r.cond || '조건 없음');
  if (key === 'fx') return h('span.cfx', {}, fxCell(r));
  return h('span.num', {}, key === 'asks' ? r.asks || '—' : key === 'lines' ? r.lines || '—' : r.links || '—');
}
function sub(r) {
  const c = r.e.cat;
  return c && c !== 'main' ? h('span.tag.br-' + c, {}, CATS[c]) : h('small', {}, r.e.place.sub ?? '');
}

function table(hits, side) {
  [ROW_H, HEAD_H] = short() ? [64, 36] : [84, 44];
  const off = new Set(ui.lcols ?? []), cols = (side ? SIDE : COLS).filter(([k]) => k === 'nm' || !off.has(k));
  const ul = h('div.items'), inner = h('div.vrows.many'), sort = ui.lsort ?? '';
  const grid = cols.map((c) => c[2]).join(' '), minw = minWidth(cols);
  ul.style.setProperty('--cols', grid); ul.style.setProperty('--minw', minw + 'px');
  const head = h('div.thead', {}, cols.map(([k, t, , s]) => {
    if (!s) return h('span.th', {}, t);
    const dir = sort === s ? '▲' : sort === '-' + s ? '▼' : '';
    const turn = () => { ui.lsort = sort === s ? '-' + s : sort === '-' + s ? '' : s; ui.scroll.list = 0; paint(); };
    // 줄(.items button)과 섞이지 않게 button 요소를 쓰지 않는다
    return h('div.th.sort' + (dir ? '.on' : ''), { role: 'button', tabIndex: 0, 'aria-label': `${t} 차례로 정렬${dir ? (dir === '▲' ? ', 지금 올림차례' : ', 지금 내림차례') : ''}`, onclick: turn, onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); turn(); } } }, t, dir && h('i', {}, dir));
  }));
  const ids = hits.map((r) => r.id);
  const row = (r, i) => {
    const on = r.id === ui.item, picked = ui.picks.has(r.id), marking = ui.multi || ui.picks.size;
    return h('button.lr' + (on ? '.on' : '') + (picked ? '.picked' : ''), { style: `top:${i * ROW_H}px`, 'aria-current': on ? 'true' : null, 'aria-pressed': marking ? String(picked) : null, onclick: (ev) => choose(ev, r.id, ids) },
      cols.map(([k], c) => (c === 0 && marking ? h('span.first', {}, h('i', {}, picked ? '✓' : '○'), cell(k, r, side)) : cell(k, r, side))));
  };
  let drawn = '';
  const draw = (scrolled) => {
    const many = hits.length > FEW, from = many ? Math.max(0, Math.floor(ul.scrollTop / ROW_H) - 4) : 0, to = many ? from + Math.ceil((ul.clientHeight || innerHeight) / ROW_H) + 9 : hits.length;
    if (scrolled && drawn === `${from}:${to}`) return;
    drawn = `${from}:${to}`;
    inner.style.height = hits.length ? hits.length * ROW_H + 'px' : '';
    inner.replaceChildren(...hits.slice(from, to).map((r, i) => row(r, from + i)), ...(hits.length ? [] : [h('p.none', {}, '찾는 것이 없어요.')]));
  };
  ul.append(head, inner);
  ul.addEventListener('scroll', () => { ui.scroll.list = ul.scrollTop; draw(true); });
  return { ul, mount() {
    // 고른 것을 보여 줘야 하면 줄에 맞춰 그 자리로(열 머리에 잘리지 않게), 아니면 보던 자리로
    if (ui.reveal) { const i = ids.indexOf(ui.item); if (i >= 0) ui.scroll.list = Math.max(0, i - Math.floor(((ul.clientHeight || 400) - HEAD_H) / ROW_H / 2)) * ROW_H; ui.reveal = false; }
    draw(); ul.scrollTop = ui.scroll.list ?? 0; draw(true);
  } };
}

export function listScreen(box) {
  let root = $('.db.ev', box);
  if (!root) { root = h('div.db.ev.lt'); box.replaceChildren(root); }
  const all = allRows(), byId = new Map(all.map((r) => [r.id, r]));
  if (!byId.has(ui.item)) ui.item = byId.has(ui.sel) ? ui.sel : sortRows(all, '')[0]?.id;
  const word = ui.q.trim().toLowerCase();
  // 찾는 말은 목록과 같은 색인으로(entries.passes의 글 색인)
  const match = (r) => !word || passes(r.e, {}, word);
  const hits = sortRows(filterRows(all, match), ui.lsort);
  order = hits.map((r) => r.id);
  // 다 보이는 열이 안 들어가면 좁은 표(가로로 밀지 않게)
  const side = innerWidth < 1000 || !!ui.panel || (!!box.clientWidth && box.clientWidth < minWidth(COLS.filter(([k]) => !ui.lcols?.includes(k))) + 16);
  const t = table(hits, side);
  const count = h('small', {}, `${comma(hits.length)}${hits.length < all.length ? ` / ${comma(all.length)}` : ''} · 읽기 예상 ${timeText(reading(hits.map((r) => r.e)))}`);
  const list = h('div.list', {}, h('div.lhead', {}, h('h2', {}, '이벤트', count),
    popButton('views', '저장된 보기'), popButton('cols', '열'),
    h('button.btn.soft' + (ui.multi ? '.on' : ''), { 'aria-pressed': String(ui.multi), onclick: () => { if (ui.multi) return clearPicks(); ui.multi = true; paint(); } }, '여러 개'),
    short() && h('button.btn.soft' + (ui.lfopen ? '.on' : ''), { 'aria-expanded': String(!!ui.lfopen), onclick: () => { ui.lfopen = !ui.lfopen; paint(); } }, '거르기' + (active().length ? ` ${active().length}` : '')),
    h('button.btn.main', { onclick: () => openWriter({ day: ui.day }) }, icon('plus'), '새 이벤트')), !short() || ui.lfopen ? [filterRow(), chipRow()] : null, t.ul);
  const detail = h('div.detail', { tabIndex: -1 });
  const key = '이벤트' + ui.item;
  if (ui.detail) {
    detail.append(...[h('button.btn.soft.backto', { onclick: () => { ui.detail = false; paint(); } }, icon('back'), '목록으로'), backToStat(ui.item), eventPage(ui.item)].filter(Boolean));
    detail.addEventListener('scroll', () => { ui.scroll.detail = [key, detail.scrollTop]; });
  }
  root.replaceChildren(list, detail);
  root.classList.toggle('show', !!ui.detail);
  t.mount();
  // 여는 칸은 누른 단추 밑에, 가운데 칸을 벗어나지 않게(오른쪽 칸 밑에 깔린다)
  const open = $('.lpop', list);
  if (open) {
    const at = open.parentElement.getBoundingClientRect(), edge = box.getBoundingClientRect().right;
    open.style.left = Math.max(8, Math.min(at.left, edge - open.offsetWidth - 8)) + 'px';
    open.style.top = Math.min(at.bottom + 4, innerHeight - 160) + 'px';
    open.style.maxHeight = innerHeight - Math.min(at.bottom + 4, innerHeight - 160) - 8 + 'px';
  }
  detail.scrollTop = ui.scroll.detail?.[0] === key ? ui.scroll.detail[1] : 0;
}
