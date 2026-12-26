import {exam} from './month-exam';
// 다음 평가의 팀 실력 점수와 기준(공개 값). 주간 화면 · HOME · 팀 기록이 함께 씀. 화면 · 브라우저 API를 쓰지 않는다.
import type {GameState} from './model';
import type {Rules} from './config';
import {stageNeed,topCoreAverage,debutTarget} from './opening';
import {points} from './points';

export function targets(s:GameState,R:Rules){
 const o=s.opening;
 if(!o||o.stage!=='play'||s.company.debutDay!=null||!s.members.length)return;
 const def=R.opening.checkpoints.find(v=>v.debut);
 const stage=stageNeed(s,R);
 if(!def||!stage)return;
 const avg=o.flow==='fixed4'?exam(s,R).avg:topCoreAverage(s,s.members.length);
 const target=debutTarget(def.target,o.extensions,R);
 const next=R.opening.checkpoints[o.step];
 const limit=next&&!next.debut?next.target:target;
 // 반올림해서 기준을 넘긴 것처럼 보일 때만 실제 판정 쪽으로 표시한다.
 const score=points(avg,R);
 return {score:avg<limit&&score===points(limit,R)?score+' 미만':String(score),limit:points(limit,R),final:points(target,R),stage};
}
