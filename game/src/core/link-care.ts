// 승재 · 준희 고민 이야기와 연습 빠진 멤버 챙기기 LINK(DEC-416). 새 저장(fixed4)의 데뷔 전에만.
// 원고 = data/link-care.json, 조건 · 효과 = rules linkCare. 보내는 때는 link-life pulseLinkLife(하루 한 통, DEC-237).
// 무엇이 오르는지는 화면에 알리지 않는다. 멤버는 id로만 찾는다.
import script from '../../data/link-care.json';
import {RULES,type Rules} from './config';
import type {ChatThread} from './chat-model';
import type {GameState,MgrAxis} from './model';
import {absNow,ensureChat,isClosed,relStageOf,roomTail} from './chat';
import {queued} from './contact-queue';
import {applyEvent,type Delta} from './events';
import {open as gate,when} from './story-mark';
import {condOk,type Sent} from './moved-due';
import {render} from '../text/josa';
import {solveAbsence} from './absence';

export type StoryId=keyof typeof script.story;
export interface CareEffect{chemi?:number;rapport?:number;guard?:number;stamina?:number;motivation?:number;combi?:number}
export interface LinkCareRules{
  /** 승재 고민이 시작되는 조건: 날 · 관계 단계 이상 · 체력 이하 */
  seungjae:{fromDay:number;stage:number;stamina:number;follow:number;close:number};
  /** 준희 연락 조건: 최근 days일 승재 LINK에 answers번 넘게 답하고 준희에게는 답이 없음 */
  junhee:{days:number;answers:number;follow:number};
  /** 연습 불참 후속: 답한 뒤 after일부터 until일까지, 아직 체력 · 의욕이 선 이하면 */
  absent:{after:number;until:number;stamina:number;motivation:number};
  /** 답이 없으면 조용히 끝나는 날 수 */
  expire:{story:number;absent:number};
  /** 선택지(sj1.home …, absent.rest · absent.coach · absent.silent)마다의 변화 */
  effects:Record<string,CareEffect>;
}
export interface CareState{
  /** step = 마지막으로 보낸 장면, day = 답한 날(답 전에는 보낸 날), end = 더 없음 */
  story?:Partial<Record<'sj'|'jh',{step:number;day:number;end?:boolean}>>;
  /** 연습에 빠진 멤버 → 매니저가 답한 날 */
  absent?:Record<string,number>;
}

const SJ='T01',JH='T20',prefix='care:';
export const isCare=(t:ChatThread)=>!!t.life?.startsWith(prefix);
const live=(s:GameState)=>s.opening?.flow==='fixed4'&&s.company.debutDay==null;
const here=(s:GameState,id:string)=>s.members.some(m=>m.id===id)&&!isClosed(s,id);
const state=(s:GameState):CareState=>(ensureChat(s).life??={used:[]}).care??={};
const dayOf=(t:ChatThread)=>Math.floor(t.at/1440);
const waits=(s:GameState,room:string)=>!!s.chat?.threads.some(t=>t.room===room&&t.status==='wait');
const fill=(s:GameState,text:string)=>render(text,{그룹:s.group.name,회사:s.company.name})??text;

type Page={lines:readonly string[];options:readonly {id:string;label:string;reply:readonly string[]}[]};
function page(t:ChatThread):Page|undefined{
  const key=t.life!.slice(prefix.length);
  if(key==='absent'){
    const A=script.absent,row=A[t.room as 'T01'|'T02'|'T03'|'T20'];
    return row&&{lines:row.lines,options:(['rest','coach'] as const).map(id=>({id,label:A.choices[id],reply:row[id]}))};
  }
  return script.story[key as StoryId];
}

export function careOptions(s:GameState,t:ChatThread):{id:string;label:string;line:boolean}[]{
  if(!live(s)||!here(s,t.room))return [];
  return page(t)?.options.map(o=>({id:'care-'+o.id,label:fill(s,o.label),line:false}))??[];
}

function change(s:GameState,R:Rules,t:ChatThread,key:string,contact:boolean){
  const e=R.linkCare.effects[key]??{},member=t.room,deltas:Delta[]=[];
  for(const axis of ['chemi','rapport','guard'] as MgrAxis[])if(e[axis])deltas.push({kind:'mgr',member,axis,by:e[axis]!});
  for(const stat of ['stamina','motivation'] as const)if(e[stat])deltas.push({kind:'state',member,stat,by:e[stat]!});
  if(e.combi)for(const m of s.members)if(m.id!==member)deltas.push({kind:'pair',a:member,b:m.id,axis:'combi',by:e.combi});
  // 같은 연락은 한 번만 반영(id가 같으면 applyEvent가 건너뜀)
  applyEvent(s,{id:prefix+t.id,day:s.day,minute:s.minute,kind:'evening',deltas,contacts:contact?[{kind:'mgr',member,axis:'rapport'}]:[],memories:[]},R);
}

export function replyCare(s:GameState,t:ChatThread,choice:string,at:number,R:Rules=RULES):boolean{
  const key=t.life!.slice(prefix.length),p=page(t);
  const opt=p?.options.find(o=>'care-'+o.id===choice);
  if(!opt||!live(s)||!here(s,t.room)||t.status!=='wait')return false;
  t.lines.push({at,from:'manager',text:fill(s,opt.label)},...opt.reply.map(text=>({at,from:t.room,text:fill(s,text)})));
  t.chosen.push(choice);t.status='done';t.turn=-1;t.read=true;
  change(s,R,t,key+'.'+opt.id,true);
  if(key==='absent')solveAbsence(s,t.room,opt.id==='rest'?'rest':'talk'); // 되풀이된 불참이면 이 답으로 풀린다
  const row=key==='absent'?undefined:state(s).story?.[key.slice(0,2) as 'sj'|'jh'];
  if(row){row.day=s.day;if(key==='sj3'||key==='jh2')row.end=true;}
  return true;
}

/** 연습 불참 사건에 매니저가 답했을 때(incidents settle) */
export function noteAbsence(s:GameState,member:string):void{
  if(!live(s)||!here(s,member))return;
  (state(s).absent??={})[member]=s.day;
}

/** 떠난 멤버 · 데뷔 뒤의 연락을 치우고, 답 없이 지난 연락을 조용히 끝낸다. */
export function sweepCare(s:GameState,R:Rules):void{
  const ch=s.chat;
  if(!ch?.life?.care)return;
  ch.threads=ch.threads.filter(t=>!(isCare(t)&&t.status==='wait'&&(!live(s)||!here(s,t.room))));
  if(!live(s)){delete ch.life.care;return}
  for(const t of ch.threads){
    if(!isCare(t)||t.status!=='wait'||queued(s,'link:'+t.id))continue;
    const key=t.life!.slice(prefix.length),absent=key==='absent';
    if(s.day<dayOf(t)+R.linkCare.expire[absent?'absent':'story'])continue;
    t.status='ignored';t.turn=-1;t.read=true;
    if(absent)change(s,R,t,'absent.silent',false);
    else{const row=ch.life.care.story?.[key.slice(0,2) as 'sj'|'jh'];if(row)row.end=true;}
  }
}

function send(s:GameState,key:StoryId|'absent',room:string){
  const ch=ensureChat(s),at=Math.max(absNow(s),roomTail(s,room));
  const t:ChatThread={id:'life:'+ch.seq++,tpl:'life:'+prefix+key,life:prefix+key,kind:'life',room,members:[room],at,
    lines:[],turn:0,status:'wait',read:false,chosen:[],vars:{}};
  t.lines=page(t)!.lines.map(text=>({at,from:room,text:fill(s,text)}));
  ch.threads.push(t);
}

/** 오늘 보낼 한 통이 있으면 보낸다. full = 이번 주 생활 연락 두 통을 이미 채움(새 이야기는 시작하지 않고, 이어지는 연락만). */
export function sendCare(s:GameState,R:Rules,trigger:'morning'|'slot'|'night',full:boolean):boolean{
  if(!live(s))return false;
  const C=R.linkCare,care=s.chat?.life?.care;
  for(const [id,day] of Object.entries(care?.absent??{})){
    const m=s.members.find(x=>x.id===id);
    if(!m||s.day>day+C.absent.until){delete care!.absent![id];continue}
    if(s.day<day+C.absent.after)continue;
    if(m.state.stamina>C.absent.stamina&&m.state.motivation>C.absent.motivation){delete care!.absent![id];continue}
    const t={life:prefix+'absent',room:id} as ChatThread;
    if(!here(s,id)||waits(s,id)||!page(t)||!gate(s,'CARE/absent-'+id))continue;
    send(s,'absent',id);delete care!.absent![id];return true;
  }
  const next=(who:'sj'|'jh',room:string,after:number[])=>{
    const row=care?.story?.[who];
    if(!row||row.end||!here(s,room)||waits(s,room))return false;
    const gap=after[row.step-1];
    if(gap===undefined||s.day<row.day+gap)return false;
    row.step++;row.day=s.day;send(s,(who+row.step) as StoryId,room);return true;
  };
  if(next('sj',SJ,[C.seungjae.follow,C.seungjae.close])||next('jh',JH,[C.junhee.follow]))return true;
  if(full||trigger!=='night')return false;
  const open=(who:'sj'|'jh',room:string)=>{
    (state(s).story??={})[who]={step:1,day:s.day};send(s,(who+'1') as StoryId,room);return true;
  };
  const sj=s.members.find(m=>m.id===SJ);
  if(!care?.story?.sj&&sj&&here(s,SJ)&&!waits(s,SJ)&&when(s,'CARE/sj',s.day>=C.seungjae.fromDay)&&sj.state.stamina<=C.seungjae.stamina&&
    relStageOf(s.rel.mgr[SJ],R)>=C.seungjae.stage&&gate(s,'CARE/sj'))return open('sj',SJ);
  if(care?.story?.sj&&!care.story.jh&&here(s,JH)&&!waits(s,JH)&&gate(s,'CARE/jh')){
    const answered=(room:string)=>s.chat!.threads.filter(t=>t.room===room&&t.chosen.length&&dayOf(t)>s.day-C.junhee.days).length;
    if(answered(SJ)>=C.junhee.answers&&!answered(JH))return open('jh',JH);
  }
  return false;
}

/** 옮긴 고민 연락을 오늘 꼭 보낸다. 밤에만 시작한다 */
export function careForce(s:GameState,R:Rules,ev:string,held:boolean):Sent{
  const who=ev.slice(5) as 'sj'|'jh',room=who==='sj'?SJ:JH,C=R.linkCare,care=state(s);
  if(who!=='sj'&&who!=='jh')return false;
  if(care.story?.[who])return 'sent';
  if(!live(s)||!here(s,room)||!condOk(s,ev))return false;
  if(who==='sj'){
    const sj=s.members.find(m=>m.id===SJ)!;
    if(sj.state.stamina>C.seungjae.stamina||relStageOf(s.rel.mgr[SJ],R)<C.seungjae.stage)return false;
  }else{
    const answered=(r:string)=>s.chat!.threads.filter(t=>t.room===r&&t.chosen.length&&dayOf(t)>s.day-C.junhee.days).length;
    if(!care.story?.sj||answered(SJ)<C.junhee.answers||answered(JH))return false;
  }
  if(held||s.phase!=='night'||waits(s,room))return 'wait';
  (care.story??={})[who]={step:1,day:s.day};
  send(s,(who+'1') as StoryId,room);
  return 'sent';
}
