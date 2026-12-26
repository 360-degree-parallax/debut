import { Wardrobe } from './Wardrobe';
import { HOME_EVENT, RESUME_EVENT } from './ScenePause';
import type { GameState } from '../core/model';
import './office.css';

/**
 * STORE 서비스 판(하단 탭 마지막, UX 인계 02-shell). 지금은 코스튬 상점(전체 화면)뿐이다.
 * 아래 머리 줄은 옷을 고를 멤버가 없어 상점이 비는 팀에서도 돌아갈 수 있게 둔다.
 */
export function Storefront({ s, run, close }: { s: GameState; run: (f: (x: GameState) => unknown) => void; close: () => void }) {
  return (
    <section class="pane pane-store office-store nb" aria-label="STORE">
      <div class="store-body">
        <div class="sh-page store146">
          <header>
            <button class="sh-back" onClick={close} aria-label="닫기">‹</button>
            <strong>STORE</strong>
          </header>
        </div>
        <Wardrobe s={s} run={run} close={close} goStory={() => { close(); dispatchEvent(new Event(HOME_EVENT)); dispatchEvent(new Event(RESUME_EVENT)); }} />
      </div>
    </section>
  );
}
