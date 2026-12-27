// 흐름도 보기: 마인드맵(map.mjs)을 보기 등록부에 붙인다.
import { chName } from './time.mjs';
import { h, icon, P } from './dom.mjs';
import { ui } from './state.mjs';
import { EV } from './model.mjs';
import { maps, placed } from './seat.mjs';
import { go, home, makeStage, render, stage, stageHead, toMap } from './map.mjs';
import { mapForm } from './panel.mjs';

const item = (name, on, onclick, ic) => h('button' + (on ? '.on' : ''), { onclick, title: name, 'aria-current': on ? 'true' : null }, icon(ic), h('span', {}, name));
let fitted = false;
const mapView = {
  id: 'map', name: '흐름도',
  draw(box) {
    if (ui.map !== '전체' && !maps().some((m) => m.id === ui.map)) ui.map = '전체';
    const made = !stage?.isConnected;
    if (made) makeStage(box);
    stageHead(); render();
    // 전체 구조를 처음 열 때는 한눈에 맞춘다(시작할 때 안 보이는 채로 그린 것은 치지 않는다)
    if (stage.clientWidth && (!fitted || made && !ui.camSet)) { fitted = true; home(); }
  },
  nav(box) {
    const pick = (m) => () => { ui.lo = false; toMap(m); };
    box.append(item('전체', ui.map === '전체', pick('전체'), '전체'), ...maps().map((m) => item(chName(m.name), ui.map === m.id, pick(m.id), P[m.name] ? m.name : '맵')), h('hr'), item('맵 추가', false, () => { ui.lo = false; mapForm(); }, 'plus'));
  },
  /** 고른 이벤트가 놓여 있으면 그 자리로 */
  enter() { const v = EV.get(ui.sel); if (!v || !placed(v) || v.old) return false; go(v.id); return true; },
};

export { mapView };
