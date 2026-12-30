import type {GameState} from './model';
import type {Rules} from './config';
import type {StudioState,Job} from './studio';
import {board,arrange} from './week-ac';
import {FREE,type FreePlan} from './free-time';

export const individualJob=(individual:FreePlan={members:{}}):Job=>({
  task:FREE,approach:'custom',members:[],individual
});

export function individualWeek(s:GameState,w:StudioState,R:Rules,changes:Record<number,FreePlan>){
  let next=w;
  for(const cell of board(s,w,R)){
    const plan=changes[cell.key];
    if(cell.fixed||cell.job?.card||cell.job?.ending){
      if(plan)return {next:w,error:cell.label+' · 고정 일정은 바꿀 수 없어요.'};
      continue;
    }
    if(!plan&&cell.job)continue;
    if(plan&&JSON.stringify(cell.job?.individual)===JSON.stringify(plan))continue;
    const result=arrange(s,next,R,[cell.key],individualJob(plan));
    if(result.error)return {next:w,error:result.error};
    next=result.next;
  }
  return {next,error:''};
}
