import {span} from './schedule';
import type {GameState} from './model';
import type {Rules} from './config';
import type {StudioState,Job} from './studio';
import {board,arrange} from './week-ac';
import {FREE,type FreePlan} from './free-time';

export const individualJob=(individual:FreePlan={members:{}}):Job=>({
  task:FREE,approach:'custom',members:[],individual
});

export function individualWeek(s:GameState,w:StudioState,R:Rules,changes:Record<number,FreePlan>,cards:Record<number,Job>={}){
  let next=w;
  for(const cell of board(s,w,R)){
    const plan=changes[cell.key],card=cards[cell.key];
    const covered=board(s,next,R).find(x=>x.day===cell.day&&x.key<cell.key&&x.job&&x.key+5*span(x.job.task)>cell.key);
    if(covered){
      if(plan||card||cell.fixed||cell.job?.card||cell.job?.ending)return {next:w,error:cell.label+' · 앞 일정과 겹쳐요.'};
      if(cell.job){
        const r=arrange(s,next,R,[cell.key],null);
        if(r.error)return {next:w,error:r.error};next=r.next;
      }
      continue;
    }
    if(cell.fixed||cell.job?.card||cell.job?.ending){
      if(plan||card)return {next:w,error:cell.label+' · 고정 일정은 바꿀 수 없어요.'};
      continue;
    }
    if(!plan&&!card&&cell.job)continue;
    if(plan&&JSON.stringify(cell.job?.individual)===JSON.stringify(plan))continue;
    const result=arrange(s,next,R,[cell.key],card??individualJob(plan));
    if(result.error)return {next:w,error:result.error};
    next=result.next;
  }
  return {next,error:''};
}
