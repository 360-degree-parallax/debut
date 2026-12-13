// 상태줄 한 줄(DEC-079 · 080): 평가 이름(넓은 화면, DEC-100) · D-day · 요일 · 잔고 · 기력. 실존 OS 상태바 배치(시계 · 배터리)를 따르지 않는 '업무 티커'.
import { calOf, weekday } from '../core/calendar';
import type { GameState } from '../core/model';
import { clockLabel } from '../core/homeview';
import { HAND_DATA } from '../core/hand';
import { F, R } from '../game';
import './statusbar.css';
import { DDay, Money, money } from './num';
import { VigorChip } from './VigorGate';
import { chatTotal } from '../core/wallet';
import { useState, useRef } from 'preact/hooks';
import { attendBadge, useWallet } from './wallet-store';
import { requestMePage } from './me-nav';
import shopUi from '../../data/shop-ui.json';
import sbUi from '../../data/statusbar-ui.json';

/** 앱을 연 횟수(localStorage). 처음 3번만 기호 이름표를 보임. 세션마다 한 번만 셈. */
const SEEN_KEY = 'debut-sbar-seen';
const LABEL_SESSIONS = 3;
let seenNow: number | null = null;
export function sbarSeen(): number {
  if (seenNow !== null) return seenNow;
  try {
    seenNow = (Number(localStorage.getItem(SEEN_KEY)) || 0) + 1;
    localStorage.setItem(SEEN_KEY, String(seenNow));
  } catch { seenNow = 1; }
  return seenNow;
}

type TipKey = keyof typeof sbUi.tips;
/** 기호 하나: 이름표(처음 3번) + 길게 누르면 · 마우스를 올리면 말풍선. 길게 누른 뒤의 클릭은 막음. */
function Slot({ k, labels, tip, setTip, children }: { k: TipKey; labels: boolean; tip: TipKey | null; setTip: (k: TipKey | null) => void; children: preact.ComponentChildren }) {
  const timer = useRef<number>(0);
  const long = useRef(false);
  const clear = () => { clearTimeout(timer.current); };
  return (
    <span
      class="sb-slot" data-sb-slot={k}
      onPointerDown={(e) => { if (e.pointerType === 'mouse') return; long.current = false; clear(); timer.current = window.setTimeout(() => { long.current = true; setTip(k); setTimeout(() => setTip(null), 2400); }, 450); }}
      onPointerUp={clear} onPointerCancel={clear} onPointerLeave={clear}
      onClickCapture={(e) => { if (long.current) { long.current = false; e.stopPropagation(); e.preventDefault(); } }}
      onMouseEnter={() => setTip(k)} onMouseLeave={() => setTip(null)}
    >
      {children}
      {labels && <small class="sb-lab" aria-hidden="true">{sbUi.labels[k]}</small>}
      {tip === k && <span class="sb-tip" role="tooltip">{sbUi.tips[k]}</span>}
    </span>
  );
}

const WD = ['월', '화', '수', '목', '금', '토', '일'];

/** 하루 때(오전 · 오후 · 밤). 시계 숫자 대신. */
function partOf(s: GameState): string {
  if (s.phase === 'night') return '밤';
  if (s.phase === 'running') return s.running?.order.slot === 'pm' ? '오후' : s.running?.order.slot === 'am' ? '오전' : '낮';
  return '아침';
}

/** 대화권 칩(DEC-148 ③): 누르면 상점. */
export function ChatChip() {
  const n = chatTotal(useWallet());
  return <button class="sb-ct" aria-label={shopUi.bar.chatLabel.replace('{n}', String(n))} onClick={() => requestMePage('shop')}><i aria-hidden="true">{shopUi.glyph.chat}</i><b>{n.toLocaleString('ko-KR')}</b></button>;
}

export function StatusBar({ s, note, home }: { home?: boolean; s: GameState; note?: string }) {
  const pending = attendBadge(useWallet());
  const labels = sbarSeen() <= LABEL_SESSIONS;
  const [tip, setTip] = useState<TipKey | null>(null);
  const cp = s.checkpoint;
  const left = cp.day - s.day;
  const e = s.manager.energy;
  const cells = Math.ceil(e / 25);
  const clock = clockLabel(s, R);
  const rest = ` · ${WD[weekday(s.day, calOf(s, F))]} · ${partOf(s)}`; // 좁은 화면(≤360px)에서는 DAY n만(CSS)
  return (
    <header class="sbar sb2">
      {note && <span class="sb-note">{note}</span>}
      <span class="sb-chip" title={clock ? undefined : cp.name}>
        {clock?.kind === 'debut' ? <>{HAND_DATA.home.clock.debut} <DDay n={clock.n} /></>
          : clock?.kind === 'year' ? HAND_DATA.home.clock.year.replace('{n}', String(clock.year))
            : cp.done ? `${cp.name} 끝` : <><span class="sb-goal">{cp.name} </span><DDay n={left} /></>}
      </span>
      <span class="sb-date">DAY {s.day + 1}<span class="sb-date-rest">{rest}</span></span>
      <Slot k="vigor" labels={labels} tip={tip} setTip={setTip}><VigorChip /></Slot>
      {!home && <Slot k="chat" labels={labels} tip={tip} setTip={setTip}><ChatChip /></Slot>}
      <span class="sb-money" aria-label={`잔고 ${money(s.company.balance)}`}><i class="pxi" data-i="stat-money" aria-hidden="true" /><b><Money v={s.company.balance} /></b></span>
      <Slot k="energy" labels={labels} tip={tip} setTip={setTip}><span class="sb-en" aria-label={`기력 ${Math.round(e)}`}><i class="pxi" data-i="stat-energy" aria-hidden="true" /><span class={`sb-bars ${e < 30 ? 'low' : ''}`} aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} class={i < cells ? 'on' : ''} />)}</span></span></Slot>
      {home && <button class="home-store" aria-label={pending ? 'SHOP · 출석 가능' : 'SHOP'} onClick={() => requestMePage('shop')}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M4 7h16l1 14H3L4 7ZM8 10V6a4 4 0 0 1 8 0v4" />
        </svg>
        {pending && <i />}
      </button>}
    </header>
  );
}
