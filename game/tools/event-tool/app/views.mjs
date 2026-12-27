// 「이벤트」 안의 보기 등록부. 보기는 { id, name, draw(box), keep?(), nav?(box), enter?() } 모듈 하나이고 main.mjs가 addView로 붙인다.
//   draw  가운데 칸을 그린다(다시 그릴 때마다 부른다)     keep  다른 보기로 가기 전에 남길 것을 ui에 담는다
//   nav   왼쪽 칸(탐색 · 거르기)                          enter 이 보기로 들어올 때 고른 이벤트를 이어 받는다. true면 다시 그리기까지 했다
import { ui } from './state.mjs';
import { paint } from './frame.mjs';

const views = [];
/** 보기 줄의 차례. 붙이는 차례와는 상관없다 */
const ORDER = ['road', 'week', 'day', 'list', 'map'];
const addView = (v) => { views.push(v); views.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)); };
const view = () => views.find((v) => v.id === ui.view) ?? views[0];
const onView = (id) => ui.page === '이벤트' && ui.view === id;
function setView(id) {
  if (ui.page === '이벤트') view().keep?.();
  Object.assign(ui, { page: '이벤트', view: id, lo: false });
  if (!view().enter?.()) paint();
}

export { addView, onView, setView, view, views };
