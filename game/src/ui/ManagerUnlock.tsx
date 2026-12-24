// 주간 결과 뒤 별 켜기(DEC-246, 옛 NC2 한 장을 대신함). 언제 뜨는지는 그대로(새 답이 열렸을 때). 별마다 한 장씩, 「한 번에 켜기」로 마칠 수 있음.
import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import type { Rise } from './manager-unlock';
import { light, riseStars } from './manager-stars';
import { Burst } from './ManagerSky';
import { TEAM } from './team-view';
import { play } from './sfx';

export function ManagerUnlock({ s, rise, done }: { s: GameState; rise: Rise; done: () => void }) {
  const T = TEAM.sky;
  // 켜기 전에 한 번만 정함(켜면 riseStars에서 빠지므로)
  const [stars] = useState(() => riseStars(s, rise));
  const [i, set] = useState(0);
  const star = stars[i];
  // 화면에 나온 별은 켜진 것으로 적음
  useEffect(() => { if (star) { light(s, [star]); play('shine'); } }, [i]);
  if (!star) return null;
  const last = i === stars.length - 1;
  return <section class="sk sk-full" role="dialog" aria-modal="true" aria-label={T.done} data-manager-unlock>
    <Burst key={i} s={s} star={star} answers={rise.answers.filter((a) => a.need[star.skill])} actions={<>
      {!last && <button class="sk-ghost" data-light-all onClick={() => { light(s, stars); done(); }}>{T.all}</button>}
      <button class="sk-main" data-unlock-next onClick={() => last ? done() : set(i + 1)}>{last ? T.confirm : T.next}</button>
    </>} />
  </section>;
}
