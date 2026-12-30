import { activeBrand } from './project-brand';
import followups from '../../data/casting-followups.json';
import interventions from '../../data/casting-interventions.json';
import encounters from '../../data/casting-pairs.json';
import scripts from '../../data/project-casting.json';
import rules from '../../config/rules.json';
import { RULES, type Rules } from './config';
import { applyEvent, type Contact, type Delta } from './events';
import type { GameState } from './model';
import { note } from './story-mark';

const config = rules.notebook.personalSettlement.value.casting;
export const dates = config.days;
export const briefFor = (id:string) => scripts[id as Exclude<keyof typeof scripts,'missed'|'return'|'severe'>];
export const contractKey = (month:number,extra=false) => (extra?'personal:extra:':'personal:book:')+month+':';
export function bookedMember(st:GameState, month:number,extra=false) {
  const ad=st.four?.ad;
  if(ad?.month===month && ad.extra===extra && (ad.status==='lost'||ad.status==='declined')) return undefined;
  const key = contractKey(month,extra);
  return st.processed.find(x=>x.startsWith(key))?.slice(key.length);
}
export function assigned(st:GameState, before:number, member:string) {
  return st.processed.filter(x=>(x.startsWith('personal:book:')||x.startsWith('personal:extra:')) &&
    x.endsWith(':'+member) && Number(x.split(':')[2])<before).length;
}
export function bookedDate(st:GameState,month:number,extra=false) {
  const key=(extra?'personal:extraDate:':'personal:date:')+month+':';
  return Number(st.processed.find(x=>x.startsWith(key))?.slice(key.length) ?? dates[0]);
}

export function appeal(s:GameState,job:string,id:string) {
  const weight=config.publicWeight[job as keyof typeof config.publicWeight];
  return (s.activity?.pub[id]??0)*weight+(s.activity?.core[id]??0)*(1-weight);
}

type Basis = 'public'|'fan'|'original'|'callback';
const askKey = (month:number,job:string) => `personal:request:${month}:${job}:`;

// 두 지표 모두 0~100. 점수가 같으면 기존 희망 멤버, 그다음에는 고정 ID 순이다.
function rankRequest(st:GameState,job:string,month:number): {request:string;basis:Basis} {
  const prior=briefFor(job).request;
  const members=st.members.map(m=>m.id).filter(id=>job!=='advert' || !activeBrand(st,month+1,id)).sort();
  const fallback=members.includes(prior)?prior:members[0]??'';
  const a=st.activity;
  if(!a || members.length<2) return {request:fallback,basis:'original'};
  const weight=config.publicWeight[job as keyof typeof config.publicWeight];
  const rank=members.map(id=>{
    const pub=(a.pub[id]??0)*weight;
    const fan=(a.core[id]??0)*(1-weight);
    return {id,pub,fan,score:pub+fan};
  }).sort((a,b)=>b.score-a.score);
  const first=rank[0]!;
  if(first.score===rank.at(-1)!.score) return {request:fallback,basis:'original'};
  const best=rank.find(row=>row.score===first.score && row.id===prior)??first;
  const mean=(key:'pub'|'fan')=>rank.reduce((sum,row)=>sum+row[key],0)/rank.length;
  const basis=best.pub-mean('pub')>=best.fan-mean('fan')?'public':'fan';
  return {request:best.id,basis};
}

// 섭외가 도착한 달의 결과를 고정한다. 배정 뒤 변동은 다음 제안부터 반영한다.
export function recordRequest(st:GameState,month:number,job:string,callback?:string) {
  const prefix=askKey(month,job);
  if(st.processed.some(k=>k.startsWith(prefix))) return;
  const {request,basis}=callback?{request:callback,basis:'callback'}:rankRequest(st,job,month);
  if(request) st.processed.push(prefix+request+':'+basis);
}

export function castingBrief(st:GameState,month:number,job:string) {
  const brief=briefFor(job);
  const prefix=askKey(month,job);
  const saved=st.processed.find(k=>k.startsWith(prefix))?.slice(prefix.length).split(':');
  const {request,basis}=saved?.[0] && st.members.some(m=>m.id===saved[0])
    ? {request:saved[0],basis:saved[1]} : rankRequest(st,job,month);
  const swap=request===brief.volunteer;
  const candidate=swap?brief.request:brief.volunteer;
  const volunteer=job==='advert' && activeBrand(st,month+1,candidate)?'':candidate;
  const reason=basis==='public'?brief.publicReason:basis==='fan'?brief.fanReason:'';
  return {...brief,request,reason,repeat:basis==='callback',brief:basis==='callback'?brief.callback:brief.brief,volunteer:st.members.some(m=>m.id===volunteer)?volunteer:'',
    pitch:swap?brief.alternatePitch:brief.pitch};
}

// 배정 방향별 첫 갈등을 그 계약에 남긴다. 이후 배정으로 당시 상대를 다시 추정하지 않는다.
const encounterKey=(pair:string)=>'personal:encounter:'+pair+':';
export function castingEncounter(s:GameState,month:number,extra=false) {
  const member=bookedMember(s,month,extra);
  if(!member) return;
  const id=contractKey(month,extra)+member;
  const key=(Object.keys(encounters) as (keyof typeof encounters)[]).find(pair=>
    pair.startsWith(member+':') && s.processed.includes(encounterKey(pair)+id));
  if(!key) return;
  const [title,...lines]=encounters[key];
  const peer=key.split(':')[1]!;
  const options=interventions[key];
  const decision='personal:response:'+id+':';
  const chosen=options.find(o=>s.processed.includes(decision+o.id));
  const replies:Record<string,{sender:string;lines:string[]}>=followups[key];
  const followup=chosen && replies[chosen.id];
  return {title,lines,peer,member,options,chosen,decision,followup};
}

// 대면 장면은 계약을 바꾸지 않는다. 응답은 해당 월의 열린 노트북에서 한 번만 받는다.
export function interveneCasting(s:GameState,month:number,extra:boolean,choice:string,R:Rules=RULES) {
  const scene=castingEncounter(s,month,extra);
  // DEC-220: 섭외가 POST 메일이 되어, 참여일 전까지 고를 수 있음
  if(!scene || s.day>=month*R.idol.monthDays+bookedDate(s,month,extra)-1 ||
     s.processed.some(id=>id.startsWith(scene.decision))) return false;
  const option=scene.options.find(o=>o.id===choice);
  if(!option) return false;
  const {member:a,peer:b}=scene;
  if(![a,b].every(id=>s.members.some(m=>m.id===id))) return false;
  const effects=config.intervention;
  const deltas:Delta[]=[];
  const contacts:Contact[]=[];
  switch(option.id){
    case 'peer':
    case 'lead': {
      const member=option.id==='peer'?b:a;
      deltas.push({kind:'mgr',member,axis:'rapport',by:effects.trust});
      contacts.push({kind:'mgr',member,axis:'rapport'});
      break;
    }
    case 'bridge':
      deltas.push({kind:'pair',a,b,axis:'combi',by:effects.cooperation},
        {kind:'pair',a,b,axis:'crack',by:effects.ease});
      contacts.push({kind:'pair',a,b,axis:'combi'});
      break;
    case 'rival':
      deltas.push({kind:'pair',a,b,axis:'battle',by:effects.rivalry});
      contacts.push({kind:'pair',a,b,axis:'battle'});
      break;
    case 'cold':
      deltas.push({kind:'pair',a,b,axis:'crack',by:effects.cold});
      break;
    default: return false;
  }
  const ok=applyEvent(s,{id:scene.decision+option.id,day:s.day,minute:s.minute,kind:'personal_intervention',
    deltas,contacts,memories:[],log:scene.title+' · '+option.label},R).applied;
  if(ok) { note(s,R,`CAST/${a}:${b}`,option.id); note(s,R,`CAST/${a}:${b}`); }
  return ok;
}

type Action = 'repeat'|'return'|'share'|'first'|'regular';
export function castingPlan(st:GameState,month:number,job:string,member:string) {
  const brief=castingBrief(st,month,job);
  const current=[bookedMember(st,month),bookedMember(st,month,true)].filter(Boolean);
  const prior=[bookedMember(st,month-1),bookedMember(st,month-1,true)].filter(Boolean);
  const previous=current.length?current:prior;
  const count=assigned(st,month,member);
  const other=[brief.volunteer,brief.request].find(id=>id!==member && !current.includes(id) && st.members.some(m=>m.id===id));
  const gap=other?count+current.filter(id=>id===member).length-assigned(st,month,other):0;
  const lost=[month,month-1].find(n=>st.processed.includes('personal:missed:'+n+':'+member) &&
    !st.processed.includes('personal:repaired:'+n+':'+member));
  let action:Action=count?'regular':'first';
  let peer='';
  const last=previous.find(id=>id!==member && st.members.some(m=>m.id===id));
  const source=lost && st.processed.find(k=>k.startsWith('personal:source:'+lost+':'+member+':'))?.split(':')[4];
  if(lost && (source||last) && st.members.some(m=>m.id===(source||last))){
    action='return';
    peer=(source||last)!;
  } else if ((previous.includes(member)||prior.includes(member)) && other && gap>=config.repeatGap) {
    action='repeat';
    peer=other;
  } else if(last){
    action='share';
    peer=last;
  }
  const severe=action==='repeat' && gap>=config.severeGap;
  const name=st.members.find(m=>m.id===peer)?.name;
  const hint={
    repeat:severe?`${name} 쪽에 돌아간 기회가 훨씬 적어요. 두 사람 사이가 더 나빠질 수 있어요.`:`연속 배정이에요. 이번 기회를 놓치는 ${name}에게 설명이 필요할 수 있어요.`,
    return:`기다렸던 자리가 돌아왔어요. ${name}에게 인수인계를 부탁할게요.`,
    share:`앞서 맡은 멤버는 ${name}. 두 사람이 준비 자료를 같이 볼 수 있어요.`,
    first:'첫 개인 활동이에요. 매니저와 함께 준비해요.',
    regular:'개인 활동 경험이 있어요. 이번에도 직접 준비해요.'
  }[action];
  return {action,peer,hint,severe,lost};
}

export function confirmCasting(st:GameState,month:number,job:string,member:string,day:number,R:Rules=RULES,extra=false) {
  if (job==='advert' && activeBrand(st,month+1,member)) return false;
  if (!dates.includes(day) || bookedMember(st,month,extra) ||
      (bookedMember(st,month,!extra) && bookedDate(st,month,!extra)===day)) return false;
  const {action,peer,severe,lost}=castingPlan(st,month,job,member);
  const deltas:Delta[]=[{kind:'mgr',member,axis:'rapport',by:config.trust}];
  if(action==='repeat'){
    deltas.push({kind:'mgr',member:peer,axis:'rapport',by:severe?config.severeTrust:config.overlookedTrust},
      {kind:'pair',a:member,b:peer,axis:'crack',by:severe?config.severeTension:config.tension});
  } else if (action==='share'||action==='return'){
    deltas.push({kind:'pair',a:member,b:peer,axis:'combi',by:config.cooperation});
    if(action==='return') deltas.push({kind:'pair',a:member,b:peer,axis:'crack',by:config.repair});
  }
  const id=contractKey(month,extra)+member;
  if (!applyEvent(st,{id,day:st.day,minute:st.minute,kind:'personal_cast',deltas,
    contacts:[{kind:'mgr',member,axis:'rapport'},...(action==='share'||action==='return'
      ? [{kind:'pair' as const,a:member,b:peer,axis:'combi' as const}]:[])],memories:[]},R).applied) return false;
  st.processed.push((extra?'personal:extraDate:':'personal:date:')+month+':'+day);
  if (action==='repeat') {
    st.processed.push('personal:missed:'+month+':'+peer,'personal:source:'+month+':'+peer+':'+member);
    const pair=member+':'+peer;
    const prefix=encounterKey(pair);
    if(Object.hasOwn(encounters,pair) && !st.processed.some(k=>k.startsWith(prefix))) st.processed.push(prefix+id);
  }
  if (action==='return') st.processed.push('personal:repaired:'+lost+':'+member);
  const from=action==='repeat'?peer:member;
  const who=from as keyof typeof scripts.missed;
  const msg=severe?scripts.severe[who]:action==='repeat'?scripts.missed[who]:action==='return'?scripts.return[who]:null;
  if (msg) st.inbox.push({id:id+':reply',day:st.day,minute:st.minute,channel:'dm',from,to:'manager',text:msg,read:false});
  return true;
}
