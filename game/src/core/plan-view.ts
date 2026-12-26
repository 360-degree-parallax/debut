// DEC-382 「일정과 보고」가 읽는 값(다음 목표 하나 · 그다음 · 이룬 목표 · 인기와 팬덤 · 네 사람 점수 · 약속). 화면 · 브라우저 API를 쓰지 않는다.
// 공개 값만(본업 실력 · 인기 · 팬덤 · 회사 기록 · 잡은 약속 · 대표 보고 글). 숨김 값은 읽지 않는다. 상태를 바꾸지 않는다.
import {crowdPoints} from './crowd';
import type {GameState,MonthReport} from './model';
import type {Rules} from './config';
import {todayGoal} from './today';
import {stageNeed} from './opening';
import {points} from './points';
import {agenda} from './weekly-agenda';
import {projectsFor} from './personal-settlement';
import {appointments} from './fandom-promise';
import {repairs} from './fandom-repair';
import {scoreOf} from './team-record';
import {GOALS,goalMet} from './notebook';

export type EventKind='planned'|'fixed'|'promise'|'today'|'done';
export interface PlanEvent{day:number;title:string;detail?:string;kind:EventKind}
export interface Progress{value:number;target:number}
export type PlanNext=
  /** 데뷔 전 다음 평가. value = 지금 팀 평균, target = 통과선(점수) */
  |{kind:'eval';name:string;progress:Progress}
  /** 목표 하나. 셀 수 없는 목표는 progress = null(막대 없음) */
  |{kind:'goal';id:string;name:string;progress:Progress|null}
  |{kind:'done'};
/** 다음 목표와 이어진 지표(이름을 보라로) */
export type Linked='popularity'|'fandom'|'net'|null;
export interface PlanView{
  mode:'pre'|'post';
  next:PlanNext;
  /** 그다음 목표 이름(없으면 null) */
  after:string|null;
  /** 이룬 목표(장부 차례). day = 처음 이룬 날(기록이 없으면 null) */
  done:{id:string;name:string;day:number|null}[];
  linked:Linked;
  /** 지금 다음 평가(데뷔 전). 평가가 없으면 null */
  evalName:string|null;evalDays:number;
  /** 데뷔 평가까지 남은 날(지금 평가가 데뷔 평가면 null) */
  debutLeft:number|null;
  /** 이번 달 마감까지 */
  monthLeft:number;
  members:{id:string;name:string;score:number}[];
  /** 통과선(점수). 없으면 null */
  line:number|null;
  /** 지금 팀 평균(점수) */
  avg:number;
  /** 실력 막대 끝(점수) = 본업 최고 */
  top:number;
  pop:{value:number;target:number}|null;
  popularity:number;fandom:number;
  /** 마지막 대표 보고(없으면 null). recap에 그 마감 때 인기 · 팬덤이 남아 있음 */
  report:MonthReport|null;
  events:PlanEvent[];
}

/** 본업 실력의 가장 높은 값(실력은 0~100) */
export const SKILL_TOP=100;

/** 가장 최근 대표 보고(내용이 있을 때만). */
export function lastReport(s:GameState):MonthReport|null{
  return [...(s.reports??[])].reverse().find(r=>r.day<=s.day&&(r.submit||r.ceo.reply))??null;
}

/** 잡은 약속 · 섭외 회신 · 개인 일정 · 컴백 · 기념일(오늘부터). 평가는 다음 목표로 따로 보이니 뺌. */
export function planEvents(s:GameState,R:Rules):PlanEvent[]{
  const evalNames=new Set([s.checkpoint.name,...R.opening.checkpoints.map(c=>c.name)]);
  const out:PlanEvent[]=agenda(s,R).filter(r=>!(s.company.debutDay==null&&evalNames.has(r.title)))
    .map(r=>({day:r.day,title:r.title,detail:r.detail,kind:r.title.includes('약속')?'promise':r.planned?'planned':'fixed'}));
  const month=Math.floor(s.day/R.idol.monthDays)+1;
  for(const m of [month,month+1])for(const j of projectsFor(s,m)){
    const day=(m-1)*R.idol.monthDays+j.date-1;
    if(day<s.day)continue;
    out.push({day,title:(s.members.find(x=>x.id===j.member)?.name??'')+' · '+j.title,
      kind:s.processed.includes('personal:work:'+day)?'done':day===s.day?'today':'fixed'});
  }
  const plans=appointments(s);
  for(const p of plans)if(p.day>=s.day&&!p.result)out.push({day:p.day,title:p.name+' · '+p.story.title,kind:'promise'});
  for(const r of repairs(s,plans))if(r.day>=s.day&&!r.closed)out.push({day:r.day,title:r.p.name+' · '+r.p.story.title+' · 못다 한 얘기',kind:'promise'});
  return out.sort((a,b)=>a.day-b.day);
}

/** 셀 수 있는 목표의 지금 값. 값과 문턱은 상태와 rules company.goalNeeds에서만 읽음(여론은 숨김이라 뺌). */
export function goalProgress(s:GameState,R:Rules,id:string):Progress|null{
  const g=GOALS.find(x=>x.id===id);
  if(!g||(g.phase==='post'&&s.company.debutDay==null))return null;
  const need=R.company.goalNeeds[g.id]??{};
  if(g.kind==='stat'){
    const key=need.fandom!==undefined?'fandom':need.popularity!==undefined?'popularity':null;
    return key?{value:crowdPoints(s.group[key],key,R),target:crowdPoints(need[key]!,key,R)}:null;
  }
  // 한 달짜리 흑자는 되고 안 되고뿐이라 막대 없음
  if(g.kind==='plusStreak')return (need.plusMonths??0)>1?{value:Math.min(s.ops?.plus??0,need.plusMonths!),target:need.plusMonths!}:null;
  if(g.kind==='noBreakdown'&&need.days){
    const since=Math.max(s.company.debutDay??0,(s.ops?.lastBreak??-Infinity)+1);
    return {value:Math.max(0,Math.min(need.days,s.day-since)),target:need.days};
  }
  return null;
}

export function planView(s:GameState,R:Rules):PlanView{
  const g=todayGoal(s,R),o=s.opening;
  const debuted=s.company.debutDay!=null;
  const members=s.members.map(m=>({id:m.id,name:m.name,score:scoreOf(s,m.id,R)}));
  const mean=s.members.length?points(s.members.reduce((n,m)=>n+(m.skills.vocal+m.skills.dance+m.skills.rap)/3,0)/s.members.length,R):0;
  const pre=!debuted&&!!o&&o.stage==='play';
  const line=pre&&!s.checkpoint.done&&g.target!=null&&g.target>0?points(g.target,R):null;
  const avg=g.avg!=null&&pre?points(g.avg,R):mean;
  const monthDays=R.idol.monthDays,monthStart=s.day-s.day%monthDays;
  const debutDef=R.opening.checkpoints.find(c=>c.debut);
  const atDebut=!!o&&!!debutDef&&R.opening.checkpoints[o.step]?.debut===true;
  const stage=pre?stageNeed(s,R):null;

  const met=GOALS.map(def=>({def,done:!(def.phase==='post'&&!debuted)&&(s.goals?.[def.id]!==undefined||goalMet(s,def,R))}));
  const open=met.filter(x=>!x.done).map(x=>x.def);
  const evalName=line!=null?s.checkpoint.name:null;
  let next:PlanNext,after:string|null,linked:Linked=null;
  if(evalName!=null){
    next={kind:'eval',name:evalName,progress:{value:avg,target:line!}};
    after=R.opening.checkpoints[o!.step+1]?.name??open.find(x=>x.kind!=='debut')?.label??null;
    if(atDebut&&stage&&stage.target>0)linked='popularity';
  }else{
    // 「첫 사건 해결」은 그다음 줄과 이룬 것에만. 그것만 남았으면 그것을 보임(다 이룬 것처럼 보이지 않게)
    const main=open.find(x=>x.kind!=='incident')??open[0];
    next=main?{kind:'goal',id:main.id,name:main.label,progress:goalProgress(s,R,main.id)}:{kind:'done'};
    after=open.find(x=>x!==main)?.label??null;
    if(main){
      const need=R.company.goalNeeds[main.id]??{};
      linked=main.kind==='plusStreak'?'net':main.kind!=='stat'?null:need.fandom!==undefined?'fandom':need.popularity!==undefined?'popularity':null;
    }
  }
  return {
    mode:pre?'pre':'post',next,after,linked,
    done:met.filter(x=>x.done).map(({def})=>({id:def.id,name:def.label,day:s.goals?.[def.id]??null})),
    evalName,evalDays:Math.max(0,s.checkpoint.day-s.day),
    debutLeft:pre&&debutDef&&!atDebut?Math.max(0,debutDef.day-s.day):null,
    monthLeft:Math.max(0,monthStart+monthDays-1-s.day),
    members,line,avg,top:points(SKILL_TOP,R),
    // 연장이 길어져 인기 기준이 0이 되면 지금 인기만 보임
    pop:stage&&stage.target>0?{value:crowdPoints(stage.value,'popularity',R),target:crowdPoints(stage.target,'popularity',R)}:null,
    popularity:crowdPoints(s.group.popularity,'popularity',R),fandom:crowdPoints(s.group.fandom,'fandom',R),
    report:lastReport(s),events:planEvents(s,R),
  };
}
