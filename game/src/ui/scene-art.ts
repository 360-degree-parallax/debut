// 두 명 이상이 나오는 옛 얼굴 장면은 새 그림이 올 때까지 「장소 배경 + 새 멤버」 그림으로 보인다(DEC-306, 검은 화면 DEC-265를 대체). 원본 파일은 그대로 둔다.
// 장면(이야기 · 결과 화면)을 그릴 때만 sceneArt를 거친다. 사진첩 · 지나온 길도 이것을 쓴다(DEC-420). 저장 칸 · 기사 사진 고르기 같은 조작 화면은 원본을 쓴다.
// 짝은 data/scene-stand.json 의 stills, 그림은 tools/scene-stand.py 가 만든다. 같은 이름으로 새 그림을 넣고 scene-focus.ts 에 적으면 저절로 새 그림이 보인다.
import data from '../../data/scene-stand.json';
import { isScene } from './scene-focus';

export const STILLS: Readonly<Record<string, string>> = data.stills;
export const sceneArt = (path: string): string => {
  const name = Object.prototype.hasOwnProperty.call(STILLS, path) && !isScene(path) ? STILLS[path] : undefined;
  return name ? `art/stand/${name}.webp` : path;
};
/** 화면을 반으로 나눈 자리(월말 평가 비교): 넷이 모두 들어오는 네모 그림이 있으면 그것 */
export const halfArt = (path: string): string => sceneArt(path).replace(/^art\/stand\/four-(practice|night|stage)\.webp$/, 'art/stand/sq-$1.webp');
