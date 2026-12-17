// 숨었다 돌아온 뒤 소리 되살리기(iOS Safari · 홈 화면 앱). 배경음 · 효과음 · 징글이 같이 씀.
// 왜 필요한가(2026-12-17): iPhone에서 다른 앱 · 탭을 보고 돌아오면 AudioContext가
//   ① 'interrupted'(iOS 전용 상태)에 머물거나 ② 'running'이라면서 시계(currentTime)가 멈춰 있다(WebKit 버그 263627 · 276016).
//   이때 resume()은 끝나지 않거나 효과가 없고, 손길(탭)에서 resume()을 다시 불러도 그 세션 내내 소리가 돌아오지 않는다.
//   예전 코드는 돌아올 때와 탭마다 resume()만 불렀기 때문에, 한 번 이렇게 되면 새로고침 전까지 조용했다.
// 고친 방법: 돌아오면 멈췄다 다시 켜 보고(suspend → resume), 잠시 뒤 시계가 실제로 흐르는지 잰다.
//   안 흐르면 '고장'으로 표시하고, 다음 탭 안에서(동기로) 컨텍스트를 새로 만든다. 탭 안에서 만든 새 컨텍스트는 iOS에서도 바로 소리가 난다.
// 판정(createWaker)은 브라우저 없이 시험할 수 있게 받은 객체로만 일한다.

/** AudioContext 중 여기서 쓰는 부분. */
export interface CtxLike {
  readonly state: string;
  readonly currentTime: number;
  resume(): Promise<void>;
  suspend(): Promise<void>;
}

/** 시계가 ms 동안 흘렀다고 볼 만한가: running이고, 잰 시간의 절반 이상 나아감. */
export const ticking = (state: string, t0: number, t1: number, ms: number): boolean => state === 'running' && t1 - t0 >= ms / 2000;

export interface Waker {
  /** 화면이 다시 보일 때(손길 없이): 깨워 보고, 시계가 흐르는지 잰다. */
  wake(ctx: CtxLike | null): void;
  /** 손길 처리 안에서: 컨텍스트를 새로 만들어야 하면 true. 아니면 멈춰 있을 때만 resume하고 다시 잰다. */
  touch(ctx: CtxLike | null): boolean;
  /** 새로 만든 뒤 · 일부러 멈출 때: 고장 표시와 재던 것을 지움. */
  reset(): void;
  readonly broken: boolean;
}

type Later = (f: () => void, ms: number) => unknown;

/** probeMs 기다린 뒤 시계를 읽고, 다시 probeMs 뒤에 얼마나 흘렀는지 본다(깨우는 데 걸리는 시간은 재지 않음). */
export function createWaker(probeMs = 500, later: Later = (f, ms) => setTimeout(f, ms)): Waker {
  let broken = false;
  let seq = 0;
  const measure = (ctx: CtxLike): void => {
    const id = ++seq;
    later(() => {
      if (id !== seq) return;
      const t0 = ctx.currentTime;
      later(() => {
        if (id !== seq) return;
        broken = !ticking(ctx.state, t0, ctx.currentTime, probeMs);
      }, probeMs);
    }, probeMs);
  };
  const quiet = (p: Promise<void> | undefined) => { try { void p?.catch(() => {}); } catch { /* 무시 */ } };
  return {
    get broken() { return broken; },
    wake(ctx) {
      if (!ctx || ctx.state === 'closed') return;
      try {
        // running이라고 해도 시계가 멈춰 있을 수 있어(263627) 한 번 멈췄다 켠다. 멈춰 있으면 그냥 켠다.
        if (ctx.state === 'running') quiet(ctx.suspend().then(() => ctx.resume()));
        else quiet(ctx.resume());
      } catch { /* 무시 */ }
      measure(ctx);
    },
    touch(ctx) {
      if (!ctx) return false;
      if (broken || ctx.state === 'interrupted' || ctx.state === 'closed') return true;
      if (ctx.state !== 'running') {
        try { quiet(ctx.resume()); } catch { /* 무시 */ }
        measure(ctx); // 탭 안의 resume도 안 먹으면 다음 탭에 새로 만든다
      }
      return false;
    },
    reset() { broken = false; seq++; },
  };
}

/** 소리 모듈 하나가 guardAudio에 알려 주는 것. */
export interface Guarded {
  /** 지금 컨텍스트(아직 없으면 null). */
  ctx(): CtxLike | null;
  /** 지금 소리가 나야 하는가(꺼 두었거나 아직 첫 손길 전이면 false → 깨우지도 새로 만들지도 않음). */
  wanted(): boolean;
  /** 손길 안에서 동기로: 옛 컨텍스트를 놓고(close) 다음 소리가 새 컨텍스트에서 나게 한다. */
  rebuild(): void;
  /** 화면이 가려짐: 소리를 멈춘다. */
  hide(): void;
  /** 화면이 다시 보임(깨우기 전에): 멈춘 것을 다시 튼다. */
  show?(): void;
  /** 손길마다, 고장 확인 뒤에 할 일. */
  gesture?(): void;
}

interface Env { win: EventTarget; doc: EventTarget & { readonly hidden: boolean } }
const browser = (): Env | null => (typeof window !== 'undefined' && typeof document !== 'undefined' ? { win: window, doc: document } : null);

/** 가려짐 · 돌아옴(visibilitychange · pagehide · bfcache에서 돌아온 pageshow) · 손길(pointerdown · touchend · keydown)을 g에 잇는다. */
export function guardAudio(g: Guarded, waker: Waker = createWaker(), env: Env | null = browser()): Waker {
  if (!env) return waker;
  const { win, doc } = env;
  let away = false;
  const hide = () => {
    if (away) return;
    away = true;
    waker.reset();
    try { g.hide(); } catch { /* 무시 */ }
  };
  const back = (persisted = false) => {
    if (doc.hidden) { hide(); return; }
    if (persisted) away = true;
    if (!away) return;
    away = false;
    try { g.show?.(); } catch { /* 무시 */ }
    try { if (g.wanted()) waker.wake(g.ctx()); } catch { /* 무시 */ }
  };
  doc.addEventListener('visibilitychange', () => back());
  win.addEventListener('pagehide', hide);
  win.addEventListener('pageshow', (e) => back(!!(e as Event & { persisted?: boolean }).persisted));
  const gesture = () => {
    try {
      if (g.wanted() && waker.touch(g.ctx())) { g.rebuild(); waker.reset(); }
    } catch { /* 무시 */ }
    try { g.gesture?.(); } catch { /* 무시 */ }
  };
  for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) win.addEventListener(ev, gesture, { capture: true, passive: true });
  return waker;
}
