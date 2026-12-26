// 평가 준비도 · 팀 실력 · 가장 부족한 능력을 한곳에서 계산(시안 2안 「원과 반 단계」, 2026-12-26 사용자 선택).
// 화면 없는 순수 함수. 공개 값만 쓴다(성공 확률 · 성장 한계 · 신임 · 완성도 없음). 판정은 opening.ts openingNight 그대로 따른다.
// 점수 · 기준 · 조건은 month-exam.ts(DEC-415). 가장 모자란 것이 %와 short가 된다.
import type {Rules} from './config';
import {CORE_SKILLS,type GameState} from './model';
import {stageNeed,teamSize} from './opening';
import {exam,type GateId} from './month-exam';
import {points} from './points';
import {gradeStep,type GradeStep} from './grade';
import type {PreviewSnap} from './week-preview';

export type CoreSkill=(typeof CORE_SKILLS)[number];
export interface Readiness{
  kind:'month'|'debut';
  /** 평가까지 남은 날 */
  left:number;
  /** 0~100 정수(내림). 통과 조건을 모두 채웠을 때만 100, 그 전에는 99까지 */
  percent:number;
  pass:boolean;
  /** 실력 몫(평가 점수 ÷ 기준)과 인기 몫. 인기는 데뷔 평가일 때만 */
  skill:number;pop:number|null;
  /** 준비도를 정한 쪽 */
  short:'skill'|'pop'|'members'|GateId;
}
export interface TeamSkill{skill:CoreSkill;/** 표시 점수(멤버 평균) */score:number;step:GradeStep}

/** 한 조건의 몫(0~100 정수). 채워야 100, 그 전에는 99까지. 기준이 0이면 찬 것 */
const share=(value:number,target:number):number=>value>=target?100:Math.max(0,Math.min(99,Math.floor(100*value/target)));

type After=Pick<PreviewSnap,'average'|'popularity'>&Partial<Pick<PreviewSnap,'gates'>>;

/** 지금 상태 또는 예상 값(평균 · 인기)으로 계산. 평균은 반올림하지 않은 원래 값 */
function calc(s:GameState,R:Rules,after?:After):Readiness|null{
  const o=s.opening,cp=s.checkpoint;
  if(!o||o.stage!=='play'||cp.done||s.company.debutDay!=null)return null;
  const def=R.opening.checkpoints[Math.min(o.step,R.opening.checkpoints.length-1)];
  if(!def)return null;
  const need=def.debut?teamSize(s,R):s.members.length;
  const test=exam(s,R);
  // 예상은 조건의 값만 바꿔 봄
  const gates=test.gates.map(g=>({...g,value:after?.gates?.find(x=>x.id===g.id)?.value??g.value}));
  const average=after?after.average:test.avg;
  const target=test.target;
  const stage=def.debut?stageNeed(after?{...s,group:{...s.group,popularity:after.popularity}}:s,R):null;
  const skill=share(average,target),pop=stage?share(stage.value,stage.target):null;
  const members=def.debut?share(s.members.length,need):100;
  let percent=Math.min(skill,pop??100,members);
  let short:Readiness['short']=members<100?'members':pop!==null&&pop<skill?'pop':'skill';
  for(const g of gates){
    const part=share(g.value,g.target);
    if(part<percent){percent=part;if(members===100)short=g.id;}
  }
  return {kind:def.debut?'debut':'month',left:Math.max(0,cp.day-s.day),percent,pass:percent===100,skill,pop,short};
}

/** 지금 준비도. 평가가 없거나 끝났으면(데뷔 뒤 · 빠른 시작 판) null */
export function readiness(s:GameState,R:Rules):Readiness|null{return calc(s,R)}
/** 이번 주 예상(previewWeek의 after)대로 됐을 때의 준비도. 화면에서는 「약」을 붙인다 */
export function readinessAfter(s:GameState,R:Rules,after:After):Readiness|null{return calc(s,R,after)}
/** 멤버 평균 보컬 · 댄스 · 래핑. CORE_SKILLS 순서 */
export function teamSkills(members:readonly {skills:Record<CoreSkill,number>}[],R:Rules):TeamSkill[]{
  if(!members.length)return [];
  return CORE_SKILLS.map(skill=>{
    const score=points(members.reduce((a,m)=>a+m.skills[skill],0)/members.length,R);
    return {skill,score,step:gradeStep(score,R.notebook.skillGrade)};
  });
}
/** 가장 낮은 능력. 같으면 앞 순서, 멤버가 없으면 null */
export function weakest(list:readonly TeamSkill[]):CoreSkill|null{
  let low:TeamSkill|undefined;
  for(const t of list)if(!low||t.score<low.score)low=t;
  return low?.skill??null;
}
