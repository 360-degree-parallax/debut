// 유료판 구매 화면(DEC-189 · 190). 실제 결제는 아직 없음: 사기를 눌러도 결제 · 카드 정보 입력이 없고, 시험판 이어 하기만 있음.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import T from '../../data/edition-ui.json';
import { salePrice } from '../core/edition';
import type { GameState } from '../core/model';
import { points } from '../core/points';
import { R } from '../game';
import { portraitUrl } from './Face';
import { grantTrial, release } from './edition-store';
import { useBack } from './navigation';
import { PRACTICE_GROUP_VN_ART } from './StoryArt';
import './purchase.css';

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
          <h3>{T.includedHead}</h3>
          <ul>{T.included.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div class="buy-actions">
          <p class="buy-price">{price !== r.price && <s>{won(r.price)}</s>}<b>{won(price)}</b></p>
          {asked && <p class="buy-pending" role="status">{T.pending}</p>}
          {asked
            ? <button class="buy-main" data-buy-trial onClick={() => { grantTrial(); onClose(); }}>{T.trial}</button>
            : <button class="buy-main" data-buy onClick={() => setAsked(true)}>{T.buy.replace('{n}', won(price))}</button>}
          <button class="buy-later" data-buy-later onClick={onClose}>{T.later}</button>
          <p class="buy-note">{T.laterNote}</p>
        </div>
      </div>
    </dialog>
  );
}
