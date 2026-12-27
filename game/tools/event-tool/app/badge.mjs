// 배치 유형 배지: 글자 + 색. 마우스를 올리거나 글쇠 초점이면 툴팁, 누르면도 보인다.
import { h, toast } from './dom.mjs';
import { placeFor } from './entries.mjs';

/** v = 툴의 이벤트. 줄 · 카드가 <button>이어도 넣을 수 있게 span이다 */
/** short = 좁은 카드에서 「고정」 「종속」 */
function placeBadge(v, withSub, short) {
  const p = placeFor(v), name = withSub && p.sub ? `${p.name} · ${p.sub}` : p.name, label = short ? p.name.replace(/형$/, '') : name, tip = () => h('span.tip', { role: 'tooltip' }, p.tip);
  return h('span.place.p-' + p.type, { tabIndex: 0, 'data-tip': p.tip, 'aria-label': `${name}. ${p.tip}`,
    onclick: (ev) => { if (!matchMedia('(hover:none)').matches && innerWidth >= 1000) return; ev.stopPropagation(); ev.preventDefault(); toast(p.tip); } }, label, tip());
}

export { placeBadge };
