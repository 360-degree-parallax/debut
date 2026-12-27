// 평가 점수와 기준 한 곳(DEC-421 · PR #435 기준). 판정 · 주간 목표 · 오늘 화면 · 준비도가 모두 여기를 읽는다.
// 점수는 본업 평균. 새 저장(fixed4)은 둘째 월말부터 팀워크 · 라이브 · 무대가 모자란 만큼 기준이 오른다(life/rubric.ts).
// 값은 opening.checkpoints(기준). 화면 · 브라우저 API를 쓰지 않는다.
import type {Rules} from './config';
import type {GameState} from './model';
import {required} from './life/rubric';
import {debutTarget,teamSize,topCoreAverage} from './opening';

export type GateId='low'|'live'|'sync'|'stage'|'stamina';
/** DEC-416 때 판정한 저장의 조건 기록(EvalScene.gates)을 다시 보여 줄 때만 쓴다. 새 판정은 남기지 않음 */
export interface Gate{id:GateId;value:number;target:number;ok:boolean}
/** avg · target은 원래 단위 */
export interface Exam{avg:number;target:number}

/** extra를 주면 지금 부족분 대신 그 값으로 기준을 셈(주간 편성 예상) */
export function exam(s:GameState,R:Rules,extra?:number):Exam{
  const o=s.opening,C=R.opening.checkpoints,def=C[Math.max(0,Math.min(o?.step??0,C.length-1))]!;
  const base=extra===undefined?required(s,def.target,R):Math.round((def.target+extra)*100)/100;
  return {
    avg:topCoreAverage(s,def.debut?teamSize(s,R):s.members.length),
    target:def.debut?debutTarget(base,o?.extensions??0,R):base,
  };
}
