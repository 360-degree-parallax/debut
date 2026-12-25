/** DEC-269 화면 이동 ② 이야기로 들어가기(HOME 탭에서): HOME의 멤버 뒤에서 장소가 퍼지고 → 아래 어둠 → 이름 → 글.
 *  말하는 사람이 앞에 선 멤버와 같은 그림이면 그 자리에서 걸어 들어가고(두 벌이 안 보이게 HOME 것은 감춤),
 *  아니면 HOME 멤버는 흐려지고 말하는 사람이 옆에서 들어옴. 한 번 누르면 바로 끝. 보이기만 함. */

import { geomOf, parseMember } from './member-art';

const EASE = 'cubic-bezier(.45,0,.2,1)';
/** 방금 이야기를 닫고 이어 여는 것은 옮기지 않음(연달아 두 번 금지) */
const CHAIN_MS = 800;
let leftAt = -CHAIN_MS;

type Rect = { left: number; top: number; width: number };

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const shown = (el: Element) => el.getClientRects().length > 0;
/** 새 상반신은 배경 그림으로 그려짐(member-art memberImg). 그 그림 주소, 없으면 빈 글 */
const file = (img: HTMLImageElement) => /url\("?([^"?)]+)/.exec(getComputedStyle(img).backgroundImage)?.[1] ?? '';

/** 사람 그림이 실제로 그려지는 네모(background-size 「auto N%」 · position 「x% y%」) */
function painted(img: HTMLImageElement) {
  const box = img.getBoundingClientRect();
  const css = getComputedStyle(img);
  const ref = parseMember(file(img));
  const size = /^auto ([\d.]+)%$/.exec(css.backgroundSize)?.[1];
  const [x, y] = css.backgroundPosition.split(' ').map(parseFloat);
  if (!ref || !size || x === undefined || y === undefined) return null;
  const g = geomOf(ref.id, ref.outfit, ref.slot);
  const height = (box.height * Number(size)) / 100, width = (height * g.w) / g.h;
  return { left: box.left + ((box.width - width) * x) / 100, top: box.top + ((box.height - height) * y) / 100, width };
}

/** HOME 자리(from)에서 이야기 자리로: 지금 transform은 두고 translate · scale만 더함 */
function walk(to: HTMLImageElement, a: Rect, b: Rect): Keyframe {
  const box = to.getBoundingClientRect();
  const k = a.width / b.width;
  const [ox = 0, oy = 0] = getComputedStyle(to).transformOrigin.split(' ').map(parseFloat);
  const x = a.left - (box.left + ox + k * (b.left - box.left - ox));
  const y = a.top - (box.top + oy + k * (b.top - box.top - oy));
  return { translate: `${x}px ${y}px`, scale: `${k}` };
}

export function storyEnter(root: HTMLElement): () => void {
  const leave = () => { leftAt = performance.now(); };
  const home = document.querySelector('.wrap.app.tab-today .pane-today');
  if (!home || !shown(home) || reduced() || !root.animate || performance.now() - leftAt < CHAIN_MS || document.querySelector('.night-turn')) return leave;

  // 앞에 선 사람이 없는 HOME(주간표)이면 장소가 퍼지고 말하는 사람이 옆에서 들어옴
  const bust = [...home.querySelectorAll<HTMLImageElement>('.sun-home .sun-bust img')].find(shown);
  const fig = root.querySelector<HTMLImageElement>('.sl-fig.front img.sl-bust');
  const from = bust && fig && file(bust) && file(bust) === file(fig) ? painted(bust) : null;
  const to = from && fig ? painted(fig) : null;
  const same = !!(from && to);
  const r = bust?.getBoundingClientRect();
  const x = r ? r.left + r.width / 2 : innerWidth / 4, y = r ? r.top + r.height * 0.3 : innerHeight / 2;
  const anims: Animation[] = [];
  const play = (el: Element | null, frames: Keyframe[], delay: number, duration: number) => {
    if (el) anims.push(el.animate(frames, { delay, duration, easing: EASE, fill: 'backwards' }));
  };
  const appear = (q: string, delay: number, duration = 130) => root.querySelectorAll(q).forEach((el) => play(el, [{ opacity: 0, offset: 0 }], delay, duration));

  // 장소: 멤버 뒤에서 퍼짐. 그림이 없는 장면은 통째로 나타남
  const bg = root.querySelector('.sl-bgimg');
  if (bg) {
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40;
    play(bg, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }], 0, 360);
    root.classList.add('vn-enter');
  } else play(root, [{ opacity: 0, offset: 0 }], 0, 280);

  if (same) {
    bust!.style.visibility = 'hidden';
    play(fig, [walk(fig!, from, to), { translate: '0px 0px', scale: '1' }], 0, 360);
  } else {
    if (bg && bust) anims.push(bust.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' }));
    play(fig, [{ translate: '72px 0', opacity: 0 }, { translate: '0px 0px', opacity: 1 }], 120, 260);
  }
  appear('.sl-bar, .vn-banner', 300);
  appear('.sl-veil', 300, 140);
  appear('.sl-name', 420);
  appear('.sl-scroll, .sl-past, .vn-next, .sl-controls, .sl-leaf, .vn-chwrap', 500);

  let done = false;
  const end = () => {
    if (done) return;
    done = true;
    removeEventListener('click', tap, true);
    removeEventListener('keydown', key, true);
    root.classList.remove('vn-enter');
    bust?.style.removeProperty('visibility');
    anims.forEach((a) => a.cancel());
  };
  // 한 번 누르면 바로 다 보임. 그 누름으로 아직 안 보인 첫 줄이 넘어가지는 않게 함(다른 단추는 그대로 눌림)
  const tap = (e: Event) => {
    const button = (e.target as Element).closest?.('button');
    if (!button || button.classList.contains('vn-next')) e.stopPropagation();
    end();
  };
  const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); } end(); };
  addEventListener('click', tap, true);
  addEventListener('keydown', key, true);
  void Promise.allSettled(anims.filter((a) => a.effect?.getTiming().fill === 'backwards').map((a) => a.finished)).then(end);
  return () => { end(); leave(); };
}
