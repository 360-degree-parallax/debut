import {dayHeld,dueOf} from './incidents';
import type {GameState} from './model';
import {weekday} from './calendar';
import {arrived} from './chat';
import {talkDay} from './daily-rhythm';

const isLink=(channel:string)=>channel==='dm'||channel==='group';
export function dueLink(s:GameState){
 if(!talkDay(s)||s.day%7<5&&dayHeld(s))return; // 하루씩 진행: 「일이 있는 날」 하나만 창으로, 나머지는 하루 화면에서
 const ids=new Set(s.inbox.filter(m=>m.incident&&isLink(m.channel)).map(m=>m.incident));
 return s.incidents.filter(i=>ids.has(i.uid)&&i.status==='open'&&!i.blocking).sort((a,b)=>a.deadline-b.deadline)[0];
}
export function beforeReply(s:GameState,minutes:number){
 const due=dueLink(s);
 if(!due)return minutes;
 return Math.max(0,Math.min(minutes,due.deadline-s.day*1440-s.minute-1));
}
export function followInfo(s:GameState,room:string,last:number,action:boolean,unread:number){
 const messages=s.inbox.filter(m=>m.incident&&(room==='group'?m.channel==='group':m.channel==='dm'&&m.from===room));
 const events=s.incidents.filter(i=>messages.some(m=>m.incident===i.uid));
 const open=events.filter(i=>i.status==='open').sort((a,b)=>a.deadline-b.deadline)[0];
  const due=open&&dueOf(s,open);
 const thread=s.chat?.threads.filter(t=>t.room===room&&arrived(s,t)).at(-1);
 const finished=thread?.status==='done'||events.some(i=>i.status==='done');
 const day=(at:number)=>'월화수목금토일'[s.calendar?weekday(Math.floor(at/1440),s.calendar):Math.floor(at/1440)%7];
 const clock=(n:number)=>String(n).padStart(2,'0');
 const label=action?'답장 필요':unread?'미열람':finished?'처리 완료':'읽음';
 return {due,label,stamp:last<0?'':day(last)+'요일',until:due==null?'':day(due)+' '+clock(Math.floor(due%1440/60))+':'+clock(due%60)+'까지'};
}
