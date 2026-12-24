// 발표 직전의 긴장(화면 전용): 배경음이 가라앉고 → 심장 소리가 점점 빨라지고 → 결과가 나오기 직전 조용해진다 → 결과음.
// 화면이 결과로 넘어가거나 닫히면 바로 풀린다. 진행 시간 · 판정은 건드리지 않는다.
import { useEffect } from 'preact/hooks';
import { duckBgm } from './bgm';
import { haptic } from './haptic';
import { play } from './sfx';

/** 심장 소리가 나는 때(ms). 간격이 점점 짧아진다. */
export function heartTimes(ms: number, first = 250, gap = 1000, quick = 0.84, least = 520): number[] {
  const out: number[] = [];
  for (let t = first, g = gap; t < ms; t += g, g = Math.max(least, g * quick)) out.push(Math.round(t));
  return out;
}
export const TENSION = { build: 2800, duckDb: -11, hushDb: -34 } as const;

/** phase: build = 가라앉으며 두근 · hush = 결과 직전의 정적 · null = 없음. */
export function useTension(phase: 'build' | 'hush' | null, ms: number = TENSION.build): void {
  useEffect(() => {
    if (!phase) return;
    duckBgm(phase === 'build' ? TENSION.duckDb : TENSION.hushDb, phase === 'build' ? 900 : 260, 'tension');
    if (phase === 'build') haptic('heartbeat');
    const timers = phase === 'build' ? heartTimes(ms).map((t) => setTimeout(() => play('heartbeat'), t)) : [];
    return () => {
      timers.forEach(clearTimeout);
      duckBgm(null, 500, 'tension');
    };
  }, [phase]);
}
