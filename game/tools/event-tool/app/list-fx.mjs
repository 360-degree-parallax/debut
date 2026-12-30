// 답의 수치를 빠르게: 얼굴 → 지표 → 숫자, 자주 쓰는 값, 다른 답에도. 넘지 못하는 값은 check-db.mjs와 같다.
import { h } from './dom.mjs';
import { DATA, MEMBERS } from './data.mjs';
import { STAT, inFor, isFlag } from './text.mjs';
import { allRows } from './list-data.mjs';

const BY20 = ['chemi', 'rapport', 'guard', 'stamina', 'mental', 'motivation', 'popularity', 'fandom', 'opinion'];
const BY5 = ['route', 'coord', 'speed', 'health', 'mind', 'mediate', 'coach', 'plan', 'scout', 'negotiate', 'press', 'network', 'observe', 'sense', 'office'];
const FIRST = ['rapport', 'chemi', 'guard', 'stamina', 'mental', 'motivation'];
/** 한 번에 넣을 수 있는 값인지. 넘으면 [까닭, 고친 값] */
export function fxLimit(stat, n) {
  if (BY5.includes(stat) && !(n >= 1 && n <= 5)) return ['매니저 기술은 +1부터 +5까지예요.', Math.min(5, Math.max(1, n))];
  if (BY20.includes(stat) && !(n && Math.abs(n) <= 20)) return n ? ['한 번에 20까지예요.', Math.sign(n) * 20] : ['0은 넣을 수 없어요.', 1];
  return n ? null : ['0은 넣을 수 없어요.', 1];
}
const kindOf = (who) => (who === 'manager' || who === 'team' ? who : 'member');
const statsOf = (who) => {
  const list = [...STAT.values()].filter((s) => s.who === kindOf(who) && !isFlag(s.id) && !s.cond);
  return [...list.filter((s) => FIRST.includes(s.id)).sort((a, b) => FIRST.indexOf(a.id) - FIRST.indexOf(b.id)), ...list.filter((s) => !FIRST.includes(s.id))];
};
/** 게임에 있던 답에 많이 쓰인 값 셋 */
function frequent(who) {
  const n = new Map();
  for (const r of allRows()) for (const g of r.groups) for (const m of g.moves) {
    if (!m.delta || STAT.get(m.stat)?.who !== kindOf(who)) continue;
    const k = m.stat + '|' + m.delta; n.set(k, (n.get(k) ?? 0) + 1);
  }
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => { const [stat, d] = k.split('|'); return { stat, n: +d }; });
}
const effect = (stat, who, n) => ({ stat, who, op: n < 0 ? '-' : '+', a: Math.abs(n) });
const chipText = (stat, n) => `${STAT.get(stat).name} ${n < 0 ? '−' : '+'}${Math.abs(n)}`;

/** add(f) = 이 답에 넣는다. others = [{ n: '②', label, add(f) }] */
export function quickFx({ who: start, add, others = [], batch, actor }) {
  const slot = h('div.slot.qfx'), s = { who: start, stat: 'rapport', n: 1, also: new Set() };
  const open = () => {
    const stats = statsOf(s.who);
    if (!stats.some((x) => x.id === s.stat)) s.stat = stats[0]?.id;
    const bad = fxLimit(s.stat, s.n);
    const tile = (id, label) => h('button.who' + (s.who === id ? '.on' : ''), { type: 'button', 'aria-pressed': String(s.who === id), 'aria-label': label, onclick: () => { s.who = id; open(); } }, DATA.faces[id] ? h('img', { src: DATA.faces[id], alt: '' }) : h('span.av', {}, label[0]), h('small', {}, label));
    const num = h('input', { type: 'number', 'aria-label': '바꿀 값', step: 0.5, value: s.n, onchange: () => { s.n = Number(num.value) || 0; open(); } });
    const put = (value) => { const f = effect(s.stat, s.who, value); if (batch) return batch(f, [...s.also].map((i) => others[i])); for (const i of s.also) others[i].add({ ...f }); add(f); };
    const toggle = (label, on, onclick, p = {}) => h('button' + (on ? '.on' : ''), { type: 'button', 'aria-pressed': String(on), onclick, ...p }, label);
    slot.replaceChildren(h('div.picker', { role: 'group', 'aria-label': '수치 넣기' },
      h('div.faces', { role: 'group', 'aria-label': '누구' }, inFor() && tile('me', '이 멤버'), actor && tile('actor', '참여 멤버'), MEMBERS.map((m) => tile(m.id, m.name)), tile('manager', '나'), tile('team', '그룹')),
      h('div.stats6', { role: 'group', 'aria-label': '지표' }, stats.slice(0, 6).map((x) => toggle(x.name, s.stat === x.id, () => { s.stat = x.id; open(); })),
        stats.length > 6 && h('select', { 'aria-label': '다른 지표', onchange() { if (this.value) { s.stat = this.value; open(); } } }, [['', '다른 지표'], ...stats.slice(6).map((x) => [x.id, x.name])].map(([k, t]) => h('option', { value: k, selected: k === s.stat }, t)))),
      h('div.stepper', {}, h('button.ib', { type: 'button', 'aria-label': '값 줄이기', onclick: () => { s.n -= 1; open(); } }, '−'), num, h('button.ib', { type: 'button', 'aria-label': '값 늘리기', onclick: () => { s.n += 1; open(); } }, '+'), bad && h('span.bad', {}, bad[0])),
      h('div.freq', { role: 'group', 'aria-label': '자주 쓰는 값' }, frequent(s.who).map((f) => h('button', { type: 'button', onclick: () => { s.stat = f.stat; s.n = f.n; open(); } }, chipText(f.stat, f.n)))),
      h('div.alsorow', {}, others.length > 0 && [h('span', {}, '다른 답에도'), others.map((o, i) => toggle(o.n, s.also.has(i), () => { s.also.has(i) ? s.also.delete(i) : s.also.add(i); open(); }, { 'aria-label': `다른 답에도: ${o.label}` }))],
        h('button.btn.main', { type: 'button', onclick: () => put(bad ? bad[1] : s.n) }, bad ? `${bad[1]}로 넣기` : '넣기'), h('button.btn.soft', { type: 'button', onclick: () => slot.replaceChildren() }, '그만두기'))));
  };
  return [h('button.plus.quick', { type: 'button', onclick: open }, '＋ 수치'), slot];
}
/** 같은 누구 · 지표는 덮어쓴다(한 답에서 두 번 바꿀 수 없다) */
export const putFx = (list, f) => { const i = list.findIndex((x) => x.stat === f.stat && x.who === f.who && ['+', '-'].includes(x.op)); if (i >= 0) list[i] = f; else list.push(f); };
