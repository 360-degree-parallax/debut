// 멤버가 고른 연습(T1). 실제로 끝낸 연습만 적어 두고, 같은 종목을 서로 다른 이틀 마친 멤버가 월요일에 한 줄로 다음 연습을 제안한다.
// 고른 길은 편성기에서 플레이어가 직접 넣어야 남고, 그 종목을 정말 마친 날에만 뒤가 열린다. 성장 · 관계 · 비용은 건드리지 않는다.
// 난수와 화면을 쓰지 않는다. 숨김 값은 읽지 않는다.
import { note } from './story-mark';
import type {GameState,TaskOrder} from './model';
import {RULES,type Rules} from './config';
import type {StudioState} from './studio';
import {draft} from './studio';
import {BLOCKS,FOCUS_LABEL,assignBlock,blockView,practiceFocus,type Focus} from './week-blocks';
import {bundle,dayJobs,timetable} from './week-grid';
import {planWith,type DuoPlan} from './duo-practice';
import {baseOf,visitsOn} from './morning-detail';
import {weeklyAsks} from './raising';
import {absNow,ensureChat} from './chat';
import {render} from '../text/josa';
import TEXT from '../../data/member-practice.json';

export const PRACTICE_TEXT=TEXT;
export type Way='solo'|'pair';
/** 끝낸 연습 한 건. id = 완료 사건 번호(같은 사건이 다시 와도 한 번만) */
export interface PracticeDone{id:string;day:number;who:string;focus:Focus;way:'solo'|'lesson'|'duo';with?:string}
export interface PracticeOffer{
  week:number;who:string;focus:Focus;
  /** 제안의 근거가 된 이틀 */
  basis:[number,number];
  /** 편성기에서 실제로 넣은 길(keep = 이번 주는 그대로). 비어 있으면 아직 안 골랐음 */
  choice?:Way|'keep';with?:string;
  done?:number;
  /** 그날 밤 연락을 보냈거나 현장에서 봤음 */
  told?:true;
  /** 얼마 전에 한 말이라 이번에는 이름과 종목만 보임 */
  short?:true;
}
export interface PracticeMark{day:number;focus:Focus;with?:string}
/** 둘이 정한 연습(T2, pair-practice.ts). 열쇠는 pairKey. 모두 이 주(week) 안에서만 산다 */
export interface PairPractice{
  asked:Record<string,{week:number;basis:[number,number]}>;
  /** 첫 대화를 곁에서 본 날 */
  seen:Record<string,number>;
  /** 마지막으로 제안대로 마친 날과 방법 */
  past:Record<string,{day:number;how:'own'|'check'}>;
  offer?:{week:number;key:string;focus:Focus;basis:[number,number];choice?:'see'|'mine';how?:'own'|'check';done?:number;/** 바로 앞 연습이 짚어 준 날이었음 */checked?:boolean};
  load?:{week:number;key:string;focus:Focus;placed?:true;done?:number};
  memo?:{week:number;key:string;who:string;focus:Focus;done?:number;with?:string};
  told?:number;
}
export interface MemberPractice{
  pairs?:PairPractice;
  log:PracticeDone[];
  offer?:PracticeOffer;
  /** 지난주에 마친 제안. 이번 주 편성에 한 번 불러올 수 있음 */
  carry?:{week:number;who:string;focus:Focus;with?:string};
  asked:Record<string,{week:number;basis:[number,number]}>;
  last:Record<string,PracticeMark[]>;
  /** 같은 대사를 마지막으로 보여 준 날. 연습은 되풀이해도 같은 말은 한동안 다시 나오지 않음 */
  heard?:Record<string,number>;
}
type Line={focus:Focus;ask:string;solo:string[];seen:string;seenWith?:Record<string,string>;missed:string[]};
const LINES=TEXT.members as Record<string,Line>;
const FOCUS_OF:Record<string,Focus>={vocal:'vocal',dance:'dance',rap:'rap',charm:'charm',allure:'charm'};
const LAST=8;
const weekOf=(day:number)=>Math.floor(day/7);
const stateOf=(s:GameState):MemberPractice=>(s.memberPractice??={log:[],asked:{},last:{}});
/** 이 대사를 지금 보여도 되는가(처음이거나, 오늘 밤 다시 그리는 중이거나, lineDays가 지남) */
export const fresh=(s:GameState,key:string,R:Rules=RULES)=>{
  const at=s.memberPractice?.heard?.[key];
  return at===undefined||at===s.day||s.day-at>=R.memberPractice.lineDays;
};
export const hear=(s:GameState,key:string)=>{(stateOf(s).heard??={})[key]=s.day};
const nameOf=(s:GameState,id:string)=>s.members.find(m=>m.id===id)?.name??'';
export const givenOf=(s:GameState,id:string)=>nameOf(s,id).slice(1);

/** 첫 팀의 나이 순서. 위면 형을 붙인다. */
const AGE=['T02','T01','T03','T20'];
/** 멤버가 다른 멤버를 부르는 이름(태건이 형 · 승재 형 · 준희) */
export function palName(s:GameState,me:string,other:string):string{
  const name=givenOf(s,other),a=AGE.indexOf(other),b=AGE.indexOf(me);
  if(a<0||b<0||a>b)return name;
  const jong=(name.charCodeAt(name.length-1)-0xac00)%28;
  return name+(jong>0?'이':'')+' 형';
}

// ── 기록 ─────────────────────────────────────────────────
/** 업무 하나가 끝날 때(day.ts completeOrder). 예약 · 취소 · 합동 연습 · 영상 · 면담 · 쉼은 적지 않는다. */
export function recordPractice(s:GameState,order:TaskOrder,id:string,R:Rules):void{
  const who=order.members[0],focus=FOCUS_OF[order.approach];
  if(!who||!focus||order.members.length!==1||order.urgentHalf||order.duoSync?.video)return;
  if(order.task!=='train_solo'&&order.task!=='lesson_ext')return;
  const p=stateOf(s);
  if(p.log.some(x=>x.id===id))return;
  const pal=order.duoSync?.with,way=pal?'duo' as const:order.task==='lesson_ext'?'lesson' as const:'solo' as const;
  p.log.push({id,day:s.day,who,focus,way,...(pal?{with:pal}:{})});
  p.log=p.log.filter(x=>s.day-x.day<=R.memberPractice.keepDays);
  const o=p.offer;
  if(!o||o.done!==undefined||o.week!==weekOf(s.day)||o.who!==who||o.focus!==focus)return;
  if(!(o.choice==='solo'&&way==='solo'||o.choice==='pair'&&way==='duo'&&pal===o.with))return;
  o.done=s.day;
  (p.last[who]??=[]).push({day:s.day,focus,...(o.with?{with:o.with}:{})});
  p.last[who]=p.last[who]!.slice(-LAST);
}

// ── 월요일 제안 ────────────────────────────────────────────
/** 이 종목을 마친 서로 다른 날 가운데 가장 가까운 이틀(없으면 null). 같은 날 오전 · 오후는 하루. */
function basisOf(s:GameState,R:Rules,who:string,focus:Focus):[number,number]|null{
  const days=[...new Set((s.memberPractice?.log??[]).filter(x=>x.who===who&&x.focus===focus&&x.day<s.day&&s.day-x.day<=R.memberPractice.windowDays).map(x=>x.day))].sort((a,b)=>a-b);
  return days.length<R.memberPractice.needDays?null:[days.at(-2)!,days.at(-1)!];
}
function askedFor(s:GameState,R:Rules,who:string,focus:Focus):boolean{
  return weeklyAsks(s).some(a=>a.who===who&&!!R.raising.asks.kinds.find(k=>k.id===a.kind)?.approaches?.includes(focus));
}
/** 이번 주에 권할 한 사람(상태를 바꾸지 않음). */
export function pickOffer(s:GameState,R:Rules):{who:string;focus:Focus;basis:[number,number]}|null{
  const week=weekOf(s.day),asked=s.memberPractice?.asked??{},w=draft(s,R);
  const rows=s.members.flatMap((m,order)=>{
    const line=LINES[m.id];
    if(!line)return [];
    const was=asked[m.id],basis=basisOf(s,R,m.id,line.focus);
    if(!basis||was&&(was.week>=week-1||was.basis.join()===basis.join()))return [];
    if(!targetOf(s,w,R,{who:m.id,focus:line.focus},'solo')&&!targetOf(s,w,R,{who:m.id,focus:line.focus},'pair'))return [];
    const wait=was?week-was.week:Infinity;
    return [{who:m.id,focus:line.focus,basis,order,wait,late:wait*7>=R.memberPractice.overdueDays,ask:askedFor(s,R,m.id,line.focus)}];
  });
  rows.sort((a,b)=>Number(b.late)-Number(a.late)||Number(b.ask)-Number(a.ask)||(a.wait===b.wait?0:b.wait-a.wait)||a.order-b.order);
  const top=rows[0];
  return top?{who:top.who,focus:top.focus,basis:top.basis}:null;
}
/** 월요일 아침이 될 때 한 번(day.ts endDay). 지난주 제안은 조용히 닫힌다. */
export function practiceMonday(s:GameState,R:Rules):void{
  const p=s.memberPractice,week=weekOf(s.day);
  if(!p||s.day%7!==0)return;
  const old=p.offer;
  delete p.offer;delete p.carry;
  if(old?.done!==undefined&&old.week===week-1)p.carry={week,who:old.who,focus:old.focus,...(old.with?{with:old.with}:{})};
  // 아직 답을 기다리는 멤버 부탁이 있으면 새 말은 다음 월요일로
  if(s.day<R.memberPractice.fromDay||s.studio?.requests?.at(-1)&&s.studio.requests.at(-1)!.end===undefined)return;
  if(p.pairs?.offer||p.pairs?.load)return; // 같은 주에는 둘이 정한 연습(T2) 한 건만
  const top=pickOffer(s,R);
  if(!top)return;
  const said=top.who+':ask';
  p.offer={week,...top,...(fresh(s,said,R)?{}:{short:true as const})};
  if(!p.offer.short)hear(s,said);
  p.asked[top.who]={week,basis:top.basis};
}

// ── 편성기로 이어 주기 ───────────────────────────────────────
type Goal={who:string;focus:Focus;with?:string};
/** 편성 화면이 열릴 날과 미리 골라 둘 것. 넣는 일은 플레이어가 한다. */
export interface Preset{/** 둘이 정한 연습에서 왔음 */from?:'pair'|'load';block:number;way:Way;who:string;focus:Focus;foci?:Record<string,Focus>;plan?:DuoPlan}
/** 이 길을 이번 주에 넣을 수 있는 날(빈 날 먼저). 없으면 null */
export function targetOf(s:GameState,w:StudioState,R:Rules,g:Goal,way:Way):Preset|null{
  if(!s.members.some(m=>m.id===g.who)||g.with&&!s.members.some(m=>m.id===g.with))return null;
  const plan=way==='pair'?planWith(s,R,g.who,g.focus,g.with):undefined;
  if(way==='pair'&&!plan)return null;
  const foci={...practiceFocus(s,R),[g.who]:g.focus};
  const rows=BLOCKS.map((_,b)=>({b,v:blockView(s,w,R,b)})).filter(x=>!x.v.past&&!x.v.fixed).sort((a,b)=>Number(b.v.empty>0)-Number(a.v.empty>0)||a.b-b.b);
  for(const {b} of rows){
    const r=way==='pair'?assignBlock(s,w,R,b,'duo',undefined,plan!):assignBlock(s,w,R,b,'practice',undefined,undefined,foci);
    if(!r.error&&planned(s,r.next,{...g,way}))return {block:b,way,who:g.who,focus:g.focus,...(way==='pair'?{plan:plan!}:{foci})};
  }
  return null;
}
const partsOn=(w:StudioState,from:number)=>[0,1,2,3,4].filter(d=>w.week*7+d>=from).flatMap(d=>dayJobs(w,d)).flatMap(bundle);
const isIt=(x:{task:string;approach:string;members:string[];duoSync?:{with:string;video?:true}},g:Goal&{way:Way})=>
  x.task==='train_solo'&&x.members[0]===g.who&&FOCUS_OF[x.approach]===g.focus&&!x.duoSync?.video&&
  (g.way==='solo'?!x.duoSync:!!x.duoSync&&(!g.with||x.duoSync.with===g.with));
/** 남은 평일에 그 연습이 들어 있는가 */
export const planned=(s:GameState,w:StudioState,g:Goal&{way:Way})=>partsOn(w,s.day).some(x=>isIt(x,g));

/** 월요일 확정 전 주간표에 보일 한 줄. 이미 넣었으면 숨고, 비우면 다시 나온다. */
export function offerLine(s:GameState,w:StudioState,R:Rules):{who:string;text:string;ways:Partial<Record<Way,Preset>>}|null{
  const o=s.memberPractice?.offer;
  if(!o||o.week!==w.week||o.week!==weekOf(s.day)||s.phase!=='morning'||w.plan||o.choice==='keep'||!LINES[o.who])return null;
  if((o.choice==='solo'||o.choice==='pair')&&planned(s,w,{...o,way:o.choice}))return null;
  const base={who:o.who,focus:o.focus},solo=targetOf(s,w,R,base,'solo'),pair=targetOf(s,w,R,base,'pair');
  return solo||pair?{who:o.who,text:o.short?FOCUS_LABEL[o.focus]:LINES[o.who]!.ask,ways:{...(solo?{solo}:{}),...(pair?{pair}:{})}}:null;
}
/** 지난주에 마친 연습을 다시 불러오는 길(짝이면 같은 짝 · 종목) */
export function carryLine(s:GameState,w:StudioState,R:Rules):{label:string;to:Preset}|null{
  const c=s.memberPractice?.carry;
  if(!c||c.week!==w.week||c.week!==weekOf(s.day)||s.phase!=='morning'||w.plan)return null;
  const way:Way=c.with?'pair':'solo';
  if(planned(s,w,{...c,way}))return null;
  const to=targetOf(s,w,R,c,way);
  if(!to)return null;
  const 종목=FOCUS_LABEL[c.focus];
  return {to,label:(c.with?render(TEXT.ui.loadPair,{이름A:givenOf(s,c.who),이름B:givenOf(s,c.with),종목}):render(TEXT.ui.load,{이름:givenOf(s,c.who),종목}))??''};
}
/** 제안에서 편성기로 들어가 넣은 뒤에만 부른다. 넣은 것이 제안과 다르면 약속으로 남기지 않는다. */
export function choosePractice(s:GameState,w:StudioState,block:number):void{
  const o=s.memberPractice?.offer;
  if(!o||o.week!==w.week||o.done!==undefined)return;
  delete o.choice;delete o.with;
  const parts=BLOCKS[block]!.days.flatMap(d=>dayJobs(w,d)).flatMap(bundle);
  const pair=parts.find(x=>isIt(x,{who:o.who,focus:o.focus,way:'pair'}));
  if(pair){o.choice='pair';o.with=pair.duoSync!.with}
  else if(parts.some(x=>isIt(x,{who:o.who,focus:o.focus,way:'solo'})))o.choice='solo';
}
export function keepWeek(s:GameState):void{
  const o=s.memberPractice?.offer;
  if(o&&o.done===undefined){delete o.with;o.choice='keep'}
}
/** 확정하는 순간 편성에 없으면 고르지 않은 것으로 둔다(week-plan.ts confirmWeek). */
export function sealPractice(s:GameState,w:StudioState):void{
  const o=s.memberPractice?.offer;
  if(o&&o.week===w.week&&(o.choice==='solo'||o.choice==='pair')&&!planned(s,w,{...o,way:o.choice})){delete o.choice;delete o.with}
  if(!o||o.week!==w.week||!o.choice)return;
  const ev='CHOICE/'+o.who,at=s.story?.seen[ev+'#ask'];
  if(at!==undefined&&Math.floor(at/7)===Math.floor(s.day/7))return; // 같은 주에 다시 확정해도 지표는 한 번
  note(s,RULES,ev,o.choice,'ask');note(s,RULES,ev);
}

// ── 하루 ─────────────────────────────────────────────────
/** 월요일에 넣은 그 연습을 오늘 아침에 다른 종목으로 바꿨을 때의 한 줄 */
export function morningNote(s:GameState,R:Rules):string{
  const o=s.memberPractice?.offer;
  if(!o||o.week!==weekOf(s.day)||o.done!==undefined||o.choice!=='solo'&&o.choice!=='pair')return '';
  const w=draft(s,R),g={...o,way:o.choice},rows=timetable(w.jobs,R);
  if(rows.some(r=>bundle(r.job).some(x=>isIt(x,g)))||!rows.some(r=>bundle(baseOf(s,w,r.half,r.job)).some(x=>isIt(x,g))))return '';
  return render(TEXT.ui.changed,{이름:givenOf(s,o.who),종목:FOCUS_LABEL[o.focus]})??'';
}
/** 오늘 마친 제안의 두 사람 곁에 매니저가 있었는가 */
function sawIt(s:GameState,o:PracticeOffer):boolean{
  return visitsOn(s,s.day).some(v=>v.done&&v.place==='practice'&&[o.who,...(o.with?[o.with]:[])].every(id=>v.ids.includes(id)));
}
/** 밤에 한 번: 혼자 다듬은 날은 본인 LINK, 둘이 맞춘 날은 못 갔을 때만 사실 한 줄. 몇 번을 불러도 한 통이다. */
export function practiceNight(s:GameState):void{
  const o=s.memberPractice?.offer;
  if(!o||o.done!==s.day||o.told||s.phase!=='night'||!s.members.some(m=>m.id===o.who))return;
  o.told=true;
  const key=o.who+(o.with?sawIt(s,o)?':seen':':missed':':solo');
  if(!fresh(s,key))return;
  hear(s,key);
  if(key.endsWith(':seen'))return;
  const line=LINES[o.who]!,lines=o.with?line.missed.map(t=>render(t,{이름:palName(s,o.who,o.with!)})??''):line.solo;
  const ch=ensureChat(s),at=Math.max(absNow(s),s.day*1440+21*60),tpl='practice:'+o.who;
  ch.threads.push({id:`c${s.day}.${ch.seq++}:${tpl}`,kind:'member',room:o.who,tpl,members:[o.who],at,
    lines:lines.map(text=>({at,from:o.who,text})),turn:-1,status:'read',read:false,chosen:[],vars:{}});
}
/** 둘이 맞춘 자리에 함께 있던 날 밤, 그날 본 한 장면 */
export function practiceMoment(s:GameState):{title:string;text:string}|undefined{
  const o=s.memberPractice?.offer;
  if(s.phase!=='night'||!o?.with||o.done!==s.day||!sawIt(s,o)||!fresh(s,o.who+':seen'))return;
  const line=LINES[o.who]!,text=line.seenWith?.[o.with]??render(line.seen,{이름:palName(s,o.who,o.with)});
  return text?{title:givenOf(s,o.who)+' · '+givenOf(s,o.with)+' '+FOCUS_LABEL[o.focus],text:givenOf(s,o.who)+' “'+text+'”'}:undefined;
}
/** TEAM 최근 연습 한 줄(마지막에 마친 제안) */
export function recentPractice(s:GameState,id:string):{text:string;day:number}|null{
  const x=s.memberPractice?.last[id]?.at(-1);
  if(!x)return null;
  const 종목=FOCUS_LABEL[x.focus],text=x.with?render(TEXT.ui.didPair,{종목,이름:nameOf(s,x.with)}):render(TEXT.ui.didSolo,{종목});
  return text?{text,day:x.day}:null;
}
