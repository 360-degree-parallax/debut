// 수첩 사진(할 일 · 저장 · 본 이야기). 옛 얼굴이 든 그림은 「장소 배경 + 새 멤버」로 보임(DEC-296 · 306과 같은 표).
// 새 그림으로 바꾼 장면은 그대로, 넷 · 둘 정지 그림(art/stand)이 있으면 그것, 사람 없는 그림도 그대로.
import finale from '../../data/finale.json';
import art from '../../data/member-art.json';
import type { GameState } from '../core/model';
import { geomOf, halfFile } from './member-art';
import { portraitUrl, cssUrl } from './Face';
import { sceneArt } from './scene-art';
import { isScene, scenePos } from './scene-focus';
import { FOUR } from './desk/four';

const OLD = new Map((art.scenes as { file: string; who: string[] }[]).map((x) => [x.file, x.who]));
const XS: number[][] = [[], [.5], [.31, .69], [.2, .5, .8], [.17, .39, .61, .83]];
/** 겹쳐 그리는 순서(Finale와 같음): 도하 팔이 태건 얼굴을 가리지 않게. */
const ORDER = ['T01', 'T03', 'T02', 'T20'];

export function Pic({ s, path, frame = .9 }: { s: GameState; path: string; frame?: number }) {
  const still = isScene(path) ? path : sceneArt(path);
  const listed = still === path && !isScene(path) ? OLD.get(path) : undefined;
  if (!listed) return <i class="nb-pic" style={{ backgroundImage: cssUrl(still), backgroundPosition: scenePos(still, frame, '50% 25%') }} />;
  const mine = s.members.map((m) => m.id).filter((id) => FOUR.includes(id));
  const named = listed.filter((id) => mine.includes(id));
  const ids = (named.length ? named : mine).slice(0, 4);
  const place = path.includes('/activity-cards/') || path.startsWith('activity-cards/') ? finale.place.backstage : finale.place.room;
  return <i class="nb-pic nb-stand" style={{ backgroundImage: cssUrl(place) }}>
    {ids.map((id, i) => ({ id, x: XS[ids.length]![i]! })).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)).map(({ id, x }) => {
      const g = geomOf(id, 'base', 'A0'), h = ids.length === 4 ? 104 : ids.length === 3 ? 112 : 130;
      return <img key={id} data-who={id} alt="" draggable={false} src={portraitUrl(halfFile(id, 'base', 'A0'))}
        style={{ height: h + '%', top: 10 - (g.top / g.h) * h + '%', left: x * 100 + '%', translate: `${-(g.cx / g.w) * 100}% 0` }} />;
    })}
  </i>;
}
