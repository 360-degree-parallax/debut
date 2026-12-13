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
import { useWallet } from './wallet-store';
import { requestMePage } from './me-nav';
import shopUi from '../../data/shop-ui.json';

const WD = ['월', '화', '수', '목', '금', '토', '일'];

/** 하루 때(오전 · 오후 · 밤). 시계 숫자 대신. */
function partOf(s: GameState): string {
  if (s.phase === 'night') return '밤';
  if (s.phase === 'running') return s.running?.order.slot === 'pm' ? '오후' : s.running?.order.slot === 'am' ? '오전' : '낮';
  return '아침';
}

/** 대화권 칩(DEC-148 ③): 누르면 상점. */
function ChatChip() {
  const n = chatTotal(useWallet());
  return <button class="sb-ct" aria-label={shopUi.bar.chatLabel.replace('{n}', String(n))} onClick={() => requestMePage('shop')}><i aria-hidden="true">{shopUi.glyph.chat}</i><b>{n.toLocaleString('ko-KR')}</b></button>;
}

export function StatusBar({ s, note }: { s: GameState; note?: string }) {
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
      <VigorChip />
      <ChatChip />
      <span class="sb-money" aria-label={`잔고 ${money(s.company.balance)}`}><i class="pxi" data-i="stat-money" aria-hidden="true" /><b><Money v={s.company.balance} /></b></span>
      <span class="sb-en" aria-label={`기력 ${Math.round(e)}`}><i class="pxi" data-i="stat-energy" aria-hidden="true" /><span class={`sb-bars ${e < 30 ? 'low' : ''}`} aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} class={i < cells ? 'on' : ''} />)}</span></span>
    </header>
  );
}
