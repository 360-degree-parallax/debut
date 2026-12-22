/** Local only: the launcher and game are two same-origin documents. No report data crosses this bridge. */
export const FEEDBACK_CHANNEL = {
  open: 'debut:feedback-open', ready: 'debut:feedback-ready',
  opened: 'debut:feedback-opened', closed: 'debut:feedback-closed',
  cover: 'debut:feedback-cover', uncover: 'debut:feedback-uncover',
};
export const FEEDBACK_TAP = 44;
/** 게임 화면 위에 뜨는 「제보」 손잡이(바깥 화면 px). 아래 탭이 없는 화면(첫 화면 · 장면 · 평가)에서만 위 가운데 가장자리에 뜨고,
 *  탭이 있는 화면은 탭 줄 끝 칸(ui/ReportTab.tsx)이 대신한다. */
export const FEEDBACK_TAB = { w: 52, h: 18 };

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

/** 처음 자리는 위 가운데 가장자리: 왼쪽에는 메일 목록 · 인물 얼굴, 오른쪽에는 단추, 아래에는 탭과 수치가 있다(2026-12-22).
 *  화면 안 좌표(가로)로 받고, 세로로 든 폰은 90도 돌려 놓는다. */
export function feedbackPosition(w: number, h: number, turned: boolean, safe: number[], point?: {x:number; y:number}) {
  const long = turned ? h : w, short = turned ? w : h;
  const edge = (i: number) => safe[(i + Number(turned)) % 4] ?? 0;
  const clamp = (value: number, start: number, end: number, span: number, size: number) =>
    Math.min(Math.max(0, span - size), Math.max(start, Math.min(value, span - size - end)));
  const x = clamp(point?.x ?? (long - FEEDBACK_TAB.w) / 2, edge(3), edge(1), long, FEEDBACK_TAB.w);
  const y = clamp(point?.y ?? 0, edge(0), edge(2), short, FEEDBACK_TAB.h);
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
