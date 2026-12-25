// 첫 주 단체 사진(DEC-214 확정 그림 MA2). 금요일 퇴근길 마지막(DEC-237)과, 놓친 뒤 늦게 보는 창이 함께 씀.
// 네 명은 늘 밝게(DEC-291). 해낸 만큼의 차이는 팬 수로만.
import type { ComponentChildren } from 'preact';
import { LIGHTS } from '../core/first-week-lights';
import type { GameState } from '../core/model';
import { render } from '../text/josa';
import { sceneArt } from './scene-art';
import './first-week-lights.css';

const T = LIGHTS.text;
const text = (t: string, v: Record<string, string>) => render(t, v) ?? t;

/** talk = 사진을 간직한 뒤의 네 마디(DEC-343). 있으면 제목 · 팬 수 자리에 대신 나옴 */
export function FirstWeekPhoto({ s, fans, talk }: { s: GameState; fans: number; talk?: ComponentChildren }) {
  return (
    <>
      <div class="fw1-frame">
        <img class="fw1-photo" src={sceneArt(LIGHTS.photo)} alt="" />
      </div>
      {talk ?? <>
        <div class="fw1-title"><p>{T.kicker}</p><h2>{text(T.title, { 그룹: s.group.name })}</h2></div>
        <span class="fw1-fans">{text(T.fans, { n: String(fans) })}</span>
      </>}
    </>
  );
}
