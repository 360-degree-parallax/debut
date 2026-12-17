// 같은 게임 문서를 유지해야 회전 도중 대사·입력·저장 타이머가 다시 시작되지 않는다.
// 터치 기기의 내부 뷰포트는 항상 가로이므로 CSS 미디어 쿼리, innerWidth, 터치 좌표가 일치한다.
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
    const w = root.clientWidth, h = root.clientHeight;
    if (!w || !h) return;
    const turn = touch && h > w;
    const long = turn ? h : w, short = turn ? w : h;
    // 모든 탭이 한 배율을 쓴다. 짧은 폰에서는 최소 터치 크기를,
    // 넓은 화면에서는 가로형 메뉴가 유지되는 높이(540px)를 지킨다.
    const base = Math.min(long / 1024, short / 480);
    const scale = touch && short <= 540
      ? Math.min(1, long / 720, short / 360, Math.max(.85, base))
      : Math.max(short / 540, base);
    frame.style.width = long / scale + 'px';
    frame.style.height = short / scale + 'px';
    frame.style.left = (turn ? w : 0) + 'px';
    frame.style.top = '0px';
    frame.style.transform = (turn ? 'rotate(90deg) ' : '') + 'scale(' + scale + ')';

    // 안전 영역은 바깥 화면에서 한 번만 측정하고 회전한 게임 좌표계에 맞춘다.
    const doc = frame.contentDocument?.documentElement;
    if (doc) {
      const edges = ['top','right','bottom','left'];
      const inset = [css.paddingTop,css.paddingRight,css.paddingBottom,css.paddingLeft];
      edges.forEach((edge,i)=>doc.style.setProperty('--game-'+edge,
        Math.ceil(parseFloat(inset[(i+Number(turn))%4]!)/scale)+'px'));
      doc.dataset.fitted = 'true';
    }
    // 키보드가 입력란을 덮으면 화면 크기를 바꾸지 않고 입력란까지 이동한다.
    const view = window.visualViewport;
    const active = frame.contentDocument?.activeElement;
    if (view && view.scale === 1 && active?.matches('input, textarea, [contenteditable=true]')) {
      const rect = active.getBoundingClientRect();
      const bottom = (turn ? rect.right : rect.bottom) * scale;
      const shift = Math.max(0, bottom + 12 - view.height - view.offsetTop);
      if (shift) frame.style.top = -shift + 'px';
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
