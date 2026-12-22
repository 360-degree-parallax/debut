/** Local only: the launcher and game are two same-origin documents. No report data crosses this bridge. */
export const FEEDBACK_CHANNEL = {
  open: 'debut:feedback-open', ready: 'debut:feedback-ready',
  opened: 'debut:feedback-opened', closed: 'debut:feedback-closed',
  cover: 'debut:feedback-cover', uncover: 'debut:feedback-uncover',
};
export const FEEDBACK_TAP = 44;

/** 끌어서 옮긴 자리(화면 크기에 대한 비율). 이 기기에만 남긴다. */
export const FEEDBACK_SPOT = 'debut-report-spot';

/** 저장해 둔 비율을 읽는다. 값이 깨졌으면 처음 자리로 둔다. */
export function readFeedbackSpot(raw: string | null): { x: number; y: number } | undefined {
  try {
    const v = JSON.parse(raw ?? 'null');
    const ok = (n: unknown) => typeof n === 'number' && n >= 0 && n <= 1;
    return v && ok(v.x) && ok(v.y) ? { x: v.x, y: v.y } : undefined;
  } catch { return undefined; }
}

/** 처음 자리는 왼쪽 가운데: 켜고 끄는 단추와 가격은 오른쪽, 그림은 왼쪽에 많다.
 *  게임 좌표에서 버튼만 안전 영역 안으로 제한하고, 세로 기기에서는 화면 좌표로 회전한다. */
export function feedbackPosition(w: number, h: number, turned: boolean, safe: number[], point?: {x:number; y:number}) {
  const long = turned ? h : w, short = turned ? w : h;
  const edge = (i: number) => safe[(i + Number(turned)) % 4] ?? 0;
  const clamp = (value: number, start: number, end: number, span: number) => {
    const max = Math.max(0, span - FEEDBACK_TAP);
    const gap = Math.min(8, Math.max(0, (max - start - end) / 2));
    return Math.min(max, Math.max(start + gap, Math.min(value, max - end - gap)));
  };
  const x = clamp(point?.x ?? 0, edge(3), edge(1), long);
  const y = clamp(point?.y ?? short * .5 - FEEDBACK_TAP / 2, edge(0), edge(2), short);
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
