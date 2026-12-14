// 연출(fx) 순수 부분: 어떤 연출이 몇 ms 도는지, 움직임 줄이기 · 자동화 브라우저 처리, 색종이 알갱이.
// 화면 전용 — 게임 상태 · 규칙과 무관. 연출 세기는 화면에 보이는 값으로만 정한다(숨김 값 금지).
import colorsJson from '../../data/member-colors.json';
import { memberColor, type MemberColors } from './vn-logic';

export type Transition = 'morning' | 'night' | 'week' | 'incident' | 'memory';
export type CardKind = 'debut' | 'win' | 'exit';
export interface FloatItem { text: string; up: boolean }
export type FxEvent =
  | { kind: 'float'; items: FloatItem[] }
  | { kind: 'stamp' }
  | { kind: 'transition'; t: Transition; day?: number }
  | { kind: 'card'; card: CardKind; ids: string[]; title: string; day: number };

export interface FxPlan {
  /** 화면에 남는 시간(ms). 어떤 연출도 MAX_MS를 넘지 않음 */
  ms: number;
  /** false면 움직임 없이 끝 모습만(움직임 줄이기) */
  animate: boolean;
  confetti: boolean;
  /** 화면 전체를 가리고 눌러야 끝나는 연출(S 카드만, MAX_MS 뒤엔 저절로 풀림) */
  blocking: boolean;
}
export const MAX_MS = 2500;
export const CONFETTI_MS = 1200;

const MS: Record<string, number> = { float: 700, stamp: 800, morning: 600, night: 600, week: 500, incident: 500, memory: 500, debut: 2500, win: 2500, exit: 2000 };

/** 연출 → 계획. 움직임 줄이기: 장면 전환은 건너뜀(끝 모습 = 아무것도 안 덮음), 나머지는 움직임 없이 잠깐 보이고, 색종이 없음. */
export function fxPlan(ev: FxEvent, reduced: boolean): FxPlan | null {
  const key = ev.kind === 'transition' ? ev.t : ev.kind === 'card' ? ev.card : ev.kind;
  const ms = Math.min(MS[key] ?? 500, MAX_MS);
  if (ev.kind === 'transition') return reduced ? null : { ms, animate: true, confetti: false, blocking: false };
  if (ev.kind === 'card') return { ms: reduced ? Math.min(ms, 2000) : ms, animate: !reduced, confetti: !reduced && ev.card !== 'exit', blocking: true };
  return { ms: reduced ? 600 : ms, animate: !reduced, confetti: false, blocking: false };
}

/** 움직임 줄이기 설정이거나 데이터 절약(navigator.connection.saveData)이면 가벼운 길(끝 모습만 · 색종이 없음). */
export const prefersReduced = (): boolean => {
  try {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return true;
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch { return false; }
};

/** 연출을 보일 수 있는 환경인가. 자동화 브라우저(webdriver, 화면 검사기)와 화면 없는 곳에서는 아무것도 그리지 않음(sfx와 같음). */
export function fxEnabled(nav: { webdriver?: boolean } | null = typeof navigator === 'undefined' ? null : navigator, hasDoc = typeof document !== 'undefined'): boolean {
  return hasDoc && !!nav && !nav.webdriver;
}

/** 카드 색종이 색 = 멤버 컬러(최대 4색). 멤버가 없으면 중립 색 하나. */
export function cardColors(ids: readonly string[], cfg: MemberColors = colorsJson as unknown as MemberColors): string[] {
  const out: string[] = [];
  for (const id of ids) { const c = memberColor(id, cfg)?.bg; if (c && !out.includes(c)) out.push(c); if (out.length >= 4) break; }
  return out.length ? out : [cfg.neutral];
}

export interface Piece { x: number; y: number; vx: number; vy: number; rot: number; vr: number; w: number; h: number; color: string }
/** 색종이 알갱이(0~1 좌표). rnd는 0~1 난수(시험에서 고정 가능). */
export function confettiPieces(colors: readonly string[], n: number, rnd: () => number = Math.random): Piece[] {
  const cs = colors.length ? colors : ['#ffffff'];
  const out: Piece[] = [];
  for (let i = 0; i < n; i++) {
    out.push({ x: 0.5 + (rnd() - 0.5) * 0.2, y: 0.55, vx: (rnd() - 0.5) * 1.4, vy: -0.7 - rnd() * 0.9, rot: rnd() * 6.28, vr: (rnd() - 0.5) * 12, w: 0.012 + rnd() * 0.012, h: 0.02 + rnd() * 0.02, color: cs[i % cs.length]! });
  }
  return out;
}
/** 알갱이 한 걸음(dt 초): 중력 · 공기 저항. */
export function stepPiece(p: Piece, dt: number): void {
  p.vy += 2.2 * dt; p.vx *= 1 - 0.8 * dt;
  p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
}
