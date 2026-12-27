// 타임라인 옆의 「예상 플레이 순서」. 게임 규칙: 장면은 시간대에 들어가면 나오고, 연락 · 게시글은 그 시각이 지나면 온다. 그려 줄 뿐 실제 판정은 하지 않는다.
import { h, icon } from './dom.mjs';
import { SPOTS } from './data.mjs';
import { placeBadge } from './badge.mjs';
import { conditional, expected, toTime, chName } from './time.mjs';
import { reading, timeText } from './stats.mjs';
import { chevron } from './move.mjs';

const speed = () => +localStorage.getItem('debut.tool.read') || undefined;

/** ctx = { kids, forked: Set, untimed: [e], sel, onOpen(id), onClose() } */
export function orderPanel(at, ctx) {
  const list = expected(at), all = [...list.map((x) => x.e), ...ctx.untimed];
  const row = (e, time, extra, note) => h('button.orow' + (ctx.sel === e.v.id ? '.sel' : ''), { 'data-id': e.v.id, onclick: (ev) => { if (!ev.target.closest('.place')) ctx.onOpen(e.v.id); } },
    h('span.otime', {}, time), h('span.obody', {}, h('span.tt', {}, e.v.title),
      h('span.ometa', {}, h('small', {}, chName(e.ch)), note && h('small', {}, note), conditional(e.v) && h('em.ocond', {}, '조건부'), ctx.forked.has(e.v.id) && h('em.ofork', {}, '갈림'), extra)));
  const items = [];
  for (const it of list) {
    const { e } = it, send = e.t.send;
    items.push(row(e, toTime(it.when), null, send ? null : `${SPOTS[e.t.spot] ?? '밤'}에 들어가면`));
    for (const k of ctx.kids.get(e.v.id) ?? []) {
      const from = k.place.from;
      items.push(h('div.osub', {}, row(k, '└', placeBadge(k.v), from?.by || (from?.sub === '선택 연계' ? '고른 답에 따라' : '앞 이벤트 뒤에'))));
    }
  }
  const t = reading(all, speed());
  return h('aside.dorder', { 'aria-label': '예상 플레이 순서' },
    h('div.ohead', {}, h('b', {}, '예상 플레이 순서'), h('button.ib', { 'aria-label': '예상 순서 접기', title: '접기', onclick: ctx.onClose }, chevron('right'))),
    h('div.olist', {},
      h('p.onote', {}, '예상이에요. 플레이 상태와 고른 답에 따라 달라져요.', all.length ? ` 읽는 시간 ${timeText(t)} 정도예요.` : ''),
      items,
      ctx.untimed.length > 0 && [h('h4', {}, '이날 중 · 때가 정해지지 않음'), ctx.untimed.map((e) => row(e, '?', null, e.v.when))],
      !all.length && h('p.onote', {}, '이 날에 정해진 이벤트가 없어요.')));
}
