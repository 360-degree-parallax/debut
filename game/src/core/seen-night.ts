// 직접 본 장면과 방문 약속을 밤마다 한 번 정한다(DEC-341, 기록 · 화면은 core/seen.ts).
// 오늘 실제로 간 곳(s.visits)에서 장면 하나를 고르고, 약속이 어떻게 됐는지 정하고, LINK를 한 통까지 보낸다. 난수 · 화면을 쓰지 않는다.
import type {Rules} from './config';
import type {GameState} from './model';
import {absNow,chatOpen,ensureChat,isClosed,linkOpen,roomTail} from './chat';
import {busyForExtras,hasDailyContact} from './daily-rhythm';
import {draft} from './studio';
import {roomsOf,visitsOn,visitRooms,type Room,type Visit} from './morning-detail';
import {fillSeen,freshSeen,isSeenThread,JUNHEE,SEEN,SHOOT,TEAM,TEAMWORK,WEEK_LIMIT,weekOf,type SeenState,type SeenStory} from './seen';
import {peopleIn,photos,showsFour} from './album';
import {tutPick} from './tutscene';
import {open} from './story-mark';

/** 둘째 주부터 넷째 주까지. 첫 주는 정해진 대본만 나온다 */
export function seenOpen(s:GameState,R:Rules):boolean{
  return !!s.firstWeek08&&s.company.debutDay==null&&weekOf(s.day)>=1&&weekOf(s.day)<R.weekDaily.visitWeeks&&s.day%7<=4&&
    TEAM.every(id=>s.members.some(m=>m.id===id));
}

// ── 오늘 무엇을 봤나 ────────────────────────────────────────
/** 함께 있던 사람. 두 방 가운데 고른 날은 그 방의 다른 한 명, 넷이 찍은 날은 남도하(없으면 앞사람) */
const partner=(v:Visit,id:string)=>{const rest=v.ids.filter(x=>x!==id);return rest.length>1&&rest.includes('T03')?'T03':rest[0]??''};
/** 진태건의 십 분은 노래 · 랩 한 소절을 두고 벌어진 일이라 춤 방에서는 나오지 않는다 */
const sung=(f?:string)=>f==='vocal'||f==='rap';
/** 오늘 간 곳이 이 멤버의 장면 조건에 맞는가. 맞으면 함께 있던 사람 */
export function sceneWith(v:Visit|undefined,id:string):string{
  if(!v?.done||!v.ids.includes(id)||v.place==='office'||v.place==='care')return '';
  const room=v.place==='practice'&&v.source==='chosen'&&v.ids.length===2,shoot=SHOOT.has(v.task),four=TEAM.every(x=>v.ids.includes(x));
  const ok=id==='T01'?room&&(v.focus==='dance'||v.focus==='charm')||v.task==='field_shoot'&&v.ids.length>1
    :id==='T02'?room&&sung(v.focus):id==='T03'?four&&(shoot||TEAMWORK.has(v.task)):room&&v.focus==='vocal';
  return ok?partner(v,id):'';
}
/** 다시 만난 장면이 이어질 수 있는가. 앞 일을 겪은 사람만 할 수 있는 말이 있으면 같은 짝이어야 한다 */
const nextFits=(id:string,st:SeenStory,with_:string)=>!(id==='T02'&&st.pick===1||id===JUNHEE&&st.pick===1&&st.with)||st.with===with_;

interface Found{member:string;step:'start'|'next';with:string}
/** 오전 · 오후에 간 곳 가운데 이 멤버의 장면이 되는 곳에 함께 있던 사람 */
const sceneAmong=(vs:readonly Visit[],id:string)=>vs.map(v=>sceneWith(v,id)).find(Boolean)??'';
function candidates(s:GameState,z:SeenState,vs:readonly Visit[]):Found[]{
  const met=(id:string)=>Math.max(-1,...(s.visits??[]).filter(x=>x.done&&x.day<s.day&&x.place!=='office'&&x.ids.includes(id)).map(x=>x.day));
  const count=(id:string)=>Number(z.stories[id]?.day!==undefined)+Number(z.stories[id]?.next!==undefined);
  const order=(id:string)=>s.members.findIndex(m=>m.id===id);
  // 이미 시작한 이야기가 먼저. 약속을 놓친 준희의 「1번부터 듣자」도 시작한 이야기로 친다
  const begun=(x:Found)=>x.step==='next'||x.member===JUNHEE&&!!z.promise;
  return TEAM.flatMap((id):Found[]=>{
    const with_=sceneAmong(vs,id),st=z.stories[id];
    if(!with_||st?.next!==undefined)return [];
    if(st&&(st.day!==undefined||st.pick!==undefined))return (st.day??0)<s.day&&nextFits(id,st,with_)&&open(s,`SEEN/${id}-next`)?[{member:id,step:'next',with:with_}]:[];
    return s.day>=(st?.from??0)&&open(s,`SEEN/${id}-start`)?[{member:id,step:'start',with:with_}]:[];
  }).sort((a,b)=>Number(begun(b))-Number(begun(a))||count(a.member)-count(b.member)||met(a.member)-met(b.member)||order(a.member)-order(b.member));
}

// ── 약속 ─────────────────────────────────────────────────
/** 그날 아침이 됐을 때의 두 방(이미 잡힌 주간표로 미리 봄) */
const onDay=(s:GameState,day:number):GameState=>day===s.day?s:{...s,day,phase:'morning'};
function roomOn(s:GameState,R:Rules,day:number,rooms:(x:GameState)=>Room[]=x=>visitRooms(x,draft(x,R),R)):Room|undefined{
  if(weekOf(day)!==weekOf(s.day)||day%7>4||!s.studio?.plan?.daily||s.studio.week!==weekOf(s.day))return;
  return rooms(onDay(s,day)).find(r=>r.ids.includes(JUNHEE));
}
/** 내일 준희의 보컬 연습에 갈 수 있고 아직 잡은 약속이 없을 때만 */
export function canPromise(s:GameState,R:Rules):Room|undefined{
  const z=s.seen;
  if(!seenOpen(s,R)||s.phase!=='night'||z?.promise||z?.stories[JUNHEE]?.day!==undefined||weekCount(z,s.day)>=WEEK_LIMIT)return;
  const r=roomOn(s,R,s.day+1);
  return r?.focus==='vocal'?r:undefined;
}
/** 약속을 꺼낼 수 있는 날이 이번 주 어느 밤에 남아 있는가(그날까지 긴 장면 한 몫을 비워 둠) */
const fresh=(z:SeenState|undefined)=>!z?.promise&&z?.stories[JUNHEE]?.day===undefined&&z?.links.offer===undefined;
function promiseAhead(s:GameState,R:Rules):boolean{
  if(!fresh(s.seen))return false;
  for(let day=s.day+1;weekOf(day)===weekOf(s.day)&&day%7<=4;day++)if(roomOn(s,R,day)?.focus==='vocal')return true;
  return false;
}
const weekCount=(z:SeenState|undefined,day:number)=>(z?.days??[]).filter(d=>weekOf(d)===weekOf(day)).length;
const other=(r:Room)=>r.ids.find(x=>x!==JUNHEE)!;
export interface MorningPromise{
  /** 약속한 방 번호(두 방 화면). 없으면 오늘은 갈 수 없음 */
  room?:number;
  /** 약속한 방인데 종목이 보컬이 아님 → 「보컬로 바꾸고 만나기」 */
  change?:true;
  line?:string;
}
/** 아침 화면에 보일 약속 */
export function morningPromise(s:GameState,R:Rules):MorningPromise|null{
  const p=s.seen?.promise;
  if(!p||p.state!=='set'||p.day<s.day)return null;
  if(p.day>s.day)return p.moved?{line:SEEN.promise.moved}:null;
  const w=draft(s,R),rooms=visitRooms(s,w,R),i=rooms.findIndex(r=>r.ids.includes(JUNHEE));
  if(i<0)return {line:w.jobs.some(j=>j.company)?SEEN.promise.moved:SEEN.promise.miss};
  return {room:i,...(rooms[i]!.focus!=='vocal'?{change:true as const}:{})};
}

function settlePromise(s:GameState,R:Rules,z:SeenState,vs:readonly Visit[]):void{
  const p=z.promise;
  if(!p||p.state!=='set'||p.day>s.day)return;
  if(sceneAmong(vs,JUNHEE)&&p.day===s.day){p.state='kept';return}
  const company=draft(s,R).jobs.some(j=>j.company);
  const cut=vs.some(v=>v.source==='chosen'&&v.place==='practice'&&v.ids.includes(JUNHEE)&&v.focus==='vocal'&&!v.done); // 갔지만 그 연습이 열리지 않음
  if(!company&&!cut){p.state='other';return}
  // 회사 일정 · 필수 사건: 같은 주에 한 번만 옮긴다. 없으면 파일로 받는다
  if(!p.moved)for(let day=s.day+1;day%7>0&&day%7<=4;day++){
    const r=roomOn(s,R,day);
    if(r?.focus==='vocal'){z.promise={...p,day,with:other(r),moved:true};return}
  }
  p.state='outside';
}

// ── LINK ────────────────────────────────────────────────
function send(s:GameState,z:SeenState,key:string,who:string):void{
  const ch=ensureChat(s),l=key.startsWith('end.')?SEEN.ends[key.slice(4)]!:SEEN.links[key]!,at=Math.max(absNow(s),roomTail(s,l.room));
  ch.threads.push({id:'life:'+ch.seq++,kind:'life',life:'seen:'+key,tpl:'life:seen:'+key,room:l.room,members:[],at,
    lines:l.lines.map(text=>({at,from:l.room,text:fillSeen(s,text,who)})),turn:0,status:'wait',read:false,chosen:[],vars:{짝:who}});
  z.links[key]=s.day;
  (ch.life??={used:[]}).pushDay=s.day; // 고르는 연락은 하루 한 통(DEC-237)
}
const canSend=(s:GameState,R:Rules,key:string)=>chatOpen(s,R)&&linkOpen(s,R)&&!isClosed(s,SEEN.links[key]!.room)&&s.seen?.links[key]===undefined&&open(s,'SEEN/link-'+key.replace('.','-'));
/** 가지 않은 방의 소식. 이야기가 시작된 사람 것만 보내 먼저 본 장면과 어긋나지 않게 한다 */
function missedRoom(s:GameState,R:Rules,z:SeenState,vs:readonly Visit[]):{key:string;with:string}|undefined{
  const went=vs.filter(v=>v.source==='chosen'&&v.place==='practice'&&v.ids.length===2&&v.done);
  if(!went.length)return;
  const room=roomsOf(s,draft(s,R),R).find(r=>!went.some(v=>r.ids.some(x=>v.ids.includes(x))));
  if(!room)return;
  const has=(id:string)=>room.ids.includes(id),mate=(id:string)=>room.ids.find(x=>x!==id)!;
  const list:{key:string;with:string;member:string}[]=[];
  if(has('T01')&&(room.focus==='dance'||room.focus==='charm')){
    if(mate('T01')==='T03')list.push({key:'clip.T03',with:'T03',member:'T01'});
    else if(z.stories.T01?.day!==undefined)list.push({key:'clip.T01',with:mate('T01'),member:'T01'});
  }
  if(has('T02')&&sung(room.focus)&&z.stories.T02?.day!==undefined)list.push({key:'ten',with:mate('T02'),member:'T02'});
  const seen=(id:string)=>z.stories[id]?.next??z.stories[id]?.day??-1;
  return list.filter(x=>canSend(s,R,x.key)).sort((a,b)=>seen(a.member)-seen(b.member))[0];
}

// ── 첫 월말 평가 날 밤(DEC-343) ─────────────────────────────────
/** 오늘 본 첫 월말 평가. 시작 확정이 있는 새 화면에서만(옛 저장의 평가에는 붙이지 않음) */
const endEval=(s:GameState)=>s.company.debutDay==null&&s.seen?.links.end===undefined&&TEAM.every(id=>s.members.some(m=>m.id===id))
  ?s.opening?.evals?.find(e=>e.day===s.day&&e.month?.staged):undefined;
/** 이달에 직접 만난 날 수와 마지막으로 만난 날(돌봄도 셈). 첫 주는 정해진 대본이라 넷이 같다 */
export function metDays(s:GameState,id:string):{days:number;last:number}{
  const days=[...new Set((s.visits??[]).filter(v=>v.done&&v.day>=7&&v.day<=s.day&&v.place!=='office'&&v.ids.includes(id)).map(v=>v.day))];
  return {days:days.length,last:Math.max(-1,...days)};
}
/** 누가 연락하나: 개인 · 짝 사진에 없는 사람 가운데 가장 덜 만난 사람. 고루 만났거나 모두 사진에 있으면 고른 장면의 주인공, 넷의 장면이면 첫 순서 */
export function endSenders(s:GameState,first:string,cut:{key:string;who?:string}|undefined):string[]{
  const kept=photos(s),met=Object.fromEntries(TEAM.map(id=>[id,metDays(s,id)])),shown=new Set(kept.flatMap(peopleIn));
  const less=(a:string,b:string)=>met[a]!.days-met[b]!.days||met[a]!.last-met[b]!.last||s.members.findIndex(m=>m.id===a)-s.members.findIndex(m=>m.id===b);
  const n=TEAM.map(id=>met[id]!.days),missing=TEAM.filter(id=>!shown.has(id)).sort(less);
  const even=Math.max(...n)-Math.min(...n)<=1,lead=even||!missing.length?[cut?.who??first]:missing;
  return [...new Set([...lead,...missing,...[...TEAM].sort(less)])];
}
function monthEnd(s:GameState,R:Rules):void{
  const e=endEval(s);
  if(!e)return;
  if(s.phase!=='night'){ // 낮에는 오늘의 고르는 연락 한 통을 비워 둔다(DEC-237)
    if(s.seen?.hold!==s.day&&!hasDailyContact(s))(s.seen??=freshSeen()).hold=s.day;
    return;
  }
  const z=(s.seen??=freshSeen());
  if(!e.seen||!chatOpen(s,R)||!linkOpen(s,R))return; // 평가를 보기 전에는 평가 이야기를 꺼내지 않는다
  if(z.hold===s.day)delete z.hold;
  else if(hasDailyContact(s))return;
  const kept=photos(s),laugh=kept.find(p=>p.key==='t01.cut');
  // 남도하는 넷이 찍은 사진이 있어야 할 수 있는 말이다
  const who=endSenders(s,e.month!.first??TEAM[0],e.month!.cut).find(id=>!isClosed(s,id)&&(id!=='T03'||kept.some(showsFour))&&open(s,'SEEN/end-'+id+(id==='T01'&&laugh?.with?'-pair':'')));
  if(!who)return;
  const pair=who==='T01'&&!!laugh?.with;
  send(s,z,'end.'+who+(pair?'.pair':''),pair?laugh!.with!:'');
  z.links.end=s.day;
}

// ── 하루 한 번 ──────────────────────────────────────────────
/** 하루에 여러 번 불러도 밤에 한 번만 정한다. 낮에는 오늘 밤 준희의 연락 자리(하루 한 통, DEC-237)를 먼저 잡아 둔다. */
export function seenNight(s:GameState,R:Rules):void{
  if(s.seen&&weekOf(s.day)>=R.weekDaily.visitWeeks)closeSeen(s);
  monthEnd(s,R);
  if(!seenOpen(s,R)||s.seen?.judged===s.day||!s.studio?.plan?.daily||s.studio.week!==weekOf(s.day))return;
  if(s.phase!=='night'){
    const wait=s.seen?.hold!==s.day&&fresh(s.seen)&&s.day%7<4&&roomOn(s,R,s.day+1)?.focus==='vocal'&&!hasDailyContact(s);
    if(wait)(s.seen??=freshSeen()).hold=s.day;
    return;
  }
  const z=(s.seen??=freshSeen()),v=visitsOn(s,s.day);
  delete z.hold; // 여기부터는 실제로 온 연락만 센다
  z.judged=s.day;
  const was=z.promise?.state;
  settlePromise(s,R,z,v);
  const now=was==='set'?z.promise!.state:undefined;
  // 장면: 하루 하나 · 한 주 둘. 남은 약속이나 약속할 날이 있으면 그 몫을 비워 둔다
  const reserve=z.promise?.state==='set'||promiseAhead(s,R)?1:0,story=s.filmBook?.lowAtClose!==s.day&&!!tutPick(s,R,'night'); // 종전 퇴근 직전 병결로 비워 둔 방문 장면 순서 유지
  const found=candidates(s,z,v),kept=now==='kept'?found.find(x=>x.member===JUNHEE):undefined;
  const first=found[0],pick=kept??(!story&&first&&weekCount(z,s.day)+(first.member===JUNHEE?0:reserve)<WEEK_LIMIT?first:undefined);
  if(pick){z.night={...pick,day:s.day};z.days.push(s.day)}
  // LINK: 약속 결과 → 내일 약속(기한이 있음) → 가지 않은 방 소식. 하룻밤 한 통
  if(now==='other'||now==='outside'){
    if(canSend(s,R,now))send(s,z,now,roomOn(s,R,s.day,x=>roomsOf(x,draft(x,R),R))?.ids.find(x=>x!==JUNHEE)??z.promise!.with);
    return;
  }
  if(hasDailyContact(s))return;
  const room=canPromise(s,R);
  if(room&&canSend(s,R,'offer')){send(s,z,'offer',other(room));return} // 급한 연락과 겹쳐도 읽을 수 있는 보통 대화로 남는다
  if(story||busyForExtras(s))return;
  const miss=missedRoom(s,R,z,v);
  if(miss)send(s,z,miss.key,miss.with);
}
/** 넷째 주가 끝나면: 읽지 않은 연락에는 더 답할 수 없고, 새 약속도 생기지 않는다. 본 장면은 그대로 남는다 */
function closeSeen(s:GameState):void{
  const z=s.seen!;
  if(z.promise?.state==='set')z.promise.state='closed';
  for(const t of s.chat?.threads??[])if(isSeenThread(t)&&t.status==='wait'&&(t.life!.slice(5) in SEEN.links||s.day>Math.floor(t.at/1440)&&!!SEEN.ends[t.life!.slice(9)]?.tonight)){t.status='done';t.turn=-1}
}

