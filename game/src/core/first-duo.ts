// DEC-214 → 237 첫 주 「둘이 연습」: 월요일에 고를 때 수요일 칸(rules duoPractice.firstWeekDay)에 추천으로 넣어 둘 짝.
// 넣는 일은 first-week-lights.ts seedFirstDuo. 바꿀 수 있고, 다른 날에 해도 된다.
import type {GameState} from './model';
import type {Rules} from './config';
import {duoSplits,pairFocus,recommendDuo,type DuoPlan} from './duo-practice';

/** 첫 주 수요일의 기본 짝: 준희·태건 / 승재·도하(DEC-214, 그날 준희가 부탁한 짝). 플레이어는 바꿀 수 있음. */
export function firstDuoPlan(s:GameState,R:Rules):DuoPlan|undefined{
  const split=duoSplits(s).findIndex(pairs=>pairs.some(p=>p.includes('T20')&&p.includes('T02')));
  if(split<0)return recommendDuo(s,R)??undefined;
  return {split,focus:duoSplits(s)[split]!.map(([a,b])=>pairFocus(s,R,a,b)) as DuoPlan['focus']};
}

