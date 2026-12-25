// 장소 그림(사람 없음) 위에 새 멤버 반신을 세우는 사진 한 장(DEC-282 · 307). 예전 얼굴의 단체 원화는 쓰지 않음.
// 겹쳐 그리는 순서는 마지막 무대(Finale)와 같음. 크기 · 자리는 칸 크기에 맞춤(container query).
import { geomOf, halfFile } from './member-art';
import { portraitUrl, cssUrl } from './Face';
import { sceneArt } from './scene-art';
import './place-shot.css';

/** art = 한 장 그림, place + who = 장소 위에 멤버를 세움. pos = 그림 · 장소의 자리 */
export interface Pic { art?: string; place?: string; who?: string[]; pos?: string }

const ORDER = ['T01', 'T03', 'T02', 'T20'];
const XS: number[][] = [[], [.5], [.32, .68], [.2, .5, .8], [.15, .38, .62, .85]];

/** iw = 그림 너비 ÷ 기준 높이, y = 얼굴 가운데의 높이 몫. 기준 높이 = min(칸 높이, 칸 너비 × cap) */
export function PlaceShot({ pic, y = .4, iw, cap = .62, size = .66, cls = '' }: { pic: Pic; y?: number; iw?: number; cap?: number; size?: number; cls?: string }) {
  if (pic.art) return <span class={'ps ' + cls}><img src={portraitUrl(pic.art, size)} style={{ objectPosition: pic.pos }} alt="" draggable={false} /></span>;
  const who = pic.who ?? [], xs = XS[who.length] ?? [];
  return (
    <span class={'ps ' + cls} aria-hidden="true">
      <i style={{ backgroundImage: cssUrl(sceneArt(pic.place!)), backgroundPosition: pic.pos }} />
      <span class="ps-crew">{who.map((id, i) => ({ id, x: xs[i]! })).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)).map(({ id, x }) => {
        const g = geomOf(id, 'base', 'A0');
        return <img key={id} data-member={id} src={portraitUrl(halfFile(id, 'base', 'A0'))} alt="" draggable={false}
          style={{ '--cx': x, '--cy': y, '--iw': iw ?? (who.length === 1 ? .9 : .66), '--cap': cap, '--ix': g.cx / g.w, '--iy': (g.top + g.chin) / 2 / g.w } as never} />;
      })}</span>
    </span>
  );
}
