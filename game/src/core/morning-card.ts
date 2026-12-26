// 아침 포토카드(DEC-338): 고른 카드 = 매니저가 가는 곳. 오전 한 곳 · 오후 한 곳을 고르고, 그 연습이 끝나면 그 사람과의 관계가 조금 오른다.
// 혼자 하는 연습은 신뢰도나 호감도, 둘이 나오는 카드는 두 사람의 호흡. 양은 모두 같고 한 사람에게서 일주일에 오르는 횟수를 막는다(rules morningCard).
// 능력치 · 성공 확률은 바꾸지 않는다. 난수 · 화면을 쓰지 않는다. 방법 이름과 말풍선은 data/morning-card.json.
import {pairKey,type GameState,type TaskOrder} from './model';
import type {Rules} from './config';
import type {StudioState} from './studio';
import {actFor,type Focus} from './week-blocks';
import {applyEvent} from './events';
import {adjustRapport} from './recognition-state';
import {bundle,type Half} from './week-grid';
import {burstToday,syncOf} from './duo-practice';
import {fresh,hear} from './member-practice';
import {dayDetail,roomsOf,type HalfDetail,type Room,type Visit} from './morning-detail';
import {isCare,isDesk,managerAway} from './care';
import DATA from '../../data/morning-card.json';

export const CARD_TEXT=DATA.ui;
export type Axis='rapport'|'chemi'|'sync';
/** 오전 · 오후에 고른 카드의 id */
export type Picks=Partial<Record<Half,string>>;
export interface PhotoCard{
  id:string;
  /** 카드에 나오는 사람 */
  who:string[];
  /** 그때 같은 방에 있는 사람(단체 연습이면 넷) */
  room:string[];
  name:string;task:string;focus?:Focus;
  rel?:Axis;
  /** 이번에 가면 오르는가(이번 주 몫을 다 채웠으면 아님) */
  gain:boolean;
  /** 지금 값과 다녀온 뒤의 값(호흡은 칸 수). 둘이 연습은 연습만으로도 오르는 한 칸이 들어 있음 */
  from:number;to:number;
  say?:{who:string;text:string;key:string};
}
export interface HalfCards{
  half:Half;
  /** pick = 셋 가운데 고름 · fixed = 갈 곳이 정해짐 · none = 쉬는 칸 */
  kind:'pick'|'fixed'|'none';
  name:string;place:Visit['place'];cards:PhotoCard[];detail:HalfDetail;
}
type Method={name:string;rel:string};
const SOLO=DATA.solo as Record<Focus,Method[]>,PAIR=DATA.pair as Record<Focus,string[]>,TEAM=DATA.team as Record<string,string[]>;
/** 혼자 하는 연습 이름의 차례(1부터). 그 종목에 없는 이름은 0 */
export const methodNo=(focus:Focus,name?:string)=>name?SOLO[focus].findIndex(m=>m.name===name)+1:0;
/** 넷이 함께하는 날(DEC-407)의 오전 준비 · 오후 본 일. 활동 id → 반나절 → 이름 */
interface Together{name:string;look:Focus}
const TOGETHER=DATA.together as unknown as Record<string,Record<Half,Together[]>|undefined>;
const togetherOf=(act:string)=>act.startsWith('_')?undefined:TOGETHER[act];
/** 진행 화면에서 그 일에 쓰는 그림의 종류. 함께하는 날의 일이 아니면 undefined */
export const togetherLook=(name?:string):Focus|undefined=>name?Object.keys(TOGETHER).flatMap(k=>{const x=togetherOf(k);return x?[...x.am,...x.pm]:[]}).find(x=>x.name===name)?.look:undefined;
const SAY=DATA.say as Record<string,Method&{focus:Focus;text:string}|undefined>;
const SAY_PAIR=DATA.sayPair as Record<string,{focus:Focus;name:string;who:string;text:string}|undefined>;
const weekOf=(day:number)=>Math.floor(day/7);
const people=(v:Visit)=>v.who??v.ids;

/** 이번 주에 이 사람에게서 이미 오른 횟수(짝도 두 사람 모두에게 한 번) */
export const gainsThisWeek=(s:GameState,id:string,extra:readonly string[]=[])=>
  (s.visits??[]).filter(v=>v.gain&&weekOf(v.day)===weekOf(s.day)&&people(v).includes(id)).length+extra.filter(x=>x===id).length;
/** 호흡은 마지막 한 칸을 남겨 두고 오른다. 마지막 칸은 둘이 연습으로만 찬다 */
const syncRoom=(s:GameState,R:Rules,[a,b]:readonly string[])=>!burstToday(s,R,a!,b!)&&syncOf(s,R,a!,b!)<R.duoPractice.max-1;

/** 마지막으로 곁에 있던 날. 오래 못 본 사람이 앞에 온다 */
const lastSeen=(s:GameState,ids:readonly string[])=>Math.max(-1,...(s.visits??[]).filter(v=>v.done&&v.day<s.day&&ids.every(id=>people(v).includes(id))).map(v=>v.day));
const turn=(n:number,len:number)=>((n%len)+len)%len;

type Draft=Omit<PhotoCard,'gain'|'from'|'to'|'id'>;
/** 한 사람의 카드. 하고 싶은 말이 남아 있으면 그 연습으로, 아니면 날마다 다른 방법으로 */
function soloCard(s:GameState,id:string,focus:Focus,task:string,half:Half,used:Set<string>):Draft{
  const said=SAY[id],key='card:'+id,i=s.members.findIndex(m=>m.id===id),list=SOLO[focus];
  if(said?.focus===focus&&!used.has(said.name)&&fresh(s,key)){
    used.add(said.name);
    return {who:[id],room:[id],name:said.name,rel:said.rel as Axis,task,focus,say:{who:id,text:said.text,key}};
  }
  const from=s.day*2+i*3+(half==='pm'?1:0),m=list.map((_,k)=>list[turn(from+k,list.length)]!).find(x=>!used.has(x.name))??list[turn(from,list.length)]!;
  used.add(m.name);
  return {who:[id],room:[id],name:m.name,rel:m.rel as Axis,task,focus};
}
function pairCard(s:GameState,ids:[string,string],names:string[],task:string,room:string[],focus:Focus|undefined,may:(f:Focus)=>boolean,half:Half,used:Set<string>):Draft{
  const pk=pairKey(...ids),said=SAY_PAIR[pk],key='card:'+pk;
  if(said&&may(said.focus)&&!used.has(said.name)&&fresh(s,key)&&s.memberPractice?.pairs?.seen[pk]===undefined){
    used.add(said.name);
    return {who:ids,room,name:said.name,rel:'sync',task,focus,say:{who:said.who,text:said.text,key}};
  }
  const from=s.day+s.members.findIndex(m=>m.id===ids[0])+s.members.findIndex(m=>m.id===ids[1])+(half==='pm'?1:0);
  const name=names.map((_,k)=>names[turn(from+k,names.length)]!).find(x=>!used.has(x))??names[turn(from,names.length)]!;
  used.add(name);
  return {who:ids,room,name,rel:'sync',task,focus};
}
/** 오래 못 본 짝부터 셋. 첫 짝에 없는 둘을 다음에 둬서 넷이 모두 보인다 */
function threePairs(s:GameState,R:Rules,half:Half):[string,string][]{
  const all=s.members.flatMap((a,i)=>s.members.slice(i+1).map((b):[string,string]=>[a.id,b.id]));
  const from=turn(s.day+(half==='pm'?3:0),all.length||1);
  const rows=[...all.slice(from),...all.slice(0,from)].map(ids=>({ids,full:!syncRoom(s,R,ids),last:lastSeen(s,ids)}))
    .sort((a,b)=>Number(a.full)-Number(b.full)||a.last-b.last).map(x=>x.ids);
  const first=rows[0],rest=first&&rows.slice(1).find(x=>!x.some(id=>first.includes(id)));
  return [...new Set([first,rest,...rows])].filter((x):x is [string,string]=>!!x).slice(0,R.morningCard.cards);
}

/** 오늘 오전 · 오후의 카드. picks는 이번 주 몫을 미리 셈하는 데만 쓰고, 카드 목록은 고르는 동안 바뀌지 않는다. */
export function dayCards(s:GameState,w:StudioState,R:Rules,picks:Picks={}):HalfCards[]{
  const details=dayDetail(s,w,R),rooms=roomsOf(s,w,R),used=new Set<string>(),out:HalfCards[]=[];
  const everyone=s.members.map(m=>m.id),planned:string[]=[],ahead:Record<string,number>={};let early:string[]=[];
  for(const d of details){
    const {half,job}=d,base={half,name:d.name,detail:d};
    const act=job&&(d.kind==='content'||d.kind==='rest')&&!job.card?actFor(s,R,job):'',day=togetherOf(act);
    if(!job||d.kind==='rest'&&!day){out.push({...base,kind:'none',place:'practice',cards:[]});continue}
    const drafts=day?togetherOfHalf(s,R,d,act,used):draftsOf(s,R,d,rooms,early,used);
    if(d.kind==='solo')early=drafts.map(x=>x.who[0]!);
    const kind=day||d.kind==='solo'||d.kind==='lesson'||d.kind==='duo'||d.kind==='team'?'pick' as const:'fixed' as const;
    const place:Visit['place']=d.kind==='company'?'company':managerAway(job)?isCare(job.task)?'care':'field':'practice';
    const cards=drafts.map((x):PhotoCard=>{
      const free=x.who.every(id=>gainsThisWeek(s,id,planned)<R.morningCard.perWeek),id=x.who.join('|');
      if(x.rel==='sync'){
        // 둘이 연습은 온종일 하나라, 연습으로 오르는 한 칸은 오전에만 셈한다
        const [a,b]=x.who as [string,string],now=ahead[id]??syncOf(s,R,a,b),step=d.kind==='duo'&&ahead[id]===undefined?1:0;
        const gain=free&&!burstToday(s,R,a,b)&&now+step<R.duoPractice.max-1;
        return {...x,id,gain,from:now,to:Math.min(R.duoPractice.max,now+step+(gain?R.morningCard.sync:0))};
      }
      const rel=x.rel&&s.rel.mgr[x.who[0]!],from=ahead[id+x.rel]??(rel&&(x.rel==='rapport'||x.rel==='chemi')?rel[x.rel]:0);
      const by=x.rel==='rapport'?adjustRapport(R,from,R.morningCard.by):R.morningCard.by;
      return {...x,id,gain:!!x.rel&&free,from,to:x.rel&&free?Math.min(100,from+by):from};
    });
    out.push({...base,kind,place,cards});
    const mine=cards.find(c=>c.id===picks[half]);
    if(mine?.gain){planned.push(...mine.who);ahead[mine.rel==='sync'?mine.id:mine.id+mine.rel]=mine.to}
  }
  return out;
  /** 짝 셋이 그 반나절에 맡은 일. 듀엣 영상 날은 찍는 짝과, 자체 콘텐츠를 만드는 나머지 둘 */
  function togetherOfHalf(s:GameState,R:Rules,d:HalfDetail,act:string,used:Set<string>):Draft[]{
    const job=d.job!,film=bundle(job).find(x=>x.duoSync),pair=film&&[film.members[0]!,film.duoSync!.with] as [string,string];
    const rest=pair&&everyone.filter(id=>!pair.includes(id)) as [string,string]|undefined;
    const list:[[string,string],string][]=pair&&rest?.length===2?[[pair,'duovideo'],[rest,'letter']]:threePairs(s,R,d.half).map(ids=>[ids,act]);
    return list.map(([ids,act],i)=>{
      const names=togetherOf(act)![d.half],from=turn(s.day+i,names.length);
      const name=(names.map((_,k)=>names[turn(from+k,names.length)]!).find(x=>!used.has(x.name))??names[from]!).name;
      used.add(name);
      const own=bundle(job).find(x=>x.members.some(id=>ids.includes(id)))??job;
      return {who:ids,room:pair?[...ids]:everyone,name,rel:'sync',task:own.task};
    });
  }
  function draftsOf(s:GameState,R:Rules,d:HalfDetail,rooms:Room[],early:string[],used:Set<string>):Draft[]{
    const job=d.job!,parts=bundle(job).filter(x=>!isDesk(x));
    if(d.kind==='duo')return rooms.map(r=>pairCard(s,r.ids,PAIR[r.focus],job.task,[...r.ids],r.focus,f=>f===r.focus,d.half,used));
    if(d.kind==='team'){
      const act=d.job!.task==='song_rehearsal'?'rehearsal':'all',may=(f:Focus)=>act==='rehearsal'?f==='vocal':job.approach!=='order'||f==='dance';
      return threePairs(s,R,d.half).map(ids=>pairCard(s,ids,TEAM[act]!,job.task,everyone,undefined,may,d.half,used));
    }
    if(d.kind==='solo'||d.kind==='lesson'){
      const o=s.memberPractice?.offer,own=o?.choice==='solo'&&o.week===weekOf(s.day)&&o.done===undefined&&d.foci[o.who]===o.focus?o.who:undefined;
      const turnOf=(id:string)=>turn(s.members.findIndex(m=>m.id===id)-s.day,s.members.length);
      const order=[...s.members.map(m=>m.id)].filter(id=>d.foci[id]).sort((a,b)=>
        Number(b===d.lead&&d.kind==='lesson')-Number(a===d.lead&&d.kind==='lesson')||Number(b===own)-Number(a===own)||
        Number(early.includes(a))-Number(early.includes(b))||lastSeen(s,[a])-lastSeen(s,[b])||turnOf(a)-turnOf(b));
      return order.slice(0,R.morningCard.cards).map(id=>{
        const x=parts.find(p=>p.members[0]===id)!,c=soloCard(s,id,d.foci[id]!,x.task,d.half,used);
        return x.task==='lesson_ext'?{...c,name:d.name,say:undefined}:c;
      });
    }
    const ids=[...new Set(job.members.length&&(d.kind==='company'||managerAway(job))?job.members:parts.flatMap(x=>x.members))];
    const all=ids.length?ids:everyone;
    return [{who:all,room:all,name:d.name,task:job.task}];
  }
}
/** 처음 골라 두는 카드: 약속 · 둘이 정한 연습이 있는 방이 먼저, 나머지는 첫 장. 둘이 연습 날은 오전 · 오후 모두 그 방(다른 방을 고르면 두 짝을 다 본다) */
export function defaultPicks(s:GameState,list:HalfCards[],promised?:readonly string[]):Picks{
  const out:Picks={},week=weekOf(s.day),pair=s.memberPractice?.pairs?.offer,one=s.memberPractice?.offer;
  const own=pair?.choice==='see'&&pair.done===undefined&&pair.week===week?pair.key:one?.choice==='pair'&&one.with&&one.done===undefined&&one.week===week?pairKey(one.who,one.with):undefined;
  for(const h of list){
    const first=h.cards.find(c=>promised?.length&&c.who.join()===promised.join())??h.cards.find(c=>c.who.length===2&&own===pairKey(c.who[0]!,c.who[1]!))??h.cards[0];
    if(first)out[h.half]=first.id;
  }
  return out;
}

/** 고른 카드대로 오늘 갈 곳. 쉬는 칸에는 가지 않는다 */
export function cardVisits(s:GameState,w:StudioState,R:Rules,picks:Picks):Visit[]{
  return dayCards(s,w,R,picks).flatMap((h):Visit[]=>{
    const c=h.cards.find(c=>c.id===picks[h.half])??(h.kind==='fixed'?h.cards[0]:undefined);
    if(!c)return [];
    const chosen=h.kind==='pick';
    return [{day:s.day,half:h.half,place:h.place,ids:[...c.room],...(c.room.join()===c.who.join()?{}:{who:[...c.who]}),task:c.task,
      source:chosen?'chosen':h.place==='practice'?'usual':'plan',...(c.focus?{focus:c.focus}:{}),...(chosen&&c.rel?{rel:c.rel}:{}),...(chosen?{name:c.name}:{})}];
  });
}
/** 카드를 정하고 하루를 시작할 때: 들은 말은 한동안 다시 나오지 않는다 */
export function hearCards(s:GameState,w:StudioState,R:Rules,picks:Picks):void{
  for(const c of dayCards(s,w,R,picks).flatMap(h=>h.cards.filter(c=>c.id===picks[h.half])))if(c.say)hear(s,c.say.key);
}
/** 찾아간 연습이 끝났을 때 한 번(studio.recordStudio → visitDone). 둘이 연습은 그 짝의 일이 끝난 뒤라야 호흡 계산이 섞이지 않는다 */
export function settleVisit(s:GameState,R:Rules,v:Visit,order:Pick<TaskOrder,'members'>):void{
  const who=people(v);
  if(!v.rel||v.gain!==undefined||order.members.length&&!order.members.some(id=>who.includes(id)))return;
  v.gain=false;
  if(!who.every(id=>s.members.some(m=>m.id===id)&&gainsThisWeek(s,id)<R.morningCard.perWeek))return;
  if(v.rel==='sync'){
    const [a,b]=who as [string,string];
    if(!syncRoom(s,R,[a,b]))return;
    const e=((s.duoSync??={})[pairKey(a,b)]??={n:0,day:-1});
    e.n=Math.min(R.duoPractice.max-1,e.n+R.morningCard.sync);
  }else applyEvent(s,{id:`d${v.day}:visit.${v.half}`,day:s.day,minute:s.minute,kind:'visit',
    deltas:[{kind:'mgr',member:who[0]!,axis:v.rel,by:R.morningCard.by}],contacts:[],memories:[]},R);
  v.gain=true;
}
/** 오늘 다녀와서 오른 것(밤 기록) */
export const gainsOn=(s:GameState,day:number)=>(s.visits??[]).filter(v=>v.day===day&&v.gain).map(v=>({who:people(v),rel:v.rel!}));
export const cardOf=(h:HalfCards,picks:Picks)=>h.cards.find(c=>c.id===picks[h.half])??(h.kind==='fixed'?h.cards[0]:undefined);
