// 회의실의 새 그림 상반신(DEC-294). 칸에 얼굴 가운데를 맞춰 놓음. 새 연습복 · 콘셉트 의상 그림이 오면 여기만 바꿈.
import { portraitUrl } from '../Face';
import { CEO_HALF } from '../ceo-art';
import { geomOf, halfFile, type Geom } from '../member-art';
import { bust } from './bust';

const NEW = ['T01', 'T02', 'T03', 'T20'];
const CEO: Geom = { w: 1024, h: 1536, top: 51, chin: 440, cx: 510 };

/** z = 칸 너비의 몇 배로 그릴지 · x, y = 얼굴 가운데가 놓일 곳(칸의 %) */
export function Half({ id, z = 1.6, x = 50, y = 40, class: cls = '' }: { id: string; z?: number; x?: number; y?: number; class?: string }) {
  const g = id === 'ceo' ? CEO : NEW.includes(id) ? geomOf(id, 'base', 'A0') : null;
  const src = id === 'ceo' ? CEO_HALF : g ? halfFile(id, 'base', 'A0') : bust(id);
  const style = g
    ? { width: `${z * 100}%`, left: `${x - (g.cx / g.w) * z * 100}%`, top: `${y}%`, marginTop: `${-((g.top + g.chin) / 2 / g.w) * z * 100}%` }
    : { width: '100%', left: `${x - 50}%`, top: 0 };
  return <img class={`mr-half ${cls}`} data-who={id} src={portraitUrl(src)} alt="" aria-hidden="true" style={style} />;
}
