import {crowdPoints} from './crowd';
import {exam} from './month-exam';
import {fansOf} from './activity';
import type {GameState} from './model';
import type {Rules} from './config';
import {anniversary} from './group-level';
import {debutTarget,stageNeed,teamSize} from './opening';
import {points} from './points';
import {offerCards,offerState} from './post';
import {meeting} from './weekend';
import {cardTitle} from './hand';

export function phaseGoal(s:GameState,R:Rules){
  const o=s.opening;
  if(s.company.debutDay==null){
    if(!o||s.checkpoint.done)return;
    const def=R.opening.checkpoints[Math.min(o.step,R.opening.checkpoints.length-1)]!;
    const n=def.debut?teamSize(s,R):s.members.length;
    const test=exam(s,R),avg=test.avg;
    const target=def.debut?debutTarget(def.target,o.extensions,R):def.target;
    const stage=stageNeed(s,R);
    const pass=test.ok&&s.members.length>=n&&avg>=target&&(!def.debut||!stage||stage.pass);
    const pop=stage?' · '+(def.debut?'':'데뷔 평가 ')+'인기 '+crowdPoints(stage.value,'popularity',R)+' / '+crowdPoints(stage.target,'popularity',R):'';
    return {label:s.checkpoint.name+' D−'+Math.max(0,s.checkpoint.day-s.day),
      detail:(o.flow==='fixed4'?'평가 점수 ':'본업 평균 ')+points(avg,R)+' / '+points(target,R)+pop+' · '+(pass?'기준 충족':'준비 중'),pass};
  }
  const dates=(s.calendar?.comebacks??[]).filter(d=>d>=s.day).map(day=>({day,title:'컴백'}));
  const show=anniversary(s,R);
  if(show!=null&&show>=s.day&&!s.groupLevel?.graduation)dates.push({day:show,title:'2주년 공연'});
  dates.sort((a,b)=>a.day-b.day);
  const rank=s.activity?.ranks.filter(r=>r.cycle===s.activity?.cycle&&r.day<=s.day).at(-1);
  const fans=s.activity?fansOf(s.activity,s,R):undefined;
  const totalFans=fans?fans.core+fans.light:s.group.fandom;
  const status=s.mode==='offseason'
    ?'평균 체력 '+Math.round(s.members.reduce((n,m)=>n+m.state.stamina,0)/Math.max(1,s.members.length))
    :'팬 '+totalFans.toLocaleString('ko-KR')+'명 · 음악방송 '+(rank?rank.rank+'위':'집계 전');
  const deadlines=dates.map(d=>d.title+' D−'+(d.day-s.day));
  return {label:deadlines[0]??(s.mode==='offseason'?'공백기':'활동기'),detail:[status,...deadlines.slice(1)].join(' · ')};
}

export function agenda(s:GameState,R:Rules){
  const rows:{day:number;title:string;detail:string;planned:boolean;uid?:string}[]=[];
  function add(day:number,title:string,detail:string,planned=false,uid?:string){
    if(day>=s.day&&day<s.day+28)rows.push({day,title,detail,planned,uid});
  }
  if(s.company.debutDay==null&&s.opening&&!s.checkpoint.done){
    add(s.checkpoint.day,s.checkpoint.name,phaseGoal(s,R)?.detail??'');
    for(const cp of R.opening.checkpoints.slice(s.opening.step+1)){
      add(cp.day+s.opening.extensions*R.opening.extension.days,cp.name,'앞선 평가 결과에 따라 달라질 수 있어요.',true);
    }
  }
  if(s.company.debutDay!=null){
    for(const d of new Set(s.calendar?.comebacks))add(d,'컴백','현재 활동 계획에 잡힌 날짜예요.',true);
    const date=anniversary(s,R);
    if(date!=null&&!s.groupLevel?.graduation)add(date,'데뷔 2주년','데뷔일 기준 24개월');
  }
  if(s.studio)for(const index of [5,6]){
    const day=s.studio.week*7+index;
    for(const half of ['am','pm'] as const){
      const person=meeting(s,day,half);
      if(person)add(day,(half==='am'?'오전':'오후')+' · '+person.name+' 약속',person.hint);
    }
  }
  for(const p of s.life?.promises??[])if(p.status==='open'){
    const m=s.members.find(m=>m.id===p.member);
    if(m)add(p.due,m.name+' · 약속 기한','DAY '+(p.day+1)+'에 잡은 약속 · 컨디션 확인');
  }
  for(const c of offerCards(s)){
    const state=offerState(s,{...c,card:c,rec:s.post?.cases[c.uid]});
    if(state==='need'||state==='hold')add(c.expires,cardTitle(c)+' 회신',c.reason||'회신 기한',false,c.uid);
  }
  return rows.sort((a,b)=>a.day-b.day);
}
