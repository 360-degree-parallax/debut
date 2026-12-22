// 아직 확인하지 않은 결과 창 · 장면. 효과는 행동할 때 한 번만 반영하고, 여기에는 다시 보여 줄 것만 적는다(저장에 남아 새로고침 뒤에도 다시 보임).
import type {GameState} from './model';

/** 사건에 답한 결과 카드: 「확인」을 누를 때까지 남는다. */
export function holdResult(s:GameState,id:string,urgent:boolean){s.pendingResult={id,urgent};}
export function closeResult(s:GameState){delete s.pendingResult;}
/** 품의 결과(주사위) 창: 여러 건이면 차례로. */
export function holdFees(s:GameState,ids:string[]){s.pendingFees=[...new Set([...(s.pendingFees??[]),...ids])];}
export function closeFee(s:GameState,id:string){
  const rest=(s.pendingFees??[]).filter(x=>x!==id);
  if(rest.length)s.pendingFees=rest;else delete s.pendingFees;
}
/** 주말 장면: 「주말 일정으로」를 누를 때까지 남는다. */
export function closeScene(s:GameState){delete s.pendingScene;}
