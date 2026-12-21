/** Local only: the launcher and game are two same-origin documents. No report data crosses this bridge. */
export const FEEDBACK_CHANNEL = {
  open: 'debut:feedback-open', ready: 'debut:feedback-ready',
  opened: 'debut:feedback-opened', closed: 'debut:feedback-closed',
};
export const FEEDBACK_TAP = 44;

/** 게임 좌표에서 버튼만 안전 영역 안으로 제한하고, 세로 기기에서는 화면 좌표로 회전한다. */
export function feedbackPosition(w: number, h: number, turned: boolean, safe: number[], point?: {x:number; y:number}) {
  const long = turned ? h : w, short = turned ? w : h;
  const edge = (i: number) => safe[(i + Number(turned)) % 4] ?? 0;
  const clamp = (value: number, start: number, end: number, span: number) => {
    const max = Math.max(0, span - FEEDBACK_TAP);
    const gap = Math.min(8, Math.max(0, (max - start - end) / 2));
    return Math.min(max, Math.max(start + gap, Math.min(value, max - end - gap)));
  };
  const x = clamp(point?.x ?? long, edge(3), edge(1), long);
  const y = clamp(point?.y ?? short * .32 - FEEDBACK_TAP / 2, edge(0), edge(2), short);
  return { x, y, left: turned ? w - y : x, top: turned ? x : y };
}

/** Region of the game frame still visible when the keyboard occludes the parent viewport. */
export function feedbackKeyboardBox(game: {width:number;height:number}, vv: {top:number;height:number}, scale: number, turned: boolean) {
  const span = turned ? game.width : game.height;
  const start = Math.max(0, Math.min(span - 1, vv.top));
  const shown = Math.max(1, Math.min(span - start, vv.height));
  const layoutSize = (v: number) => v / scale;
  return {
    width: layoutSize(turned ? shown : game.width),
    height: layoutSize(turned ? game.height : shown),
    left: layoutSize(turned ? start : 0),
    top: layoutSize(turned ? 0 : start),
  };
}

export function signalFeedbackHost(type: string) {
  try {
    if (window.parent !== window && new URLSearchParams(location.search).has('gameViewport'))
      window.parent.dispatchEvent(new Event(type));
  } catch { /* A different-origin embed does not host game tools. */ }
}
