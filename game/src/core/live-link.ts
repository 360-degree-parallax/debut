// 「연습 중에도 LINK가 정한 시각에 온다」(사용자 2026-12-27). 연락은 이미 상태에 시각과 함께 있으므로, 여기서는 화면 시계까지 온 것을 고르고
// 연습 중에 답하면 그 시각에서 실행한다. 고르는 규칙 · 난수 · 하루에 오는 수는 바꾸지 않고, 그날 연습 결과(receipts)는 건드리지 않는다.
import {arrived} from './chat';
import type {Rules} from './config';
import {queued,syncContacts} from './contact-queue';
import {deliverEvents} from './event-run';
import {linkLifeSection} from './link-life';
import {atClock} from './live-clock';
import type {GameState} from './model';

export interface LiveLink{key:string;room:string;at:number;text:string}
const said=(l:{from:string;kind?:string})=>l.from!=='manager'&&l.from!=='system'&&l.kind!=='note'&&l.kind!=='result';

/**
 * 화면 시계(clock)까지 온 오늘의 안 읽은 LINK. 온 차례대로.
 * 하루를 시작하기 전에 와 있던 것은 빼고, 연습이 끝나는 시각(end)부터는 연습 뒤의 연락이다(밤에 만드는 연락의 시각이 end와 같음).
 */
export function liveLinks(s:GameState,R:Rules,clock:number,end:number):LiveLink[]{
  const from=s.day*1440+R.dayStartMinute,to=s.day*1440+Math.min(clock,end),until=s.day*1440+end;
  const inside=(at:number)=>at>from&&at<=to&&at<until;
  const out:LiveLink[]=[];
  for(const t of s.chat?.threads??[]){
    if(t.read||t.kind==='call'||t.kind==='junk'||!inside(t.at)||!arrived(s,t)||linkLifeSection(t)==='archived')continue;
    const line=t.lines.find(said);
    if(line)out.push({key:t.id,room:t.room,at:t.at,text:line.text});
  }
  for(const m of s.inbox){
    const at=m.day*1440+m.minute;
    if(m.read||m.from==='manager'||(m.channel!=='dm'&&m.channel!=='group')||!inside(at)||m.incident&&queued(s,'post:inc:'+m.incident))continue;
    out.push({key:'msg:'+m.id,room:m.channel==='group'?'group':m.from,at,text:m.text});
  }
  return out.sort((a,b)=>a.at-b.at);
}

const liveOf=(s:GameState)=>{
  const ch=s.chat!;
  if(ch.live?.day!==s.day)ch.live={day:s.day,rang:[]};
  return ch.live;
};
/** 알림을 이미 띄웠는가. 새로 고쳐 라이브를 다시 틀어도 두 번 울리지 않는다 */
export const rang=(s:GameState,key:string)=>s.chat?.live?.day===s.day&&s.chat.live.rang.includes(key);
export function markRang(s:GameState,key:string){
  if(!s.chat||rang(s,key))return;
  liveOf(s).rang.push(key);
}

const answers=(s:GameState)=>(s.chat?.threads??[]).reduce((n,t)=>n+t.chosen.length,0)+s.incidents.filter(i=>i.status!=='open').length;
/** 연습 중에 연 대화에서 한 일. 답했으면 뒤에 이어질 연락은 이 시각보다 앞에 오지 않는다 */
export function liveAct(s:GameState,R:Rules,clock:number,f:()=>void){
  const before=answers(s);
  atClock(s,clock,()=>{
    // 방을 열면 그 방의 톡을 모두 읽음으로 바꾼다(Chat). 아직 안 온 뒤 시각의 것은 되돌린다
    const later=s.inbox.filter(m=>!m.read&&m.day===s.day&&m.minute>clock);
    f();
    for(const m of later)m.read=false;
    if(!s.chat||answers(s)===before)return;
    liveOf(s).floor=s.day*1440+clock;
    deliverEvents(s,R);
    syncContacts(s);
  });
}
