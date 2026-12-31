// 팀 밖 사람의 상반신을 고르는 한 곳. 그림은 한 사람에 한 장이라 어떤 표정이든 이 그림을 씀.
// 얼굴 자리는 data/outside.json face, 자르는 모양은 멤버와 같은 cuts(data/member-art.json).
import { OUTSIDE } from '../core/outside';
import { portraitUrl } from './Face';
import { BLANK, cutBox, type CutName, type MemberStyle } from './member-art';

const DIR = 'roster/pixel/guest/';
export const guestHalf = (id: string): string | undefined => (OUTSIDE[id] ? `${DIR}${id}.webp` : undefined);
/** <img>용(투명 그림 + 배경). 팀 밖 사람의 그림이 아니면 null */
export function guestImg(src: string, cut: CutName = 'talk', aspect = 1, style: MemberStyle = {}): { src: string; style: MemberStyle } | null {
  const who = src.startsWith(DIR) ? OUTSIDE[src.slice(DIR.length, -5)] : undefined;
  if (!who) return null;
  const [cx, top, chin] = who.face as [number, number, number], b = cutBox({ w: 1040, h: 1544, top, chin, cx }, cut, aspect);
  return { src: BLANK, style: {
    backgroundImage: `url("${portraitUrl(src)}")`, backgroundSize: `auto ${b.size}%`,
    backgroundPosition: `${b.x}% ${b.y}%`, backgroundRepeat: 'no-repeat', imageRendering: 'auto', ...style,
  } };
}
