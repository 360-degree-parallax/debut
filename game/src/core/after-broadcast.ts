import copy from '../../data/after-broadcast.json';
import type {GameState, TaskOrder} from './model';
import {RULES,type Rules} from './config';
import {note} from './story-mark';
import {derivedTier} from './recognition-state';
import {busyForExtras} from './daily-rhythm';
import programs from '../../data/activity.json';

const levels=['low','mid','high','top'] as const;
const places=['shop','event','music'] as const;
type Show='prerec'|'live'|'radio'|'return'|'revisit';
type Kind=typeof places[number]|Show;
type Air='prerec'|'live'|'radio';
type Moment={day:number;kind:Kind;id:string;lines:string[];show?:string;choice?:number};
export type AfterBroadcast={
  aired:Partial<Record<Air,number>>;
  seen:Record<string,number>;
  visits:Record<string,number>;
  moment?:Moment;
  monitor?:string;
  repeated?:boolean;
  radioDay?:number;
  dohaRadioDay?:number;
  greetingAt?:number;
};
const titles:Record<Kind,string>={
 shop:'단골 가게에서',event:'행사장에서',music:'카페에서 들은 노래',
 prerec:'한쪽만 들린 인사',live:'모니터 한 대',radio:'웃은 사람',return:'한 줄 비워 주세요',revisit:'다시 찾은 방송국'
};
export const afterTitle=(m:Moment)=>titles[m.kind];
export const afterChoices=copy.prerecChoices;
const priority=(kind:Kind)=>kind==='radio'?4:kind==='prerec'?3:kind==='live'?2:places.some(p=>p===kind)?0:1;
const broadcastCooling=(state:AfterBroadcast,day:number)=>Object.entries(state.seen).some(([key,d])=>!key.includes(':')&&day-d<28);
const week=(day:number)=>Math.floor(day/7);
export function latestBroadcast(s:GameState):{kind:Air;at:number}|undefined{
 const log=s.afterBroadcast?.aired;
 if(!log)return;
 return (['prerec','live','radio'] as const).flatMap(kind=>{
   const at=log[kind];
   return at!=null&&at<=s.day*1440+s.minute?[{kind,at}]:[];
 }).sort((a,b)=>b.at-a.at)[0];
}

export function recordAfterBroadcast(s:GameState,R:Rules,order:TaskOrder){
 if(s.opening?.flow!=='fixed4'||order.concurrent||!['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id)))return;
 const task=order.task;
 const album=s.albumShelf?.filter(a=>a.kind!=='member'&&a.day<=s.day).at(-1);
 const place=['care_dinner','act_fansign','field_shoot'].includes(task)?0:
   ['fan_meeting','concert_door','act_showcase'].includes(task)?1:
   album&&['field_escort','rest_out','train_open','song_rehearsal'].includes(task)?2:-1;
 const schedule=s.activity?.sched[s.day];
 const slot=[schedule?.am,schedule?.pm].find(item=>item?.task===task);
 const show=programs.shows.find(x=>x.id===slot?.show);
 const air=task==='act_prerec'&&show?'prerec':task==='act_live'&&show?'live':
   task==='act_variety'&&slot?.label.includes('라디오')&&slot.members.includes('T20')&&order.members.includes('T20')?'radio':undefined;
 const radio=task==='act_variety'&&slot?.label.includes('라디오')&&slot.members.some(id=>order.members.includes(id));
 if(place<0&&!air&&!radio)return;
 const state:AfterBroadcast=(s.afterBroadcast??={aired:{},seen:{},visits:{}});
 const day=s.day;
 const repeat=show&&state.visits[show.id]!=null&&state.visits[show.id]!<day;
 if(radio){
   state.radioDay=day;
   if(slot?.members.includes('T03')&&order.members.includes('T03'))state.dohaRadioDay=day;
 }
 if(!air&&place<0)return;
 if(repeat)state.repeated=true;
 if(air){
   state.aired[air]=day*1440+s.minute;
   if(show)state.visits[show.id]??=day;
 }
 const current=state.moment?.day===day?state.moment:undefined;
 if(current&&(state.seen[current.id]!=null||!air))return;
 const render=(text:string)=>text.replaceAll('{팀}',s.group.name).replaceAll('{앨범}',album?.name??'').replaceAll('{쇼}',show?.name??'');
 if(air){
   const candidates:Show[]=[air];
   if(repeat&&air!=='radio'){
     if(air==='live'&&state.monitor===show?.id)candidates.unshift('revisit');
     candidates.push('return');
   }
   const kind=candidates.find(k=>state.seen[k]==null);
   if(kind&&!broadcastCooling(state,day)&&(!current||priority(kind)>priority(current.kind)))state.moment={day,id:kind,kind,show:show?.id,lines:copy.broadcast[kind].map(render)};
   return;
 }
 const kind=places[place as 0|1|2];
 if(order.members.length&&!['T01','T02','T03','T20'].every(id=>order.members.includes(id)))return;
 const tier=derivedTier(s,R);
 const level=levels[tier];
 if(!level||!kind)return;
 const base=kind+':'+level;
 const lowReturn=tier===0&&state.seen[base]!=null&&day-state.seen[base]!>=14;
 const id=lowReturn?base+':repeat':base;
 if(state.seen[id]!=null||levels.slice(tier+1).some(t=>state.seen[kind+':'+t]!=null))return;
 const previous=lowReturn||tier>0&&state.seen[kind+':'+levels[tier-1]]!=null;
 const text=(previous?copy[`${level}Again` as const]:copy[level])[place];
 if(text)state.moment={day,id,kind,lines:[render(text)]};
}

// A result is only a candidate. Unopened scenes expire at midnight without consuming a first visit.
export function dailyAfter(s:GameState){
 const state=s.afterBroadcast,m=state?.moment;
 if(!state||!m||m.day!==s.day)return;
 if(state.seen[m.id]===s.day)return m;
 if(busyForExtras(s)||s.duo?.some(e=>e.day===s.day))return;
 const growth=m.id.includes(':');
 const opened=Object.entries(state.seen);
 // Count reads, never candidates. Keep near-term mandatory actions independent.
 if(opened.some(([,d])=>s.day-d<14)||!growth&&broadcastCooling(state,s.day))return;
 if(!growth){
   const days=[...new Set([...(s.duo??[]).map(e=>e.day),...(s.studio?.stories??[]).map(e=>e.day)])];
   if(days.some(d=>Math.abs(s.day-d)<=1)||days.filter(d=>week(s.day)===week(d)).length>=2||
     opened.some(([id,d])=>!id.includes(':')&&s.day-d<=1))return;
 }
 return m;
}
export function readAfter(s:GameState){
 const m=dailyAfter(s);
 if(!m||!s.afterBroadcast)return;
 if(s.afterBroadcast.seen[m.id]!==s.day)note(s,RULES,'AFTER/'+m.kind);
 s.afterBroadcast.seen[m.id]=s.day;
 if(m.kind==='live')s.afterBroadcast.monitor=m.show;
}
export function chooseAfter(s:GameState,index:number){
 const m=dailyAfter(s);
 if(m?.kind!=='prerec'||m.choice!=null||!Number.isInteger(index)||!afterChoices[index]||s.afterBroadcast?.seen[m.id]!==s.day)return;
 m.choice=index;
 s.afterBroadcast.greetingAt=s.day*1440+s.minute;
 note(s,RULES,'AFTER/prerec',String(index));
}
