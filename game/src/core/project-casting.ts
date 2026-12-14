import scripts from '../../data/project-casting.json';
import rules from '../../config/rules.json';
import { RULES, type Rules } from './config';
import { applyEvent, type Delta } from './events';
import type { GameState } from './model';

const config = rules.notebook.personalSettlement.value.casting;
export const dates = config.days;
export const briefFor = (id:string) => scripts[id as Exclude<keyof typeof scripts,'missed'|'return'>];
export const contractKey = (month:number) => 'personal:book:'+month+':';
export function bookedMember(st:GameState, month:number) {
  const key = contractKey(month);
  return st.processed.find(x=>x.startsWith(key))?.slice(key.length);
}
export function assigned(st:GameState, before:number, member:string) {
  return st.processed.filter(x=>x.startsWith('personal:book:') && x.endsWith(':'+member) && Number(x.split(':')[2])<before).length;
}
export function bookedDate(st:GameState,month:number) {
  const key='personal:date:'+month+':';
  return Number(st.processed.find(x=>x.startsWith(key))?.slice(key.length) ?? dates[0]);
}

type Action = 'repeat'|'return'|'share'|'first'|'regular';
export function castingPlan(st:GameState,month:number,job:string,member:string) {
  const brief=briefFor(job);
  const last=bookedMember(st,month-1);
  const count=assigned(st,month,member);
  const missed=st.processed.find(x=>x.startsWith('personal:missed:'+(month-1)+':'))?.split(':')[3];
  const other=[brief.volunteer,brief.request].find(id=>id!==member && st.members.some(m=>m.id===id));
  let action:Action = count ? 'regular' : 'first';
  let peer='';
  if (last && last!==member && st.members.some(m=>m.id===last)) {
    peer=last;
    action=missed===member?'return':'share';
  } else if (last===member && other && count-assigned(st,month,other)>=config.repeatGap) {
    peer=other;
    action='repeat';
  }
  const name=st.members.find(m=>m.id===peer)?.name;
  const hint={
    repeat:`지난달과 같은 멤버예요. 이번에도 기회를 놓치는 ${name}에게 설명이 필요할 수 있어요.`,
    return:`지난달에 기다렸던 자리가 돌아왔어요. ${name}에게 인수인계를 부탁할게요.`,
    share:`지난달 담당은 ${name}. 두 사람이 준비 자료를 같이 볼 수 있어요.`,
    first:'첫 개인 활동이에요. 매니저와 함께 준비해요.',
    regular:'개인 활동 경험이 있어요. 이번에도 직접 준비해요.'
  }[action];
  return {action,peer,hint};
}

export function confirmCasting(st:GameState,month:number,job:string,member:string,day:number,R:Rules=RULES) {
  if (!dates.includes(day) || bookedMember(st,month)) return false;
  const {action,peer}=castingPlan(st,month,job,member);
  const deltas:Delta[]=[{kind:'mgr',member,axis:'rapport',by:config.trust}];
  if(action==='repeat'){
    deltas.push({kind:'mgr',member:peer,axis:'rapport',by:config.overlookedTrust},
      {kind:'pair',a:member,b:peer,axis:'crack',by:config.tension});
  } else if (action==='share'||action==='return'){
    deltas.push({kind:'pair',a:member,b:peer,axis:'combi',by:config.cooperation});
    if(action==='return') deltas.push({kind:'pair',a:member,b:peer,axis:'crack',by:config.repair});
  }
  const id=contractKey(month)+member;
  if (!applyEvent(st,{id,day:st.day,minute:st.minute,kind:'personal_cast',deltas,
    contacts:[{kind:'mgr',member,axis:'rapport'},...(action==='share'||action==='return'
      ? [{kind:'pair' as const,a:member,b:peer,axis:'combi' as const}]:[])],memories:[]},R).applied) return false;
  st.processed.push('personal:date:'+month+':'+day);
  if (action==='repeat') st.processed.push('personal:missed:'+month+':'+peer);
  const from=action==='repeat'?peer:member;
  const who=from as keyof typeof scripts.missed;
  const msg=action==='repeat'?scripts.missed[who]:action==='return'?scripts.return[who]:null;
  if (msg) st.inbox.push({id:id+':reply',day:st.day,minute:st.minute,channel:'dm',from,to:'manager',text:msg,read:false});
  return true;
}
