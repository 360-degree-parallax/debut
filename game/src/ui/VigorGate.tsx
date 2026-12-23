import { holdForBirthday } from './birthday-gate';
import { turnPage } from './chapter';
// 실시간 재화(DEC-147) 화면: 상태줄 칩 + 하루를 못 시작할 때 뜨는 모달.
import { useEffect, useState, useLayoutEffect, useRef } from 'preact/hooks';

import type { GameState } from '../core/model';
import { grantSplit } from '../core/vigor';
import { VT, VR, closeBlocked, isBlocked, touch, tryStartDay, useVigor } from './vigor-store';
import shopUi from '../../data/shop-ui.json';
import { requestMePage } from './me-nav';
import { paidMode } from './edition-store';
import { Purchase } from './Purchase';
import { TomorrowPreview } from './TomorrowPreview';
import './vigor.css';

/** 칩 옆 짧은 글(「23분」 · 「1시간」). */
const shortTime = (ms: number): string => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}시간` : `${m}분`; };

/** 남은 시간 글(분 단위 올림, 1시간 넘으면 시간 · 분). */
export function timeText(ms: number): string {
  const m = Math.max(1, Math.ceil(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`;
}

/** 상태줄 칩: 값/최대 + 다음 지급까지. 눌러서 자세히. 상태줄 높이(44px)를 다 채움. */
export function VigorChip() {
  return paidMode() ? null : <Chip />; // 유료판(DEC-189)은 활력이 없음
}
function Chip() {
  const st = useVigor();
  useEffect(() => { touch(); }, []);
  const [open, setOpen] = useState(false);
  const label = VT.chip.label.replace('{n}', String(st.value)).replace('{max}', String(st.cap));
  const next = st.nextInMs === null ? (st.value > st.cap ? VT.chip.over.replace('{max}', String(st.cap)) : VT.chip.full) : VT.chip.next.replace('{time}', timeText(st.nextInMs));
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
  if (!isBlocked()) return null;
  return paidMode() ? <Purchase s={s} onClose={closeBlocked} /> : <VigorModal s={s} onClose={closeBlocked} />;
}

function VigorModal({ info, s, onClose }: { info?: boolean; s?: GameState; onClose: () => void }) {
  const st = useVigor();

  const basic = grantSplit(VR.cap), gold = grantSplit(VR.passCap);
  const wait = st.nextInMs === null ? '' : VT.modal.wait.replace('{time}', timeText(st.nextInMs));
  const modal=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const el=modal.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  useLayoutEffect(()=>{
    modal.current?.querySelector('h3')?.focus({preventScroll:true});
  },[]);
  return (
    <dialog class="vg-shell" ref={modal} aria-label={info?'활력':VT.modal.title} onCancel={onClose}>
      <div class="modal">
        <div class="modal-card vg-card">
          <h3 tabIndex={-1}>{info?'활력':VT.modal.title} <span class="muted">{st.value}/{st.cap}</span></h3>
          {!info && <p>{VT.modal.body}</p>}
          {wait && <p class="muted">{wait}</p>}
          {s && !info && <TomorrowPreview s={s} />}
          <p>새로 시작할 수 있는 주　{Math.floor(st.value/VR.weekCost)}주</p>
          <p>활력은 기본 {VR.cap}개, 골드 패스는 {VR.passCap}개까지 충전돼요. 진행 중인 주는 활력이 없어도 이어갈 수 있어요.</p>
          <p>멤버 체력은 연습과 활동에 쓰여요.</p>
          <p>첫 주는 무료예요. 이후 새 주를 시작할 때만 활력 {VR.weekCost}개를 써요.</p>
          <p class="muted small">매일 오전 {VR.morningHour}시에 기본 {basic.morning} · 골드 {gold.morning}, 오후 {VR.eveningHour-12}시에 기본 {basic.evening} · 골드 {gold.evening}씩 자동으로 채워져요.</p>
          <p class="muted small">출석 도장으로 받은 활력은 충전 상한을 넘어도 그대로 남아요. 상한 이상일 때는 자동으로 채워지지 않아요.</p>
          <button class="ghost" onClick={() => { onClose(); requestMePage('shop'); }}>{shopUi.bar.shopLink}</button>
          <button class="ghost" onClick={onClose}>{VT.modal.close}</button>
        </div>
      </div>
    </dialog>
  );
}

/** 하루를 시작하는 단추가 부름: 재화가 있으면(또는 튜토리얼 날이면) f를 돌리고, 모자라면 막힘 모달. s.day + 1 = 시작할 날. */
export function gateDay(s: GameState, run: (f: (x: GameState) => void) => void, f: (x: GameState) => void): void {
  const day=s.day;
  if (!tryStartDay(day+1,true)) return;
  if (holdForBirthday(s, run, () => gateDay(s, run, f))) return; // DEC-232: 자정 톡 · 저녁 케이크가 먼저(회차 제목 암전보다 앞)
  const advance=()=>run(x=>{
    if(x.day!==day || !tryStartDay(day+1,true))return;
    f(x);
    if(x.day===day+1)tryStartDay(x.day);
  });
  if (s.opening?.flow === 'fixed4') turnPage(day,advance,!!s.firstWeek08?.free);
  else advance();
}
