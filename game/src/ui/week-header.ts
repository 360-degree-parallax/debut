import type {GameState} from '../core/model';
import type {Rules} from '../core/config';

// #101 병합 전에도 같은 빌드가 동작한다. 레벨은 반드시 엔진의 공개 결과만 사용.
type Levels={levelView:(s:GameState,r:Rules)=>{level:number}};
const levels=Object.values(import.meta.glob<Levels>('../core/group-level.ts',{eager:true}))[0];
export const headerLevel=(s:GameState,r:Rules)=>levels?.levelView(s,r).level;
export function weekTitle(s:GameState) {
  if(s.day<7)return 'DAY '+String(s.day+1).padStart(2,'0');
  const debut=s.company.debutDay;
  const stage=debut==null?'데뷔 준비':s.activity?.phase==='prep'?'컴백 준비':s.activity?.phase==='live'?'활동기':s.activity?.phase==='gap'?'공백기':'데뷔 후';
  return stage+' '+(Math.floor((s.day-(debut??0))/7)+1)+'주차';
}
export const exactWon=(v:number)=>Math.round(v).toLocaleString('ko-KR')+'원';
