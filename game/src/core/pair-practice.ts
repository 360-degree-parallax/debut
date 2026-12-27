// 둘이 정한 연습(T2). 같은 짝이 같은 종목을 서로 다른 이틀 맞추면 월요일에 한 번 자기들 순서를 제안하고, 그날 아침 맡길지 짚어 줄지 정한다.
// 넘기는 것은 그날 연습 안의 순서뿐이다. 성장 · 호흡 · 비용은 둘이 연습(duo-practice.ts) 그대로고, 근거는 T1의 완료 기록(memberPractice.log)만 본다.
// 난수와 화면을 쓰지 않는다. 숨은 콤비 · 관계 단계는 읽지 않는다.
import type {GameState} from './model';
import {pairKey} from './model';
import {RULES,type Rules} from './config';
import {note} from './story-mark';
import type {StudioState} from './studio';
import {draft} from './studio';
import {FOCUS_LABEL,blockView,type Focus} from './week-blocks';
import {fresh,givenOf,hear,planned,practiceMoment,targetOf,type PairPractice,type Preset} from './member-practice';
import {morningOpen,roomsOf,visitsOn} from './morning-detail';
import {absNow,ensureChat} from './chat';
import {render} from '../text/josa';
import MP from '../../data/member-practice.json';
import TEXT from '../../data/pair-practice.json';

export const PAIR_TEXT=TEXT;
export type Said=[who:string,text:string];
interface Row{ids:[string,string];focus:Focus;first:Said[];own:Said[];ownSeen?:Said[];ownChecked?:Said[];missedOwn:string[];missedCheck:string[];again:Said[];
  memo:{who:string;name:string;say:string;to?:Record<string,string>}}
const ROWS=TEXT.pairs as unknown as Row[];
const keyOf=(r:Row)=>pairKey(...r.ids);
const rowOf=(key:string)=>ROWS.find(r=>keyOf(r)===key);
const weekOf=(day:number)=>Math.floor(day/7);
const stateOf=(s:GameState):PairPractice=>((s.memberPractice??={log:[],asked:{},last:{}}).pairs??={asked:{},seen:{},past:{}});
const here=(s:GameState,r:Row)=>r.ids.every(id=>s.members.some(m=>m.id===id));
export const pairName=(s:GameState,ids:readonly string[])=>ids.map(id=>givenOf(s,id)).join(' · ');

/** 두 사람이 모두 이 종목의 둘이 연습을 마친 날(가까운 days일, 오늘 포함 여부는 부르는 쪽에서) */
function daysOf(s:GameState,ids:readonly string[],focus:Focus):number[]{
  const log=s.memberPractice?.log??[],[a,b]=ids as [string,string];
  const of=(x:string,y:string)=>log.filter(l=>l.way==='duo'&&l.who===x&&l.with===y&&l.focus===focus).map(l=>l.day);
  const other=new Set(of(b,a));
  return [...new Set(of(a,b))].filter(d=>other.has(d)).sort((x,y)=>x-y);
}
const doneToday=(s:GameState,ids:readonly string[],focus:Focus)=>daysOf(s,ids,focus).includes(s.day);

// ── 월요일 ────────────────────────────────────────────────
/** 이번 주에 권할 한 짝(상태를 바꾸지 않음). 마지막 제안이 오래된 쪽 → 짝 이름 순서 */
export function pickPair(s:GameState,R:Rules):{key:string;focus:Focus;basis:[number,number]}|null{
  const asked=s.memberPractice?.pairs?.asked??{},week=weekOf(s.day);
  const rows=ROWS.filter(r=>here(s,r)).flatMap(r=>{
    const key=keyOf(r),was=asked[key],days=daysOf(s,r.ids,r.focus).filter(d=>d<s.day&&s.day-d<=R.memberPractice.pairDays);
    if(days.length<R.memberPractice.needDays)return [];
    const basis:[number,number]=[days.at(-2)!,days.at(-1)!];
    if(was&&(was.week>=week-1||was.basis.join()===basis.join()))return [];
    return [{key,focus:r.focus,basis,was:was?.week??-1}];
  }).sort((a,b)=>a.was-b.was||(a.key<b.key?-1:1));
  const top=rows[0];
  return top?{key:top.key,focus:top.focus,basis:top.basis}:null;
}
/** 월요일 아침이 될 때 한 번. T1(practiceMonday)보다 먼저 불러야 한 주에 한 건만 권한다. */
export function pairMonday(s:GameState,R:Rules):void{
  if(s.day%7!==0||s.day<R.memberPractice.fromDay)return;
  const was=s.memberPractice?.pairs,week=weekOf(s.day),old=was?.offer;
  if(was){delete was.offer;delete was.load;delete was.memo}
  if(was&&old?.done!==undefined&&old.week===week-1){
    if(old.how==='check')was.memo={week,key:old.key,who:rowOf(old.key)!.memo.who,focus:old.focus};
    else was.load={week,key:old.key,focus:old.focus};
  }
  if(was?.load||s.studio?.requests?.at(-1)&&s.studio.requests.at(-1)!.end===undefined)return;
  const top=pickPair(s,R);
  if(!top)return;
  const p=stateOf(s);
  p.offer={week,...top};
  p.asked[top.key]={week,basis:top.basis};
}
const presetFor=(s:GameState,w:StudioState,R:Rules,key:string,focus:Focus,from:'pair'|'load'):Preset|null=>{
  const r=rowOf(key);
  if(!r||!here(s,r))return null;
  const to=targetOf(s,w,R,{who:r.ids[0],focus,with:r.ids[1]},'pair');
  return to&&{...to,from};
};
export interface PairLine{kind:'offer'|'load';ids:[string,string];focus:Focus;name:string;to:Preset|null}
/** 월요일 확정 전 주간표에 보일 한 줄. to가 없으면 같이 쓸 시간이 없는 주 */
export function pairLine(s:GameState,w:StudioState,R:Rules):PairLine|null{
  const p=s.memberPractice?.pairs,x=p?.offer??p?.load,r=x&&rowOf(x.key);
  if(!p||!x||!r||x.week!==w.week||x.week!==weekOf(s.day)||s.phase!=='morning'||w.plan||!here(s,r))return null;
  const kind=p.offer?'offer' as const:'load' as const,goal={who:r.ids[0],with:r.ids[1],focus:x.focus,way:'pair' as const};
  if(p.offer?.choice==='mine'||planned(s,w,goal))return null;
  const to=presetFor(s,w,R,x.key,x.focus,kind==='load'?'load':'pair');
  if(kind==='load'&&(!to||!blockView(s,w,R,to.block).empty))return null; // 빈 날에만 불러온다. 이미 짠 날을 덮자고 하지 않음
  return {kind,ids:r.ids,focus:x.focus,name:pairName(s,r.ids),to};
}
/** 그 줄에서 편성기로 들어가 넣은 뒤에만 부른다. 다른 것을 넣었으면 남기지 않는다. */
export function choosePair(s:GameState,w:StudioState):void{
  const p=s.memberPractice?.pairs,x=p?.offer??p?.load,r=x&&rowOf(x.key);
  if(!p||!x||!r||x.week!==w.week||x.done!==undefined)return;
  const on=planned(s,w,{who:r.ids[0],with:r.ids[1],focus:x.focus,way:'pair'});
  if(p.offer){if(on)p.offer.choice='see';else delete p.offer.choice}
  else if(p.load){if(on)p.load.placed=true;else delete p.load.placed}
}
export function minePair(s:GameState):void{
  const o=s.memberPractice?.pairs?.offer;
  if(!o||o.done!==undefined||o.choice==='mine')return;
  o.choice='mine';
  const ev='TOGETHER/'+o.key.replace('|','+');
  note(s,RULES,ev,'mine','plan');note(s,RULES,ev);
}
/** 확정하는 순간 편성에 없으면 고르지 않은 것으로 둔다 */
export function sealPair(s:GameState,w:StudioState):void{
  const p=s.memberPractice?.pairs;
  if(p&&(p.offer?.choice==='see'||p.load?.placed))choosePair(s,w);
}

// ── 아침 ─────────────────────────────────────────────────
/** 오늘 아침 맡길지 짚어 줄지 고를 짝. 종목을 바꾸면 사라진다. */
export function pairMorning(s:GameState,R:Rules):{key:string;ids:[string,string];memo:string;how:'own'|'check'}|null{
  const o=s.memberPractice?.pairs?.offer,r=o&&rowOf(o.key);
  if(!o||!r||o.choice!=='see'||o.done!==undefined||o.week!==weekOf(s.day)||!morningOpen(s,R))return null;
  if(!roomsOf(s,draft(s,R),R).some(x=>pairKey(...x.ids)===o.key&&x.focus===o.focus))return null;
  return {key:o.key,ids:r.ids,memo:r.memo.name,how:o.how??'own'};
}
/** 하루 시작 전까지 몇 번이든 바꿀 수 있다 */
export function setPairWay(s:GameState,R:Rules,how:'own'|'check'):string{
  if(!pairMorning(s,R))return '일정이 바뀌었어요. 다시 확인해 주세요.';
  s.memberPractice!.pairs!.offer!.how=how;
  return '';
}

// ── 하루가 끝날 때 ───────────────────────────────────────────
/** 업무 하나가 끝날 때, T1이 기록한 바로 뒤. 두 사람이 다 마쳐야 한 번 센다. */
export function recordPair(s:GameState,who:string|undefined):void{
  const p=s.memberPractice?.pairs;
  if(!p||!who)return;
  const week=weekOf(s.day),o=p.offer,l=p.load,m=p.memo;
  const both=(x:{key:string;focus:Focus})=>{const r=rowOf(x.key);return !!r&&r.ids.includes(who)&&doneToday(s,r.ids,x.focus)};
  if(o&&o.choice==='see'&&o.done===undefined&&o.week===week&&both(o)){
    const ev='TOGETHER/'+o.key.replace('|','+');
    note(s,RULES,ev,'see','plan');note(s,RULES,ev,o.how??'own','morning');note(s,RULES,ev);
    o.done=s.day;o.how??='own';
    o.checked=p.past[o.key]?.how==='check'&&daysOf(s,rowOf(o.key)!.ids,o.focus).filter(d=>d<s.day).at(-1)===p.past[o.key]!.day;
    p.past[o.key]={day:s.day,how:o.how};
    const [a,b]=rowOf(o.key)!.ids,last=s.memberPractice!.last;
    for(const [x,y] of [[a,b],[b,a]] as const)last[x]=[...(last[x]??[]),{day:s.day,focus:o.focus,with:y}].slice(-8);
  }
  if(l?.placed&&l.done===undefined&&l.week===week&&both(l))l.done=s.day;
  if(m&&m.done===undefined&&m.week===week){
    // 짚어 준 메모는 다른 짝과 같은 종목을 할 때 이어진다
    const hit=s.memberPractice!.log.find(x=>x.day===s.day&&x.way==='duo'&&x.who===m.who&&x.focus===m.focus&&x.with&&pairKey(x.who,x.with)!==m.key&&doneToday(s,[x.who,x.with],m.focus));
    if(hit){m.done=s.day;m.with=hit.with!}
  }
}
const saw=(s:GameState,ids:readonly string[])=>visitsOn(s,s.day).some(v=>v.done&&v.place==='practice'&&ids.every(id=>v.ids.includes(id)));
/** 오늘 처음으로 곁에서 본 짝(종목별 한 번, 하루 한 짝) */
function firstSeen(s:GameState,R:Rules):Row|undefined{
  if(s.day<R.memberPractice.fromDay||s.day%7>4||s.duo?.some(x=>x.day===s.day))return; // 정해진 둘의 장면이 있던 날은 그것이 먼저
  const p=s.memberPractice?.pairs,seen=p?.seen??{};
  const rows=ROWS.filter(r=>here(s,r)&&doneToday(s,r.ids,r.focus)&&saw(s,r.ids));
  return rows.find(r=>seen[keyOf(r)]===s.day)??rows.filter(r=>seen[keyOf(r)]===undefined&&!p?.asked[keyOf(r)]).sort((a,b)=>keyOf(a)<keyOf(b)?-1:1)[0];
}
/** 오늘 밤 이 짝의 이야기(맡긴 날 · 짚어 준 날 · 불러온 날). 현장에서 봤는지까지 */
function tonight(s:GameState):{row:Row;how:'own'|'check'|'again';seen:boolean}|null{
  const p=s.memberPractice?.pairs,x=p?.offer?.done===s.day?p.offer:p?.load?.done===s.day?p.load:undefined,row=x&&rowOf(x.key);
  if(!p||!x||!row||!here(s,row))return null;
  return {row,how:x===p.offer?p.offer!.how??'own':'again',seen:saw(s,row.ids)};
}
/** 곁에서 본 밤의 대사. 같은 말은 한 시즌(lineDays)에 한 번: 맡긴 날의 말을 이미 들었으면 다시 만난 말로, 그것도 들었으면 대사 없이 지나간다. 짚어 준 날은 메모 이름만 */
function sceneOf(s:GameState,R:Rules,{row,how}:{row:Row;how:'own'|'check'|'again'}):{said?:string;lines:Said[]}|null{
  if(how==='check')return {lines:[]};
  const p=s.memberPractice!.pairs!,key=keyOf(row),first=p.seen[key];
  const rows:[string,Said[]|undefined][]=how==='again'?[['again',row.again]]:[['checked',p.offer!.checked?row.ownChecked:undefined],
    ['own',first!==undefined&&first<s.day&&row.ownSeen?row.ownSeen:row.own],['again',row.again]];
  const hit=rows.find(([k,x])=>x&&fresh(s,key+':'+k,R));
  return hit?{said:key+':'+hit[0],lines:hit[1]!}:null;
}
/** 오늘 고른 대로 마친 둘을 곁에서 봤고, 보여 줄 장면이 있는지 */
export const pairSeen=(s:GameState,R:Rules=RULES)=>{const t=s.phase==='night'?tonight(s):null;return !!t?.seen&&!!sceneOf(s,R,t)};
/** 밤에 한 번: 못 본 날은 한 사람이 LINK로 사실만. 본 날의 첫 대화는 다시 나오지 않게 적어 둔다. */
export function pairNight(s:GameState,R:Rules):void{
  if(s.phase!=='night')return;
  const t=tonight(s);
  if(t){
    const p=s.memberPractice!.pairs!;
    if(p.told===s.day)return;
    p.told=s.day;
    const scene=t.seen?sceneOf(s,R,t):null,sent=keyOf(t.row)+':missed-'+t.how;
    if(scene?.said)hear(s,scene.said);
    if(t.seen||t.how==='again'||!fresh(s,sent,R))return;
    hear(s,sent);
    const [who,...lines]=t.how==='check'?t.row.missedCheck:t.row.missedOwn;
    const ch=ensureChat(s),at=Math.max(absNow(s),s.day*1440+21*60),tpl='pair:'+keyOf(t.row);
    ch.threads.push({id:`c${s.day}.${ch.seq++}:${tpl}`,kind:'member',room:who!,tpl,members:[who!],at,
      lines:lines.map(text=>({at,from:who!,text})),turn:-1,status:'read',read:false,chosen:[],vars:{}});
    return;
  }
  const m=s.memberPractice?.pairs?.memo;
  if(m?.done===s.day&&m.with&&!practiceMoment(s)&&saw(s,[m.who,m.with])&&fresh(s,m.key+':memo',R))hear(s,m.key+':memo');
  const first=!practiceMoment(s)&&firstSeen(s,R);
  if(first)stateOf(s).seen[keyOf(first)]??=s.day;
}
/** 곁에 있던 날 밤 본 한 장면. 맡긴 · 짚어 준 연습 → 멤버가 고른 연습(T1) → 첫 합 → 이어 간 메모 */
export function pairMoment(s:GameState,R:Rules):{title:string;text:string}|undefined{
  if(s.phase!=='night')return;
  const say=(ids:readonly string[],focus:Focus,lines:Said[])=>({title:pairName(s,ids)+' '+FOCUS_LABEL[focus],text:lines.map(([who,text])=>givenOf(s,who)+' “'+text+'”').join('\n')});
  const t=tonight(s),p=s.memberPractice?.pairs;
  if(t?.seen){
    const {row}=t,scene=sceneOf(s,R,t);
    return t.how==='check'?{title:pairName(s,row.ids)+' '+FOCUS_LABEL[row.focus],text:row.memo.name}:scene?say(row.ids,row.focus,scene.lines):undefined;
  }
  const mine=practiceMoment(s);
  if(mine)return mine;
  if(t)return;
  const m=p?.memo;
  if(m?.done===s.day&&m.with&&saw(s,[m.who,m.with])&&fresh(s,m.key+':memo',R)){
    const {memo}=rowOf(m.key)!;
    return say([m.who,m.with],m.focus,[[m.who,memo.to?.[m.with]??memo.say]]);
  }
  const first=firstSeen(s,R);
  return first&&say(first.ids,first.focus,first.first);
}
/** 이번 주 이 멤버의 종목 설명에 붙는 한마디(지난주에 짚어 준 곳) */
export function memoOf(s:GameState,who:string,focus:Focus,w:StudioState):string{
  const m=s.memberPractice?.pairs?.memo;
  return m&&m.week===w.week&&m.week===weekOf(s.day)&&m.who===who&&m.focus===focus&&m.done===undefined?rowOf(m.key)?.memo.name??'':'';
}
/** 불러오기 단추 이름(T1과 같은 말) */
export const loadLabel=(s:GameState,x:PairLine)=>render(MP.ui.loadPair,{이름A:givenOf(s,x.ids[0]),이름B:givenOf(s,x.ids[1]),종목:FOCUS_LABEL[x.focus]})??'';
