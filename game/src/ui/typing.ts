// 대화 타이핑 효과(LINK 내 말풍선 글자 하나씩). 화면 취향이라 게임 저장이 아니라 localStorage `debut-typing`에 둔다(테마와 같음). 기본 켬.
export const TYPING_KEY = 'debut-typing';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const store = (): Store | null => { try { return localStorage; } catch { return null; } };

/** 저장된 고르기. 'off'만 끔, 나머지는 켬 */
export function readTyping(st: Store | null | undefined = store()): boolean {
  try { return st?.getItem(TYPING_KEY) !== 'off'; } catch { return true; }
}
export function saveTyping(on: boolean, st: Store | null | undefined = store()): void {
  try { if (on) st?.removeItem(TYPING_KEY); else st?.setItem(TYPING_KEY, 'off'); } catch { /* 이번 창에서만 */ }
}
/** 실제로 타이핑을 보일지: 설정 켬 + 움직임 줄이기 아님 + 자동 화면 검사(webdriver) 아님.
 *  navigator.webdriver가 참이면(화면 검사 · e2e) 바로 보여 준다 — 검사는 동작 직후 스크린샷을 찍기 때문. */
export function typingOn(): boolean {
  if (!readTyping()) return false;
  if (typeof navigator !== 'undefined' && navigator.webdriver) return false;
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return true;
}
const seg = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;
/** 글자(자소 묶음) 단위로 쪼갬 */
export const graphemes = (t: string): string[] => (seg ? Array.from(seg.segment(t), (x) => x.segment) : Array.from(t));
/** 글자당 ms: 28ms, 한 말풍선은 1.2초 안에 끝남 */
export const perChar = (n: number): number => Math.min(28, 1200 / Math.max(1, n));
