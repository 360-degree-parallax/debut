import {SlotDesk} from './SlotDesk';
import type { GameState } from '../core/model';
import { act } from '../game';
import './start-form.css';

type Run = (f: (s: GameState) => unknown) => void;
export function StartForm({ run }: { run: Run }) {
  return (
    <section class="start-form title-art" aria-label="데뷔만 시키고 퇴사하겠습니다">
      <img class="start-photo" src="art/story/w1-01.webp" alt="연습실에 모인 네 멤버" draggable={false} />
      <button type="button" class="start-go" onClick={() => run(s => act.tut.gender(s, 'f'))}>
        <span>게임 시작</span>
      </button>
      <SlotDesk/>
    </section>
  );
}
