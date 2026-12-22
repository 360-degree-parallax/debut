// 유료판 구매 화면(DEC-189 · 190). 판매처(window.debutStoryStore, #329)가 연결되면 그쪽에서 가격 · 구매 · 복원을 받고,
// 없으면 사기를 눌러도 결제 · 카드 정보 입력이 없고 시험판 이어 하기만 있음.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import T from '../../data/edition-ui.json';
import { resolveStory, salePrice, type StoryStore } from '../core/edition';
import type { GameState } from '../core/model';
import { points } from '../core/points';
import { R } from '../game';
import { portraitUrl } from './Face';
import { grantBought, grantTrial, release } from './edition-store';
import { useBack } from './navigation';
import { PRACTICE_GROUP_VN_ART } from './StoryArt';
import './purchase.css';

declare global { interface Window { debutStoryStore?: StoryStore } }

const won = (n: number) => n.toLocaleString('ko-KR') + '원';

/** 첫 월말 평가의 공개 결과 한 줄(평가 장면에 이미 나온 값만). */
function resultLine(s: GameState): string {
  const e = s.opening?.evals?.find((x) => x.step === 0 && !x.debut && x.seen);
  if (!e) return '';
  return (e.pass ? T.resultPass : T.resultFail).replace('{avg}', String(points(e.avg, R))).replace('{target}', String(points(e.target, R)));
}

export function Purchase({ s, onClose }: { s: GameState; onClose: () => void }) {
  const [asked, setAsked] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const r = release(), price = salePrice(r), line = resultLine(s);
  const store = window.debutStoryStore;
  const [offer, setOffer] = useState('');
  const [busy, setBusy] = useState(!!store);
  const [message, setMessage] = useState('');
  const check = async (action: 'status' | 'purchase' | 'restore') => {
    if (!store) return;
    setBusy(true);
    try {
      const got = await resolveStory(store, action);
      if (got.owned === true) { grantBought(); onClose(); return; }
      setOffer(got.price ?? '');
      setMessage(action === 'status' ? '' : action === 'restore' ? T.restoreNone : T.buyNone);
    } catch { setMessage(T.storeError); } finally { setBusy(false); }
  };
  useEffect(() => { void check('status'); }, []);
  const label = offer || won(price);
  useBack('overlay', onClose, 20);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  return (
    <dialog class="buy fl-surface" ref={ref} aria-label={T.head} data-purchase onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div class="buy-card">
        <img class="buy-art" src={portraitUrl(PRACTICE_GROUP_VN_ART)} alt={T.alt} />
        <div class="buy-body">
          <h2 tabIndex={-1}>{T.head}</h2>
          {line && <p class="buy-result">{line}</p>}
          <p class="buy-next">{T.next}</p>
          <h3>{T.includedHead}</h3>
          <ul>{T.included.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div class="buy-actions">
          <p class="buy-price">{!offer && price !== r.price && <s>{won(r.price)}</s>}<b>{label}</b></p>
          {asked && <p class="buy-pending" role="status">{T.pending}</p>}
          {message && <p class="buy-pending" role="status">{message}</p>}
          {store
            ? <button class="buy-main" data-buy disabled={busy} onClick={() => check(offer ? 'purchase' : 'status')}>{busy ? T.checking : offer ? T.buy.replace('{n}', label) : T.retry}</button>
            : asked
            ? <button class="buy-main" data-buy-trial onClick={() => { grantTrial(); onClose(); }}>{T.trial}</button>
            : <button class="buy-main" data-buy onClick={() => setAsked(true)}>{T.buy.replace('{n}', won(price))}</button>}
          <button class="buy-later" data-buy-later onClick={onClose}>{T.later}</button>
          {store && <button class="buy-later" data-buy-restore disabled={busy} onClick={() => check('restore')}>{T.restore}</button>}
          <p class="buy-note">{T.laterNote}</p>
        </div>
      </div>
    </dialog>
  );
}
