/** Local only: the launcher and game are two same-origin documents. No report data crosses this bridge. */
export const FEEDBACK_CHANNEL = {
  open: 'debut:feedback-open', ready: 'debut:feedback-ready',
  opened: 'debut:feedback-opened', closed: 'debut:feedback-closed',
};
export const FEEDBACK_RAIL_TAP = 44;

/** Browser-layout CSS px. Rotation maps the dedicated right rail to the physical bottom edge. */
export function feedbackRailGeometry(w: number, h: number, turned: boolean, rightInset: number) {
  const long = turned ? h : w;
  const railWidth = Math.min(long - 1, FEEDBACK_RAIL_TAP + Math.max(0, rightInset));
  const playWidth = long - railWidth;
  return { railWidth, playWidth, left: turned ? w : playWidth, top: turned ? playWidth : 0 };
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
