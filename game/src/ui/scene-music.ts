// 전체 화면 장면의 배경음(DEC-232 자리표). 어느 장면에 어느 상황 곡인지는 data/bgm.json의 scenes 한 곳에만 적는다.
// 장면이 떠 있는 동안만 그 곡이고, 닫히면 원래 화면 곡으로 돌아간다(bgm.ts enterIntroMusic).
import { useLayoutEffect } from 'preact/hooks';
import bgmJson from '../../data/bgm.json';
import { enterIntroMusic, type Situation } from './bgm';

export type SceneKey = keyof typeof bgmJson.scenes;
export const sceneCue = (key: SceneKey): Situation => bgmJson.scenes[key] as Situation;

/** 장면 이름 → 그 장면이 떠 있는 동안의 곡. cue를 주면 표 대신 그 상황(멤버 테마), key가 null이면 그대로 둠. */
export function useSceneMusic(key: SceneKey | null, cue?: Situation): void {
  const sit = cue ?? (key ? sceneCue(key) : undefined);
  useLayoutEffect(() => (sit ? enterIntroMusic(sit) : undefined), [sit]);
}
/** 화면 하나를 통째로 감쌀 때 옆에 두는 빈 요소. */
export function SceneMusic({ at }: { at: SceneKey }): null {
  useSceneMusic(at);
  return null;
}
