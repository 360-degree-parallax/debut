// 실패한 일이 멤버에게 남는 부담과 회복, 팀 방침(#511). 값은 config/recovery.json, 멤버의 말은 data/team-care.json.
import rules from '../../config/recovery.json';
import text from '../../data/team-care.json';
import {render} from '../text/josa';
import type {GameState,Member} from './model';
import type {TaskResult} from './tasks';

export type Domain=keyof typeof rules.policy;
export type Style='quiet'|'practice'|'talk';
export type Trace={day:number;source:string;until:number;style:Style;partner?:string;ready:boolean};
export type Policy={type:number;day:number;source:string};
const T=text.recovery;
const say=(line:string,m:Member)=>render(line,{이름:m.name})??line;
const modes=['자율 진행','멤버 보호','반복 훈련','팀 조율'];
export function domain(task:string):Domain|undefined {
  if(task==='pr_fan')return 'broadcast';
  if(['act_live','act_showcase','act_prerec'].includes(task))return 'stage';
  if(task==='train_joint')return 'conflict';
  if(['train_solo','train_variety','train_team4','train_drill','train_open'].includes(task))return 'practice';
}
export function reaction(m:Member):Style {
  const {swing,talk,grit}=m.temper;
  return m.state.mental<rules.mental || swing>Math.max(talk,grit)?'quiet':grit>talk?'practice':'talk';
}
export function policyFor(task:string,answer:string){
  const d=domain(task);
  if(!d)return;
  const choices:Record<string,number>=rules.policy[d];
  return Object.hasOwn(choices,answer)?choices[answer]:undefined;
}
export function policyName(type:number){return modes[type]??modes[0]!}
export function policyEffect(type:number,task:string){
  const d=domain(task);
  if(!d||!type)return 0;
  const plus=type===1?d==='broadcast':type===2?d==='practice'||d==='stage':d==='conflict';
  return plus?rules.benefit:-rules.cost;
}
export function policyInfo(type:number){
  if(!type)return '자율 진행 · 추가 보정 없음';
  return policyName(type)+' · '+['','방송','연습·무대','둘이 연습'][type]+' +'+rules.benefit+'%p / 나머지 활동 −'+rules.cost+'%p';
}
export function active(m:Member,d:Domain,day:number){
  const x=m.recovery?.[d];
  return x && x.until>=day?x:undefined;
}
export function adjustment(s:GameState,task:string,ids:readonly string[]){
  if(s.opening && s.opening.flow!=='fixed4')return {team:0,personal:0};
  const d=domain(task);
  const team=policyEffect(s.teamPolicy?.type??0,task);
  if(!d||d==='broadcast')return {team,personal:0};
  const people=s.members.filter(m=>d==='stage'||ids.includes(m.id));
  const sum=people.reduce((n,m)=>{
    const b=active(m,d,s.day);
    if(!b || b.partner&&!ids.includes(b.partner))return n;
    return n+(b.ready?rules.ready:-rules.pressure);
  },0);
  return {team,personal:sum/Math.max(1,people.length)};
}
export function stageMember(s:GameState){
  return [...s.members].sort((a,b)=>a.state.mental-b.state.mental||a.skills.stage-b.skills.stage)[0];
}
// 주간표의 둘이 연습은 각자 판정한다. 대실패일 때만 두 사람의 마찰로 기록한다.
export function incidentOrder(r:TaskResult){
  const {task,members,duoSync}=r.order;
  if(task==='train_solo' && duoSync && !duoSync.video && r.roll.grade==='botch')
    return {task:'train_joint',members:[...members,duoSync.with]};
  return {task,members};
}
export function recoveryStep(s:GameState,r:TaskResult){
  const {task,members}=r.meeting?{task:'care_talk',members:[r.meeting]}:incidentOrder(r),d=domain(task);
  const duo=r.order.duoSync;
  const paired=task==='train_solo'&&duo&&!duo.video?duo.with:undefined;
  const bad=r.roll.grade==='botch'||r.roll.grade==='fail';
  const messages:string[]=[];
  const actors=d==='stage'?[stageMember(s)?.id]:members;
  for(const m of s.members){
    if(bad){
      if(!d||d==='broadcast'||!actors.includes(m.id))continue;
      const style=reaction(m);
      const partner=d==='conflict'?members.find(id=>id!==m.id):undefined;
      const b={day:s.day,style,partner,source:r.event.id,until:s.day+rules.days,ready:false};
      (m.recovery??={})[d]=b;
      messages.push(say(T.burden[d],m)+' '+(style==='quiet'?T.want.rest:style==='talk'?T.want.talk:d==='practice'?T.want.same:T.want.solo));
      continue;
    }
    for(const kind of ['stage','practice','conflict'] as const){
      const b=active(m,kind,s.day);
      if(!b)continue;
      const pair=!b.partner||members.includes(b.partner);
      const involved=members.includes(m.id);
      if(kind==='conflict' && paired && b.partner===paired && involved){
        if(b.day<s.day){
          delete m.recovery![kind];
          messages.push(say(T.over.conflict,m));
        }
        continue;
      }
      if(kind===d && (involved||d==='stage') && pair){
        delete m.recovery![kind];
        messages.push(say(T.over[kind],m));
        continue;
      }
      const support=b.style==='quiet'?task==='rest_dorm'||involved&&(task==='rest_one'||task==='care_leave'):
        involved&&(b.style==='talk'?task==='care_talk':task==='train_solo'&&!paired);
      const linked=r.order.card&&s.followups?.list.some(f=>f.sourceEventId===b.source&&f.card===r.order.card);
      if(!b.ready&&(support||linked||task==='rel_mediate'&&kind==='conflict'&&involved&&pair)){
        b.ready=true;
        b.until=s.day+rules.days;
        messages.push(say(T.ready,m));
      }
    }
  }
  return messages;
}

export function wantsTalk(m:Member,day:number){
  if(m.broadcast?.phase==='talk'&&m.broadcast.until>=day)return true;
  return Object.values(m.recovery??{}).some(b=>b.style==='talk'&&!b.ready&&day<=b.until);
}
