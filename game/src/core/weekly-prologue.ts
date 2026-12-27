// 이야기 장면의 자리와 글: 언제 나오는가는 data/event-days.json 한 표(장면마다 한 줄), 놓인 날에 맞게 고치는 말은 data/event-copy.json. 본문은 원고 그대로 둔다.
import days from '../../data/event-days.json';
import copy from '../../data/event-copy.json';
import reviewed from '../../data/week1-review.json';
import one from '../../data/day1-practice.json';
import final from '../../data/first-team-final.json';
import type {GameState} from './model';
import {tutCond,tutScene,type TutLine,type TutScene} from './tutscene';
import {byRank,dueScenes,isEvent,isPeriod,ready,type Place,type Spot} from './event-run';
import {RULES} from './config';
import {baseId,copies} from './event-expand';
import {DB,eventOf} from './stat';
import {open} from './story-mark';
import {firstRehearsal,rehearsalLines} from './first-rehearsal';
import {firstWeekend} from './first-week08';
import {read} from './weekly-scripts';

export type {Place,Spot};
type Lists=Record<string,string[]>;
// 언제나 부를 때 읽는다(테스트 플레이와 시험이 표를 제자리에서 바꾼다)
const table=days.scenes as Record<string,Place>;
const edits=copy.edits as Record<string,Record<string,string>>,lead=copy.lead as Lists;

export const WEEK1_FLAG='w1.day',WEEK4_FLAG='w4.day',WEEK8_FLAG='w8.day';
const flag=(s:GameState,k:string)=>s.opening?.t4?.flags?.[k];
const seen=(s:GameState,id:string)=>flag(s,'s:'+id)==='1';
/** 이 저장이 새 순서로 첫 주를 시작했는가(DEC-391). 그 전에 시작한 저장은 옛 순서(2주차 월요일)를 끝까지 따른다 */
export const week1Day=(s:GameState)=>!!flag(s,WEEK1_FLAG);
// 저장·선택 키는 그대로 두고 본편 달력만 분리한다. 0은 첫 월요일.
export const weekly=(s:GameState)=>!!s.firstWeek08?.free;
export const greetingDay=(s:GameState)=>weekly(s)?32:4;
export const lunchDay=(s:GameState)=>weekly(s)?40:5;
export const ticketDay=(s:GameState)=>weekly(s)?48:6;
export const weekLabel=(week:number)=>'WEEK '+String(week).padStart(2,'0');
export function episode(id:string){
  if(/^w\d+\./.test(id)||/^w\d{2}/.test(id))return Number(/^w(\d+)/.exec(id)![1]);
  if(id==='d1.greet')return 3;
  if(/^d3\.(time-a|time-b|front|none)$/.test(id))return 2;
  if(id==='d2.doha'||id==='b.drama')return 4;
  if(id==='b.handover'||id==='b.ticket')return 2;
  return Number(/^d([1-7])\./.exec(id)?.[1]??1);
}

// ── 나올 수 있는가 ──
/** 나눠 낸 조각 → 원래 장면. 원래 id는 저장 · 고르기 열쇠라 답이 있는 쪽에 남긴다 */
const parts:Record<string,string>={'w2.brow':'w02.lesson','w3.files':'d3.files','w3.retake':'d3.files','w4.intro':'d4.morning','w8.pay':'w08','w8.again':'w08'};
/** 이 저장이 그 장면을 나눠 읽는가. 나누기 전에 통째로 읽은 저장은 다시 읽지 않는다 */
function split(s:GameState,source:string){
  if(!seen(s,source))return true;
  if(source==='w08')return !!flag(s,WEEK8_FLAG);
  return source==='d4.morning'?!!flag(s,WEEK4_FLAG):seen(s,source==='d3.files'?'w3.files':'w2.brow');
}
export function sceneOpen(s:GameState,id:string):boolean{
  if(isEvent(id))return eventOf(id)?.kind==='장면'&&(ready(s,id)||s.story?.seen[id]===s.day);
  // 고른 답이 조건을 깨도 읽던 장면은 끝까지 읽는다
  if(!open(s,'TUT/'+id)&&!Object.keys(s.opening?.t4?.flags??{}).some(k=>k==='s:'+id||k.startsWith('c:'+id+'.')))return false;
  if(id==='w08'||parts[id]==='w08')return (!!s.opening?.t4?.script||!!s.firstWeek08?.edition)&&(id!=='w8.pay'||!seen(s,'w08'))&&split(s,'w08');
  if(id==='w07.side-route')return seen(s,'w05.side-train');
  if(parts[id])return split(s,parts[id]!);
  if(id==='d3.front')return flag(s,'junhee.ans')==='front';
  if(id==='d2.doha')return !!flag(s,WEEK4_FLAG)||flag(s,'b.doha')==='yes';
  return true;
}

// ── 언제 나오는가 ──
/** 옛 순서로 시작한 저장은 첫날 밤과 화요일 아침을 2주차 월요일 아침에 읽는다. 새 저장은 이미 읽었다 */
const OLD=['d1.leave','d1.dm','d1.group','d2.morning','d2.office'];
/** 오늘 그 칸에 나올 장면. 표의 순서대로, order가 있으면 그 자리에(없는 줄은 표에서 몇 번째인지 × 10). 날이 없는 새 이벤트는 조건이 맞는 첫날 맨 뒤에 */
function inSpot(s:GameState,spot:Spot):string[]{
  const main=s.day<7?week1Day(s):weekly(s);
  const ids=Object.entries(table).flatMap(([id,p],i)=>(isEvent(id)?copies(DB.events,id):[id]).map(x=>({id:x,p,at:(p.order??(i+1)*10)+(p.day===undefined?1e6:0)})))
    .filter(({id,p})=>p.spot===spot&&!p.send&&(isEvent(id)?weekly(s):main&&p.day!==undefined)&&(p.day===undefined||s.day>=p.day&&s.day<=(p.until??p.day)))
    .sort((a,b)=>a.at-b.at).map(x=>x.id);
  return (main&&spot==='morning'&&s.day===7?[...OLD,...ids]:ids).filter(id=>sceneOpen(s,id));
}
export function placed(s:GameState,spot:Spot):string[]{
  const ids=inSpot(s,spot),wait=overlapped(s,ids);
  return wait.length?ids.filter(id=>!wait.includes(id)):ids;
}
/** 그 칸에서 겹쳐서 오늘은 미루는 새 장면 */
export const heldAt=(s:GameState,spot:Spot):string[]=>overlapped(s,inSpot(s,spot));

// ── 같은 날 같은 칸에 같은 멤버 ──
/** id가 미뤄졌을 때 같은 멤버를 먼저 쓰는 장면(읽기만 · event-why.ts) */
export function aheadOf(s:GameState,spot:Spot,id:string):{id:string;who:string[]}[]{
  const mine=cast(s,id),held=heldAt(s,spot);
  return inSpot(s,spot).filter(x=>x!==id&&!held.includes(x)&&(isEvent(x)||comes(s,x))).map(x=>({id:x,who:cast(s,x).filter(m=>mine.includes(m))})).filter(x=>x.who.length);
}
/** 장면에 나오는 멤버: 새 이벤트는 툴에 적은 사람, 본편은 말하는 사람 */
function cast(s:GameState,id:string):string[]{
  let who:string[];
  if(isEvent(id))who=eventOf(s.story?.runs[id]?.ev??id)?.who??[];
  else{
    const raw=tutScene(parts[id]??id);
    if(!raw)return [];
    const sc=parts[id]?beatCopy(s,id,raw):raw;
    who=[...sc.lines,...sc.after??[],...sc.choice?.options.flatMap(o=>o.lines??[])??[]].map(l=>l.who);
  }
  return who.filter(x=>/^T\d+$/.test(x));
}
/** 본편 장면이 오늘 실제로 나오는가. tutscene.ts tutPick의 건너뛰기와 같이 고친다 */
function comes(s:GameState,id:string):boolean{
  if(s.story?.seen['TUT/'+id]===s.day)return true;
  if(seen(s,id)||s.mode!=='active')return false;
  if(s.day===7&&id.startsWith('d1.')&&!seen(s,'d1.first-practice'))return false;
  if((id.startsWith('w08')||id.startsWith('w10'))&&!s.opening?.t4?.script&&!s.firstWeek08?.edition)return false;
  if(id.startsWith('w10')&&!['T01','T02','T03','T20'].every(who=>s.members.some(m=>m.id===who)))return false;
  if(id.endsWith('.link')&&!seen(s,id==='w02.link'?'w02.office':id.split('.')[0]!))return false;
  if(id==='w03.side-cover')return seen(s,'w3.files')||seen(s,'d3.files');
  return id==='d7.exit'||id==='d2.doha'||id==='d3.front'||s.day<7||tutCond(s,RULES,tutScene(id)?.when);
}
/** 본편 · 새 메인 · 읽던 것 · 기간의 마지막 날은 언제나 나온다. 남은 새 장면은 기간(끝이 가까운 것) → 조건 차례로, 멤버가 겹치면 다음으로 */
function overlapped(s:GameState,ids:string[]):string[]{
  if(!ids.some(isEvent))return [];
  const busy=new Set<string>(),rest:string[]=[],out:string[]=[];
  const take=(id:string)=>cast(s,id).forEach(x=>busy.add(x));
  for(const id of ids){
    if(!isEvent(id)){if(comes(s,id))take(id);continue;}
    // 글도 답도 없는 것은 화면이 없어 겹치지 않는다
    if(!s.story?.runs[id]&&!eventOf(id)!.cmds.some(c=>c.c==='say'||c.c==='ask'))continue;
    const p=table[baseId(id)]!;
    if(s.story?.runs[id]||s.story?.seen[id]===s.day||p.day!==undefined&&(!isPeriod(p)||p.until===s.day))take(id);
    else rest.push(id);
  }
  for(const id of rest.sort(byRank))if(cast(s,id).some(x=>busy.has(x)))out.push(id);else take(id);
  return out;
}
/** 지금 읽을 칸. 첫 주말은 하루가 아침 상태로 끝나므로 오후 칸까지 채운 뒤를 밤으로 본다 */
export const slotNow=(s:GameState):'morning'|'night'=>
  s.phase==='night'||firstWeekend(s)&&s.firstWeek08!.weekend?.day===s.day&&!!s.firstWeek08!.weekend.pm?'night':'morning';
/** 아침이나 밤에 차례로 볼 장면. 라이브가 없는 날 · 새로 고친 날은 낮의 이야기도 밤에 순서대로 읽는다 */
export function weeklyScenes(s:GameState,slot:string):string[]{
  // 하루가 흐르는 동안과 모르는 단계에서는 끼어들지 않는다
  if(slot!==slotNow(s)||!['morning','queue','night'].includes(s.phase))return [];
  const ids=slot==='night'?(['start','noon','end','night','side'] as const).flatMap(k=>placed(s,k)):placed(s,'morning');
  return [...new Set([...dueScenes(s),...slot==='morning'&&s.day===32&&s.firstWeek08?.decision==='posted'?ids.filter(isEvent):ids])];
}

// ── 놓인 자리에 맞춘 글 ──
const tell=(text:string):TutLine=>({who:'',text});
/** 제목 · 시각을 붙이고, 앞을 잇는 줄을 넣고, 날이 달라 맞지 않는 말을 고친다 */
function seat(id:string,sc:TutScene,join=true):TutScene{
  const p=table[id]!,fix=edits[id]??{};
  return {...sc,time:p.time,chapter:`${weekLabel(Math.floor(p.day!/7)+1)} · ${p.title??'LINK'}`,
    lines:[...(join?lead[id]??[]:[]).map(tell),...sc.lines.map(l=>fix[l.text]?{...l,text:fix[l.text]!}:l)]};
}
const first=firstRehearsal.lines,turn=first.findIndex(l=>l.text==='저 또 안 나와요.');
const pages=(lines:string[]):TutLine[]=>rehearsalLines([{at:0,lines}]).map(l=>l.who==='대표'?{...l,who:'ceo-text'}:l);
const made:Record<string,TutLine[]>={
  'w1.first':[...first.slice(0,turn),...pages(reviewed.turn)],
  'w1.fall':pages(reviewed.fall),
  'w1.wrong':rehearsalLines(one.afternoon.slice(1,5))
};
export const partSource=(id:string):string|undefined=>parts[id];
/** 원고에 따로 없고 나눠 낸 장면 */
export function placeScene(id:string):TutScene|undefined{
  if(made[id])return {id,slot:'intro',art:'tut/practice',chapter:'',lines:made[id]!};
  return parts[id]?{id,slot:'morning',art:['w4.intro','w8.pay'].includes(id)?'tut/office':'tut/practice',chapter:'',lines:[]}:undefined;
}
/** 첫 주에는 다른 장면(인수인계 · 거울)으로 먼저 나온 줄을 빼고 읽는다 */
const cut:Record<string,[number,number?]>={'d1.night':[2],'d2.office':[61,-2],'b.mirror':[9]};
/** 첫 주에 놓인 장면의 글. 첫 주 장면이 아니거나 옛 순서면 undefined */
export function firstCopy(s:GameState,sc:TutScene):TutScene|undefined{
  const id=sc.id;
  if(!week1Day(s)||(table[id]?.day??7)>=7)return;
  if(id==='d1.first-practice'&&sc.choice){
    const options=sc.choice.options.map(o=>{
      const [pick,...lines]=pages(o.id==='yes'?reviewed.yes:reviewed.no);
      return {...o,label:pick!.text,lines};
    });
    return seat(id,{...sc,choice:{...sc.choice,options},lines:pages(reviewed.question),after:[],end:undefined});
  }
  return seat(id,{...sc,when:undefined,lines:sc.lines.slice(...cut[id]??[0]).map(l=>({...l,when:undefined})),end:id==='d1.dm'||id==='d1.group'?sc.end:undefined});
}
/** 둘째 주부터 놓인 장면을 이 자리에 맞게 자르고 고친다. id = 지금 읽는 조각, sc = 그 조각의 원래 장면 */
export function beatCopy(s:GameState,id:string,sc:TutScene):TutScene{
  // 첫 연습과 인수인계를 첫 주에 읽은 판에서는 맞지 않게 된 말
  if(week1Day(s))sc={...sc,lines:sc.lines.map(l=>({...l,text:Object.entries(copy.later).reduce((t,[a,b])=>t.replace(a,b),l.text)}))};
  const p=table[id];
  // 제목은 원래대로 두고 밤 시각만 맞춘다. 첫 주에 놓인 장면은 옛 저장이 2주차 월요일에 원고대로 읽는다
  if(!p?.title||p.day===undefined||p.day<7)return p?.time&&p.day!==undefined&&p.day>=7&&s.day>=7?{...sc,time:p.time}:sc;
  const {lines}=sc,after=sc.after??[],c=copy.cuts,source=parts[id]??id,cutUp=split(s,source);
  const find=(text:string)=>lines.findIndex(l=>l.text===text);
  let out:TutScene={...sc,id};
  if(cutUp){
    if(source==='w02.lesson'){
      const k=find(c.lesson);
      out.lines=id==='w2.brow'?lines.slice(0,k):lines.slice(k);
    }else if(source==='d3.files'){
      const k=find(c.filesAfter)+2;
      if(id==='w3.files')out={...out,lines:lines.slice(0,k),choice:undefined,after:[]};
      else if(id==='w3.retake')out={...out,lines:after,choice:undefined,after:[]};
      else out={...out,lines:lines.slice(k),after:[]};
    }else if(source==='w08'){
      const k=find(c.pay),m=after.findIndex(l=>l.text===c.again);
      if(id==='w8.pay')out={...out,art:'tut/practice',lines:lines.slice(0,k),choice:undefined,after:[]};
      else if(id==='w8.again')out={...out,art:'tut/practice',lines:after.slice(m),choice:undefined,after:[]};
      else out={...out,lines:lines.slice(k),after:after.slice(0,m)};
    }else if(source==='d4.morning'){
      // 소개 숙제 이야기 → 나란히 앉아 톡 하는 둘 → 「형이라고 불러도 돼요?」 순서. 빠지는 줄은 없다
      const a=find(c.chat),b=find(c.notice),d=find(c.brother)-2;
      out.lines=id==='w4.intro'?[...lines.slice(b,d),...lines.slice(a,b),...lines.slice(d)]:lines.slice(0,a);
      out.end=undefined;
    }
  }
  if(id==='d2.doha'&&flag(s,WEEK4_FLAG))out.lines=[...read(final.flash),tell(copy.bridge),...lines];
  // 배경의 낮과 밤은 적힌 시각을 따른다
  return {...seat(id,out,cutUp),slot:p.time!<'18:00'?'morning':'night'};
}

/** 자유 편성에서 맞지 않는 날짜 말(어제 · 이틀째)을 주 단위로 고친다 */
export function weeklyCopy(sc:TutScene):TutScene{
  const changes:Record<string,string>=copy.changes;
  const adjust=(l:TutLine)=>{
    let text=changes[l.text]??l.text;
    if(sc.id==='d2.office')text=text.replace('어제까지는','지난주까지는').replaceAll('어제','지난 금요일');
    if(sc.id==='d4.morning')text=text.replaceAll('나흘 만에','삼 주 만에');
    if(sc.id==='b.drama'){
      if(l===sc.lines[0])text='남도하 얘기가 나온 김에 말하자면, 나는 첫 출근 날부터 저 애한테 거짓말을 하나 했다.';
    }
    if(sc.id==='d6.fatigue')text=text.replace('어제 사진','지난주 사진');
    if(sc.id==='d7.report')text=text.replace('어제 연습을 몇 시에 끝냈는지까지','이번 주에 연습실을 몇 시간 빌렸는지까지');
    if(sc.id==='d2.doha')text=text.replaceAll('어제부터','첫날부터').replaceAll('어제','첫날');
    if(sc.id==='d3.files')text=text.replace('그날 매니저님','아까 매니저님');
    if(sc.id==='d7.rental')text=text.replace('어제까지 같았으면','지난달 같았으면');
    return {...l,text};
  };
  const place=sc.chapter?.split(' · ').slice(1).join(' · ');
  return {...sc,chapter:[weekLabel(episode(sc.id)),place].filter(Boolean).join(' · '),
    lines:(sc.id==='d1.meet'&&sc.lines.length===65?sc.lines.slice(0,26).concat(sc.lines.slice(51)):sc.lines).map(adjust),after:[...(sc.after??[]).map(adjust),...(sc.id==='d7.exit'?copy.refusal:[])],
    choice:sc.choice&&{...sc.choice,options:sc.choice.options.map(o=>({...o,label:adjust({who:'manager',text:o.label}).text,lines:o.lines?.map(adjust)}))},
    end:episode(sc.id)===1||sc.id==='d5.office'||sc.id==='w02.office'?sc.end:undefined};
}
