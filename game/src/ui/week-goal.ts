import type {GameState} from '../core/model';
import type {Rules} from '../core/config';
import type {StudioState} from '../core/studio';
import {stageNeed,topCoreAverage,debutTarget} from '../core/opening';
import {points} from '../core/points';

export function nextAction(w:StudioState){
  if(!w.jobs.length)return '주간 일정 편성하기';
  if(w.started!=null||w.receipts.length)return '이번 주 이어하기';
  if(w.day===0&&!w.plan)return '주간 일정 편성하기';
  return w.plan||Object.keys(w.calendar).length||Object.keys(w.afternoons??{}).length?'이번 주 시작':'주간 일정 편성하기';
}
export function targets(s:GameState,R:Rules){
 const o=s.opening;
 if(!o||o.stage!=='play'||s.company.debutDay!=null||!s.members.length)return;
 const def=R.opening.checkpoints.find(v=>v.debut);
 const stage=stageNeed(s,R);
 if(!def||!stage)return;
 const avg=topCoreAverage(s,s.members.length);
 const target=debutTarget(def.target,o.extensions,R);
 const next=R.opening.checkpoints[o.step];
 const limit=next&&!next.debut?next.target:target;
 // 반올림해서 기준을 넘긴 것처럼 보일 때만 실제 판정 쪽으로 표시한다.
 const score=points(avg,R);
 return {score:avg<limit&&score===points(limit,R)?score+' 미만':String(score),limit:points(limit,R),final:points(target,R),stage};
}
