// 목록 보기. 화면은 list-screen.mjs.
import { ui } from './state.mjs';
import { EV } from './model.mjs';
import { listScreen } from './list-screen.mjs';
import { openPane } from './panel.mjs';

const listView = {
  id: 'list', name: '이벤트 목록', nav: null,
  keep() { ui.f.week = ''; },
  draw(box) { listScreen(box); },
  bar() {},
  enter() { ui.detail = false; if (EV.has(ui.sel)) Object.assign(ui, { item: ui.sel }); ui.reveal = true; openPane(null); return false; },
};

export { listView };
