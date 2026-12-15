import { turnPage } from './chapter';
// 실시간 재화(DEC-147) 화면: 상태줄 칩 + 하루를 못 시작할 때 뜨는 모달.
import { useEffect, useState, useLayoutEffect, useRef } from 'preact/hooks';
import { AdStub } from './AdStub';
import type { GameState } from '../core/model';
import { VT, adsLeftToday, closeBlocked, isBlocked, refillByAd, touch, tryStartWeek, useVigor } from './vigor-store';
import { calOf, weekStartOf } from '../core/calendar';
import { F } from '../game';
import shopUi from '../../data/shop-ui.json';
import { requestMePage } from './me-nav';
import { TomorrowPreview } from './TomorrowPreview';
import './vigor.css';

/** 칩 옆 짧은 글(「23분」 · 「1시간」). */
const shortTime = (ms: number): string => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}시간` : `${m}분`; };

/** 남은 시간 글(분 단위 올림, 1시간 넘으면 시간 · 분). */
export function timeText(ms: number): string {
  const m = Math.max(1, Math.ceil(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`;
}

/** 상태줄 칩: 값/최대 + 다음 1까지. 눌러서 자세히(광고 채우기도 여기서). 상태줄 높이(44px)를 다 채움. */
export function VigorChip() {
  const st = useVigor();
  useEffect(() => { touch(); }, []);
  const [open, setOpen] = useState(false);
  const label = VT.chip.label.replace('{n}', String(st.value)).replace('{max}', String(st.cap));
  const next = st.nextInMs === null ? VT.chip.full : VT.chip.next.replace('{time}', timeText(st.nextInMs));
  return (
    <>
      <button class="sb-vg" aria-label={`${label} · ${next}`} title={next} onClick={() => setOpen(true)}>
        <i aria-hidden="true">◈</i><b>{st.value}/{st.cap}</b>
        {st.nextInMs !== null && <small aria-hidden="true">{shortTime(st.nextInMs)}</small>}
      </button>
      {open && <VigorModal info onClose={() => setOpen(false)} />}
    </>
  );
}

/** 하루를 못 시작해 막혔을 때(vigor-store의 신호) 화면 위에 뜨는 모달. */
export function VigorBlocked({ s }: { s: GameState }) {
  useVigor(); // 신호가 바뀌면 다시 그림
  return isBlocked() ? <VigorModal s={s} onClose={closeBlocked} /> : null;
}

function VigorModal({ info, s, onClose }: { info?: boolean; s?: GameState; onClose: () => void }) {
  const st = useVigor();
  const [ad, setAd] = useState(false);
  const left = adsLeftToday();
  const wait = st.nextInMs === null ? '' : VT.modal.wait.replace('{time}', timeText(st.nextInMs));
  const modal=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const el=modal.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  useLayoutEffect(()=>{
    modal.current?.querySelector('h3')?.focus({preventScroll:true});
  },[ad]);
  return (
    <dialog class="vg-shell" ref={modal} aria-label={ad ? VT.ad.title : VT.modal.title}
      onCancel={e=>{e.preventDefault(); if(ad) setAd(false); else onClose();}}>
      {ad ? <AdStub onCancel={() => setAd(false)} onDone={() => { refillByAd(); setAd(false); }} /> :
      <div class="modal">
        <div class="modal-card vg-card">
          <h3 tabIndex={-1}>{VT.modal.title} <span class="muted">{st.value}/{st.cap}</span></h3>
          {!info && <p>{VT.modal.body}</p>}
          {wait && <p class="muted">{wait}</p>}
          <p class="muted small vg-about">{VT.modal.about}</p>
          {s && !info && <TomorrowPreview s={s} />}
          <div class="row">
            <button class="primary" disabled={left <= 0 || st.nextInMs === null} onClick={() => setAd(true)}>{VT.modal.ad}</button>
            <span class="muted small">{left > 0 ? VT.modal.adLeft.replace('{left}', String(left)) : VT.modal.adNone}</span>
          </div>
          <p class="muted small">{VT.modal.pass}</p>
          <button class="ghost" onClick={() => { onClose(); requestMePage('shop'); }}>{shopUi.bar.shopLink}</button>
          <button class="ghost" onClick={onClose}>{VT.modal.close}</button>
        </div>
      </div>}
    </dialog>
  );
}

/** 날이 속한 주의 첫날(활력을 낸 주를 셀 때 쓰는 열쇠). */
export const vigorWeekOf = (s: GameState, day: number): number => weekStartOf(day, calOf(s, F));

/**
 * 하루를 시작하는 단추가 부름(s.day + 1 = 시작할 날). 새 주의 첫 날이면 활력 1(DEC-169), 같은 주 · 첫 주는 그냥 지나감.
 * 모자라면 막힘 모달. 값을 낸 주는 판에 적어 두어(vigorWeek) 이어 하기 · 불러오기에서 다시 쓰지 않는다.
 */
export function gateDay(s: GameState, run: (f: (x: GameState) => void) => void, f: (x: GameState) => void): void {
  gateWeek(s, s.day + 1, run, f);
}

/** 주를 시작하는 단추(공백기 「한 주 보내기」 등)와 gateDay가 같이 씀. 통과하면 f를 돌리고 true. */
export function gateWeek(s: GameState, day: number, run: (f: (x: GameState) => void) => void, f: (x: GameState) => void): boolean {
  const key = vigorWeekOf(s, day);
  const kind = tryStartWeek(day, key, s.vigorWeek);
  if (!kind) return false;
  const g = (x: GameState) => { if (kind === 'charged') x.vigorWeek = key; f(x); };
  if (s.opening?.flow === 'fixed4' && day === s.day + 1) turnPage(s.day, () => run(g));
  else run(g);
  return true;
}
