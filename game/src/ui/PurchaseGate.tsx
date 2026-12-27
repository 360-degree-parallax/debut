// 구매 문(DEC-189): 하루를 시작하는 단추가 지나는 곳과, 무료 구간 뒤에 뜨는 구매 화면.
import { useEffect, useState } from 'preact/hooks';
import { calOf } from '../core/calendar';
import type { GameState } from '../core/model';
import { F, R } from '../game';
import { holdForBirthday } from './birthday-gate';
import { preloadTitleArt, turnPage } from './chapter';
import { fixedFour } from './desk/four';
import { nightBefore, nightTurn, preloadNightArt } from './night-turn';
import { closeBlocked, isBlocked, onBlocked, tryStartDay } from './edition-store';
import { Purchase } from './Purchase';

/** 하루를 못 시작해 막혔을 때(edition-store의 신호) 화면 위에 뜨는 구매 화면. */
export function PurchaseGate({ s }: { s: GameState }) {
  const [, set] = useState(0);
  useEffect(() => onBlocked(() => set((n) => n + 1)), []);
  // 제목 화면이 뜨는 날에는 그림을 미리 받아 둠
  useEffect(() => preloadTitleArt(s.day, !!s.firstWeek08?.free, fixedFour(s)), [s.day, !!s.firstWeek08?.free]);
  // 평일 하루 넘김 그림도 같은 때에
  useEffect(() => preloadNightArt(s), [s.day]);
  return isBlocked() ? <Purchase s={s} onClose={closeBlocked} /> : null;
}

/** 하루를 시작하는 단추가 부름: 시작해도 되면 f를 돌리고, 아니면 구매 화면. s.day + 1 = 시작할 날. */
export function gateDay(s: GameState, run: (f: (x: GameState) => void) => void, f: (x: GameState) => void): void {
  const day=s.day;
  if (!tryStartDay(day+1)) return;
  if (holdForBirthday(s, run, () => gateDay(s, run, f))) return; // DEC-232: 자정 톡 · 저녁 케이크가 먼저(회차 제목 암전보다 앞)
  const advance=()=>run(x=>{
    if(x.day!==day || !tryStartDay(day+1))return;
    const before=nightBefore(x);
    f(x);
    nightTurn(x,before); // DEC-269 ③: 보이기만
  });
  if (s.opening?.flow === 'fixed4') turnPage(day,advance,!!s.firstWeek08?.free,{cal:calOf(s,F),four:fixedFour(s),checkpoints:R.opening.checkpoints});
  else advance();
}
