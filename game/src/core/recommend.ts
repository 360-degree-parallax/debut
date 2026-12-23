// DEC-210 추천 계산(개인 연습 · 둘이 연습 · 「추천으로 채우기」가 함께 씀): 평가에 들어가는 종목(보컬 · 댄스 · 랩) 가운데
// 이번에 가장 많이 자랄 것 = 예상 성장 × 익숙함 배율. 화면 · 브라우저 API를 쓰지 않고, 점수는 화면에 내보내지 않는다.
import type {GameState} from './model';
import type {Rules} from './config';
import {growthAmount} from './effects';
import {familiarity} from './raising';

export const REC_FOCI=['vocal','dance','rap'] as const;
export type RecFocus=typeof REC_FOCI[number];
export const focusScore=(s:GameState,R:Rules,id:string,f:RecFocus)=>growthAmount(s,id,f,1,R)*familiarity(s,id,'train_solo',R,f).mult;
export function bestFocus(s:GameState,R:Rules,id:string):RecFocus{
  return REC_FOCI.reduce<RecFocus>((a,b)=>focusScore(s,R,id,b)>focusScore(s,R,id,a)?b:a,'vocal');
}
