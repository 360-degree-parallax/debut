import rules from '../../config/weekend-free.json';
import notes from '../../data/practice-notes.json';
import {active,reaction,type Style} from './recovery';
import {hashStr} from './rng';
import type {Member,GameState} from './model';
import type {Delta} from './events';

export interface Discovery {day:number;member:string;place:number;style:Style;reason:string;detail:string}
const names={vocal:'보컬',dance:'댄스',rap:'래핑',stage:'장악',comm:'소통'} as const;
export function preference(m:Member,day:number){
  const b=m.broadcast;
  if(b&&b.until>=day&&b.phase!=='overcome'&&b.phase!=='ready')
    return {recalled:true,style:b.phase,place:rules.broadcast,reason:'방송 이후'};
  for(const [key,name] of [['conflict','갈등'],['stage','무대'],['practice','연습']] as const){
    const x=active(m,key,day);
    if(x&&!x.ready)return {recalled:true,style:x.style,place:rules[key==='practice'?'training':key],reason:name+' 이후'};
  }
  const style=reaction(m);
  return {recalled:false,style,place:rules[style],reason:{quiet:'마음 정리',talk:'대화 희망',practice:'재도전 준비'}[style]};
}
export function recent(m:Member,day:number){
  const d=m.discovery;
  return d&&day>=d.day&&day-d.day<=rules.recall?d:undefined;
}
// 한 날 한 사람. 화면 미리보기나 불러오기로 추첨 결과가 달라지지 않는다.
export function discover(s:GameState,eligible:{m:Member;action:keyof typeof names|'walk'|'rest'}[],deltas:Delta[]){
  if(s.members.some(m=>m.discovery?.day===s.day))return;
  const rank=(m:Member)=>hashStr(s.day+'|'+m.id+'|free')>>>0;
  const candidates=eligible.filter(({m})=>!recent(m,s.day)).sort((a,b)=>rank(a.m)-rank(b.m));
  for(const {m,action} of candidates){
    const {recalled,...p}=preference(m,s.day);
    if(!recalled&&rank(m)%100>=rules.chance)continue;
    const detail=action==='rest'?'휴식':action==='walk'?'산책':
      notes[names[action]][recalled?0:p.style==='practice'?2:1]!;
    const stat=p.style==='quiet'?'mental':p.style==='practice'?'motivation':'stamina';
    deltas.push({kind:'state',member:m.id,stat,by:rules.interest});
    return {...p,member:m.id,day:s.day,detail} satisfies Discovery;
  }
}
export function rememberDiscovery(s:GameState,x?:Discovery){
  const m=x&&s.members.find(m=>m.id===x.member);
  if(m)m.discovery=x;
}
