// 첫 네 주 「직접 본 장면」과 LINK 방문 약속(DEC-341, #368 · 09-handoff/seen-moments-v2/B-stories.md). 글은 data/seen-moments.json.
// 이 파일은 기록의 모양 · 답장 · 장면 화면만(다른 파일이 가볍게 불러 씀). 밤마다 고르는 일은 core/seen-night.ts.
// 실력 · 체력 · 관계 · 평가는 하나도 바꾸지 않는다. 난수 · 화면을 쓰지 않는다. 읽지 않은 글은 매니저가 아는 일로 쓰지 않는다.
import data from '../../data/seen-moments.json';
import {render,jongOf} from '../text/josa';
import {RULES} from './config';
import type {GameState} from './model';
import {note} from './story-mark';
import type {ChatThread} from './chat-model';

/** practice = 촬영이 아니라 연습을 본 날의 글(도하의 사진 장면) */
export type SLine=[who:string,text:string|Record<string,string>,practice?:string];
interface Pick_{label:string;shot?:string;lines:SLine[]}
interface Part{lines:SLine[];shot?:string;choices?:Pick_[]}
interface Story{title:string;start:Part;next:Part[]}
interface Link{room:string;lines:string[];/** 「내일」을 묻는 연락: 그날 밤에만 답할 수 있음 */tonight?:true;choices:{text:string;reply:string[];promise?:boolean;ending?:boolean}[]}
export const SEEN=data as unknown as {stories:Record<string,Story>;links:Record<string,Link>;promise:{mark:string;miss:string;moved:string;change:string};
  /** 첫 금요일 단체 사진 뒤의 네 마디 · 사진 이름과 월말 한 줄 · 월말 밤 연락(DEC-343) */
  photoTalk:SLine[];shots:Record<string,{name:string;cut:string}>;ends:Record<string,Link>};
export const TEAM=['T01','T02','T03','T20'] as const;
export const JUNHEE='T20';
/** 카메라가 있는 촬영 · 넷이 합을 맞추는 연습 */
export const SHOOT=new Set(['field_shoot','pr_fan','ad_small','ad_big','act_prep_shoot']);
export const TEAMWORK=new Set(['train_team4','train_drill','train_joint','practice_group']);

/** 한 멤버의 이야기. pick = 첫 만남에서 고른 답, next = 다시 만난 날 */
export interface SeenStory{day?:number;with?:string;pick?:number;next?:number;/** 이 날부터 첫 장면이 나올 수 있음 */from?:number}
/** 약속은 준희와 녹음 듣기 하나뿐. set 약속함 · kept 지킴 · other 다른 선택 · outside 외부 사정 · closed 종료 */
export interface SeenPromise{day:number;made:number;with:string;state:'set'|'kept'|'other'|'outside'|'closed';moved?:true}
export interface SeenShot{key:string;day:number;member:string;/** 함께 있던 사람 */with?:string;ids:string[]}
/** 남긴 사진 한 장(DEC-343, core/album.ts). 하루에 한 장이라 날로 가리킨다 */
export interface AlbumPhoto{day:number;key:string;/** 누구 사진인가(넷의 사진이면 없음) */who?:string;with?:string;ids:string[]}
export interface SeenNight{member:string;step:'start'|'next';day:number;with:string;pick?:number}
export interface SeenState{
  stories:Record<string,SeenStory>;
  /** 긴 장면이 나온 날들 */
  days:number[];
  /** 보낸 LINK → 날 */
  links:Record<string,number>;
  shots:SeenShot[];
  promise?:SeenPromise;
  night?:SeenNight;
  judged:number;
  /** 금요일에 남긴 사진. 주마다 한 장까지(첫 주 단체 사진은 s.lights가 기억) */
  album?:AlbumPhoto[];
  /** 오늘의 고르는 연락 한 통을 밤의 준희에게 남겨 둔 날(core/daily-rhythm.ts) */
  hold?:number;
}
export const freshSeen=():SeenState=>({stories:{},days:[],links:{},shots:[],judged:-1});
export const WEEK_LIMIT=2;
export const weekOf=(d:number)=>Math.floor(d/7);
/** 그날 두 사람이 함께 있던 곳(오전 · 오후 두 곳 가운데) */
const visitThat=(s:GameState,n:{day:number;member:string;with:string})=>{
  const rows=(s.visits??[]).filter(v=>v.day===n.day);
  return rows.find(v=>v.done&&v.ids.includes(n.member)&&v.ids.includes(n.with))??rows.find(v=>v.ids.includes(n.member))??rows[0];
};

// ── 이름 넣기 ─────────────────────────────────────────────
const nameOf=(s:GameState,id:string)=>s.members.find(m=>m.id===id)?.name??'';
/** 지문은 성과 이름, 말에서는 부르는 이름. 부르는 이름에는 받침 뒤 「이」가 붙는다(태건이) */
export function nameVars(s:GameState,id:string):Record<string,string>{
  const full=nameOf(s,id),given=full.slice(1),jong=jongOf(given)>0,call=given+(jong?'이':'');
  // 표승재는 형인 진태건에게만 형을 붙인다
  const older=id==='T02';
  return {짝:full,부름:call,형:call+' 형',야:given+(jong?'아':'야'),부르는이:older?call+' 형이':call+'가'};
}
export const fillSeen=(s:GameState,text:string,who:string)=>render(text,nameVars(s,who))??text;

/** 주간표에 붙일 날(0 = 월). 추천 종목은 건드리지 않고 표시만 한다 */
export const promiseDay=(s:GameState):number=>{const p=s.seen?.promise;return p?.state==='set'&&weekOf(p.day)===weekOf(s.day)?p.day%7:-1};

// ── LINK ────────────────────────────────────────────────
export const isSeenThread=(t:ChatThread)=>!!t.life?.startsWith('seen:');
const linkOf=(t:ChatThread):Link|undefined=>{const k=t.life!.slice(5);return k.startsWith('end.')?SEEN.ends[k.slice(4)]:SEEN.links[k]};
/** 답할 것이 남은 줄. 「내일」 약속은 그날 밤에만 고를 수 있다 */
export function seenOptions(s:GameState,t:ChatThread):{id:string;label:string;line:boolean}[]{
  if(linkOf(t)?.tonight&&s.day>Math.floor(t.at/1440))return [];
  return (linkOf(t)?.choices??[]).flatMap((c,i)=>c.promise&&(s.day!==Math.floor(t.at/1440)||s.seen?.promise)?[]:[{id:'seen'+i,label:fillSeen(s,c.text,t.vars['짝']!),line:false}]);
}
export function replySeen(s:GameState,t:ChatThread,id:string,at:number):boolean{
  const c=linkOf(t)?.choices[Number(id.slice(4))],z=s.seen;
  if(!c||!z)return false;
  const who=t.vars['짝']!,day=Math.floor(t.at/1440);
  t.read=true;t.chosen.push(id);t.turn=-1;t.status='done';
  t.lines.push({at,from:'manager',text:fillSeen(s,c.text,who)},...c.reply.map(text=>({at,from:t.room,text:fillSeen(s,text,who)})));
  if(c.promise)z.promise={day:day+1,made:s.day,with:who,state:'set'};
  // 직접 고른 파일을 보낸 뒤에는 이틀 지나 새로 녹음한 것부터 함께 듣는다
  else if(t.life==='seen:offer'&&z.stories[JUNHEE]?.day===undefined)z.stories[JUNHEE]={...z.stories[JUNHEE],from:s.day+2};
  // 2번의 끝을 물어봤으면 다음에는 그 마지막 한 마디부터 맞춘다(첫 장면을 다시 틀지 않음)
  if(c.ending&&z.stories[JUNHEE]?.day===undefined)z.stories[JUNHEE]={...z.stories[JUNHEE],pick:1};
  return true;
}
/** 다시 만난 날의 글: 첫 만남에서 고른 답에 이어짐 */
export const nextPart=(id:string,st:SeenStory)=>{const list=SEEN.stories[id]!.next;return Math.min(st.pick??0,list.length-1)};

// ── 장면 화면 ──────────────────────────────────────────────
export interface SeenView{key:string;member:string;with:string;title:string;/** 배경: 촬영 자리 · 녹음실 · 연습실 */place:'field'|'studio'|'practice';/** cut = 그 대목 그림의 이름(파일이 있을 때만 화면에 나옴) */lines:{who:string;text:string;cut:string}[];choices:{id:number;label:string}[];done:boolean}
const partOf=(s:GameState,n:SeenNight):Part=>{const st=SEEN.stories[n.member]!;return n.step==='start'?st.start:st.next[nextPart(n.member,s.seen!.stories[n.member]!)]!};
export const pendingSeen=(s:GameState):SeenNight|null=>s.seen?.night?.day===s.day&&s.phase==='night'?s.seen.night:null;
export function seenView(s:GameState):SeenView|null{
  const n=pendingSeen(s);
  if(!n)return null;
  const part=partOf(s,n),chosen=n.pick===undefined?undefined:part.choices?.[n.pick];
  const v=visitThat(s,n),drill=!!v&&!SHOOT.has(v.task);
  const line=([who,text,practice]:SLine)=>who==='짝'?{who:n.with,text:(text as Record<string,string>)[n.with]??''}:{who:who==='N'?'':who==='M'?'manager':who,text:fillSeen(s,drill&&practice||text as string,n.with)};
  const again=n.step==='start'?'':'again-'+nextPart(n.member,s.seen!.stories[n.member]!);
  const base=n.member+'-'+(again||'start'),after=n.member+'-'+(again?again+'-':'')+n.pick;
  return {key:`${n.member}:${n.step}:${n.day}`,member:n.member,with:n.with,title:SEEN.stories[n.member]!.title,
    place:v?.place==='field'?'field':v?.focus==='vocal'?'studio':'practice',
    lines:[...part.lines.map(l=>({...line(l),cut:base})),...(chosen?[['M',chosen.label] as SLine,...chosen.lines].map(l=>({...line(l),cut:after})):[])],
    choices:chosen?[]:(part.choices??[]).map((c,id)=>({id,label:fillSeen(s,c.label,n.with)})),done:!!chosen||!part.choices};
}
/** 다시 만난 장면은 글마다 대목이 있다 */
const beatOf=(s:GameState,n:SeenNight)=>n.step==='start'?'main':String(nextPart(n.member,s.seen!.stories[n.member]!));
export function pickSeen(s:GameState,pick:number):boolean{
  const n=pendingSeen(s);
  if(!n||n.pick!==undefined||!partOf(s,n).choices?.[pick])return false;
  n.pick=pick;
  note(s,RULES,`SEEN/${n.member}-${n.step}`,String(pick),beatOf(s,n));
  return true;
}
/** 장면을 닫는다. 그때 본 행동만 사진 후보로 남는다 */
export function closeSeenScene(s:GameState):boolean{
  const n=pendingSeen(s),z=s.seen!;
  if(!n)return false;
  const part=partOf(s,n);
  if(part.choices&&n.pick===undefined)return false;
  if(n.step==='next')note(s,RULES,`SEEN/${n.member}-next`,undefined,beatOf(s,n));
  note(s,RULES,`SEEN/${n.member}-${n.step}`);
  const shot=n.pick===undefined?part.shot:part.choices![n.pick]!.shot;
  if(shot)z.shots.push({key:shot,day:n.day,member:n.member,with:n.with,ids:visitThat(s,n)?.ids??[n.member,n.with]});
  z.stories[n.member]=n.step==='start'?{day:n.day,with:n.with,...(n.pick===undefined?{}:{pick:n.pick})}:{...z.stories[n.member],next:n.day};
  delete z.night;
  return true;
}
