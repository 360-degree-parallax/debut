// 같은 게임 문서를 유지해야 회전 도중 대사·입력·저장 타이머가 다시 시작되지 않는다.
// 내부 뷰포트는 항상 가로이므로 CSS 미디어 쿼리, innerWidth, 터치 좌표가 일치한다.
export function mountLandscape(root: HTMLElement): boolean {
  if (window !== window.top) return false;
  const touch = matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
  // 기존 화면별 회귀 검사는 실제 문서 폭을 직접 지정한다.
  const params = new URLSearchParams(location.search);
  if (!touch && import.meta.env.MODE !== 'release' && params.has('dev') && params.has('layoutProbe')) return false;

  const frame = document.createElement('iframe');
  frame.title = 'DEBUT';
  const url = new URL(location.href);
  url.searchParams.set('gameViewport', 'wide');
  frame.src = url.href;
  frame.style.cssText = 'display:block;border:0;position:absolute;transform-origin:0 0';
  root.style.cssText = 'position:fixed;inset:0;overflow:hidden;background:#0a0a0a;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  root.append(frame);

  const fit = () => {
    const css = getComputedStyle(root);
    const x = parseFloat(css.paddingLeft), y = parseFloat(css.paddingTop);
    const w = root.clientWidth - x - parseFloat(css.paddingRight);
    const h = root.clientHeight - y - parseFloat(css.paddingBottom);
    if (w <= 0 || h <= 0) return;
    // PC는 기준 가로폰과 같은 CSS·좌표계를 유지하고 바깥 문서만 확대한다.
    // 세로로 좁힌 PC 창에서도 키보드와 마우스 방향은 유지한다.
    if (!touch) {
      const width = 844, height = 390;
      const scale = Math.min(w / width, h / height);
      frame.style.width = width + 'px';
      frame.style.height = height + 'px';
      frame.style.left = x + (w - width * scale) / 2 + 'px';
      frame.style.top = y + (h - height * scale) / 2 + 'px';
      frame.style.transform = 'scale(' + scale + ')';
      return;
    }
    const turn = h > w;
    const long = Math.max(w, h), short = Math.min(w, h);
    const scale = Math.min(1, long / 640, short / 320);
    const width = Math.round(long / scale);
    const height = Math.min(Math.round(short / scale), Math.floor(width * .75));
    const offset = (short - height * scale) / 2;
    frame.style.width = width + 'px';
    frame.style.height = height + 'px';
    frame.style.left = (turn ? x + w - offset : x) + 'px';
    frame.style.top = (turn ? y : y + offset) + 'px';
    frame.style.transform = (turn ? 'rotate(90deg) ' : '') + 'scale(' + scale + ')';

    // 키보드가 입력란을 덮으면 화면 크기를 바꾸지 않고 입력란까지 이동한다.
    const view = window.visualViewport;
    const active = frame.contentDocument?.activeElement;
    if (view && view.scale === 1 && active?.matches('input, textarea, [contenteditable=true]')) {
      const rect = active.getBoundingClientRect();
      const bottom = (turn ? y : y + offset) + (turn ? rect.right : rect.bottom) * scale;
      const shift = Math.max(0, bottom + 12 - view.height - view.offsetTop);
      if (shift) frame.style.top = (turn ? y : y + offset) - shift + 'px';
    }
  };
  fit();
  new ResizeObserver(fit).observe(root);
  // 홈 화면 웹 앱 복귀 시 바뀐 안전 영역을 같은 게임 문서에 반영한다.
  window.addEventListener('pageshow', fit);
  window.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('resize', fit);
  frame.addEventListener('load', () => {
    frame.contentDocument?.addEventListener('focusin', fit);
    frame.contentDocument?.addEventListener('focusout', () => requestAnimationFrame(fit));
    fit();
  });
  return true;
}
