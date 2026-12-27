// 실제로 끝낸 개인·합동·보충 연습만 센다. 주간 예상도 복제된 상태의 처리 기록을 쓴다.
import type { Rules } from './config';
import type { GameState } from './model';

export function isTraining(task: string, approach: string): boolean {
  return approach !== 'charm' && ['train_solo', 'train_joint', 'train_team4', 'train_drill'].includes(task);
}

/** 완료 ID는 tasks.resolveTask에서 만든다. 여러 명이나 두 칸을 편성해도 같은 날은 한 번이다. */
export function trainingDays(s: GameState, R: Rules): number {
  const last = Math.min(s.day, R.opening.checkpoints[2]!.day);
  const days = new Set<number>();
  for (const id of s.processed) {
    const m = /^d(\d+):(train_\w+)\.([^:]+):/.exec(id);
    if (m && Number(m[1]) <= last && isTraining(m[2]!, m[3]!)) days.add(Number(m[1]));
  }
  return days.size;
}
