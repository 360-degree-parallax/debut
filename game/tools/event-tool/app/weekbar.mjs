// 주간표 · 하루가 같이 쓰는 왼쪽 주차 목록과 보기 줄의 주 · 날 이동. 거르기 단추.
import { h, icon, iconBtn } from './dom.mjs';
import { WEEK } from './data.mjs';
import { setDay, setWeek, ui } from './state.mjs';
import { REV } from './model.mjs';
import { CATS, MEMBER_IDS, entries, passes } from './entries.mjs';
import { NAME } from './data.mjs';
import { CHANNELS, chName } from './time.mjs';
import { byWeek, chainByWeek } from './stats.mjs';
import { chevron } from './move.mjs';
import { paint } from './frame.mjs';

const WEEKS = 108;
let cache = { key: '' };
/** 주마다 [캘린더의 카드와 띠 수, 따로 세는 종속형 수]. 로드맵과 같은 함수 */
function counts() {
  const key = REV + JSON.stringify(ui.f) + ui.peek;
  if (cache.key !== key) {
    const n = [];
    const list = entries().filter((e) => passes(e, ui.f, '')), own = byWeek(list), tail = chainByWeek(list);
    for (let w = 1; w <= WEEKS; w++) n[w] = [own[w].length, tail[w].length];
    cache = { key, n };
  }
  return cache.n;
}
const goWeek = (w) => { setWeek(w); ui.lo = false; ui.scroll.week = 0; paint(); };
function weekNav(box) {
  const n = counts(), jump = h('input', { type: 'number', min: 1, max: WEEKS, 'aria-label': '주차 바로 가기', placeholder: '1~108', onchange: () => jump.value && goWeek(+jump.value) });
  box.append(h('div.sh', {}, h('b', {}, '주차'), jump));
  for (let w = 1; w <= WEEKS; w++) {
    if (w % 4 === 1) box.append(h('p', {}, `${w}~${w + 3}주`));
    box.append(h('button.wk' + (ui.week === w ? '.on' : ''), { 'data-drop-week': w, 'aria-current': ui.week === w ? 'true' : null, onclick: () => goWeek(w) }, `${w}주`, h('span', { title: n[w][1] ? `종속형 ${n[w][1]}` : null }, String(n[w][0]))));
  }
}
const step = (label, mark, on, off) => h('button.ib', { onclick: on, 'aria-label': label, title: label, disabled: off }, mark);
function weekStepper(mid) {
  mid.append(step('4주 앞으로', chevron('back'), () => goWeek(ui.week - 4), ui.week === 1), step('이전 주', chevron('left'), () => goWeek(ui.week - 1), ui.week === 1),
    h('b.week', {}, `${ui.week}주차`), step('다음 주', chevron('right'), () => goWeek(ui.week + 1), ui.week === WEEKS), step('4주 뒤로', chevron('skip'), () => goWeek(ui.week + 4), ui.week === WEEKS));
}
const goDay = (d) => { setDay(d); paint(); };
function dayStepper(mid) {
  mid.append(step('전날', chevron('left'), () => goDay(ui.day - 1), ui.day === 0), h('b.week', {}, `${ui.week}주 ${WEEK[ui.day % 7]}`), step('다음 날', chevron('right'), () => goDay(ui.day + 1), ui.day === 755));
}
// ── 거르기
const FIELDS = () => [['배치 유형', 'place', [['free', '독립형'], ['fixed', '고정형'], ['chain', '종속형']]], ['종류', 'how', ['main', 'period', 'cond'].map((k) => [k, CATS[k]])],
  ['채널', 'ch', CHANNELS.map((c) => [c, chName(c)])], ['멤버', 'who', MEMBER_IDS.map((m) => [m, NAME[m]])]];
function filterPanel() {
  const set = (f) => () => { ui.peek = null; Object.assign(ui.f, f); ui.scroll.list = 0; paint(); };
  const chip = (on, text, onclick) => h('button' + (on ? '.on' : ''), { 'aria-pressed': String(on), onclick }, text);
  return [FIELDS().map(([label, key, opts]) => [h('h3', {}, label), h('div.chips.side', { role: 'group', 'aria-label': label }, [['', '전체'], ...opts].map(([k, t]) => chip(ui.f[key] === k, t, set({ [key]: k }))))]),
    h('div.chips.side', {}, chip(!!ui.f.edit, '고칠 수 있는 것만', set({ edit: !ui.f.edit })))];
}
const filtered = () => Object.values(ui.f).filter(Boolean).length;
/** 누르면 거르기 칸이 열린다. 다시 그려도 열려 있다 */
function filterButton() {
  const n = filtered();
  return h('div.fwrap', {}, h('button.btn.soft' + (n ? '.on' : ''), { 'aria-expanded': String(!!ui.filters), 'aria-label': '거르기', onclick: () => { ui.filters = !ui.filters; paint(); } }, icon('filter'), h('span.long', {}, n ? `거르기 ${n}` : '거르기')),
    ui.filters && h('div.fpop', { role: 'dialog', 'aria-label': '거르기' }, h('div.sh', {}, h('b', {}, '거르기'), iconBtn('x', '거르기 닫기', () => { ui.filters = false; paint(); })), filterPanel()));
}

export { dayStepper, filterButton, weekNav, weekStepper };
