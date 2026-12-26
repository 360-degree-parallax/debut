// 대표 상반신을 고르는 한 곳(DEC-304, 그림은 DEC-401). 표정은 아직 기본 하나뿐이라 어떤 표정이든 이 그림을 씀.
// 자르는 모양은 멤버와 같은 cuts(data/member-art.json).
import { portraitUrl } from './Face';
import { BLANK, cutBox, type CutName, type Geom, type MemberStyle } from './member-art';

export const CEO_HALF = 'roster/pixel/npc/ceo-half.webp';
const GEOM: Geom = { w: 1024, h: 1536, top: 45, chin: 479, cx: 507 };

/** background로 그리는 칸. aspect = 칸의 가로÷세로 */
export function ceoBg(cut: CutName = 'talk', aspect = 1): MemberStyle {
  const b = cutBox(GEOM, cut, aspect);
  return {
    backgroundImage: `url("${portraitUrl(CEO_HALF)}")`, backgroundSize: `auto ${b.size}%`,
    backgroundPosition: `${b.x}% ${b.y}%`, backgroundRepeat: 'no-repeat', imageRendering: 'auto',
  };
}
/** <img>용(투명 그림 + 배경) */
export const ceoImg = (cut: CutName = 'talk', aspect = 1, style: MemberStyle = {}): { src: string; style: MemberStyle } =>
  ({ src: BLANK, style: { ...ceoBg(cut, aspect), ...style } });
