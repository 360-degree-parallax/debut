import type { PickError } from '../../core/annual';

export function pickNote(error: PickError | null, max: number, full: boolean) {
  if (error === '인원') return `최대 ${max}명까지 고를 수 있어요.`;
  if (error === '없는 멤버') return '참여할 멤버를 다시 골라 주세요.';
  if (error) return '지금은 답할 수 없는 제안이에요.';
  return full ? `최대 ${max}명 · 더 고르면 처음 고른 멤버가 빠져요.` : `최대 ${max}명까지 고를 수 있어요.`;
}
