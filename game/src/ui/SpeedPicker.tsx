// 진행 속도 1 · 2 · 3배(유료판은 누구나, DEC-189 ②). 값은 계정 지갑에 남고 App의 시계가 읽음.
import T from '../../data/edition-ui.json';
import { commit, useWallet } from './wallet-store';
import './speed-picker.css';

export function SpeedPicker() {
  const w = useWallet();
  return (
    <div class="speed-pick" role="group" aria-label={T.speed}>
      <span>{T.speed}</span>
      {([1, 2, 3] as const).map((n) => <button key={n} data-speed={n} aria-pressed={n === (w.speed ?? 1)} onClick={() => commit((x) => { x.speed = n; })}>{T.speedUnit.replace('{n}', String(n))}</button>)}
    </div>
  );
}
