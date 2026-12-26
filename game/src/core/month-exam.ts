// 평가 점수와 조건 한 곳(DEC-415). 판정 · 주간 목표 · 오늘 화면 · 준비도가 모두 여기를 읽는다.
// 새 저장(fixed4)의 데뷔 전 평가만 월말마다 식과 조건이 다르다. 그 밖의 저장은 옛 식(본업 평균) 그대로, 조건 없음.
// 값은 rules monthExam(식 · 조건)과 opening.checkpoints(기준). 화면 · 브라우저 API를 쓰지 않는다.
import type {Rules} from './config';
import type {GameState} from './model';
import {debutTarget,teamSize,topCoreAverage} from './opening';

export type GateId='low'|'live'|'sync'|'stage'|'stamina';
/** value · target: 체력은 0~100 그대로, 나머지는 실력 원래 단위(화면은 points()) */
export interface Gate{id:GateId;value:number;target:number;ok:boolean}
/** avg · target은 원래 단위. ok = 조건(gates)을 모두 채움(점수가 기준 이상인지는 따로 봄) */
export interface Exam{avg:number;target:number;ok:boolean;gates:Gate[]}
export interface MonthExamRules{
  /** 평가 차례(첫 월말 · 둘째 월말 · 데뷔)마다의 점수 비중 */
  weights:{core?:number;live?:number;sync?:number;stage?:number}[];
  /** 라이브 = 보컬 · 무대, 호흡 = 댄스 평균 · 멤버 콤비 평균 */
  mix:{liveVocal:number;liveStage:number;syncDance:number;syncCombi:number};
  /** 평가 차례마다의 조건 */
  gates:Partial<Record<Exclude<GateId,'stamina'>,number>>[];
  /** 모든 평가 공통: 가장 지친 멤버의 체력 */
  stamina:number;
}

const mean=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/Math.max(1,xs.length);
/** 소수 셈 찌꺼기로 기준과 딱 같은 값이 미달이 되지 않게 함 */
const clean=(v:number)=>Math.round(v*1e9)/1e9;

export function exam(s:GameState,R:Rules,step=s.opening?.step??0):Exam{
  const o=s.opening,C=R.opening.checkpoints,at=Math.max(0,Math.min(step,C.length-1)),def=C[at]!;
  const target=def.debut?debutTarget(def.target,o?.extensions??0,R):def.target;
  if(o?.flow!=='fixed4'||s.company.debutDay!=null||!s.members.length){
    return {avg:topCoreAverage(s,def.debut?teamSize(s,R):s.members.length),target,ok:true,gates:[]};
  }
  const E=R.monthExam,ms=s.members,cores=ms.map(({skills:k})=>(k.vocal+k.dance+k.rap)/3);
  const ids=new Set(ms.map(m=>m.id));
  const combi=mean(Object.values(s.rel.pairs).filter(p=>ids.has(p.a)&&ids.has(p.b)).map(p=>p.combi));
  const value={
    low:Math.min(...cores),
    live:clean(mean(ms.map(({skills:k})=>E.mix.liveVocal*k.vocal+E.mix.liveStage*k.stage))),
    sync:clean(E.mix.syncDance*mean(ms.map(m=>m.skills.dance))+E.mix.syncCombi*combi),
    stage:mean(ms.map(m=>m.skills.stage)),
    stamina:Math.min(...ms.map(m=>m.state.stamina)),
  };
  const W=E.weights[Math.min(at,E.weights.length-1)]!;
  const avg=clean((W.core??0)*mean(cores)+(W.live??0)*value.live+(W.sync??0)*value.sync+(W.stage??0)*value.stage);
  // 연장한 데뷔 평가는 조건을 보지 않는다(점수 · 인기만).
  if(def.debut&&o.extensions>0)return {avg,target,ok:true,gates:[]};
  const need=[...Object.entries(E.gates[Math.min(at,E.gates.length-1)]!),['stamina',E.stamina]] as [GateId,number][];
  const gates=need.map(([id,t])=>({id,value:value[id],target:t,ok:value[id]>=t}));
  return {avg,target,ok:gates.every(g=>g.ok),gates};
}
