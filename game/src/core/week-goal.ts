import {exam} from './month-exam';
// 다음 평가의 팀 실력 점수와 기준(공개 값). 주간 화면 · HOME · 팀 기록이 함께 씀. 화면 · 브라우저 API를 쓰지 않는다.
import type {GameState} from './model';
import type {Rules} from './config';
import {stageNeed,debutTarget} from './opening';
import {points} from './points';

export function targets(s:GameState,R:Rules){
 const o=s.opening;
 if(!o||o.stage!=='play'||s.company.debutDay!=null||!s.members.length)return;
 const def=R.opening.checkpoints.find(v=>v.debut);
 const stage=stageNeed(s,R);
 if(!def||!stage)return;
 const now=exam(s,R),avg=now.avg;
 // 지금이 데뷔 평가면 최종 기준도 부족분까지 더한 실제 기준
 const target=R.opening.checkpoints[o.step]?.debut?now.target:debutTarget(def.target,o.extensions,R);
 const limit=now.target;
 // 반올림해서 기준을 넘긴 것처럼 보일 때만 실제 판정 쪽으로 표시한다.
 const score=points(avg,R);
 return {score:avg<limit&&score===points(limit,R)?score+' 미만':String(score),limit:points(limit,R),final:points(target,R),stage};
}
