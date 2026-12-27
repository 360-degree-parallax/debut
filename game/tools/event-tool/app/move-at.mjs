// 게임이 조건을 보고 뽑는 있던 이벤트의 「나오는 때」: 날(부터 · 까지)만 정한다. 저장은 marks의 at.
import { DATA, WEEK } from './data.mjs';
import { h } from './dom.mjs';
import { numIn, sel } from './form.mjs';
import { weekOf } from './model.mjs';
import { atOf, moveEvent, notesOf } from './seat.mjs';
import { LAST_DAY, rangeWhy } from './time.mjs';
import { repaint } from './frame.mjs';
import { hooks } from './panel.mjs';
import { outlookEl } from './outlook.mjs';

function atForm(v) {
  const at = atOf(v), put = (to) => { if (!moveEvent(v, to)) repaint(); };
  const field = (name, ...kids) => [h('span.k', {}, name), h('div.v', {}, kids)];
  const range = DATA.range[v.id];
  // 처음 놓을 때 월요일이 범위 밖이면 그 주의 되는 첫 요일로
  const first = (week) => [...WEEK].map((_, n) => week + n).find((d) => !rangeWhy(range, d)) ?? week;
  const weekdays = (pre, day, on, why) => {
    const s = sel(pre + '요일', String(day % 7), [...WEEK].map((d, n) => [String(n), d + '요일']), (d) => on(day - day % 7 + +d));
    [...s.options].forEach((o, n) => { o.title = why(day - day % 7 + n); o.disabled = !!o.title && n !== day % 7; });
    return s;
  };
  const pick = (pre, day, on, why) => [h('label.in', {}, numIn(pre + '몇 주', day === undefined ? '' : weekOf(day), (n) => {
    const week = Math.max(0, Math.round(n) - 1) * 7;
    on(day === undefined ? first(week) : week + day % 7);
  }, { min: range ? weekOf(range.from) : 1, max: range ? weekOf(range.to) : 108 }), '주차'),
    day !== undefined && weekdays(pre, day, on, why)];
  return h('div.seat', {},
    at ? outlookEl(v, at) : h('p.none', {}, '주차를 적으면 그 날부터 조건이 맞을 때 나올 수 있어요.'),
    h('div.fields', {},
      field('부터', pick('시작 ', at?.day, (day) => put({ day }), (day) => rangeWhy(range, day))),
      at?.until !== undefined && field('까지', pick('끝 ', at.until, (until) => put({ until }), (until) => (until < at.day ? '시작보다 빨라요.' : rangeWhy(range, at.day, until))))),
    range && h('p.none', {}, range.why),
    notesOf([v.id]).length > 0 && h('details.at-rules', {}, h('summary', {}, '자세한 규칙'), notesOf([v.id]).map((t) => h('p.none', {}, t))),
    h('div.row', {},
      hooks.pickDay && h('button.btn.line', { onclick: () => hooks.pickDay([v.id]) }, '달력에서 고르기'),
      at && (at.until === undefined ? h('button.btn.line', { onclick: () => put({ until: Math.min(at.day + Math.max(6, (range?.min ?? 1) - 1), range?.to ?? LAST_DAY) }) }, '기한 정하기') : h('button.btn.line', { onclick: () => put({ until: null }) }, '기한 없음')),
      at && h('button.btn.soft', { onclick: () => put({ day: null }) }, '원래대로')));
}

export { atForm };
