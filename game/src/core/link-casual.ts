import {notBefore} from './chat-model';
import {originalMin} from './original-min';
import endings from '../../data/link-casual-end.json';
import bank from '../../data/link-casual.json';
import type {GameState} from './model';
import type {ChatThread} from './chat-model';
import {workToday,partOf} from './link-scenes';
import {hashStr} from './rng';
import {RULES} from './config';
import {movedAt,note,open} from './story-mark';
import {condOk,type Sent} from './moved-due';
import {phaseFits} from './story-phase';

export type CasualAxis = 'ops' | 'search' | 'work' | 'upload';
export type CasualRow = {
  id:string; room:string; lines:string[][];
  options?:string[][]; tasks?:string[]; after?:string; days?:number;
  aside?:string; close?:boolean;
  /** 상태 기반 분기(고정 날짜/주차 대신 엔진 상태 사용) */
  era?:'pre'|'post'|'any';
  /** era === 'pre'일 때 storyPhase(s, RULES)와 대조 */
  phase?:'p1'|'p2'|'p3';
  /** era === 'post'일 때 데뷔일 기준 경과일 [최소, 최대?] */
  postDays?:[number,number?];
  /** 공계 게시·공개 이력 필요 여부 */
  requiresPublic?:boolean;
  /** 최소 그룹 팬덤 규모 */
  minFans?:number;
  /** 같은 축 7일 쿨다운 가드 */
  axis?:CasualAxis;
  /** 통합·보류 후보는 발동 제외 */
  status?:'active'|'merge_candidate'|'hold';
};
const rows:CasualRow[]=bank as CasualRow[];
/** 글이 저녁 · 밤을 말하는 안부가 올 수 있는 가장 이른 분(양치 · 야식) */
const from:Record<string,number>={g31:19*60+10};
const lookup=new Map(rows.map(r=>[r.id,r]));
const cast=['T01','T02','T03','T20'];
const prefix='casual:';
export const AXIS_COOLDOWN=7;
const minute=(s:GameState)=>s.day*1440+s.minute;
const last=(t:ChatThread)=>t.lines.at(-1)?.at??t.at;
const busy=(s:GameState,room:string)=>s.chat!.closed[room]!==undefined||
  s.chat!.threads.some(t=>t.room===room&&t.status==='wait')||
  s.inbox.some(m=>(room==='group'?m.channel==='group':m.channel==='dm'&&m.from===room)&&
    m.incident&&s.incidents.some(i=>i.uid===m.incident&&i.status==='open'));

/** 108주가 끝나는 날까지. 못 나온 원고가 8주에서 끊기지 않게 한다 */
const inDays=(s:GameState)=>s.day>=2&&s.day<756;
/** 아직 데뷔 전이라야 맞는 말(사인을 이제 만드는 중 · 회사에 연예인이 있냐는 동생) */
const before=new Set(['p08','p20']);
const debuted=(s:GameState)=>typeof s.company.debutDay==='number'&&s.day>=s.company.debutDay;
const daysSinceDebut=(s:GameState)=>debuted(s)?s.day-(s.company.debutDay as number):-1;
const hasPublicPost=(s:GameState)=>debuted(s)&&((s.feed?.posts?.length??0)>0);
const castAlive=(s:GameState,r:CasualRow)=>r.lines.every(([who])=>s.members.some(m=>m.id===who));

/** 상태 기반 발동 가드: 데뷔 여부·페이즈·데뷔 후 경과일·공개 이력·팬덤·화자 재적·보류 여부 */
export function casualStateFits(s:GameState,r:CasualRow):boolean{
  if(r.status==='hold'||r.status==='merge_candidate')return false;
  if(!castAlive(s,r))return false;
  const isDebut=debuted(s);
  const era=r.era??(before.has(r.id)?'pre':'any');
  if(era==='pre'){
    if(isDebut)return false;
    if(r.phase&&!phaseFits(r.phase,s,RULES))return false;
  }else if(era==='post'){
    if(!isDebut)return false;
    if(r.postDays){
      const d=daysSinceDebut(s);
      if(d<r.postDays[0])return false;
      if(r.postDays[1]!==undefined&&d>r.postDays[1])return false;
    }
  }
  if(r.requiresPublic&&!hasPublicPost(s))return false;
  if(r.minFans!==undefined&&(s.group.fandom??0)<r.minFans)return false;
  return true;
}

/** 실제로 울리는 전화. 답할 LINK를 기다리느라 아직 안 울리는 전화는 다른 안부를 막지 않는다 */
const ringing=(s:GameState)=>{const c=s.chat?.call;return c?.status==='live'||c?.status==='ring'&&!c.waitingForLink;};
const evOf=(id:string)=>'CASUAL/'+id.replace(/^end:(.+)$/,'$1-end');
// 툴에서 옮긴 안부가 하나라도 있으면 원래 기간 밖에서도 본다. 안 옮긴 것은 줄마다 기간을 다시 본다.
function ready(s:GameState){
  return !!s.chat&&s.firstWeek08?.free&&(inDays(s)||rows.some(r=>movedAt(evOf(r.id))))&&!s.pendingScene&&
    !ringing(s)&&cast.some(id=>s.members.some(m=>m.id===id));
}

// A reply is a courtesy, never a 'wait' ticket. A newer conversation supersedes it.
export function casualOptions(s:GameState,room:string){
  if(!ready(s)||busy(s,room))return;
  const ch=s.chat!,now=minute(s);
  const t=ch.threads.filter(x=>x.room===room&&x.vars.casual).at(-1);
  if(!t||t.chosen.length||t.at>now||Math.floor(t.at/1440)!==s.day)return;
  if(!inDays(s)&&!movedAt(evOf(t.vars.casual!)))return;
  if(ch.threads.some(x=>x!==t&&x.room===room&&last(x)>=t.at)||
     s.inbox.some(m=>m.channel==='dm'&&m.from===room&&m.day*1440+m.minute>=t.at))return;
  const options=lookup.get(t.vars.casual!)?.options;
  return options?.map(([label],index)=>({thread:t.id,index,label:label!}));
}

export function answerCasual(s:GameState,id:string,index:number){
  const t=s.chat?.threads.find(x=>x.id===id);
  if(!t||casualOptions(s,t.room)?.[index]?.thread!==id)return false;
  const [text,reply]=lookup.get(t.vars.casual!)!.options![index]!;
  const at=minute(s);
  t.lines.push({from:'manager',at,text:text!},{from:t.room,at,text:reply!});
  t.chosen.push(String(index));
  t.read=true;
  note(s,RULES,'CASUAL/'+t.vars.casual,String(index));
  return true;
}

// 전날 마지막으로 답할 수 있었던 안부만 다음 날 개인 연락 한 자리에 놓는다.
// 결말을 따로 보내지 않는 소재는 새 일상 대화로 넘어간다.
function yesterday(s:GameState,blocked:Set<string>):CasualRow|undefined {
  const ch=s.chat!;
  for(const room of cast){
    if(blocked.has(room)||!s.members.some(m=>m.id===room))continue;
    const t=ch.threads.filter(x=>x.room===room).at(-1);
    const id=t?.vars.casual;
    if(!t || !id || t.chosen.length || Math.floor(t.at/1440)!==s.day-1 || !Object.hasOwn(endings,id))continue;
    if(!inDays(s)&&!movedAt(evOf(id)))continue;
    if(s.inbox.some(m=>m.channel==='dm'&&m.from===room&&m.day*1440+m.minute>=t.at))continue;
    const text=endings[id as keyof typeof endings];
    return {room,id:'end:'+id,lines:text.split('\n').map(line=>[room,line])};
  }
}

/** 옮긴 안부를 오늘 꼭 보낸다(시간대 창 · 하루 방 몫 · 순서는 건너뜀) */
export function casualForce(s:GameState,ev:string):Sent{
  const r=lookup.get(ev.slice(7)),ch=s.chat;
  if(!r||!ch)return false;
  if(ch.used[prefix+r.id]!==undefined)return 'sent';
  if(!s.firstWeek08?.free||!casualStateFits(s,r)||ch.closed[r.room]!==undefined||
     r.lines.some(([who])=>ch.closed[who!]!==undefined)||!condOk(s,ev)||r.close&&(s.rel.mgr[r.room]?.rapport??0)<originalMin(s,ev,r.room,'rapport',48)||
     r.tasks&&!workToday(s).some(j=>r.tasks!.includes(j.task)&&r.lines.every(([who])=>partOf(j,who!)))||
     r.aside&&!ch.threads.some(t=>t.vars.casual===r.aside&&t.at>=s.day*1440&&t.at+15<=minute(s))||
     r.after&&!ch.threads.some(t=>t.room===r.room&&
       (t.vars.daily===r.after?t.chosen.includes('daily-0'):t.vars.casual===r.after&&t.chosen.includes('0'))&&
       s.day-Math.floor(last(t)/1440)>=(r.days??2)))return false;
  if(s.pendingScene||ringing(s)||busy(s,r.room))return 'wait';
  const at=notBefore(s.day,Math.max(minute(s),...ch.threads.filter(t=>t.room===r.room).map(t=>last(t)+1)),from[r.id]??0);
  const lines=r.lines.map(([from,text])=>({from:from!,text:text!,at}));
  ch.threads.push({id:prefix+s.day+':moved:'+r.id,tpl:prefix+r.id,room:r.room,kind:r.room==='group'?'group':'member',
    members:[...new Set(lines.map(l=>l.from))],lines,at,turn:-1,status:'read',read:false,chosen:[],vars:{casual:r.id}});
  ch.used[prefix+r.id]=s.day;
  ch.used[prefix+'last:'+r.room]=s.day;
  if(r.axis)ch.used[prefix+'axis:'+r.axis]=s.day;
  return 'sent';
}

// Each window can deliver once. No progression RNG, quota, action ticket or message sequence is consumed.
export function pulseCasual(s:GameState){
  if(!ready(s)||!['morning','running','night'].includes(s.phase))return;
  const ch=s.chat!,day=s.day,start=day*1440,now=minute(s);
  const today=ch.threads.filter(t=>t.vars.casual&&t.at>=start);
  const jobs=workToday(s);
  const windows=['group','personal','activity','aside','extra','evening'] as const;
  const hours=[8,10,13,15,17,19];
  // 옮긴 날과 조건은 여섯 시간대에서 같아 부를 때마다 연락 하나에 한 번만 본다.
  const gate=new Map<string,boolean>();
  const allowed=(id:string)=>{
    let ok=gate.get(id);
    if(ok===undefined)gate.set(id,ok=open(s,'CASUAL/'+id,'main',inDays(s)));
    return ok;
  };
  for(const [i,slot] of windows.entries()){
    const key=prefix+day+':'+slot;
    const at=start+hours[i]!*60+hashStr(s.group.name+key)%30;
    if(today.some(t=>t.id===key)||now<at&&s.phase!=='night')continue;
    const group=slot==='group'||slot==='extra';
    if(slot==='extra'&&day%2!==0)continue; // 오후 단톡은 하루걸러
    const blocked=new Set(['group',...cast].filter(room=>busy(s,room)));
    const seen=(room:string)=>today.filter(t=>t.room===room).length;
    const recent=(room:string)=>ch.used[prefix+'last:'+room]??-1;
    const candidates=rows.filter(r=>{
      if(ch.used[prefix+r.id]!==undefined||blocked.has(r.room)||!casualStateFits(s,r)||
         r.lines.some(([who])=>ch.closed[who!]!==undefined)||!allowed(r.id))return false;
      if(r.axis){
        const lastAxis=ch.used[prefix+'axis:'+r.axis];
        if(lastAxis!==undefined&&day-lastAxis<AXIS_COOLDOWN)return false;
      }
      if(r.close&&(s.rel.mgr[r.room]?.rapport??0)<originalMin(s,'CASUAL/'+r.id,r.room,'rapport',48))return false;
      if(r.room!=='group'&&seen(r.room)>=2)return false;
      if(r.tasks)return slot==='activity'&&jobs.some(j=>r.tasks!.includes(j.task)&&r.lines.every(([who])=>partOf(j,who!)));
      if(r.aside)return slot==='aside'&&today.some(t=>t.vars.casual===r.aside&&t.at+15<=now);
      if(r.after)return slot==='evening'&&
        !(r.after.endsWith('-08')&&ch.threads.some(t=>t.vars.daily===r.room+'-09'))&&
        ch.threads.some(t=>t.room===r.room&&
        (t.vars.daily===r.after?t.chosen.includes('daily-0'):t.vars.casual===r.after&&t.chosen.includes('0'))&&
        day-Math.floor(last(t)/1440)>=(r.days??2));
      if(group)return r.room==='group';
      return r.room!=='group'&&(slot==='personal'||slot==='evening'&&day%8===0);
    });
    // Reserve the evening for promises. Prefer a member who has been quiet.
    const rank=(r:CasualRow)=>(r.after?0:100)+recent(r.room);
    candidates.sort((a,b)=>rank(a)-rank(b)||hashStr(key+a.id+s.group.name)-hashStr(key+b.id+s.group.name));
    const row=(slot==='personal'?yesterday(s,blocked):undefined)??candidates[0];
    if(!row)continue;
    const room=row.room;
    let time=Math.max(Math.min(now,at),...today.filter(t=>t.at<=now).map(t=>t.at+15),
      ...ch.threads.filter(t=>t.room===room&&last(t)<=now).map(t=>last(t)+1));
    if(time>now)continue;
    time=notBefore(day,time,from[row.id]??0);
    const lines=row.lines.map(([from,text])=>({from:from!,text:text!,at:time}));
    const t:ChatThread={id:key,tpl:prefix+row.id,room,kind:room==='group'?'group':'member',
      members:[...new Set(lines.map(l=>l.from))],lines,at:time,turn:-1,status:'read',read:false,
      chosen:[],vars:{casual:row.id}};
    ch.threads.push(t);
    today.push(t);
    ch.used[prefix+row.id]=day;
    ch.used[prefix+'last:'+room]=day;
    if(row.axis)ch.used[prefix+'axis:'+row.axis]=day;
  }
}
