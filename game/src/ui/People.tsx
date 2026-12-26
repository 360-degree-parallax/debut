// DEC-266 HOME에 선 멤버(배경 위에 따로 세움). 그림은 자르거나 덧칠하지 않고 크기 · 자리만 정함.
import { portraitUrl } from './Face';
import type { Standing } from './member-art';
import type { Spot } from './day-arc-stand';

/** box = 좌표의 폭 · 높이(시안 px). 옛 그림(fresh=false)은 아래 끝이 잘린 정사각이라 그 끝을 옅게.
 *  새 그림도 작게 세워 아래 끝이 화면 안에서 끝나면(short) 같은 방식으로 옅게. */
export function People({ list, spots, w, h }: { list: Standing[]; spots: Spot[]; w: number; h: number }) {
  const n = (v: number) => `${+v.toFixed(2)}%`;
  return <>{list.map((p, i) => {
    const at = spots[i];
    if (!at) return null;
    const place = (s: { x: number; head: number; face: number }, pre: string) => {
      const k = s.face / (p.g.chin - p.g.top);
      return { [`--${pre}x`]: n(s.x / w * 100), [`--${pre}y`]: n((s.head - p.g.top * k) / h * 100), [`--${pre}h`]: n(p.g.h * k / h * 100) };
    };
    const short = at.head + (p.g.h - p.g.top) * (at.face / (p.g.chin - p.g.top)) < h - 2;
    return <img key={p.id} class={'arc-man' + (p.fresh ? short ? ' short' : '' : ' old')} data-man={p.id} alt="" aria-hidden="true" draggable={false} src={portraitUrl(p.src)}
      style={{ ...place(at, ''), ...(at.tight ? place(at.tight, 's') : {}), transform: `translateX(-${n(p.g.cx / p.g.w * 100)})` }} />;
  })}</>;
}
