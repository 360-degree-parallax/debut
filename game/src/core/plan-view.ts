// DEC-238 「일정과 보고」가 읽는 값(포스터 높이 · 통과선 · 길 위의 평가 · 약속 점). 화면 · 브라우저 API를 쓰지 않는다.
// 공개 값만(본업 실력 · 인기 · 팬덤 · 잡은 약속 · 대표 보고 글). 숨김 값은 읽지 않는다.
import type {GameState,MonthReport} from './model';
import type {Rules} from './config';
import {todayGoal} from './today';
import {stageNeed,debutTarget} from './opening';
import {points} from './points';
import {agenda} from './weekly-agenda';
import {projectsFor} from './personal-settlement';
import {appointments} from './fandom-promise';
import {repairs} from './fandom-repair';
import {scoreOf} from './team-record';

export type EventKind='planned'|'fixed'|'promise'|'today'|'done'|'past';
export interface PlanEvent{day:number;title:string;detail?:string;kind:EventKind}
export interface PlanNode{
  key:string;day:number;type:'month'|'debut'|'start'|'end';
  /** 연장 몇 번째 데뷔 평가인가(0 = 첫 번째) */
  ext:number;
  name:string;
  /** 그 평가의 기준 점수(본업) · 데뷔 평가의 인기 기준 */
  goal:number|null;pop:number|null;
  done:boolean;pass:boolean|null;next:boolean;
  /** 눌러 볼 대표 보고(없으면 null) */
  report:MonthReport|null;
}
export interface PlanView{
  mode:'pre'|'post';
  /** 지금 다음 평가(데뷔 전). 평가가 없으면 null */
  evalName:string|null;evalDays:number;
  /** 데뷔 평가까지 남은 날(지금 평가가 데뷔 평가면 null) */
  debutLeft:number|null;
  /** 이번 달 마감까지(데뷔 뒤) */
  monthLeft:number;
  members:{id:string;name:string;score:number}[];
  /** 통과선(점수). 없으면 null */
  line:number|null;
  /** 지금 팀 평균(점수). todayGoal과 같은 값 */
  avg:number;
  /** 포스터 눈금 꼭대기(점수): 데뷔 전 = 통과선, 뒤 = 본업 최고 */
  scale:number;
  pop:{value:number;target:number}|null;
  popularity:number;fandom:number;
  /** 길 시작 날 · 길이(일) */
  start:number;length:number;
  nodes:PlanNode[];events:PlanEvent[];
}

/** 본업 실력의 가장 높은 값(실력은 0~100) */
export const SKILL_TOP=100;

/** 그 날 평가에 딸린 대표 보고(내용이 있을 때만). */
export function reportOn(s:GameState,R:Rules,day:number):MonthReport|null{
  const month=Math.floor(day/R.idol.monthDays)+1;
  const rep=s.reports?.find(r=>r.day===day)??s.reports?.find(r=>r.month===month);
  if(!rep||rep.day>s.day)return null;
  return rep.submit||rep.ceo.reply?rep:null;
}

function preNodes(s:GameState,R:Rules):PlanNode[]{
  const o=s.opening!,C=R.opening.checkpoints,nodes:PlanNode[]=[];
  const evals=o.evals??[];
  C.forEach((def,i)=>{
    if(def.debut)return;
    const rec=evals.find(e=>!e.debut&&e.step===i);
    const day=rec?.day??def.day,done=o.step>i;
    nodes.push({key:'month'+i,day,type:'month',ext:0,name:def.name,goal:points(def.target,R),pop:null,
      done,pass:done?rec?.pass??null:null,next:o.step===i&&!done,report:done?reportOn(s,R,day):null});
  });
  const def=C.find(c=>c.debut);
  if(!def)return nodes;
  const failed=evals.filter(e=>e.debut&&!e.pass).sort((a,b)=>a.day-b.day);
  failed.forEach((e,n)=>nodes.push({key:'debut'+n,day:e.day,type:'debut',ext:n,name:def.name,goal:points(e.target,R),pop:e.stage?.target||null,
    done:true,pass:false,next:false,report:reportOn(s,R,e.day)}));
  const atDebut=o.step>=C.indexOf(def);
  const stage=stageNeed(s,R);
  nodes.push({key:'debut'+failed.length,day:atDebut?s.checkpoint.day:def.day+o.extensions*R.opening.extension.days,type:'debut',ext:o.extensions,name:def.name,
    goal:points(debutTarget(def.target,o.extensions,R),R),pop:stage?.target||null,done:false,pass:null,next:atDebut,report:null});
  return nodes;
}

/** 길에 점으로 두는 일: 잡은 약속 · 섭외 회신 · 개인 일정 · 컴백 · 기념일. 평가는 길의 마디라서 뺌. */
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

export function planView(s:GameState,R:Rules):PlanView{
  const g=todayGoal(s,R),o=s.opening;
  const debuted=s.company.debutDay!=null;
  const members=s.members.map(m=>({id:m.id,name:m.name,score:scoreOf(s,m.id,R)}));
  const mean=s.members.length?points(s.members.reduce((n,m)=>n+(m.skills.vocal+m.skills.dance+m.skills.rap)/3,0)/s.members.length,R):0;
  const pre=!debuted&&!!o&&o.stage==='play';
  const line=pre&&!s.checkpoint.done&&g.target!=null&&g.target>0?points(g.target,R):null;
  const monthDays=R.idol.monthDays,monthStart=s.day-s.day%monthDays;
  const nodes=pre?preNodes(s,R):[];
  let start=0,length=84;
  if(pre){
    for(const n of nodes)length=Math.max(length,n.day+1);
  }else{
    start=monthStart;length=monthDays;
    const prev=monthStart>0?reportOn(s,R,monthStart-1):null;
    if(monthStart>0)nodes.push({key:'start',day:monthStart-1,type:'start',ext:0,name:'',goal:null,pop:null,done:true,pass:null,next:false,report:prev});
    nodes.push({key:'end',day:monthStart+monthDays-1,type:'end',ext:0,name:'',goal:null,pop:null,done:false,pass:null,next:true,report:null});
  }
  const debutDef=R.opening.checkpoints.find(c=>c.debut);
  const atDebut=!!o&&!!debutDef&&R.opening.checkpoints[o.step]?.debut===true;
  const stage=pre?stageNeed(s,R):null;
  const events=planEvents(s,R).filter(e=>e.day<start+length);
  return {
    mode:pre?'pre':'post',
    evalName:line!=null?s.checkpoint.name:null,evalDays:Math.max(0,s.checkpoint.day-s.day),
    debutLeft:pre&&debutDef&&!atDebut?Math.max(0,debutDef.day-s.day):null,
    monthLeft:Math.max(0,monthStart+monthDays-1-s.day),
    members,line,avg:g.avg!=null&&pre?points(g.avg,R):mean,
    scale:line??points(SKILL_TOP,R),
    // 연장이 길어져 인기 기준이 0이 되면 별 없이 지금 인기만 보임
    pop:stage&&stage.target>0?{value:stage.value,target:stage.target}:null,
    popularity:Math.round(s.group.popularity*10)/10,fandom:s.group.fandom,
    start,length,nodes,events,
  };
}

/** 가까운 점은 하나로 묶음: 왼쪽부터 보며 첫 점에서 min 안쪽이면 같은 묶음. 자리는 묶음의 평균. */
export function groupDots<T>(items:T[],xOf:(t:T)=>number,min:number):{x:number;items:T[]}[]{
  const out:{first:number;x:number;items:T[]}[]=[];
  for(const it of [...items].sort((a,b)=>xOf(a)-xOf(b))){
    const x=xOf(it),last=out.at(-1);
    if(last&&x-last.first<min){last.items.push(it);last.x=last.items.reduce((n,t)=>n+xOf(t),0)/last.items.length;}
    else out.push({first:x,x,items:[it]});
  }
  return out.map(({x,items})=>({x,items}));
}
