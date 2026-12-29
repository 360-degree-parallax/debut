// DEBUT 이벤트 툴의 시작. build.mjs가 여기서부터 묶어 game 자료와 함께 play/events.html 한 파일로 만든다.
// 내가 바꾼 것은 mine 하나에만 담기고, 그 꼴이 그대로 브라우저 저장 · 테스트 플레이 · GitHub 저장에 쓰인다(칸마다 { id: 값 }, null = 지움).
import { $ } from './dom.mjs';
import { DATA } from './data.mjs';
import { DB, loadUi, mine, redo, saveUi, tidy, ui, undo } from './state.mjs';
import { EV, index, scanOld } from './model.mjs';
import { lockText, moveEvents } from './seat.mjs';
import { outlook } from './outlook.mjs';
import { entries } from './entries.mjs';
import { fit, go, home, nodes, render, toMap } from './map.mjs';
import { openItem } from './database.mjs';
import { problems, sendLink } from './changes.mjs';
import { frame, paint, show } from './frame.mjs';
import { hooks, openPane, post } from './panel.mjs';
import { openEvent } from './select.mjs';
import { addView, setView, views } from './views.mjs';
import { dayView } from './day.mjs';
import { listView } from './list.mjs';
import { flowView } from './flow.mjs';
import { weekDetail, weekView } from './week.mjs';
import { resumeWriter } from './writer.mjs';
import { roadView } from './roadmap.mjs';
import { pickDay } from './move.mjs';
import { findings } from './check-page.mjs';
import { issues, jobOf, logOf, stageOf, stepOf } from './dash-issues.mjs';
import { unitsOf } from './units.mjs';
import { reviews } from './review.mjs';
import { scope } from './scope.mjs';
import { apply, fromHash } from './nav.mjs';
import { checkSent } from './github.mjs';
import './palette.mjs';

addView(dayView);
addView(weekView); hooks.pickDay = pickDay; hooks.weekDetail = weekDetail;
addView(roadView);
addView(listView); addView(flowView); // 주간표 · 하루는 여기에 더한다
scanOld(); tidy(); index();
const kept = loadUi();
frame();
if (kept) {
  if (!views.some((v) => v.id === ui.view)) ui.view = 'map';
  const id = ui.paneId; // 보던 속성 칸
  paint();
  if (EV.has(id)) { openPane(() => (EV.has(id) ? post(EV.get(id)) : null), id); if ($('.pane')) $('.pane').scrollTop = ui.scroll.pane ?? 0; paint(); }
} else { Object.assign(ui, { page: fromHash() ? '이벤트' : '대시보드', view: 'week' }); if (!fromHash()) paint(); } // 첫 화면은 대시보드. 주소에 화면이 적혀 있으면 그 화면(아래 apply가 그린다)
// 주소에 적힌 화면과 이벤트. 새로 고칠 때는 남겨 둔 화면이 먼저다(주소는 한 박자 늦게 바뀐다)
if (!kept || performance.getEntriesByType('navigation')[0]?.type !== 'reload') apply(fromHash());
resumeWriter(); // 새로 고치기 전에 쓰던 집필 화면
addEventListener('pagehide', saveUi);
addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && saveUi());
document.fonts?.ready.then(() => { if (ui.page === '이벤트' && ui.view === 'map' && !ui.sel) { render(); if (ui.map === '전체' && !kept) home(); } });
window.TOOL = { ui, DATA, outlook: (id, at) => outlook(EV.get(id), at), entries, jobOf, moveEvents, go, toMap, show, setView, openEvent, openItem, openSource, setSource, fit, EV, lockText, sendLink, problems, findings, issues, logOf, stageOf, stepOf, reviews, scope, units: (id) => unitsOf(entries().find((x) => x.v.id === id)), undo, redo, saveUi, get mine() { return mine; }, get DB() { return DB; }, get nodes() { return nodes; } }; // 화면 시험용
(window.requestIdleCallback ?? ((f) => setTimeout(f, 1500)))(() => src()); // 원본 자료는 한가할 때 미리 읽어 둔다. 처음 여는 이벤트가 기다리지 않게
checkSent(); // 올려 둔 것이 있으면 그 뒤 상태를 다시 본다
import { openSource } from './db-source.mjs';
import { setValue as setSource, src } from './source.mjs';
