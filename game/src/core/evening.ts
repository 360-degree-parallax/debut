import {queued,syncContacts} from './contact-queue';
import {prepareEve,afterPlan} from './link-memory';
// 저녁 반응(DEC-338): 그날 실제로 마친 일 하나가 밤에 흔적을 남기고, 내일을 바꾸는 날에만 답을 고른다.
// 답은 이번 주의 가장 가까운 평범한 날(회사 일정 · 쉬는 날 · 목표 날이 아닌 날)에 한 번 들어가고, 다음 날 아침에 까닭과 함께 보이며 바꿀 수 있다.
// 끝내지 않은 일 · 공개하지 않은 영상에는 반응을 만들지 않는다. 난수 · 화면을 쓰지 않는다. 글은 data/week-themes.json eve.
import type {GameState} from './model';
import {TEST_FIXTURE,type Rules} from './config';
import {draft,type StudioState} from './studio';
import {actFor,actOf,blockView,halfViews,FOCUS_LABEL,FOCUS_SKILL,type Focus} from './week-blocks';
import {bundle,dayJobs} from './week-grid';
import {duoActOf,planWith} from './duo-practice';
import {absNow,ensureChat} from './chat';
import type {ChatThread} from './chat-model';
import {palName} from './member-practice';
import {visitsOn} from './morning-detail';
import {actName,currentCards,focusOf,goalOf,placeToken,planReaches,tokenAct} from './week-theme';
import {openPlan,trySwap,writeSwap,rememberRec} from './today-swap';
import {previewBefore} from './week-preview';
import {project} from './plan-tools';
import type {Fixture} from './config';
import {note,open} from './story-mark';
import {render} from '../text/josa';
import DATA from '../../data/week-themes.json';

type Rec=Pick<Fixture,'dailyRecovery'>;
const E=DATA.eve,T=DATA.ui;
type Line={ask:string[]}&Partial<Record<string,string|string[]>>;
const LINES=E.lines as unknown as Record<string,Record<string,Line>>;
const CHOICE=E.choice as Record<string,{act:string;label:string}[]>;
export type Place='link'|'pulse'|'private';
/** 반응을 보는 곳. 숙소 · 연습실 앞(자료의 dorm · talk)에서 멤버가 하는 말은 따로 창을 띄우지 않고 그 멤버의 LINK로 온다 */
export const evePlace=(act:string):Place=>{
  const at=(E.routes as Record<string,string>)[act];
  return at==='pulse'?at:at==='link'||at==='dorm'||at==='talk'?'link':'private';
};
/** 저장되는 밤 한 번. chat = LINK에 남긴 대화, pick = 고른 답(한 번만) */
export interface Eve{day:number;act:string;who?:string;with?:string;focus?:Focus;chat?:string;pick?:number;/** 답이 들어간 날(이번 주 요일 번호) */to?:number}
/** 들어갈 날이 정해진 답. 그날 아침에 한 번 쓰고 지운다. */
export interface Wish{act:string;day:number;from:number;who?:string;with?:string;focus?:Focus}

const given=(s:GameState,id:string)=>s.members.find(m=>m.id===id)?.name.slice(1)??'';
const ORDER=['duovideo','duo','lesson','photo','adshoot','escort','open','fanlive','studio','joint','choreo','live','rehearsal','camera','letter','dinner','trip','mediate','clinic','talk','meal','leave','free','dorm','mock','specialty','practice'];

/** 오늘 매니저가 곁에서 본 사람 */
const seenToday=(s:GameState)=>visitsOn(s,s.day).filter(v=>v.done).flatMap(v=>v.who??v.ids);
/** 오늘 실제로 끝난 일 가운데 하나. 끝난 기록(receipts)이 없는 활동은 고르지 않는다. */
export function todayAct(s:GameState,w:StudioState,R:Rules):{act:string;name:string;lead?:string;pair?:[string,string];focus?:Focus}|null{
  const done=w.receipts.filter(r=>r.day===s.day&&!r.urgentHalf);
  if(!done.length)return null;
  const jobs=(w.started===s.day?w.actual?.[s.day%7]??dayJobs(w,s.day%7):[]).filter(j=>!j.company&&done.some(r=>r.task===j.task));
  const rows=jobs.map(job=>({job,act:duoActOf(job)||actFor(s,R,job)})).filter(x=>actOf(x.act)).sort((a,b)=>ORDER.indexOf(a.act)-ORDER.indexOf(b.act));
  const top=rows[0];
  if(!top)return null;
  const main=bundle(top.job)[0]!,base={act:top.act,name:actName(s,R,top.job),lead:main.members[0],focus:focusOf(main.approach)};
  if(top.act!=='duo')return base;
  const pairs:{ids:[string,string];focus?:Focus}[]=[];
  for(const x of bundle(top.job)){
    const a=x.members[0],b=x.duoSync?.with;
    // 두 사람이 모두 마친 짝만
    if(a&&b&&!pairs.some(p=>p.ids.includes(a))&&[a,b].every(id=>done.some(r=>r.duo&&r.members.includes(id))))pairs.push({ids:[a,b],focus:focusOf(x.approach)});
  }
  // 매니저가 가지 않은 짝이 먼저 이야기한다(아침 포토카드)
  const met=seenToday(s),away=pairs.filter(p=>!p.ids.some(id=>met.includes(id))),from=away.length?away:pairs;
  const p=from[(w.week+s.day)%Math.max(1,from.length)];
  return p?{...base,pair:p.ids,lead:p.ids[0],focus:p.focus}:null;
}
/** 밤 답이 건드리지 않는 날(DEC-338, 사용자 확정): 쉬는 날, 그리고 바꾸면 이번 주 목표를 못 이루게 되는 날 */
const REST=['dorm','free','trip','leave'];
const kept=(s:GameState,now:StudioState,next:StudioState,R:Rules,d:number):boolean=>{
  if(REST.includes(blockView(s,now,R,d).act))return true;
  return currentCards(now).some(c=>planReaches(c.id,now,R)&&!planReaches(c.id,next,R));
};
/** 이 답을 넣을 수 있는 이번 주의 가장 가까운 날. 회사 일정 · 잡힌 약속 · 쉬는 날 · 목표 날은 건너뛴다. */
export function wishDay(s:GameState,w:StudioState,R:Rules,F:Rec,x:Omit<Wish,'day'|'from'>):number|undefined{
  for(let d=s.day%7+1;d<5;d++){
    // 그날 아침이 됐다고 보고(밤사이 회복까지) 실제 편성 검사로 넣어 본다
    const at=previewBefore(s,w,R,F,d);
    at.phase='morning';at.minute=R.dayStartMinute;at.hand=project(s,d,R).hand;at.queue=[];at.studio=openPlan(at.studio!);
    const open=draft(at,R),v=blockView(at,open,R,d);
    if(v.fixed||halfViews(at,open,R,d).some(h=>h.fixed))continue;
    at.studio=open;
    const r=put(at,open,R,d,x);
    if(!r.error&&!kept(at,open,r.next,R,d))return d;
  }
  return;
}
const put=(s:GameState,w:StudioState,R:Rules,d:number,x:Omit<Wish,'day'|'from'>)=>
  placeToken(s,w,R,d,x.act,{...(x.act==='duo'&&x.who?{duo:planWith(s,R,x.who,x.focus??'vocal',x.with)??undefined}:{}),
    ...(x.act==='lesson'&&x.who?{who:[x.who]}:{})});

export interface EveView{
  place:Place;act:string;name:string;who?:string;with?:string;lines:string[];
  /** 대사가 아직 없어 실제 결과만 보임 */plain:boolean;/** 반응이 된 PULSE 글 */post?:string;
  options:{act:string;label:string;day?:number;/** 드는 돈 */cost?:number}[];pick?:number;reply?:string;/** 고른 답이 들어간 날의 한 줄 */to?:string;
}
const speakerOf=(s:GameState,w:StudioState,x:NonNullable<ReturnType<typeof todayAct>>):{who?:string;with?:string;focus?:Focus}=>{
  const ids=s.members.map(m=>m.id);
  if(x.pair){const flip=(s.day+w.week)%2;return {who:x.pair[flip],with:x.pair[1-flip],focus:x.focus}}
  if(x.act==='lesson'){
    // 레슨을 받지 않은 사람 가운데 매니저가 못 보러 간 사람, 그중 그 종목이 가장 약한 사람이 차례를 묻는다
    const f=x.focus??'vocal',had=w.receipts.filter(r=>r.task==='lesson_ext').flatMap(r=>r.members);
    const met=seenToday(s),next=s.members.filter(m=>!had.includes(m.id)).sort((a,b)=>Number(met.includes(a.id))-Number(met.includes(b.id))||a.skills[FOCUS_SKILL[f]]-b.skills[FOCUS_SKILL[f]])[0];
    return {who:next?.id,with:x.lead,focus:f};
  }
  if(x.act==='studio'||x.act==='photo')return {who:x.lead};
  return {who:ids[(s.day+w.week)%Math.max(1,ids.length)]};
};
/** 밤이 되면 한 번 적는다. LINK 반응은 LINK 대화로도 남는다(이미 그 일로 온 연락이 있으면 그 대화를 잇는다). */
export function eveNight(s:GameState,R:Rules,F:Rec=TEST_FIXTURE):void{
  const w=s.studio;
  if(!w?.plan?.daily||s.phase!=='night'||w.eve?.day===s.day||w.week!==Math.floor(s.day/7)||s.day%7>4)return;
  const x=todayAct(s,w,R);
  if(!x||!open(s,'EVE/'+x.act))return;
  const eve:Eve={day:s.day,act:x.act,...speakerOf(s,w,x)};
  w.eve=eve;
  // 답을 고르는 LINK는 답할 때 적는다
  if(evePlace(x.act)!=='link'||!CHOICE[x.act])note(s,R,'EVE/'+x.act,undefined,eve.who);
  eveLink(s,R,F);
}
/** 밤 반응을 그 멤버의 LINK 대화로 보낸다. 묻는 말이 없는 반응은 읽기만 하는 톡이라 답을 기다리지 않는다(eve.chat 없음). */
export function eveLink(s:GameState,R:Rules,F:Rec=TEST_FIXTURE):void{
  const eve=s.studio?.eve;
  if(!eve||eve.chat||evePlace(eve.act)!=='link'||!eve.who||!LINES[eve.act]?.[eve.who])return;
  const ch=ensureChat(s),asks=!!CHOICE[eve.act],mine=(eve.act==='duo'||eve.act==='lesson')&&ch.threads.find(t=>Math.floor(t.at/1440)===s.day&&/^(pair|practice):/.test(t.tpl)&&(t.room===eve.who||t.room===eve.with));
  if(mine){
    if(mine.room!==eve.who){eve.with=eve.who;eve.who=mine.room}
    eve.chat=mine.id;return;
  }
  // 답을 넣을 날이 없으면 묻는 연락도 보내지 않는다
  if(asks&&!eveView(s,R,F)?.options.length)return;
  const at=Math.max(absNow(s),s.day*1440+21*60),tpl='eve:'+eve.act;
  const t={id:`c${s.day}.${ch.seq++}:${tpl}`,kind:'member',room:eve.who,tpl,members:[eve.who],at,
    lines:ask(s,eve).map(text=>({at,from:eve.who!,text})),turn:-1,status:'read',read:false,chosen:[],vars:{}} as ChatThread;
  prepareEve(s,t,eve.with,eve.focus);
  ch.threads.push(t);if(asks)eve.chat=t.id;
}
const vars=(s:GameState,e:Eve)=>({상대:e.who&&e.with?palName(s,e.who,e.with):'',종목:e.focus?FOCUS_LABEL[e.focus]:'연습'});
const ask=(s:GameState,e:Eve)=>(e.who&&LINES[e.act]?.[e.who]?.ask||[]).map(t=>render(t,vars(s,e))).filter((t):t is string=>!!t);
/** 답이 내일이 아닌 날에 들어가면 글의 「내일」도 그 요일로 */
const onDay=(s:GameState,text:string,d?:number)=>d===undefined||d===s.day%7+1?text:text.replace(/내일(?= )/g,`${'월화수목금'[d]}요일에`).replace(/내일/g,`${'월화수목금'[d]}요일`);
const wishOf=(e:Eve,act:string):Omit<Wish,'day'|'from'>=>({act:act==='lesson'&&e.focus?'lesson':act,
  ...(act==='duo'&&e.act==='duo'?{who:e.who,with:e.with}:act==='lesson'?{who:e.who}:{}),...(e.focus?{focus:e.focus}:{})});
/** 오늘 밤에 보일 반응 하나. 없으면 null. */
export function eveView(s:GameState,R:Rules,F:Rec):EveView|null{
  const w=s.studio,e=w?.eve;
  if(!w||!e||e.day!==s.day||s.phase!=='night')return null;
  if(e.chat&&queued(s,'link:'+e.chat))return null;
  const x=todayAct(s,w,R);
  if(!x)return null;
  const place=evePlace(e.act),posts=place==='pulse'?published(s):[];
  // 묻지 않는 톡은 LINK에만 있고 밤 목록에는 읽지 않은 톡으로 보인다
  let lines=place==='pulse'?posts.map(p=>p.text):place==='link'&&CHOICE[e.act]?ask(s,e):[];
  if(e.chat){const t=s.chat?.threads.find(t=>t.id===e.chat);if(t&&(t.vars.story||t.vars.variant||!t.tpl.startsWith('eve:')))lines=t.lines.filter(l=>l.from===e.who).map(l=>l.text)}
  const row=lines.length?CHOICE[e.act]??[]:[];
  // 고를 길이 둘일 때만 묻는다. 넣을 날이 없으면 묻는 말도 보이지 않는다(이미 온 LINK는 읽기만)
  let options:EveView['options']=[];
  if(e.pick!==undefined)options=row.map(o=>({...o,label:onDay(s,o.label,o===row[e.pick!]?e.to:undefined)}));
  else if(row.length&&e.who){
    options=row.flatMap(o=>{
      if(!o.act)return [{...o}];
      const d=wishDay(s,w,R,F,wishOf(e,o.act));
      return d===undefined?[]:[{...o,label:onDay(s,o.label,d),day:d,...(o.act==='lesson'?{cost:R.support.lesson.cost}:{})}];
    });
    if(options.length<2||!options.some(o=>o.act))options=[];
    if(!options.length&&!e.chat)lines=[];
  }
  const plain=!lines.length;
  const picked=e.pick===undefined?undefined:row[e.pick];
  const reply=picked&&e.who?LINES[e.act]?.[e.who]?.[picked.act] as string|undefined:undefined;
  const to=picked?.act&&e.to!==undefined?render(e.to===s.day%7+1?T.tomorrow:T.later,{날:'월화수목금'[e.to]!,활동:actOf(picked.act)?.name??''})??'':'';
  return {place,act:e.act,name:x.name,who:plain?undefined:e.who,with:e.with,lines,plain,options,...(posts[0]?{post:posts.at(-1)!.id}:{}),
    ...(e.pick!==undefined?{pick:e.pick,reply:reply?onDay(s,render(reply,vars(s,e))??'',e.to):'',to}:{})};
}
/** 오늘 끝낸 그 일 때문에 실제로 올라온 팬 글만. 공개된 것이 없으면 반응도 없다 */
const published=(s:GameState)=>{
  const ids=new Set(s.studio?.receipts.filter(r=>r.day===s.day).map(r=>r.id)),from=new Set(s.feed?.signals.filter(x=>x.src?.kind==='task'&&ids.has(x.src.id)).map(x=>x.id));
  return (s.feed?.posts??[]).filter(p=>p.kind==='fan'&&!p.rx?.pending&&!!p.text&&!!p.sigId&&from.has(p.sigId)).slice(-2);
};

/** 답을 고른다. 하룻밤에 한 번이고, 되돌리거나 다시 고를 수 없다. */
export function answerEve(s:GameState,R:Rules,F:Rec,act:string):string{
  const w=s.studio,e=w?.eve,v=eveView(s,R,F);
  const i=CHOICE[e?.act??'']?.findIndex(o=>o.act===act)??-1;
  if(!w||!e||!v||e.pick!==undefined||i<0||!v.options.some(o=>o.act===act))return '일정이 바뀌었어요. 다시 확인해 주세요.';
  e.pick=i;
  note(s,R,'EVE/'+e.act,act||'none',e.who);note(s,R,'EVE/'+e.act);
  if(act){
    const x=wishOf(e,act),d=wishDay(s,w,R,F,x);
    if(d!==undefined){w.wish={...x,day:d,from:s.day};e.to=d}
  }
  const t=s.chat?.threads.find(t=>t.id===e.chat),{reply,to}=eveView(s,R,F)??{};
  if(t){
    const at=Math.max(absNow(s),t.at);
    t.lines.push({at,from:'manager',text:onDay(s,CHOICE[e.act]![i]!.label,e.to)},...(reply?[{at,from:e.who!,text:reply}]:[]),...(to?[{at,from:'system',text:to,kind:'result' as const}]:[]));
    if(t.vars.story==='sj'){
      t.lines.splice(t.lines.length-Number(!!to)-Number(!!reply),Number(!!reply));
      afterPlan(t,act,at);
    }
    t.read=true;
    syncContacts(s);
  }
  return '';
}

/** 아침이 될 때 한 번(game.ts endDay, 오늘 손패가 정해진 뒤): 약속한 날이면 오늘 추천을 바꾸고, 못 넣으면 이번 주의 다음 빈 날로 넘긴다. */
export function eveMorning(s:GameState,R:Rules,F:Rec):void{
  const w=s.studio;
  if(!w)return;
  if(!w.plan?.daily||w.week!==Math.floor(s.day/7)||s.day%7>4||s.phase!=='morning'){delete w.wish;return}
  delete w.note;
  const x=w.wish;
  if(x&&x.day<=s.day%7){
    delete w.wish;
    const now=draft(s,R),open=openPlan(now),v=blockView(s,open,R,s.day%7),busy=v.fixed||halfViews(s,open,R,s.day%7).some(h=>h.fixed);
    const duo=x.act==='duo'&&x.who?planWith(s,R,x.who,x.focus??'vocal',x.with)??undefined:undefined;
    const r=busy?undefined:trySwap(s,now,R,x.act,duo,undefined,x.act==='lesson'&&x.who?{who:[x.who]}:{});
    if(r&&!r.error&&!kept(s,open,r.next,R,s.day%7)){
      writeSwap(s,now,r.next,R);
      const key=x.act as keyof typeof DATA.morning;
      s.studio!.note={day:s.day,act:x.act,text:render(DATA.morning[key]??'',{이름A:given(s,x.who??''),이름B:given(s,x.with??''),이름:given(s,x.who??'')})??''};
    }else{
      const d=wishDay(s,draft(s,R),R,F,x);
      if(d!==undefined)s.studio!.wish={...x,day:d};
      // 조용히 없애지 않고 못 한 까닭 대신 결과를 한 줄로 알린다
      else s.studio!.note={day:s.day,act:'*',text:render(DATA.morning.lost,{활동:actOf(x.act)?.name??''})??''};
    }
  }
  if(!s.studio!.note)heal(s,R);
  rememberRec(s,R);
}
/** 확정한 뒤 들어온 회사 일정 때문에 목표가 닿지 않게 되면, 오늘 하루만 목표 활동으로 다시 추천한다. */
function heal(s:GameState,R:Rules):void{
  const w=draft(s,R),cards=currentCards(w),c=cards.find(c=>!planReaches(c.id,w,R)),g=goalOf(c?.id),d=s.day%7;
  if(!c||!g||!w.lost)return;
  const fine=cards.filter(o=>o!==c&&planReaches(o.id,w,R)); // 함께 고른 목표가 이미 닿으면 깨지 않는다
  const open=openPlan(w);
  if(halfViews(s,open,R,d).some(h=>h.fixed))return;
  const keys=[...new Set(g.route.flat())];
  for(const token of keys){
    const r=placeToken(s,open,R,d,token,{id:c.id});
    if(r.error||!planReaches(c.id,r.next,R)||fine.some(o=>!planReaches(o.id,r.next,R)))continue;
    const jobs=r.next.jobs,next={...w,jobs,detail:{day:s.day,base:{}}};
    writeSwap(s,w,next,R);
    const act=tokenAct(token);
    delete s.studio!.lost;
    s.studio!.note={day:s.day,act,text:render(DATA.morning.company,{활동:act==='*'?actName(s,R,jobs[0]):actOf(act)?.name??''})??''};
    return;
  }
}
/** 아침 화면 한 줄. 그 활동을 이미 다른 것으로 바꿨으면 보이지 않는다. */
export function eveNote(s:GameState,R:Rules):string{
  const w=s.studio,n=w?.note;
  if(!w||!n||n.day!==s.day)return '';
  return dayJobs(draft(s,R),s.day%7).some(j=>n.act==='*'||(duoActOf(j)||actFor(s,R,j))===n.act)?n.text:'';
}
