// 상태줄 한 줄(DEC-079 · 080): 평가 이름(넓은 화면, DEC-100) · D-day · 요일 · 잔고 · 기력. 실존 OS 상태바 배치(시계 · 배터리)를 따르지 않는 '업무 티커'.
import { calOf, weekday } from '../core/calendar';
import type { GameState } from '../core/model';
import { F } from '../game';
import './statusbar.css';

const WD = ['월', '화', '수', '목', '금', '토', '일'];
const man = (v: number) => {
  const a = Math.abs(v);
  return a >= 100000 ? `${Math.round(v / 10000).toLocaleString('ko-KR')}만` : a >= 10000 ? `${(Math.round(v / 1000) / 10).toLocaleString('ko-KR')}만` : `${Math.round(v).toLocaleString('ko-KR')}원`;
};

/** 하루 때(오전 · 오후 · 밤). 시계 숫자 대신. */
function partOf(s: GameState): string {
  if (s.phase === 'night') return '밤';
  if (s.phase === 'running') return s.running?.order.slot === 'pm' ? '오후' : s.running?.order.slot === 'am' ? '오전' : '낮';
  return '아침';
}

export function StatusBar({ s, note }: { s: GameState; note?: string }) {
  const cp = s.checkpoint;
  const left = cp.day - s.day;
  const e = s.manager.energy;
  const cells = Math.ceil(e / 25);
  const date = `DAY ${s.day + 1} · ${WD[weekday(s.day, calOf(s, F))]} · ${partOf(s)}`;
  return (
    <header class="sbar sb2">
      {note && <span class="sb-note">{note}</span>}
      <span class="sb-chip" title={cp.name}>{cp.done ? `${cp.name} 끝` : <><span class="sb-goal">{cp.name} </span>D-<b>{left}</b></>}</span>
      <span class="sb-date">{date}</span>
      <span class="sb-money" aria-label={`잔고 ${man(s.company.balance)}`}><i class="pxi" data-i="stat-money" aria-hidden="true" /><b>{man(s.company.balance)}</b></span>
      <span class="sb-en" aria-label={`기력 ${Math.round(e)}`}><i class="pxi" data-i="stat-energy" aria-hidden="true" /><span class={`sb-bars ${e < 30 ? 'low' : ''}`} aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} class={i < cells ? 'on' : ''} />)}</span></span>
    </header>
  );
}
