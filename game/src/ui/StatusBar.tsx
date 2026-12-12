// 상태줄 한 줄(DEC-079 · 080): 평가 이름(넓은 화면, DEC-100) · D-day · 요일 · 잔고 · 기력. 실존 OS 상태바 배치(시계 · 배터리)를 따르지 않는 '업무 티커'.
import { calOf, weekday } from '../core/calendar';
import type { GameState } from '../core/model';
import { F } from '../game';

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
  return (
    <header class="sbar">
      {note && <span class="sb-note">{note}</span>}
      <span class="sb-cell sb-dday" title={cp.name}><i class="pxi" data-i="stat-dday" aria-hidden="true" />{cp.done ? `${cp.name} 끝` : <><span class="sb-goal">{cp.name} </span>D-<b>{left}</b></>}</span>
      <span class="sb-cell">DAY <b>{s.day + 1}</b> · {WD[weekday(s.day, calOf(s, F))]} · {partOf(s)}</span>
      <span class="sb-cell"><i class="pxi" data-i="stat-money" aria-hidden="true" />잔고 <b>{man(s.company.balance)}</b></span>
      <span class="sb-cell" aria-label={`기력 ${Math.round(e)}`}><i class="pxi" data-i="stat-energy" aria-hidden="true" />기력 <span class={`sb-energy ${e < 30 ? 'low' : ''}`} aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} class={i < cells ? 'on' : ''} />)}</span> <b>{Math.round(e)}</b></span>
    </header>
  );
}
