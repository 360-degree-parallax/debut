/** DEC-269 화면 이동 ① 탭: 다음 화면은 왼쪽 칸부터 올라오고, 메뉴의 고른 줄은 미끄러진다.
 *  보이기만 한다 — 상태는 누른 자리에서 바로 바뀌고, 다시 누르면 끊긴다. 화면을 통째로 찍어 두는 방법
 *  (View Transitions)은 옮기는 동안 화면 속 누름이 닿지 않고 느린 기기에서 더 멈춰서 쓰지 않는다. */

let anims: Animation[] = [];

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const shown = (el: Element) => el.getClientRects().length > 0;

/** 지금 보이는 칸을 읽는 덩어리로: 화면 너비의 절반 가까이 되는 껍데기는 안쪽 칸으로 풀어 감(덩어리 12개까지) */
function blocks(main: Element, wide: number): HTMLElement[] {
  const pane = [...main.querySelectorAll<HTMLElement>('[class*="pane-"]')].find(shown);
  if (!pane) return [];
  let list: HTMLElement[] = [pane];
  for (let step = 0; step < 8; step++) {
    const i = list.findIndex((el) => {
      if (el.offsetWidth < wide * 0.45) return false;
      const n = ([...el.children] as HTMLElement[]).filter(shown).length;
      return n > 0 && list.length - 1 + n <= 12;
    });
    if (i < 0) break;
    list.splice(i, 1, ...([...list[i]!.children] as HTMLElement[]).filter(shown));
  }
  return list;
}

function rise(main: Element): Animation[] {
  const wide = innerWidth || 1;
  // 먼저 다 재고 나서 움직임(재기와 쓰기를 섞지 않음)
  const at = blocks(main, wide).map((el) => ({
    el,
    fixed: getComputedStyle(el).position === 'fixed',
    col: Math.max(0, Math.min(4, Math.floor((el.getBoundingClientRect().left / wide) * 5))),
  }));
  return at.flatMap(({ el, fixed, col }) => {
    const time = { duration: 180, delay: 20 + col * 40, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' as const };
    const list = [el.animate([{ opacity: 0, offset: 0 }], time)];
    // 붙박이 칸은 자리를 옮기지 않음. 옮김은 그 칸이 이미 쓰는 translate에 더함
    if (!fixed) list.push(el.animate([{ translate: '0 28px' }, { translate: '0 0' }], { ...time, composite: 'add' }));
    return list;
  });
}

function slide(from: DOMRect | undefined, nav: Element): Animation[] {
  const to = nav.querySelector<HTMLElement>('button.on');
  if (!from || !to) return [];
  const r = to.getBoundingClientRect();
  const dx = Math.round(from.left + from.width / 2 - (r.left + r.width / 2));
  if (!dx) return [];
  return [to.animate(
    [{ translate: `calc(-50% + ${dx}px) 0` }, { translate: '-50% 0' }],
    { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::after' },
  )];
}

const stop = () => {
  removeEventListener('click', stop, true);
  removeEventListener('keydown', stop, true);
  anims.forEach((a) => a.cancel());
  anims = [];
};

export function moveTab(apply: () => void): void {
  stop();
  const wrap = document.querySelector('.wrap.app');
  const nav = wrap?.querySelector(':scope > nav.mtabs');
  if (!wrap || !nav || !('animate' in wrap) || reduced()) { apply(); return; }
  const before = nav.querySelector('button.on');
  const from = before?.getBoundingClientRect();
  apply();
  // 다음 칠하기 직전(화면은 그 전에 그려짐). 여기서 재야 배치 계산이 한 번으로 끝남
  requestAnimationFrame(() => {
    if (nav.querySelector('button.on') === before) return; // 같은 탭을 다시 누름
    const main = wrap.querySelector('main.tabbed');
    anims = [...(main ? rise(main) : []), ...slide(from, nav)];
    // 누름은 보이는 자리에 그대로 닿은 뒤에 끊음(pointerdown에서 끊으면 누르던 것이 자리를 옮겨 놓침)
    addEventListener('click', stop, true);
    addEventListener('keydown', stop, true);
  });
}
