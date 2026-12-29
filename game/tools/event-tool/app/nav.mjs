// 오른쪽 칸의 가는 길(캘린더 · 타임라인 · 이벤트 목록 · 플로우), 브라우저 뒤로 · 앞으로, #v=…&e=… 주소.
import { $, toast } from './dom.mjs';
import { DATA } from './data.mjs';
import { mine, setDay, ui } from './state.mjs';
import { STAT } from './text.mjs';
import { issues, solved } from './dash-issues.mjs';
import { EV } from './model.mjs';
import { entry, passes } from './entries.mjs';
import { setView, view } from './views.mjs';
import { paint } from './frame.mjs';
import { openPane } from './panel.mjs';
import { openEvent } from './select.mjs';

/** 그 보기로 못 가는 까닭. 갈 수 있으면 '' */
function noWay(id, v) {
  const e = entry(id);
  if (!e) return '지금 게임에 없는 이벤트예요.';
  if ((v === 'week' || v === 'day') && (e.t.day === null || e.t.day === undefined)) return '날이 정해지지 않아 일정 화면에는 없어요.';
  return '';
}
function goView(id, v) {
  if (noWay(id, v)) return;
  const e = entry(id);
  // 거르기는 그대로 두고 이것만 잠깐 보인다
  if (!passes(e, ui.f, v === 'list' ? ui.q.trim().toLowerCase() : '')) { ui.peek = id; toast('거르기에 안 걸리는 이벤트를 잠깐 보여 드려요.'); }
  Object.assign(ui, { sel: id, item: id, detail: false, lo: false });
  if (v === 'week' || v === 'day') setDay(e.t.day);
  if (v === 'map') window.FLOW.center(id);
  if (ui.page === '이벤트' && ui.view === v) paint(); else setView(v);
  openEvent(id);
  if (v === 'week') reveal(id);
  else $(`.box [data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
/** 캘린더에서 접힌 것 안에 있으면 펴면서 찾아 보여 준다 */
function reveal(id) {
  const find = () => $(`.wkv [data-id="${CSS.escape(id)}"]`);
  for (let n = 0; n < 60 && !find(); n++) {
    const shut = $('.wkv :is(.wk-morel,.wk-chn,.wk-fix)[aria-expanded="false"], .wkv .wk-fold') ?? $('.wkv .wk-plus[aria-expanded="false"]');
    if (!shut) break;
    shut.click();
  }
  find()?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// ── 주소와 뒤로 가기
// 주소 = 화면(v) · 연 이벤트(e) · 대시보드 문제(i) · 데이터베이스 탭과 고른 것(d, o). 새 탭에서 그대로 열린다.
// 거르기 · 정렬 · 스크롤 · 주차 · 날짜 · 고른 줄은 주소에 넣지 않고 방문 기록(state.c)에 담아 뒤로 갈 때 되돌린다.
const PAGE = { dash: '대시보드', check: '검수', db: '데이터베이스' };
const CTX = ['dash', 'check', 'cq', 'cmine', 'cfold', 'rv', 'rq', 'db', 'dbItem', 'dbq', 'dbf', 'srFile', 'srAt', 'setAt', 'setPage', 'mbView', 'relView', 'mbStat', 'f', 'q', 'lf', 'lsort', 'lmode', 'bcols', 'bedit', 'btab', 'map', 'chip', 'item', 'sel', 'detail', 'peek', 'pick', 'scroll'];
const here = () => {
  const v = ui.page === '이벤트' ? ui.view : ui.page === '검수' ? 'check' : ui.page === '대시보드' ? 'dash' : 'db';
  return { v, e: ui.paneId && EV.has(ui.paneId) ? ui.paneId : '', i: v === 'dash' && ui.dash?.id || '', db: v === 'db' ? ui.db : '', o: v === 'db' && ['멤버', '지표'].includes(ui.db) && ui.dbItem || '', d: ui.day };
};
const full = () => ({ ...here(), c: JSON.parse(JSON.stringify(Object.fromEntries(CTX.map((k) => [k, ui[k]])))) });
const hashOf = (s) => `#v=${s.v}` + [['e', s.e], ['i', s.i], ['d', s.db], ['o', s.o]].map(([k, x]) => (x ? `&${k}=${encodeURIComponent(x)}` : '')).join('');
const linkTo = (id) => location.href.split('#')[0] + hashOf({ v: ui.view, e: id });
let last = null, waiting = false;
/** 화면이나 연 이벤트가 바뀌면 방문 기록에 한 칸. 한 번에 여러 번 그려도 한 칸 */
function syncUrl() {
  if (waiting) return;
  waiting = true;
  setTimeout(() => {
    waiting = false;
    const s = full(), url = hashOf(s);
    history[last === null || url === last ? 'replaceState' : 'pushState'](s, '', url);
    last = url;
  });
}
/** 누르기 바로 앞의 모습을 지금 칸에 남긴다. 스크롤 · 거르기는 그 뒤에 바뀌어도 뒤로 오면 떠난 때로 돌아온다 */
const leave = () => { if (last !== null && !waiting && location.hash === last) history.replaceState(full(), '', last); };
addEventListener('click', leave, true);
addEventListener('keydown', (ev) => (ev.key === 'Enter' || ev.key === ' ') && leave(), true);
const fromHash = () => { const q = new URLSearchParams(location.hash.slice(1)), g = (k) => q.get(k) ?? ''; return q.has('v') || q.has('e') ? { v: q.get('v') ?? ui.view, e: g('e'), i: g('i'), db: g('d'), o: g('o') } : null; };
/** 주소가 가리키는 것이 없으면 까닭을 말하고, 그것이 있던 목록을 보여 준다 */
function missing(s) {
  if (s.e && !EV.has(s.e)) return [mine.events[s.e] === null ? '내가 지운 이벤트예요. 목록에서 다른 이벤트를 골라 주세요.' : '지금 자료에 없는 이벤트예요. 지웠거나 번호가 바뀌었을 수 있어요.', () => { s.v = PAGE[s.v] ? s.v : 'list'; s.e = ''; }];
  if (s.i && !issues().some((x) => x.id === s.i || x.no === s.i) && !solved().some((x) => x.id === s.i)) return ['지금은 없는 문제예요. 고쳐졌거나 묶음이 달라졌어요.', () => { s.i = ''; }];
  if (s.o && !(s.db === '지표' ? STAT.has(s.o) : DATA.cast.all.some((m) => m.id === s.o))) return [`지금 자료에 없는 ${s.db}예요.`, () => { s.o = ''; }];
}
function apply(to) {
  if (!to) return;
  const s = { ...to }, gone = missing(s); gone?.[1]();
  last = hashOf(s);
  if (ui.page === '이벤트') view().keep?.();
  if (s.c) Object.assign(ui, JSON.parse(JSON.stringify(s.c)));
  if (s.d !== undefined) setDay(s.d);
  if (s.e) ui.sel = s.e;
  if (s.v === 'dash') { const x = s.i && issues().find((y) => y.id === s.i || y.no === s.i); ui.dash = { ...ui.dash, id: x?.id ?? (s.i || null) }; }
  if (s.db) { ui.db = s.db; if (s.o) Object.assign(ui, { dbItem: s.o, detail: true, dbShow: true }); }
  if (gone && !s.c && s.v === 'list') ui.detail = false;
  const same = ui.page === (PAGE[s.v] ?? '이벤트') && (PAGE[s.v] || ui.view === s.v), opens = !PAGE[s.v] && s.e;
  ui.lo = false; if (!opens) openPane(null);
  if (PAGE[s.v]) { ui.page = PAGE[s.v]; paint(); }
  else if (s.c || same) { Object.assign(ui, { page: '이벤트', view: s.v }); paint(); } // 보기가 고른 것을 새로 이어받으면(enter) 되돌린 자리가 밀린다
  else { ui.page = '이벤트'; setView(s.v); }
  if (opens) openEvent(s.e);
  history.replaceState({ ...full() }, '', last);
  if (gone) toast(gone[0]);
}
addEventListener('popstate', (ev) => apply(ev.state ?? fromHash()));

export { apply, fromHash, goView, linkTo, noWay, syncUrl };
