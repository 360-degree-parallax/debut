// 아직 확인하지 않은 결과 창 · 장면. 효과는 행동할 때 한 번만 반영하고, 여기에는 다시 보여 줄 것만 적는다(저장에 남아 새로고침 뒤에도 다시 보임).
import type {GameState} from './model';

/** 품의(출연료) 결과는 POST 입금 메일로 남김(DEC-213). 돈은 업무가 끝날 때 이미 한 번 들어감. */
export function feeMail(s:GameState,ids:string[]){
  for(const id of ids){
    const c=s.results.find(x=>x.id===id);
    if(!c||s.inbox.some(m=>m.id==='fee:'+id))continue;
    s.inbox.push({id:'fee:'+id,day:c.day,minute:c.minute,channel:'mail',from:'system',to:'manager',text:c.title+'　'+c.text,read:false});
  }
}
/** 주말 장면: 「주말 일정으로」를 누를 때까지 남는다. */
export function closeScene(s:GameState){delete s.pendingScene;}
