// 검수 결과 화면은 검수 화면이 닫힌 뒤에도 남아야 해서 밖에 잠깐 둠(App의 ReviewResultHost가 그림).
import type { ReviewOutcome } from './ReviewResult';

let current: ReviewOutcome | null = null;
const subs = new Set<() => void>();
export const reviewOutcome = () => current;
export function showOutcome(next: ReviewOutcome | null) {
  current = next;
  subs.forEach((fn) => fn());
}
export function watchOutcome(fn: () => void) {
  subs.add(fn);
  return () => { subs.delete(fn); };
}
