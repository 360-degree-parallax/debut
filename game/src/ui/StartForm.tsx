import {SlotDesk} from './SlotDesk';
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { act, R } from '../game';
import { checkStartName, submitOnEnter } from './start-form';
import T from '../../data/start-ui.json';
import './start-form.css';

type Run = (f: (s: GameState) => unknown) => void;
export function StartForm({ run, group=false }: { run: Run; group?:boolean }) {
  const [raw, setRaw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const field = checkStartName(raw, R);
  const problem = field.error || error;
  if (!group) return (
    <section class="start-form title-art" aria-label="데뷔만 시키고 퇴사하겠습니다">
      <img class="start-photo" src="art/story/w1-01.webp" alt="연습실에 모인 네 멤버" draggable={false} />
      <button type="button" class="start-go" onClick={() => run(s => act.tut.gender(s, 'f'))}>
        <span>게임 시작</span>
      </button>
      <SlotDesk/>
    </section>
  );
  const go = () => {
    if (field.name) run(s => setError(act.nameGroup(s,field.name)));
  };
  return (
    <section class="start-form hire" aria-label={T.office + " " + T.title}>
      <div class="hire-mark">
        <svg aria-hidden="true" viewBox="0 0 440 210" fill="none">
          <ellipse cx="220" cy="105" rx="225" ry="81" transform="rotate(-7 220 105)" stroke="currentColor" />
          <path transform="translate(12 -9)" fill="currentColor" d="M365 0Q366 27 392 28Q366 29 365 56Q364 29 338 28Q364 27 365 0"/><path transform="translate(-19 4)" fill="currentColor" d="M52 145Q53 161 69 162Q53 163 52 179Q51 163 35 162Q51 161 52 145"/>
        </svg>
        <strong aria-label="데뷔만 시키고 퇴사하겠습니다">데뷔만 시키고<br/>퇴사하겠습니다</strong>
        <span>ARTIST MANAGEMENT</span>
        <SlotDesk/>
      </div>
      <div class="hire-pass fl-surface">
        <div class="hire-strap" aria-hidden="true" />
        <div class="hire-inner">
          <div class="hire-brand"><strong>{T.office}</strong><span>STAFF</span></div>
          <h1 id="hire-title">그룹 이름 정하기</h1>
          <label for="hire-name">그룹명<span>{field.length} / {R.naming.maxLen}</span></label>
          <input id="hire-name" value={raw} placeholder="그룹 이름" autocomplete="off"
            aria-describedby="hire-feedback" aria-invalid={!!problem}
            onInput={e => { setRaw(e.currentTarget.value); setError(null); }}
            onKeyDown={e => { if (submitOnEnter(e)) go(); }} />
          <div id="hire-feedback" role="status" class={problem ? 'invalid' : ''}>
            {problem}
          </div>
          <div class="hire-code" aria-hidden="true"><i />ILSHIN　/　001</div>
        </div>
        <button class="start-go" disabled={!field.name} onClick={go}>시작하기<span aria-hidden="true">→</span></button>
      </div>
    </section>
  );
}
