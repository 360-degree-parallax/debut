import { AXES } from './content-tags.mjs';
import { overrideOf, setTag, tagsOf } from './list-data.mjs';
// 이벤트 목록 화면: 거르기 줄 · 표(보이는 줄만 그림) · 크게 보기.
import { chName } from './time.mjs';
import { reading, timeText } from './stats.mjs';
import { $, comma, h, icon, toast } from './dom.mjs';
import { DATA, codeOf, MEMBERS, NAME, SPOTS } from './data.mjs';
import { ui } from './state.mjs';
import { fed } from './model.mjs';
import { placed } from './seat.mjs';
import { STAT, readable } from './text.mjs';
import { CATS, MEMBER_IDS, passes } from './entries.mjs';
import { TYPES } from './place.mjs';
import { placeBadge } from './badge.mjs';
import { gradesOf } from './week.mjs';
import { fxChips } from './daytable.mjs';
import { choose, clearPicks, openEvent } from './select.mjs';
import { paint } from './frame.mjs';
import { eventPage } from './event-page.mjs';
import { backToStat } from './database.mjs';
import { openWriter } from './writer.mjs';
import { board, boardOn, boardOrder, groupNow, groupPick, setMode } from './board.mjs';
import { inGroup } from './list-groups.mjs';
import { GRADES, qualityMark } from './quality.mjs';
import { ASKS, EMPTY_LF, LENS, QKINDS, QS, SCHEDS, SUBS, TRIGS, active, allRows, clearAll, fillLf, filterRows, lf, sortRows, whenCell } from './list-data.mjs';

const FEW = 100;
/** 낮은 화면(폰 가로)은 머리줄을 낮추고, 종류 · 멤버 거르기도 「거르기」 안에 둔다. list.css의 같은 조건과 맞춘다 */
const low = () => innerHeight <= 480;
const tight = () => innerWidth <= 640 && !low();
const short = () => low() || tight();
const ROW_H = 44;
let HEAD_H = 36;
/** [열쇠, 머리, 폭, 정렬 열쇠]. 채널 · 배치 · 때는 한 칸(mg)에 모아 보인다 */
const COLS = [
  ['no', '번호', '56px', 'no'], ['ch', '종류', '', 'ch'], ['pc', '배치 유형', '', 'place'], ['wh', '때', '', 'when'], ['sc', '일정 · 기준', '108px'], ['nm', '제목', 'minmax(160px,2fr)', 'title'],
  ['q', '퀄리티', '56px', 'q'], ['fa', '멤버', '88px', 'who'], ['co', '나오는 조건', 'minmax(110px,.6fr)'], ['fx', '바뀌는 수치', 'minmax(180px,.6fr)'], ['asks', '선택', '48px', 'asks'], ['lines', '원고', '48px', 'lines'], ['links', '연결', '48px', 'links'],
];
const MERGED = new Set(['ch', 'pc', 'wh']);
const NUMS = new Set(['asks', 'lines', 'links']);
/** 제목 뒤 빈 자리에 흐리게 보일 첫 대사 */
const firstLine = (v) => { for (const p of v.pages ?? []) for (const c of p.list) if (c.c === 'say' && !c.gone && c.text) return readable(c.text).replace(/\s+/g, ' ').slice(0, 80); return ''; };
/** 처음에는 「일정 · 기준」을 접어 둔다(거르기에는 그대로 있다) */
const offCols = () => new Set(ui.lcols ?? ['sc']);
/** 켜 둔 열. side = 오른쪽 칸이 열렸거나 좁은 화면 */
function columns(side) {
  const off = offCols(), on = COLS.filter(([k]) => (k === 'nm' || !off.has(k)) && (!side || MERGED.has(k) || ['nm', 'q', 'fa', ...(tight() || innerWidth <= 1100 && !low() ? [] : ['fx'])].includes(k)));
  const parts = on.filter(([k]) => MERGED.has(k));
  const list = on.filter(([k]) => !MERGED.has(k)).map((c) => (side && c[0] === 'fa' ? ['fa', '멤버', '68px', 'who'] : side && c[0] === 'nm' ? ['nm', '제목', 'minmax(96px,1fr)', 'title'] : side && c[0] === 'fx' ? ['fx', '바뀌는 수치', 'minmax(96px,.8fr)'] : c));
  return parts.length ? [['mg', parts, side ? '150px' : '192px'], ...list] : list;
}
const minOf = (w) => Number(/\d+/.exec(w)[0]);
const minWidth = (cols) => cols.reduce((n, c) => n + minOf(c[2]), 0) + (cols.length - 1) * 8 + 20;
/** 지금 보이는 차례(오른쪽 칸의 ‹ ›와 ↑↓) */
let order = [];
export const listOrder = () => (boardOn() ? boardOrder() : order);

const VIEWKEY = 'debut.tool.views';
const savedViews = () => { try { const l = JSON.parse(localStorage.getItem(VIEWKEY)); return Array.isArray(l) ? l : []; } catch { return []; } };
const keepViews = (l) => { try { localStorage.setItem(VIEWKEY, JSON.stringify(l)); } catch { toast('저장한 보기를 이 브라우저에 남기지 못했어요.'); } };

function changed() { ui.peek = null; ui.scroll.list = 0; ui.scroll.bc = {}; ui.bmore = {}; paint(); }
/** 누른 단추 아래에 여는 칸. 다시 그려도 열려 있다 */
let pop = null;
function togglePop(key) { pop = pop === key ? null : key; paint(); }
addEventListener('pointerdown', (ev) => { if (pop && !ev.target.closest?.('.lpop, [data-pop], .toast')) { pop = null; paint(); } });
addEventListener('keydown', (ev) => {
  if (pop && ev.key === 'Escape') { ev.stopImmediatePropagation(); pop = null; paint(); return; }
  if (ui.page !== '이벤트' || ui.view !== 'list' || ui.detail || !ui.sel || !['ArrowUp', 'ArrowDown'].includes(ev.key)) return;
  if (ev.target.closest?.('input,select,textarea,[contenteditable],[role=separator],.lpop,dialog') || ev.altKey || ev.ctrlKey || ev.metaKey) return;
  const order = listOrder(), i = order.indexOf(ui.sel), to = order[i + (ev.key === 'ArrowUp' ? -1 : 1)];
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
const statOpts = (first, ok = () => true) => [['', first], ...[...STAT.values()].filter(ok).map((s) => [s.id, s.name])];
function fxFields() {
  const l = lf();
  return [field('바뀌는 지표', pick('바꾸는 지표', l.fx, statOpts('고르지 않음', (s) => !s.cond), (v) => { l.fx = v; if (!v) l.fxWho = l.fxDir = ''; changed(); })),
    field('누구', pick('바꾸는 지표의 누구', l.fxWho, [['', '누구든'], ...MEMBERS.map((m) => [m.id, m.name])], (v) => { l.fxWho = v; changed(); })),
    field('어느 쪽', pick('올림 내림', l.fxDir, [['', '올림 · 내림'], ['up', '올림'], ['down', '내림']], (v) => { l.fxDir = v; changed(); }))];
}
const CHS = ['본편', '활동', 'PULSE', 'LINK', 'POST', '돌발', '서브'];
let kinds = new Map(), olds = 0;
function kindRow() {
  const f = ui.f;
  return h('div.lkinds' + (f.ch ? '.on' : ''), { role: 'group', 'aria-label': '종류' }, CHS.filter((c) => kinds.get(c) || f.ch === c).map((c) => h('button.lkind', { 'data-ch': c, 'aria-pressed': String(f.ch === c), onclick: () => { f.ch = f.ch === c ? '' : c; changed(); } }, h('span.kbox', {}, `${chName(c)} ${comma(kinds.get(c) ?? 0)}`))));
}
function whoRow() {
  const f = ui.f;
  return h('div.lwho' + (f.who ? '.on' : ''), { role: 'group', 'aria-label': '멤버' }, MEMBER_IDS.map((id) => h('button', { 'aria-label': NAME[id], title: NAME[id], 'aria-pressed': String(f.who === id), onclick: () => { f.who = f.who === id ? '' : id; changed(); } }, h('img', { src: DATA.faces[id], alt: '' }))));
}
/** 퀄리티 등급마다 몇 편인지. 누르면 그것만 */
let quals = new Map();
function qualityRow() {
  const l = lf();
  if (!l.q && !quals.size) return null;
  return h('div.lqual' + (l.q ? '.on' : ''), { role: 'group', 'aria-label': '퀄리티' }, Object.entries(GRADES).map(([g, t]) => h('button', { title: `${g} ${t}`, 'aria-pressed': String(l.q === g), onclick: () => { l.q = l.q === g ? '' : g; changed(); } }, h('span.qg.q-' + g, {}, g), h('small', {}, comma(quals.get(g) ?? 0)))));
}
const oldButton = () => (olds > 0 || lf().old) && h('button.btn.soft.oldbtn', { 'aria-pressed': String(lf().old), onclick: () => { lf().old = !lf().old; changed(); } }, lf().old ? '옛 저장 숨기기' : `옛 저장 ${comma(olds)} 보기`);
function contentFields(l,set) {
  const rows=allRows(), selected=rows.find(r=>r.id===ui.item);
  const fields=AXES.map(({key,label,values})=>{
    const counts=new Map();
    for(const row of rows) if(l.old||!row.v.old) for(const v of tagsOf(row,key)) counts.set(v,(counts.get(v)??0)+1);
    return field(label,pick(label,l[key]??'',[['','모두'],...values.map(v=>[v,v+' ('+(counts.get(v)??0)+')'])],set(key)));
  });
  return [h('div.wide.tag-heading',{},'콘텐츠 분류 · 자동 추정 · 괄호는 전체 건수',h('button.btn.soft',{onclick:()=>togglePop('more')},'닫기')),...fields,
    selected&&h('details.tag-editor',{},h('summary',{},'분류 보정 · '+selected.v.title),
      h('p',{},'내 변경에서 GitHub에 저장하면 반영 후 공유됩니다. 자동을 선택하면 보정을 해제합니다.'),
      ...AXES.map(({key,label,values})=>field(label,pick('보정 '+label,overrideOf(selected.id,key),
        [['','자동 · '+selected.tags[key].join(' / ')],...values.map(v=>[v,v])],value=>{
          try{setTag(selected.id,key,value);changed();}
          catch{toast('분류를 저장하지 못했어요.');}
        }))))];
}
function morePop() {
  const l = lf(), f = ui.f, set = (k) => (v) => { l[k] = v; changed(); };
  const check = (label, on, fn) => h('label.check', {}, h('input', { type: 'checkbox', checked: on, onchange() { fn(this.checked); changed(); } }), label);
  const places = h('div.chips.only', { role: 'group', 'aria-label': '배치 유형' }, [['', '전체'], ...Object.entries(TYPES)].map(([k, t]) => h('button' + (f.place === k ? '.on' : ''), { 'aria-pressed': String(f.place === k), onclick: () => { f.place = k; changed(); } }, t)));
  return [short() && h('div.wide', {}, !boardOn() && kindRow(), whoRow(), oldButton()), h('div.wide', {}, places), ...contentFields(l,set), field('퀄리티', pick('퀄리티', l.q, [['', '모두'], ...QS], set('q'))), field('낮은 까닭', pick('낮은 까닭', l.qk, [['', '모두'], ...QKINDS], set('qk'))), field('세부', howSelect()), fxFields(),
    check('조건을 추가할 수 있는 이벤트', l.gate, (x) => { l.gate = x; }), field('일정 방식', pick('일정 방식', l.sched, [['', '모두'], ...SCHEDS.map((x) => [x, x])], set('sched'))),
    field('발생 기준', pick('발생 기준', l.trig, [['', '모두'], ...TRIGS.map((x) => [x, x])], set('trig'))),
    field('주차', pick('주차', String(l.wk), [['', '모두'], ...Array.from({ length: 108 }, (_, i) => [String(i + 1), `${i + 1}주`])], set('wk'))),
    field('시간대', pick('시간대 거르기', l.spot, [['', '모두'], ...Object.entries(SPOTS)], set('spot'))),
    field('조건에 쓰는 지표', pick('조건에 쓰는 지표', l.cs, statOpts('모두'), set('cs'))),
    field('답', pick('답 개수', l.asks, [['', '모두'], ...ASKS], set('asks'))),
    field('원고 길이', pick('원고 길이', l.len, [['', '모두'], ...LENS], set('len'))),
    h('div.checks3', {}, check('조건 없음', l.nocond, (x) => { l.nocond = x; }), check('연결 끊김', l.broken, (x) => { l.broken = x; }), check('옮길 수 있는 것만', !!f.edit, (x) => { f.edit = x; }))];
}
function viewsPop() {
  const views = savedViews(), name = h('input', { type: 'text', 'aria-label': '보기 이름', placeholder: '보기 이름', maxLength: 24 });
  const apply = (v) => { clearAll(); Object.assign(ui.f, v.f); ui.lf = fillLf(v.lf); ui.lsort = v.sort ?? ''; ui.lmode = v.mode ?? 'table'; /* 보드가 생기기 전에 저장한 것은 표였다 */ pop = null; changed(); };
  const save = () => {
    const n = name.value.trim(); if (!n) return name.focus();
    const f = Object.fromEntries(['how', 'place', 'ch', 'who', 'edit', 'week'].map((k) => [k, ui.f[k]]));
    keepViews([...views.filter((v) => v.name !== n), { name: n, f, lf: { ...lf() }, sort: ui.lsort ?? '', mode: boardOn() ? 'board' : 'table' }]); toast('보기를 저장했어요.'); paint();
  };
  name.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing) save(); });
  return [h('button.row1', { onclick: () => { clearAll(); ui.lf = { ...EMPTY_LF }; ui.lsort = ''; pop = null; changed(); } }, '전체'),
    views.map((v) => h('div.viewrow', {}, h('button.row1', { onclick: () => apply(v) }, v.name), h('button.ib', { 'aria-label': `${v.name} 보기 지우기`, onclick: () => { keepViews(views.filter((x) => x.name !== v.name)); paint(); } }, icon('x')))),
    h('div.viewrow', {}, name, h('button.btn.soft', { onclick: save }, '지금 보기 저장'))];
}
function colsPop() {
  const off = offCols();
  return COLS.map(([k, t]) => h('label.check', {}, h('input', { type: 'checkbox', checked: !off.has(k), disabled: k === 'nm', onchange() { this.checked ? off.delete(k) : off.add(k); ui.lcols = [...off]; paint(); } }), t));
}
const POPS = { views: viewsPop, cols: colsPop, more: morePop };

function popButton(key, label, on) {
  return h('span.anchor', {}, h('button.btn.soft' + (on || pop === key ? '.on' : ''), { 'data-pop': key, 'aria-expanded': String(pop === key), onclick: () => togglePop(key) }, label, icon('chev')),
    pop === key && h('div.lpop.p-' + key, { role: 'group', 'aria-label': typeof label === 'string' ? label : '열', onclick: (ev) => ev.stopPropagation() }, POPS[key]()));
}
/** 「거르기」 안에만 있는 것 가운데 걸린 개수 */
function moreCount() {
  const l = lf(), f = ui.f;
  return [...AXES.map(a=>a.key), 'gate', 'sched', 'trig', 'wk', 'spot', 'cs', 'asks', 'len', 'q', 'qk', 'nocond', 'broken', 'noold', 'fx', 'sub'].filter((k) => l[k]).length + [f.edit, f.place, f.how].filter(Boolean).length;
}
const moreButton = () => { const n = short() ? active().filter((x) => !boardOn() || x.key !== 'grp').length : moreCount(); return popButton('more', n ? `거르기 ${n}` : '거르기', !!n); };
const filterRow = (pickGroup) => h('div.howrow', {}, boardOn() ? pickGroup : kindRow(), whoRow(), !boardOn() && qualityRow(), moreButton(), oldButton());
const modeRow = () => h('div.seg.modes', { role: 'group', 'aria-label': '보기 방식' }, [['board', '보드'], ['table', '표']].map(([k, t]) => h('button' + (boardOn() === (k === 'board') ? '.on' : ''), { 'aria-pressed': String(boardOn() === (k === 'board')), onclick: () => { pop = null; setMode(k); } }, t)));
function chipRow() {
  const on = active().filter((x) => !boardOn() || x.key !== 'grp'), l = lf();
  if (!on.length) return null;
  return h('div.chiprow', {}, on.map((x) => h('button.fchip' + (x.key === 'week' ? '.weekchip' : ''), { 'aria-label': x.key === 'week' ? '주 거르기 풀기' : `${x.name} ${x.label} 거르기 풀기`, onclick: () => { x.clear(); changed(); } },
    x.key === 'week' ? (ui.f.week === 'none' ? '주가 없는 것만' : `${ui.f.week}주만`) : [h('small', {}, x.name), x.label], icon('x'))),
    on.length > 1 && h('div.seg', { role: 'group', 'aria-label': '거르기를 맞추는 방법' }, [[false, '모두 맞음'], [true, '하나라도']].map(([k, t]) => h('button' + (l.any === k ? '.on' : ''), { 'aria-pressed': String(l.any === k), onclick: () => { l.any = k; changed(); } }, t))),
    h('button.btn.soft', { onclick: () => { clearAll(); changed(); } }, '모두 지우기'));
}

const faces = (r) => r.who.length > 0 && h('span.stack', {}, r.who.slice(0, 4).map((id) => h('img', { src: DATA.faces[id], alt: NAME[id] })));
function whenText(r) { const [a, b] = whenCell(r.e.t, r.v); return b ? `${a} ${b}` : a; }
/** 채널 · 배치 · 때를 한 칸에. 켜 둔 것만 */
function merged(r, parts) {
  const on = new Set(parts.map((c) => c[0])), p = r.e.place;
  return h('span.cmg', {}, on.has('ch') && h('span.chname.c-' + r.e.ch, {}, chName(r.e.ch)), on.has('pc') && p.type !== 'free' && placeBadge(r.v, false, true), on.has('wh') && h('span.cwh', { title: r.v.when || null }, whenText(r)));
}
/** 나오는 조건: 등급 연동은 등급 상자, 나머지는 글 상자. 없으면 비운다 */
function condCell(r) {
  const grades = gradesOf(r.v, r.e.t.day ?? undefined);
  return h('span.cco', { title: r.cond || null }, grades.map((g) => h('span.tv-grade', {}, STAT.get(g.stat)?.name ?? g.stat, h('span.gbox', {}, g.grade))), r.plainCond && h('span.condbox', {}, r.plainCond));
}
function cell(key, r, parts, side) {
  const v = r.v, p = r.e.place;
  if (key === 'no') return h('span.num.no', {}, codeOf(v.id) || '새로');
  if (key === 'mg') return merged(r, parts);
  if (key === 'sc') return h('span.csc', { title: p.type === 'free' && p.why ? p.why : null }, [r.sched, r.trig].filter(Boolean).join(' · '));
  if (key === 'nm') {
    const mark = v.old ? '옛 저장' : !placed(v) && !fed.has(v.id) && '안 놓음', c = r.e.cat;
    return h('span.cnm', {}, h('b', { title: `${v.title}\n${v.when} · ${v.kind}` }, v.title), c && c !== 'main' && h('span.tag.br-' + c, {}, CATS[c]), v.for && h('span.tag.for', {}, `${v.for.length}명`), mark && h('span.tag' + (mark === '옛 저장' ? '' : '.k-지표'), {}, mark), !side && h('span.csay', { 'aria-hidden': 'true' }, firstLine(v)));
  }
  if (key === 'q') return h('span.cq', {}, qualityMark(r.q));
  if (key === 'fa') return h('span', {}, faces(r));
  if (key === 'co') return condCell(r);
  if (key === 'fx') return h('span.cfx', {}, fxChips(v, 2));
  return h('span.num', {}, (key === 'asks' ? r.asks : key === 'lines' ? r.lines : r.links) || '');
}

function table(hits, side) {
  HEAD_H = low() ? 28 : 36;
  const cols = columns(side);
  const ul = h('div.items'), inner = h('div.vrows.many'), sort = ui.lsort ?? '';
  const grid = cols.map((c) => c[2]).join(' '), minw = minWidth(cols);
  ul.style.setProperty('--cols', grid); ul.style.setProperty('--minw', minw + 'px');
  // 줄(.items button)과 섞이지 않게 button 요소를 쓰지 않는다
  const th = (t, sk, num = '') => {
    if (!sk) return h('span.th', {}, t);
    const dir = sort === sk ? '▲' : sort === '-' + sk ? '▼' : '';
    const turn = () => { ui.lsort = sort === sk ? '-' + sk : sort === '-' + sk ? '' : sk; ui.scroll.list = 0; paint(); };
    return h('div.th.sort' + num + (dir ? '.on' : ''), { role: 'button', tabIndex: 0, 'aria-label': `${t} 차례로 정렬${dir ? (dir === '▲' ? ', 지금 올림차례' : ', 지금 내림차례') : ''}`, onclick: turn, onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); turn(); } } }, t, dir && h('i', {}, dir));
  };
  const head = h('div.thead', {}, cols.map(([k, t, , sk]) => (k === 'mg' ? h('span.thmg', {}, t.map(([, label, , s2]) => th(label === '배치 유형' ? '배치' : label, s2))) : th(t, sk, NUMS.has(k) ? '.r' : ''))));
  const ids = hits.map((r) => r.id);
  const row = (r, i) => {
    const on = r.id === ui.item, picked = ui.picks.has(r.id), marking = ui.multi || ui.picks.size;
    return h('button.lr' + (on ? '.on' : '') + (picked ? '.picked' : ''), { style: `top:${i * ROW_H}px`, 'aria-current': on ? 'true' : null, 'aria-pressed': marking ? String(picked) : null, onclick: (ev) => choose(ev, r.id, ids) },
      cols.map(([k, parts], c) => (c === 0 && marking ? h('span.first', {}, h('i', {}, picked ? '✓' : '○'), cell(k, r, parts, side)) : cell(k, r, parts, side))));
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
  const prior=$('.lpop.p-more',root);
  const priorTop=prior?.scrollTop, editing=prior?.querySelector('.tag-editor')?.open;
  const all = allRows(), byId = new Map(all.map((r) => [r.id, r]));
  if (!byId.has(ui.item)) ui.item = byId.has(ui.sel) ? ui.sel : sortRows(all, '')[0]?.id;
  const word = ui.q.trim().toLowerCase();
  // 찾는 말은 목록과 같은 색인으로(entries.passes의 글 색인)
  const match = (r) => !word || passes(r.e, {}, word);
  // 보드는 묶음을 뺀 줄로 왼쪽 비율을 세고, 고른 묶음만 칸에 놓는다
  const asBoard = boardOn(), base = asBoard && sortRows(filterRows(all, match, ui.f, { ...lf(), grp: '' }), ui.lsort);
  const hits = asBoard ? base.filter((r) => inGroup(groupNow(), r) || r.id === ui.peek || r.id === ui.sel && ui.panel) : sortRows(filterRows(all, match), ui.lsort);
  // 종류 상자의 개수는 종류 거르기를 빼고 센다
  kinds = filterRows(all, match, { ...ui.f, ch: '' }).reduce((m, r) => m.set(r.e.ch, (m.get(r.e.ch) ?? 0) + 1), new Map());
  quals = filterRows(all, match, ui.f, { ...lf(), q: '' }).reduce((m, r) => (r.q ? m.set(r.q.g, (m.get(r.q.g) ?? 0) + 1) : m), new Map());
  olds = filterRows(all, match, ui.f, { ...lf(), old: true }).filter((r) => r.v.old).length;
  const total = lf().old ? all.length : all.filter((r) => !r.v.old).length;
  order = hits.map((r) => r.id);
  // 다 보이는 열이 안 들어가면 좁은 표(가로로 밀지 않게)
  const side = innerWidth < 1000 || !!ui.panel || (!!box.clientWidth && box.clientWidth < minWidth(columns(false)) + 16);
  const wide = !low() && innerWidth >= 1000 && !ui.panel, t = asBoard ? board(base, hits, wide) : table(hits, side);
  const count = h('small', {}, `${comma(hits.length)}${hits.length < total ? ` / ${comma(total)}` : ''} · 읽기 예상 ${timeText(reading(hits.map((r) => r.e)))}`);
  const list = h('div.list', {}, h('div.lhead', {}, h('h2' + (asBoard && low() ? '.hide' : ''), {}, '이벤트', count), asBoard && low() && groupPick(base),
    popButton('views', tight() || low() && innerWidth < 760 ? '보기' : '저장된 보기'), !asBoard && !tight() && popButton('cols', '열'), modeRow(),
    h('button.btn.soft' + (ui.multi ? '.on' : ''), { 'aria-pressed': String(ui.multi), onclick: () => { if (ui.multi) return clearPicks(); ui.multi = true; paint(); } }, '여러 개'),
    short() && moreButton(),
    h('button.btn.main', { onclick: () => openWriter({ day: ui.day }), 'aria-label': '새 이벤트' }, icon('plus'), h('span.long', {}, '새 이벤트'))), short() ? asBoard && !low() && h('div.howrow', {}, groupPick(base)) : filterRow(!wide && asBoard && groupPick(base)), chipRow(), t.ul);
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
    if(editing&&open.querySelector('.tag-editor'))open.querySelector('.tag-editor').open=true;
    const at = open.parentElement.getBoundingClientRect(), edge = box.getBoundingClientRect().right;
    open.style.left = Math.max(8, Math.min(at.left, edge - open.offsetWidth - 8)) + 'px';
    open.style.top = Math.min(at.bottom + 4, innerHeight - 160) + 'px';
    open.style.maxHeight = innerHeight - Math.min(at.bottom + 4, innerHeight - 160) - 8 + 'px';
    if(open.classList.contains('p-more'))open.scrollTop=priorTop??0;
  }
  detail.scrollTop = ui.scroll.detail?.[0] === key ? ui.scroll.detail[1] : 0;
}
