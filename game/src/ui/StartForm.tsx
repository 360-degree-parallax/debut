import {SlotDesk} from './SlotDesk';
import type { GameState } from '../core/model';
import { act } from '../game';
import './start-form.css';

type Run = (f: (s: GameState) => unknown) => void;
export function StartForm({ run }: { run: Run }) {
  return (
    <section class="start-form title-art" aria-label="데뷔만 시키고 퇴사하겠습니다">
      <img class="start-photo" src="art/bond/B17-T01.webp" alt="턱을 괸 표승재" draggable={false} />
      <h1 class="start-title">데뷔만 시키고<br />퇴사하겠습니다</h1>
      <button type="button" class="start-go px-btn-main" onClick={() => run(s => act.tut.gender(s, 'f'))}>
        <span>게임 시작</span>
      </button>
      <SlotDesk/>
    </section>
  );
}
