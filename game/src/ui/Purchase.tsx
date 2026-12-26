// 유료판 구매 화면(DEC-189 · 190 · 07-ideation/purchase-screen). 판매처(window.debutStoryStore, #329)가 연결되면 그쪽에서 가격 · 구매 · 복원을 받고,
// 없으면 사기를 눌러도 결제 · 카드 정보 입력이 없고 시험판 이어 하기만 있음.
// 그림 하나(연습실의 네 사람) · 질문 하나 · 숫자 셋 · 단추 하나. 사거나 복원한 직후에는 같은 자리에서 연습실 불이 켜짐.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import T from '../../data/edition-ui.json';
import { freeWeeks, resolveStory, resumeWeek, salePrice, type StoryStore } from '../core/edition';
import type { GameState } from '../core/model';
import { portraitUrl } from './Face';
import { ROOM_ART } from './new-art';
import { grantBought, grantTrial, release } from './edition-store';
import { useBack } from './navigation';
import { play } from './sfx';
import { readStillArt, stillArtOn } from './still-art';
import './purchase.css';

declare global { interface Window { debutStoryStore?: StoryStore } }

const won = (n: number) => n.toLocaleString('ko-KR') + T.won;
const fill = (text: string, n: number | string) => text.replace('{n}', String(n));
const still = () => stillArtOn(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, readStillArt());

/** 왼쪽부터 표승재 · 진태건 · 남도하 · 안준희. [x, y, 높이]: wide = 510×390 틀(기본), slim = 422×406 틀(568×320 폰 등 좁은 화면). */
const CAST = [
  { id: 'T01', z: 1, wide: [0, 22, 420], slim: [0, 34, 400] },
  { id: 'T02', z: 2, wide: [110, 44, 430], slim: [88, 56, 404] },
  { id: 'T03', z: 1, wide: [182, 18, 420], slim: [148, 30, 400] },
  { id: 'T20', z: 3, wide: [292, 46, 420], slim: [230, 58, 392] },
] as const;
const pct = (n: number, of: number) => (100 * n / of).toFixed(3) + '%';
const place = (c: (typeof CAST)[number]) => ({
  zIndex: c.z,
  '--x': pct(c.wide[0], 510), '--y': pct(c.wide[1], 390), '--h': pct(c.wide[2], 390),
  '--sx': pct(c.slim[0], 422), '--sy': pct(c.slim[1], 406), '--sh': pct(c.slim[2], 406),
});

/** 배경(밤 · 낮)과 네 사람. 산 뒤에도 그대로 두고 낮 배경만 켬. 얼굴 위에는 아무것도 올리지 않고 그림에 필터를 걸지 않음. */
function Studio() {
  return (
    <div class="buy-art">
      <img class="buy-bg" src={portraitUrl(ROOM_ART.night!)} alt="" />
      <img class="buy-bg buy-day" src={portraitUrl(ROOM_ART.day!)} alt="" />
      <i class="buy-shade" />
      <i class="buy-shade buy-day" />
      <div class="buy-cast" role="img" aria-label={T.alt}>
        {CAST.map((c) => <img key={c.id} data-member={c.id} src={portraitUrl(`roster/pixel/member/${c.id}-base-A0.webp`)} style={place(c) as never} alt="" />)}
      </div>
      <i class="buy-floor" />
    </div>
  );
}

function Stat({ n, unit, label }: { n: number; unit: string; label: string }) {
  return <li><p><b>{n}</b><small>{unit}</small></p><span>{label}</span></li>;
}

export function Purchase({ s, onClose, restore = false }: { s: GameState; onClose: () => void; restore?: boolean }) {
  const [asked, setAsked] = useState(false);
  const [done, setDone] = useState(false);
  /** 어디든 누르면 뜨는 움직임 · 불 켜지는 움직임이 바로 끝난 상태가 됨. */
  const [settled, setSettled] = useState(still);
  const open = () => { setSettled(still()); setDone(true); };
  const ref = useRef<HTMLDialogElement>(null);
  const r = release(), price = salePrice(r), ahead = r.totalWeeks - freeWeeks(r);
  const store = window.debutStoryStore;
  const [offer, setOffer] = useState('');
  const [busy, setBusy] = useState(!!store);
  const [message, setMessage] = useState('');
  const check = async (action: 'status' | 'purchase' | 'restore') => {
    if (!store) return;
    setBusy(true);
    try {
      const got = await resolveStory(store, action);
      // 상태 확인만으로 소유가 확인되면 말없이 닫고, 방금 샀거나 복원했으면 열린 것을 한 번 보여 줌.
      if (got.owned === true) { grantBought(); if (action === 'status') onClose(); else open(); return; }
      setOffer(got.price ?? '');
      setMessage(action === 'status' ? '' : action === 'restore' ? T.restoreNone : T.buyNone);
    } catch { setMessage(T.storeError); } finally { setBusy(false); }
  };
  useEffect(() => { void check(restore ? 'restore' : 'status'); }, []);
  const label = offer || won(price);
  useBack('overlay', onClose, 20);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  const resume = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!done) return;
    play('unlock');
    resume.current?.focus({ preventScroll: true });
  }, [done]);
  const O = T.opened, head = done ? O.head : T.head;
  // 판매처 가격을 받았으면 나라마다 다를 수 있어 줄 그은 정가를 붙이지 않음.
  const full = !store && price !== r.price;
  return (
    <dialog class={'buy' + (done ? ' opened' : '') + (settled ? ' settled' : '')} ref={ref} aria-label={head.replace('\n', ' ')} data-purchase data-unlocked={done || undefined}
      onPointerDown={() => setSettled(true)} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <Studio />
      <div class="buy-words">
        <h2 tabIndex={-1} aria-live="polite">{head}</h2>
        <p class="buy-sub">{done ? O.sub : T.sub}</p>
        <ul class="buy-stats">
          <Stat n={ahead} {...T.stats.weeks} />
          <Stat {...T.stats.cg} />
          <Stat {...T.stats.activities} />
        </ul>
        <div class="buy-line">
          {done ? <p>{O.note}</p>
            : message || asked ? <p class="buy-pending" role="status">{message || T.pending}</p>
            : <p>{T.once}{full && <s class="buy-full">{won(r.price)}</s>}</p>}
        </div>
        {done
          ? <button key="resume" ref={resume} class="buy-main px-btn-main" data-buy-resume onClick={onClose}>{fill(O.resume, resumeWeek(s))}</button>
          : store
          ? <button class="buy-main px-btn-main" data-buy disabled={busy} onClick={() => check(offer ? 'purchase' : 'status')}>{busy ? T.checking : offer ? fill(T.buy, label) : T.retry}</button>
          : asked
          ? <button class="buy-main buy-trial px-btn-main" data-buy-trial onClick={() => { grantTrial(); open(); }}>{T.trial}</button>
          : <button class="buy-main px-btn-main" data-buy onClick={() => setAsked(true)}>{fill(T.buy, label)}</button>}
        {!done && (
          <div class="buy-links">
            <button class="buy-later" data-buy-later onClick={onClose}>{T.later}</button>
            {store && <button class="buy-later" data-buy-restore disabled={busy} onClick={() => check('restore')}>{T.restore}</button>}
            {T.legal.text && (T.legal.url
              ? <a class="buy-legal" href={T.legal.url} target="_blank" rel="noopener noreferrer">{T.legal.text}</a>
              : <p class="buy-legal">{T.legal.text}</p>)}
          </div>
        )}
      </div>
    </dialog>
  );
}
