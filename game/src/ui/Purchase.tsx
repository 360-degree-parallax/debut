// 유료판 구매 화면(DEC-189 · 190 · 202). 판매처(window.debutStoryStore, #329)가 연결되면 그쪽에서 가격 · 구매 · 복원을 받고,
// 없으면 사기를 눌러도 결제 · 카드 정보 입력이 없고 시험판 이어 하기만 있음.
// 왼쪽은 이후 이야기 예고(다섯 장면), 오른쪽은 가격과 버튼. 사거나 복원한 직후에는 「모두 열렸어요」를 한 번 보여 줌.
import { num } from './week-delta';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import T from '../../data/edition-ui.json';
import { freeWeeks, resolveStory, resumeWeek, salePrice, type StoryStore } from '../core/edition';
import type { GameState } from '../core/model';
import { points } from '../core/points';
import { R } from '../game';
import { PlaceShot, type Pic } from './PlaceShot';
import { grantBought, grantTrial, release } from './edition-store';
import { useBack } from './navigation';
import { play } from './sfx';
import { readStillArt, stillArtOn } from './still-art';
import './purchase.css';

declare global { interface Window { debutStoryStore?: StoryStore } }

/** 예고 장면이 넘어가는 간격(ms). */
const SCENE_MS = 2600;
const won = (n: number) => n.toLocaleString('ko-KR') + T.won;
const fill = (text: string, n: number) => text.replace('{n}', String(n));
const still = () => stillArtOn(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, readStillArt());

/** 마지막으로 본 월말 평가의 공개 결과 한 줄(평가 장면에 이미 나온 값만). */
function resultLine(s: GameState): string {
  const e = s.opening?.evals?.filter((x) => !x.debut && x.seen).at(-1);
  if (!e) return '';
  return (e.pass ? T.resultPass : T.resultFail).replace('{name}', R.opening.checkpoints[e.step]?.name ?? '').replace('{avg}', num(points(e.avg, R))).replace('{target}', num(points(e.target, R)));
}

/** 예고 다섯 장면. 저절로 넘어가고, 작은 그림을 누르면 거기서 멈춤. 화면이 숨으면 쉼. */
function Reel({ preview }: { preview: boolean }) {
  const L = T.lastDay;
  const scenes: (Pic & { id: string; tab: string; title: string; sub: string })[] = preview
    ? [{ id: 'next', tab: L.tab, title: L.title.replace('\n', ' '), sub: L.sub, art: L.art, pos: L.pos }, ...T.scenes]
    : T.scenes;
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(() => !still());
  useEffect(() => {
    if (!auto) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const run = () => {
      clearInterval(timer);
      if (!document.hidden) timer = setInterval(() => setAt((i) => (i + 1) % scenes.length), SCENE_MS);
    };
    run();
    document.addEventListener('visibilitychange', run);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', run); };
  }, [auto]);
  return (
    <div class="buy-reel" data-scene={scenes[at]!.id} data-auto={auto ? 'on' : 'off'}>
      {scenes.map((c, i) => (
        <div key={c.id} class={'buy-scene' + (i === at ? ' on' : '')} aria-hidden={i !== at}>
          <PlaceShot pic={c} y={.34} />
          <div class="buy-caption"><b>{c.title}</b><span>{c.sub}</span></div>
        </div>
      ))}
      <div class="buy-thumbs" role="group" aria-label={T.alt} style={{ '--n': scenes.length }}>
        {scenes.map((c, i) => (
          <button key={c.id} type="button" data-thumb={c.id} aria-pressed={i === at} onClick={() => { setAuto(false); setAt(i); }}>
            <PlaceShot pic={c} y={.36} size={.12} /><span>{c.tab}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Bar({ done }: { done: number }) {
  return <div class="buy-bar" aria-hidden="true"><i style={{ width: done + '%' }} /></div>;
}

/** 산 직후 한 번: 여섯 칸이 하나씩 켜진 뒤 「이어 하기」. 어디를 눌러도 바로 켜진 상태가 됨. */
function Unlocked({ s, onClose }: { s: GameState; onClose: () => void }) {
  const [lit, setLit] = useState(still);
  const U = T.unlocked, r = release(), week = resumeWeek(s), ahead = r.totalWeeks - freeWeeks(r);
  const go = useRef<HTMLButtonElement>(null);
  useEffect(() => { play('unlock'); }, []);
  useEffect(() => { if (lit) go.current?.focus({ preventScroll: true }); }, [lit]);
  useEffect(() => {
    if (lit) return;
    // 여섯 칸 × 0.12초 + 마지막 칸이 켜지는 시간
    const timer = setTimeout(() => setLit(true), U.tiles.length * 120 + 300);
    return () => clearTimeout(timer);
  }, [lit]);
  return (
    <div class={'buy-done' + (lit ? ' lit' : '')} data-unlocked onClick={() => setLit(true)}>
      <ul class="buy-tiles">
        {U.tiles.map((t, i) => (
          <li key={t.title} style={{ '--i': i } as never}>
            <PlaceShot pic={t as Pic} y={.36} size={i ? 0.25 : 0.33} />
            <b>{t.title}</b><span>{fill(t.sub, ahead)}</span>
          </li>
        ))}
      </ul>
      <div class="buy-side buy-finish">
        <h2 aria-live="polite">{U.head}</h2>
        <Bar done={100} />
        <p class="buy-weeks"><span>{fill(U.start, freeWeeks(r))}</span><span>{U.end}</span></p>
        <button ref={go} class="buy-main" data-buy-resume onClick={onClose}>{fill(U.resume, week)}</button>
      </div>
    </div>
  );
}

export function Purchase({ s, onClose, restore = false, preview = false }: { s: GameState; onClose: () => void; restore?: boolean; preview?: boolean }) {
  const [asked, setAsked] = useState(false);
  const [done, setDone] = useState(false);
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
      // 상태 확인만으로 소유가 확인되면 말없이 닫고, 방금 샀거나 복원했으면 열린 것을 한 번 보여 줌.
      if (got.owned === true) { grantBought(); if (action === 'status') onClose(); else setDone(true); return; }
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
  const free = freeWeeks(r);
  return (
    <dialog class="buy" ref={ref} aria-label={(done ? T.unlocked.head : T.head).replace('\n', ' ')} data-purchase onCancel={(e) => { e.preventDefault(); onClose(); }}>
      {done ? <Unlocked s={s} onClose={onClose} /> : (
        <div class="buy-offer">
          <Reel preview={preview} />
          <div class="buy-side">
            {line && <p class="buy-result">{line}</p>}
            <h2 tabIndex={-1}>{T.head}</h2>
            <Bar done={100 * free / r.totalWeeks} />
            <p class="buy-weeks"><span>{fill(T.soFar, free)}</span><span>{fill(T.ahead, r.totalWeeks - free)}</span></p>
            <ul class="buy-gets">{T.included.map((x) => <li key={x}>{x}</li>)}</ul>
            <p class="buy-price">{offer ? <b>{offer}</b> : <>{price !== r.price && <s>{won(r.price)}</s>}<b>{price.toLocaleString('ko-KR')}<small>{T.won}</small></b></>}</p>
            {asked && <p class="buy-pending" role="status">{T.pending}</p>}
            {message && <p class="buy-pending" role="status">{message}</p>}
            {store
              ? <button class="buy-main" data-buy disabled={busy} onClick={() => check(offer ? 'purchase' : 'status')}>{busy ? T.checking : offer ? T.buy.replace('{n}', label) : T.retry}</button>
              : asked
              ? <button class="buy-main" data-buy-trial onClick={() => { grantTrial(); setDone(true); }}>{T.trial}</button>
              : <button class="buy-main" data-buy onClick={() => setAsked(true)}>{T.buy.replace('{n}', label)}</button>}
            <div class="buy-links">
              <button class="buy-later" data-buy-later onClick={onClose}>{T.later}</button>
              {store && <button class="buy-later" data-buy-restore disabled={busy} onClick={() => check('restore')}>{T.restore}</button>}
            </div>
            <p class="buy-note">{T.laterNote}</p>
            {T.legal.text && (T.legal.url
              ? <a class="buy-legal" href={T.legal.url} target="_blank" rel="noopener noreferrer">{T.legal.text}</a>
              : <p class="buy-legal">{T.legal.text}</p>)}
          </div>
        </div>
      )}
    </dialog>
  );
}
