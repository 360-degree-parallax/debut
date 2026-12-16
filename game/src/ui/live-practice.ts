import type { GameState } from '../core/model';
import { RULES } from '../core/config';
import { advance } from '../core/day';
import { diff, snapshot } from '../core/report';
import { gradeOfScore, nextGrade } from '../core/grade';
import { practiceRows } from './practice-result';

// 실행 중에는 결과를 확정하지 않는다. 복제한 판에서 현재 업무만 끝내고 실제 판정 시 다시 계산한다.
export function previewPractice(s:GameState) {
  const run=s.running;
  if(!run || !/^(practice_group|train_team4|train_joint|train_solo|train_variety|train_drill)$/.test(run.order.task))return [];
  const copy=structuredClone(s);
  if(copy.studio){
    copy.studio.paused=false;
    if(!copy.studio.checkIn?.answer)delete copy.studio.checkIn;
  }
  let rows:ReturnType<typeof practiceRows>=[];
  advance(copy,run.endsAt-s.minute,RULES,{onTask(state,result,before){
    if(result.order.uid===run.order.uid)
      rows=practiceRows('d'+s.day+':'+run.order.task+'.preview',state.members,diff(before,snapshot(state,RULES),RULES));
  }});
  return rows;
}

export function gradeMeter(before:number,gain:number,progress:number){
  const floors=RULES.notebook.skillGrade;
  const start=gradeOfScore(before,floors);
  const value=before+Math.max(0,gain)*Math.min(1,Math.max(0,progress));
  const score=Math.floor(value);
  const grade=gradeOfScore(score,floors),next=nextGrade(grade);
  const width=(n:number)=>next?100*Math.max(0,n-floors[grade])/(floors[next]-floors[grade]):100;
  return {start,grade,next,score,base:width(before),width:width(value),left:next?floors[next]-score:0};
}
