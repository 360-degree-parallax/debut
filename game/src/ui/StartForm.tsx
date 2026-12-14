import { useState } from 'preact/hooks';
import type { GameState, ManagerGender } from '../core/model';
import { act, R } from '../game';
import { checkStartName, submitOnEnter } from './start-form';
import T from '../../data/start-ui.json';
import './start-form.css';

type Run = (f: (s: GameState) => unknown) => void;
export function StartForm({ run }: { run: Run }) {
  const [raw, setRaw] = useState('');
  const [gender, setGender] = useState<ManagerGender | null>(null);
  const [error, setError] = useState<string | null>(null);
  const field = checkStartName(raw, R);
  const problem = field.error || error;
  const go = () => {
    if (!gender || !field.name) return;
    run((s) => {
      const failure = act.tut.nameManager(s, field.name);
      if (failure) setError(failure);
      else act.tut.gender(s, gender);
    });
  };
  return (
    <section class="start-form hire" aria-label={T.office + " " + T.title}>
      <div class="hire-strap" aria-hidden="true" />
      <div class="hire-inner">
        <div class="hire-brand"><strong>{T.office}</strong><span>STAFF</span></div>
        <h1 id="hire-title">{T.title}<small>ARTIST MANAGEMENT</small></h1>
        <label for="hire-name">{T.nameCap}<span>{field.length} / {R.naming.maxLen}</span></label>
        <input id="hire-name" value={raw} placeholder={T.placeholder} autocomplete="off"
          aria-describedby="hire-feedback" aria-invalid={!!problem}
          onInput={e => { setRaw(e.currentTarget.value); setError(null); }}
          onKeyDown={e => { if (submitOnEnter(e)) go(); }} />
        <div id="hire-feedback" role="status" class={problem ? 'invalid' : ''}>
          {problem || (field.name && !gender ? T.select : '')}
        </div>
        <div role="group" aria-label={T.gender}>
          <div>{T.gender}</div>
          <div class="pro-gender">
            {([['f','여성'],['m','남성']] as const).map(([k,l]) =>
              <button key={k} aria-pressed={gender === k} onClick={() => setGender(k)}>{l}</button>)}
          </div>
        </div>
        <div class="hire-code" aria-hidden="true"><i />ILSHIN　/　001</div>
      </div>
      <button class="start-go" disabled={!field.name || !gender} onClick={go}>{T.confirm}<span aria-hidden="true">→</span></button>
    </section>
  );
}
