// 내 변경(mine)과 바탕에 덮은 값(DB), 고치기 · 되돌리기 · 저장, 화면 상태(ui).
import { $, clone, isObj, plain, toast } from './dom.mjs';
import { validTags } from './content-tags.mjs';
import { BASE, BOXES, DATA, textAt } from './data.mjs';
import { index } from './model.mjs';
import { paint, repaint, syncTop } from './frame.mjs';

// ── 내 변경: 바탕 자료 위에 덮는 것
const KEY = 'debut.tool.2';
const shape = (x) => Object.fromEntries([...BOXES, 'texts', 'src'].map((b) => [b, isObj(x?.[b]) ? x[b] : {}]));
const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
let mine = shape(stored()), DB = {};
// 이전 브라우저 전용 보정은 저장 성공 후에만 옮긴다.
try {
  const legacy='debut.content-tags.v1', rows=JSON.parse(localStorage.getItem(legacy));
  if(Array.isArray(rows) && rows.every(([id,row])=>validTags(row) && (DATA.events.some(e=>e.id===id)||BASE.events[id]||mine.events[id]))) {
    for(const [id,row] of rows) if(!Object.hasOwn(mine.tags,id)) mine.tags[id]={...BASE.tags[id],...row};
    localStorage.setItem(KEY,JSON.stringify(mine));
    localStorage.removeItem(legacy);
  }
} catch { /* 저장 공간 부족 시 원본 유지 */ }
const past = [], next = [], drafts = new Map();
/** DB를 다시 만든다. index()가 부른다 */
function liveDB() {
  const live = (box) => Object.fromEntries(Object.entries({ ...BASE[box], ...mine[box] }).filter(([, v]) => v));
  DB = Object.fromEntries(BOXES.map((b) => [b, live(b)]));
}
/** 고칠 칸. 저장소에 있던 값이면 사본을 만들어 고친다 */
function own(box, id, first = {}) { mine[box][id] ??= clone(BASE[box][id]) ?? first; return mine[box][id]; }
/** 고치는 중인 새 이벤트. 화면의 단추들이 이 사본을 바로 고친다 */
function draft(id) {
  if (!drafts.has(id)) { const e = mine.events[id] ?? clone(BASE.events[id]); e.cmds ??= []; drafts.set(id, Object.defineProperty(e, 'id', { value: id })); } // id는 저장할 때 안 나간다
  return drafts.get(id);
}
const bare = (v) => !v || (Array.isArray(v) ? !v.length : !Object.keys(v).length);
/** 비었거나 바탕과 같아진 것은 저절로 뺀다 */
function tidy() {
  for (const m of Object.values(mine.marks)) if (m) {
    for (const k in m.fx) if (!m.fx[k]?.length) delete m.fx[k];
    for (const k of ['if', 'fx', 'limits']) if (bare(m[k])) delete m[k];
  }
  for (const box of BOXES) for (const [id, v] of Object.entries(mine[box])) {
    const was = BASE[box][id], now = bare(v) ? null : v;
    if (now === null ? was === undefined : plain(now) === plain(was)) delete mine[box][id]; else mine[box][id] = now;
  }
  for (const [f, list] of Object.entries(mine.texts)) {
    const left = list.filter(([a, b]) => a !== b && (textAt.has(f + '\n' + a) || !textAt.has(f + '\n' + b)));
    if (left.length) mine.texts[f] = left; else delete mine.texts[f];
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(mine)); localStorage.setItem(KEY + '.at', String(Date.now())); ui.full = false; }
  catch { if (!ui.full) toast('이 브라우저의 저장 칸이 꽉 찼어요. 위의 「저장 못 함」을 눌러 파일로 받아 두세요.'); ui.full = true; }
}
const savedAt = () => +localStorage.getItem(KEY + '.at') || 0;
/** 지금 내용 그대로 GitHub 제출 화면을 열었는가. PR · 병합 · 배포는 github.mjs가 확인해 .pr에 적는다 */
const sentInfo = () => { try { return JSON.parse(localStorage.getItem(KEY + '.pr')); } catch { return null; } };
const saveSent = (x) => localStorage.setItem(KEY + '.pr', JSON.stringify(x));
function markSent(file) {
  if (sentNow() && sentInfo()?.pr) return; // PR을 이미 찾은 내용을 다시 열어도 그 PR을 잊지 않는다
  localStorage.setItem(KEY + '.sent', JSON.stringify(mine));
  saveSent({ file, at: Date.now(), pr: null, stage: 'sent', note: '' });
}
const sentNow = () => localStorage.getItem(KEY + '.sent') === JSON.stringify(mine);
/** 여러 번 고쳐도 되돌리기는 한 번 */
function group(fn) { const n = past.length; fn(); if (past.length > n + 1) past.length = n + 1; }
/** 고치기는 모두 여기로. soft = 화면을 다시 그리지 않음(글을 적는 중) */
function edit(fn, soft) {
  const was = JSON.stringify(mine);
  $('.toast')?.remove(); // 앞 알림의 「되돌리기」가 이번 것을 되돌리지 않게
  fn(); tidy();
  if (JSON.stringify(mine) !== was) { past.push(was); if (past.length > 100) past.shift(); next.length = 0; save(); }
  index(); soft ? syncTop() : repaint();
}
const editEvent = (id, fn, soft) => edit(() => { const e = draft(id); fn(e); mine.events[id] = e; }, soft);
function travel(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(mine)); load(JSON.parse(from.pop()));
}
function load(x) { mine = shape(x); drafts.clear(); tidy(); save(); index(); paint(); }
const undo = () => travel(past, next), redo = () => travel(next, past);
/** 저장에 실패하면 옮긴 것을 모두 되돌린다. 남았으면 true */
function editAll(fn) {
  edit(fn);
  if (!ui.full) return true;
  undo(); next.pop(); toast('저장하지 못해서 모두 원래대로 두었어요. 위의 저장 단추에서 파일로 받아 두고 줄여 주세요.');
  return false;
}
// ── 화면 상태. 보기를 바꾸거나 새로 고쳐도 남는다(sessionStorage)
const ui = {
  page: '이벤트', view: 'map', db: '멤버', item: null, dbItem: null, sel: null, path: null, pick: null, map: '전체', chip: '전체', week: 1, day: 0, check: '',
  f: { how: '', place: '', ch: '', who: '', edit: false }, q: '', dbq: '', detail: false, peek: null, picks: new Set(), multi: false, anchor: null,
  open: new Set(), by: new Set(), acc: new Set(), playAs: '', cam: { x: 0, y: 0, z: 1 }, camSet: false, paneId: null, scroll: {},
  lw: null, rw: null, lc: false, rc: false, lo: false, wrail: false, panel: null, want: null, full: false,
};
/** day = 0(1주 월)~755, week = 1~108. 둘은 늘 여기 두 함수로 같이 바꾼다 */
function setDay(day) { ui.day = Math.min(755, Math.max(0, Math.round(day))); ui.week = Math.floor(ui.day / 7) + 1; }
/** 주를 바꿔도 요일은 그대로 */
const setWeek = (week) => setDay((Math.min(108, Math.max(1, Math.round(week))) - 1) * 7 + (ui.day % 7));
const UIKEY = 'debut.tool.ui';
const KEPT = ['rv', 'rq', 'cq', 'cmine', 'cfold', 'page', 'view', 'db', 'item', 'dbItem', 'sel', 'path', 'pick', 'map', 'chip', 'week', 'day', 'check', 'f', 'q', 'dbq', 'detail', 'multi', 'playAs', 'cam', 'camSet', 'paneId', 'peek', 'scroll', 'lw', 'rw', 'lc', 'rc', 'wrail', 'dbf', 'dbShow', 'dbFrom', 'dbForm', 'dbSel', 'pp', 'mbView', 'relView', 'relOpen', 'setPage', 'mbStat', 'mbWear', 'mbEx', 'mbDay', 'dash', 'lf', 'lsort', 'lcols', 'lmode', 'bcols', 'bedit', 'btab', 'writer'];
const SETS = ['open', 'by', 'picks', 'acc'];
function saveUi() {
  try { sessionStorage.setItem(UIKEY, JSON.stringify(Object.fromEntries([...KEPT.map((k) => [k, ui[k]]), ...SETS.map((k) => [k, [...ui[k]]])]))); } catch { /* 못 남기면 처음 화면으로 */ }
}
/** 남겨 둔 것이 있으면 ui에 되돌리고 true */
function loadUi() {
  let x; try { x = JSON.parse(sessionStorage.getItem(UIKEY)); } catch { return false; }
  if (!isObj(x)) return false;
  for (const k of KEPT) if (x[k] !== undefined) ui[k] = x[k];
  for (const k of SETS) ui[k] = new Set(x[k] ?? []);
  return true;
}
/** 내 변경을 통째로 바꾼다. 되돌리기로 돌아올 수 있다 */
function travelTo(x) { past.push(JSON.stringify(mine)); next.length = 0; load(x); }
addEventListener('storage', (ev) => { if (ev.key === KEY && ev.newValue !== JSON.stringify(mine)) { past.length = next.length = 0; mine = shape(stored()); drafts.clear(); index(); paint(); } }); // 다른 탭에서 고치면 따라간다

export { DB, draft, drafts, edit, editAll, editEvent, group, liveDB, loadUi, markSent, mine, next, own, past, redo, saveSent, saveUi, savedAt, sentInfo, sentNow, setDay, setWeek, tidy, travelTo, ui, undo };
