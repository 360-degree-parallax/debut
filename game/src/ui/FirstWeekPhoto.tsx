// 첫 주 단체 사진(DEC-214 확정 그림 MA2). 금요일 퇴근길 마지막(DEC-237)과, 놓친 뒤 늦게 보는 창이 함께 씀.
import { LIGHTS } from '../core/first-week-lights';
import type { GameState } from '../core/model';
import { render } from '../text/josa';
import { sceneArt } from './scene-art';
import './first-week-lights.css';

const T = LIGHTS.text;
const text = (t: string, v: Record<string, string>) => render(t, v) ?? t;

export function FirstWeekPhoto({ s, lit, fans }: { s: GameState; lit: string[]; fans: number }) {
  return (
    <>
      <div class="fw1-frame">
        <img class="fw1-photo" src={sceneArt(LIGHTS.photo)} alt="" />
        {LIGHTS.photoOrder.map((id) => {
          if (lit.includes(id)) return null;
          const [x, y, rx, ry] = LIGHTS.photoSpots[id as keyof typeof LIGHTS.photoSpots] as [number, number, number, number];
          return <i key={id} class="fw1-shade" data-who={id} style={{ left: `${x - rx}%`, top: `${y - ry}%`, width: `${rx * 2}%`, height: `${ry * 2}%` }} aria-hidden="true" />;
        })}
      </div>
      <div class="fw1-title"><p>{T.kicker}</p><h2>{text(T.title, { 그룹: s.group.name })}</h2></div>
      <span class="fw1-fans">{text(T.fans, { n: String(fans) })}</span>
    </>
  );
}
