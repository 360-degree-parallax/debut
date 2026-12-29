// 오른쪽 칸의 가는 길(캘린더 · 타임라인 · 이벤트 목록 · 플로우), 브라우저 뒤로 · 앞으로, #v=…&e=… 주소.
import { $, toast } from './dom.mjs';
import { setDay, ui } from './state.mjs';
import { EV } from './model.mjs';
import { entry, passes } from './entries.mjs';
import { setView } from './views.mjs';
import { paint, show } from './frame.mjs';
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
const PAGE = { dash: '대시보드', check: '검수', db: '데이터베이스' };
const here = () => ({ v: ui.page === '이벤트' ? ui.view : ui.page === '검수' ? 'check' : ui.page === '대시보드' ? 'dash' : 'db', e: ui.paneId && EV.has(ui.paneId) ? ui.paneId : '', d: ui.day });
const hashOf = ({ v, e }) => `#v=${v}${e ? `&e=${encodeURIComponent(e)}` : ''}`;
const linkTo = (id) => location.href.split('#')[0] + hashOf({ v: ui.view, e: id });
let last = null, waiting = false;
/** 화면이나 연 이벤트가 바뀌면 방문 기록에 한 칸. 한 번에 여러 번 그려도 한 칸 */
function syncUrl() {
  if (waiting) return;
  waiting = true;
  setTimeout(() => {
    waiting = false;
    const s = here(), url = hashOf(s);
    history[last === null || url === last ? 'replaceState' : 'pushState'](s, '', url);
    last = url;
  });
}
const fromHash = () => { const q = new URLSearchParams(location.hash.slice(1)); return q.has('v') || q.has('e') ? { v: q.get('v') ?? ui.view, e: q.get('e') ?? '' } : null; };
function apply(s) {
  if (!s) return;
  last = hashOf(s);
  if (s.d !== undefined) setDay(s.d);
  if (s.e) ui.sel = s.e;
  if (PAGE[s.v]) show(PAGE[s.v]);
  else if (ui.page !== '이벤트' || ui.view !== s.v) { ui.page = '이벤트'; setView(s.v); }
  if (!PAGE[s.v] && s.e && EV.has(s.e)) openEvent(s.e); else { openPane(null); paint(); }
}
addEventListener('popstate', (ev) => apply(ev.state ?? fromHash()));

export { apply, fromHash, goView, linkTo, noWay, syncUrl };
