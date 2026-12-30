import {discover} from './discovery';
import balance from '../../config/free-time.json';
import type {growthAmount} from './effects';
import {active,wantsTalk} from './recovery';
import type {GameState,Member} from './model';
import type {Delta} from './events';
import type {Rules} from './config';
import type {TaskDef} from './tasks';

export const FREE='free_time';
export const actions={vocal:'보컬',dance:'댄스',rap:'랩',stage:'무대 연습',comm:'소통 연습',rest:'휴식',walk:'산책'};
export const studies={coach:'지도 학습',press:'언론 대응',observe:'관찰 학습',route:'동선 학습'};
type Action=keyof typeof actions;
type Study=keyof typeof studies;
const choices=Object.keys(actions) as Action[];
const subjects=Object.keys(studies) as Study[];
export type FreePlan={meeting?:string;manager?:Study;members:Partial<Record<string,Action>>};
export const freeDef:TaskDef={
  id:FREE,name:'개별 시간',area:'개인',arity:0,minutes:120,skill:'coach',apt:'feel',nocheck:true,
  approaches:[{id:'custom',label:'개별 편성',mod:0}],success:{},fail:{},
  text:{success:'각자 시간을 보냈다.',great:'',fail:'',botch:''}
};
export function validPlan(plan?:FreePlan){
  return !!plan && !!plan.members && (!plan.meeting||(!plan.manager&&!plan.members[plan.meeting])) && (!plan.manager||Object.hasOwn(studies,plan.manager))
    && Object.values(plan.members).every(a=>a!==undefined&&Object.hasOwn(actions,a));
}
export function autoMember(m:Member,day:number){
  const pick=(action:Action,why:string)=>({action,why});
  if(m.state.stamina<=balance.stamina)return pick('rest','체력 부족');
  if(m.state.mental<=balance.mental)return pick('walk','기분 전환');
  if(m.weekendWish&&m.weekendWish.until>=day)return pick(m.weekendWish.action,'주말에 정한 일');
  const b=m.broadcast;
  if(b&&day<=b.until&&b.phase!=='ready'&&b.phase!=='overcome')
    return pick(choices[balance[b.phase]]!,'방송 이후');
  for(const [d,label] of [['conflict','갈등'],['stage','무대'],['practice','연습']] as const){
    const x=active(m,d,day);
    if(x&&!x.ready)return pick(choices[balance[x.style]]!,label+' 이후');
  }
  const {grit,swing,talk}=m.temper;
  if(talk>Math.max(grit,swing))return pick(choices[balance.social]!,'대화 선호');
  if(swing>grit)return pick(choices[balance.swing]!,'마음 정리');
  return pick(choices[balance.grit]!,'꾸준한 연습');
}
export function freeChoices(s:GameState,plan:FreePlan,day=s.day){
  const members=s.members.map(m=>{
    const chosen=plan.members[m.id];
    const pick=chosen?{action:chosen,why:'직접 지정'}:autoMember(m,day);
    return {m,...(m.state.stamina<=0&&!['walk','rest'].includes(pick.action)?
      {action:'rest' as const,why:'체력 소진'}:pick)};
  });
  const meet=plan.meeting?s.members.find(m=>m.id===plan.meeting):
    !plan.manager?s.members.find(m=>!plan.members[m.id]&&m.state.stamina>balance.stamina&&wantsTalk(m,day)):undefined;
  const press=s.members.some(m=>m.broadcast&&m.broadcast.until>=day&&!['ready','overcome'].includes(m.broadcast.phase));
  const concern=s.members.some(m=>Object.values(m.recovery??{}).some(x=>x.until>=day&&!x.ready));
  const manager=plan.manager??(press?'press':concern?'observe':subjects[balance.manager]!);
  return {members,manager,meet};
}
export function freeResult(s:GameState,plan:FreePlan,R:Rules,grow:typeof growthAmount,outing?:{guest?:string}){
  const picked=freeChoices(s,plan);
  const members=picked.members.filter(x=>x.m.id!==outing?.guest);
  const {manager}=picked,meet=outing?undefined:picked.meet;
  const deltas:Delta[]=outing||meet?[]:[{kind:'xp',skill:manager,by:balance.study}];
  const lines=outing?[]:['매니저 · '+(meet?meet.name+' 면담':studies[manager])+(plan.manager||plan.meeting?'':' (자율)')];
  for(const {m,action,why} of members){
    if(m===meet){
      deltas.push({kind:'state',member:m.id,stat:'mental',by:balance.meeting},
        {kind:'mgr',member:m.id,axis:'rapport',by:balance.rapport});
      lines.push(m.name+' · 매니저와 면담');
      continue;
    }
    lines.push(m.name+' · '+actions[action]+' ('+why+')');
    const member=m.id;
    if(action==='rest'||action==='walk'){
      deltas.push({kind:'state',member,stat:action==='rest'?'stamina':'mental',by:action==='rest'?balance.rest:balance.walk});
    }else{
      const trained=s.schedule?.history.filter(x=>x.day===s.day&&x.task==='free-training'&&x.who.includes(member)).length??0;
      if(trained>=2){deltas.push({kind:'state',member,stat:'stamina',by:balance.rest});lines.push(m.name+' · 연습 두 번 후 휴식');continue}
      s.schedule?.history.push({day:s.day,task:'free-training',who:[member],good:true});
      deltas.push({kind:'skill',member,skill:action,by:grow(s,member,action,trained?0.25:balance.growth,R)},
        {kind:'state',member,stat:'stamina',by:-balance.trainingCost});
    }
  }
  const discovery=discover(s,members.filter(x=>x.m!==meet&&!plan.members[x.m.id]),deltas);
  if(discovery){
    const name=s.members.find(m=>m.id===discovery.member)!.name;
    lines.push(name+' · '+discovery.detail+' · 주말 제안 '+['음반점','독립 서점','영화관','동네 빵집'][discovery.place]+' ('+discovery.reason+')');
  }
  return {lines,deltas,meeting:meet?.id,discovery};
}
