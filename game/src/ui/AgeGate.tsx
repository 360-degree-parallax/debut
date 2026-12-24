// 나이 확인(DEC-146, 1단계): 계정 단위 자기 신고. 무료 AI 대화 문의 상태만 보여 줌(AI 대화 화면은 아직 없음). 글은 data/shop-ui.json(자리글, Codex).
import { useState } from 'preact/hooks';
import { declareAge, freeChatAllowed } from '../core/aichat';
import { R } from '../game';
import SHOP_UI from '../../data/shop-ui.json';
import { commit, useWallet } from './wallet-store';
import './shop.css';

const T = SHOP_UI.age;

export function AgeGate({ back }: { back: () => void }) {
  const w = useWallet();
  const [text, setText] = useState(w.age === null ? '' : String(w.age));
  const [msg, setMsg] = useState<'bad' | 'saved' | null>(null);
  const save = (e: Event) => {
    e.preventDefault();
    const n = text.trim() === '' ? NaN : Number(text);
    setMsg(commit((x) => declareAge(x, n)) ? 'saved' : 'bad');
  };
  const state = w.age === null ? T.stateNone : freeChatAllowed(w, R.aiChat) ? T.stateOk : T.stateNo;
  return (
    <div class="nb-body sh-page sh-age">
      <div class="sh-head">
        <button class="nb-back sh-back" onClick={back}>{T.back}</button>
      </div>
      <h2 class="sh-title">{T.title}</h2>
      <p class="hint nb-hint">{T.intro}</p>
      <form class="sh-age-form" onSubmit={save}>
        <label class="sh-age-label">
          <span class="small muted">{T.label}</span>
          <input class="sh-age-input sh-num" type="number" inputMode="numeric" min={0} max={120} step={1} value={text} onInput={(e) => { setText((e.target as HTMLInputElement).value); setMsg(null); }} />
        </label>
        <button class="primary sh-go sh-age-go" type="submit">{T.confirm}</button>
      </form>
      {msg === 'bad' && <p class="hint" role="status">{T.bad}</p>}
      {msg === 'saved' && <p class="hint" role="status">{T.saved}</p>}
      <p class="sh-age-state" role="status">{state}</p>
    </div>
  );
}
