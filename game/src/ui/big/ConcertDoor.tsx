// TEAM 그룹 화면의 공연 입구: 늘 보이는 단추(화면 본체는 늦게 불러오는 ConcertDesk).
import type { GameState } from '../../core/model';
import { C, fill, hall } from './concert-text';
import { openConcertDesk } from './concert-nav';
import './door.css';

export function ConcertDoor({ s }: { s: GameState }) {
  const p = s.concert?.plan;
  return (
    <button type="button" class="bc-door" data-concert-door onClick={openConcertDesk}>
      <b>{p ? C.status : C.open}</b>
      <small>{p ? `${hall(p.tier)} · DAY ${p.day + 1}` : `${C.kind.fanmeet} · ${C.kind.concert}`}</small>
    </button>
  );
}
