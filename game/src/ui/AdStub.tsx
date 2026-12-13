// 보상형 광고 대역(DEC-147): 진짜 광고 SDK가 붙기 전 자리. 잠깐 기다린 뒤 「다 봤어요」로 확인.
// 기다리는 초는 rules.json vigor.adWaitSec. 화면 검사기(webdriver)와 개발 빠른 시작은 0초.
import { useEffect, useState } from 'preact/hooks';
import { VR, VT, unlimited } from './vigor-store';

const fast = () => unlimited() || (import.meta.env.MODE !== 'release' && new URLSearchParams(location.search).has('dev'));

export function AdStub({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [left, setLeft] = useState(fast() ? 0 : VR.adWaitSec);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <div class="modal vg-ad" role="dialog" aria-modal="true" aria-label={VT.ad.title}>
      <div class="modal-card vg-card">
        <h3>{VT.ad.title}</h3>
        {left > 0 ? <p class="muted">{VT.ad.playing.replace('{n}', String(left))}</p> : <p>{VT.ad.confirm}</p>}
        <div class="row">
          <button class="primary" disabled={left > 0} onClick={onDone}>{VT.ad.confirm}</button>
          <button class="ghost" onClick={onCancel}>{VT.modal.close}</button>
        </div>
      </div>
    </div>
  );
}
