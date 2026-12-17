import {SlotDesk} from './SlotDesk';
import { useState } from 'preact/hooks';
import type { GameState, ManagerGender } from '../core/model';
import { act, enterMain, R } from '../game';
import { checkStartName, submitOnEnter } from './start-form';
import T from '../../data/start-ui.json';
import './start-form.css';

type Run = (f: (s: GameState) => unknown) => void;
export function StartForm({ run, group=false }: { run: Run; group?:boolean }) {
  const [raw, setRaw] = useState('');
  const [gender, setGender] = useState<ManagerGender | null>(null);
  const [error, setError] = useState<string | null>(null);
  const field = checkStartName(raw, R);
  const problem = field.error || error;
  const go = () => {
    if (!field.name) return;
    if(group){run(s=>setError(act.nameGroup(s,field.name)));return}
    if (!gender) return;
    run((s) => {
      const failure = act.tut.nameManager(s, field.name);
      if (failure) setError(failure);
      else {act.tut.gender(s, gender);enterMain(s)}
    });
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
          <h1 id="hire-title">{group?'그룹 이름 정하기':T.title}</h1>
          <label for="hire-name">{group?'그룹명':T.nameCap}<span>{field.length} / {R.naming.maxLen}</span></label>
          <input id="hire-name" value={raw} placeholder={group?'그룹 이름':T.placeholder} autocomplete="off"
            aria-describedby="hire-feedback" aria-invalid={!!problem}
            onInput={e => { setRaw(e.currentTarget.value); setError(null); }}
            onKeyDown={e => { if (submitOnEnter(e)) go(); }} />
          <div id="hire-feedback" role="status" class={problem ? 'invalid' : ''}>
            {problem || (field.name && !group && !gender ? T.select : '')}
          </div>
          {!group&&<div role="group" aria-label={T.gender}>
            <div>{T.gender}</div>
            <div class="pro-gender">
              {([['f','여성'],['m','남성']] as const).map(([k,l]) =>
                <button key={k} aria-pressed={gender === k} onClick={() => setGender(k)}>{l}</button>)}
            </div>
          </div>}
          <div class="hire-code" aria-hidden="true"><i />ILSHIN　/　001</div>
        </div>
        <button class="start-go" disabled={!field.name || (!group&&!gender)} onClick={go}>{group?'시작하기':T.confirm}<span aria-hidden="true">→</span></button>
      </div>
    </section>
  );
}
