// 평일은 하루를 한 번에 끝내고(week-auto) 연습 라이브가 그날을 다시 틀어 준다. 그 안에서 LINK가 제 시각에 오게 할 때 쓰는 두 가지.
import type {GameState} from './model';

/** 오늘 하루를 한 번에 끝낸 날. 밤의 시계(연습 끝 시각)는 연락이 온 시각이 아니다 */
export const ranDay=(s:GameState)=>!!s.studio?.plan?.daily&&s.studio.started===s.day;

/** 연습 화면의 시계(minute)에서 실행: 그 뒤 시각의 연락은 아직 안 온 것이고, 새 말은 그 시각에 찍힌다. 끝나면 시계를 돌려놓는다 */
export function atClock<T>(s:GameState,minute:number,f:()=>T):T{
  const was={minute:s.minute,phase:s.phase};
  s.minute=minute;s.phase='running';
  try{return f()}finally{s.minute=was.minute;s.phase=was.phase}
}
