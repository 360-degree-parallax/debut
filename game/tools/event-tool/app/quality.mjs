// 이벤트 글의 퀄리티: 파일(quality.json)에 적힌 등급에, 이 브라우저에서 바꾼 등급을 얹는다. 게임 자료는 바뀌지 않는다.
import { DATA } from './data.mjs';
import { h, toast } from './dom.mjs';
import { getLocal, onLocal, putLocal } from './kept.mjs';
import { repaint } from './frame.mjs';
import { entry } from './entries.mjs';
import { unitsOf } from './units.mjs';
import { GRADES, KINDS } from './quality-names.mjs';

export { GRADES, KINDS };
const BASE = DATA.quality ?? {};
// { 이벤트: [등급, 바꾼 때, 그때 원고의 식별값] }
let own = getLocal('quality') ?? {}, n = 0;
onLocal('quality', () => { own = getLocal('quality') ?? {}; n++; repaint(); });
export const reload = () => { own = getLocal('quality') ?? {}; n++; };
export const version = () => n;
const textSum = (id) => { const e = entry(id); return e && unitsOf(e).sum.text + unitsOf(e).sum.opts; };
/** { g 등급, kinds 까닭, note 메모, stale 매긴 뒤 글이 달라짐, mine 이 브라우저에서 바꿈 } 없으면 null */
export function qualityOf(id) {
  const b = BASE[id], m = own[id];
  if (!b && !m) return null;
  return { g: m?.[0] ?? b[0], kinds: b?.[1] ?? [], note: b?.[2] ?? '', stale: m ? m[2] !== textSum(id) : !!b[3], mine: !!m };
}
/** g = 등급, null이면 처음 등급으로 */
export function setQuality(ids, g) {
  const was = { ...own };
  for (const id of ids) { if (!g || (BASE[id]?.[0] === g && !BASE[id][3])) delete own[id]; else own[id] = [g, Date.now(), textSum(id)]; }
  if (!putLocal('quality', own)) { own = was; toast('이 브라우저의 저장 칸이 꽉 차서 등급을 남기지 못했어요.'); return false; }
  n++; return true;
}
/** 지금 매긴 것을 기억해 두고, 부르면 그때로 되돌린다 */
export function keepQuality(ids) {
  const was = ids.map((id) => [id, own[id]]);
  return () => {
    const now = { ...own }; for (const [id, x] of was) if (x) own[id] = x; else delete own[id];
    if (!putLocal('quality', own)) { own = now; toast('이 브라우저의 저장 칸이 꽉 차서 되돌리지 못했어요.'); return false; }
    n++; return true;
  };
}
export const qualityMark = (q) => q && h('span.qg.q-' + q.g + (q.stale ? '.old' : ''), { title: `퀄리티 ${q.g} · ${GRADES[q.g]}${q.stale ? ' · 매긴 뒤 글이 바뀌었어요' : ''}` }, q.g);
/** 등급 고르는 단추 다섯 */
export const gradeButtons = (now, on) => h('div.qbtns', { role: 'group', 'aria-label': '퀄리티 등급' }, Object.entries(GRADES).map(([g, t]) => h('button' + (g === now ? '.on' : ''), { 'aria-pressed': String(g === now), 'aria-label': `${g} ${t}`, title: t, onclick: () => on(g) }, h('span.qg.q-' + g, {}, g))));
/** 이벤트 하나의 퀄리티: 등급, 낮은 까닭, 바꾸기 */
export function qualityBox(id) {
  const q = qualityOf(id), put = (g) => { if (setQuality([id], g)) repaint(); };
  return h('section.qbox', { 'aria-label': '퀄리티' },
    h('div.qhead', {}, h('b', {}, '퀄리티'), gradeButtons(q?.g, put), h('span', {}, q ? GRADES[q.g] : '아직 등급이 없어요.')),
    q && (q.kinds.length > 0 || q.note || q.stale || q.mine) && h('div.qwhy', {}, q.stale && h('span.tag.k-지표', {}, '글이 바뀜 · 다시 볼 것'), q.kinds.map((k) => h('span.tag', {}, KINDS[k])), q.note && h('p', {}, q.note),
      q.mine && h('button.btn.soft', { onclick: () => put(null) }, BASE[id] ? `처음 등급 ${BASE[id][0]}로` : '등급 지우기')));
}
