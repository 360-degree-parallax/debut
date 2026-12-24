// 생일 「열두 시 정각」의 소리(DEC-252): 카운트다운은 밤 곡이 작아지며 초침, 축하 톡을 보내면 그 멤버의 생일곡.
// 같은 생일곡을 자정은 피아노만(thin) · 낮은 기본 · 저녁은 현악을 더해(warm). 시간 재기와 판정은 건드리지 않는다.
import { useEffect, useLayoutEffect } from 'preact/hooks';
import cfg from '../../data/bgm.json';
import { duckBgm, enterIntroMusic, tintBgm, type Situation } from './bgm';
import type { Tint } from './scene-tint';
import { play } from './sfx';

export type BirthdayStep = 'count' | 'midnight' | 'noon' | 'evening';
export const COUNT_DUCK_DB = -9;
/** 초침이 나는 때(ms): 00:00 앞 마지막 5초, 1초마다. */
export const secondHands = (countMs: number, n = 5): number[] => Array.from({ length: n }, (_, i) => countMs - (n - i) * 1000).filter((t) => t >= 0);

export function birthdayMusic(step: BirthdayStep, id: string): { cue: Situation; tint: Tint } {
  const own = `birthday-${id}`;
  if (step === 'count') return { cue: 'night', tint: null };
  return { cue: (own in cfg.map ? own : 'title') as Situation, tint: step === 'midnight' ? 'thin' : step === 'evening' ? 'warm' : null };
}

/** step이 null이면(장면이 닫혀 있음) 아무것도 하지 않음. */
export function useBirthdayMusic(step: BirthdayStep | null, id: string): void {
  const m = step && birthdayMusic(step, id);
  useLayoutEffect(() => {
    if (!m) return;
    tintBgm(m.tint); // 곡보다 먼저: 처음부터 그 편곡으로 시작
    const leave = enterIntroMusic(m.cue);
    return () => { leave(); tintBgm(null); };
  }, [m?.cue, m?.tint]);
}

/** 카운트다운이 떠 있는 동안: 배경음을 낮추고 초침, 00:00에 멤버들 톡이 오는 소리 한 번. off = 움직임 줄이기(카운트 없음). */
export function useCountdownSound(countMs: number, off: boolean): void {
  useEffect(() => {
    if (off) return;
    duckBgm(COUNT_DUCK_DB, 900, 'tension');
    const ids = [...secondHands(countMs).map((t) => setTimeout(() => play('tick'), t)), setTimeout(() => play('receive'), countMs + 200)];
    return () => { ids.forEach(clearTimeout); duckBgm(null, 500, 'tension'); };
  }, []);
}
