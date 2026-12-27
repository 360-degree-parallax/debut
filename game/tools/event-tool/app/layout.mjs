// 왼쪽(탐색) · 가운데 · 오른쪽(속성) 세 칸: 접기와 폭. 가로 1000 아래면 양쪽은 가운데 위에 겹쳐 연다.
import { app, h } from './dom.mjs';
import { ui } from './state.mjs';
import { paint } from './frame.mjs';

const narrow = () => innerWidth < 1000;
const SIDE = { l: { key: 'lw', size: 184, min: 160, max: .35, label: '탐색 폭', shut: 'lc' }, r: { key: 'rw', size: 340, min: 300, max: .45, label: '속성 폭', shut: 'rc' } };
const widthOf = (s) => { const x = SIDE[s], max = Math.max(x.min, Math.round(innerWidth * x.max)); return { max, min: x.min, now: Math.min(max, Math.max(x.min, Math.round(ui[x.key] ?? x.size))) }; };
const handles = {};
/** 캘린더는 카드가 넓게 보이게 주차 목록을 접은 채 시작한다. 연 것은 따로 기억한다(ui.wrail) */
const calendar = () => ui.page === '이벤트' && ui.view === 'week';
function applyLayout() {
  const root = document.documentElement, b = document.body.classList, n = narrow();
  b.toggle('narrow', n); b.toggle('lc', !n && (calendar() ? !ui.wrail : !!ui.lc)); b.toggle('rc', !n && !!ui.rc); b.toggle('lo', n && !!ui.lo);
  for (const s of ['l', 'r']) {
    const w = widthOf(s); root.style.setProperty(`--${s}w`, w.now + 'px');
    const el = handles[s]; if (!el) continue;
    for (const [k, v] of [['aria-valuenow', w.now], ['aria-valuemin', w.min], ['aria-valuemax', w.max]]) el.setAttribute(k, v);
  }
}
function setWidth(s, px) { ui[SIDE[s].key] = px; ui[SIDE[s].key] = widthOf(s).now; applyLayout(); }
function makeHandles() {
  for (const s of ['l', 'r']) {
    const dir = s === 'l' ? 1 : -1, el = h('div.split.' + s, { role: 'separator', tabIndex: 0, 'aria-orientation': 'vertical', 'aria-label': SIDE[s].label,
      onkeydown: (ev) => {
        const w = widthOf(s), step = { ArrowLeft: -16 * dir, ArrowRight: 16 * dir }[ev.key];
        if (step) setWidth(s, w.now + step); else if (ev.key === 'Home') setWidth(s, w.min); else if (ev.key === 'End') setWidth(s, w.max); else if (ev.key === 'Enter') toggle(s); else return;
        ev.preventDefault(); if (!ui[SIDE[s].shut]) paint();
      },
      onpointerdown: (ev) => {
        ev.preventDefault(); el.setPointerCapture(ev.pointerId);
        const move = (e) => setWidth(s, s === 'l' ? e.clientX : innerWidth - e.clientX), end = () => { el.removeEventListener('pointermove', move); paint(); };
        el.addEventListener('pointermove', move); el.addEventListener('pointerup', end, { once: true }); el.addEventListener('pointercancel', end, { once: true });
      } });
    handles[s] = el; app.append(el);
  }
}
/** 접고 펴기. 좁은 화면의 왼쪽은 겹쳐 여는 칸이다 */
function toggle(s) {
  if (s === 'l' && narrow()) ui.lo = !ui.lo; else if (s === 'l' && calendar()) ui.wrail = !ui.wrail; else ui[SIDE[s].shut] = !ui[SIDE[s].shut];
  paint();
}

export { applyLayout, makeHandles, narrow, toggle };
