// DEC-197 「한 번 정하고 하루씩」 화면: 월요일 목표 네 장(시안 JC1) · 하루 한 장면(JC2) · 금요일은 퇴근길(DEC-226, FridayBye) · 연락 알림(K1~K4).
// 값과 저장 상태는 core/day-flow.ts, 진행은 act.week.next. 화면은 고른 것을 보여 주고 부르기만 한다.
import {CARD_TEXT,gainsOn} from '../core/morning-card';
import {REL_LABEL} from '../core/labels';
import { Sheet } from './kit';
import { SunNight } from './SunHome';
import { SUN_TEXT } from './sun-home-view';
import {WeekBoard} from './StageDay';
import {STAGE_TEXT,weekBoard} from '../core/stage-day';
import {useEffect,useLayoutEffect,useState} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import {act,F,R} from '../game';
import type {GameState,Message} from '../core/model';
import {incidentDef,openIncidents} from '../core/incidents';
import {draft,pendingCheckIn,specialOption,answerCheckIn,ST,type StudioState} from '../core/studio';
import {dayContacts,dayName,gainsSince,shootDay,markToast,nextToast,tiredMembers,dailyWeek,dailyFrom} from '../core/day-flow';
import {missionEvidence,missionName} from '../core/mission-flow';
import {dayJobs,endOfDay as gridEnd} from '../core/week-grid';
import {durationText} from '../core/offer-card';
import {taskDef,taskMinutes} from '../core/tasks';
import {practiceQuestion} from '../core/day1-practice';
import {cameraChoices} from '../core/day3-practice';
import script from '../../data/run-a2.json';
import RUN from '../../data/day-running.json';
import {linkPrompt} from '../core/fixed4';
import {needsChoice} from '../core/week-auto';
import {evalAverage} from '../core/week-preview';
import {weekReview} from '../core/week-review';
import {rememberShoot} from '../core/week-choice';
import {roomName} from '../core/chat';
import {weekArt} from '../core/week-art';
import {points,displayChange} from '../core/points';
import {hasArt} from '../art';
import {Pfp} from './Pfp';
import {Room} from './Chat';
import {useHomeChips,urgentLine} from './home-chips';
import {UrgentChip,urgentSay} from './urgent-say';
import URGENT from '../../data/home-a.json';
import {Studio} from './Studio';
import {PickHead,FaceCrop} from './DayParts';
import {WordReview} from './pulse/WordReview';
import {WeekReaction,weekReactionReady} from './pulse/WeekReaction';
import {StudioEvent,AfterMoment} from './WorkSummary';
import {EndDaySheet} from './EndDaySheet';
import {endDayItems} from '../core/end-day';
import {justAnswered} from './incident-done';
import {byeActive,byeDue,byeFriday,startBye,finishBye} from '../core/friday-bye';
import {FridayBye} from './FridayBye';
import {dailyAfter,readAfter,afterTitle} from '../core/after-broadcast';
import {busyForExtras,quietMoment} from '../core/daily-rhythm';
import {pairMoment,pairSeen} from '../core/pair-practice';
import {eveView} from '../core/evening';
import {EveTrace,eveChip} from './EveTrace';
import {selectEvening,tonight} from '../core/studio-events';
import {dueReviews} from '../core/wordReview';
import {requestShell,useShellRequest} from './shell-nav';
import {gateDay} from './PurchaseGate';
import {tryStartDay} from './edition-store';
import {DuoFull,duoFullMark,duoFullToday} from './DuoFull';
import {colorOf} from './WeekBlocks';
import './day-flow.css';
import {PxFace} from './pixel';
import {companyDay,rankToday,ARC_TEXT} from './day-arc-view';

type Run=(f:(x:GameState)=>unknown)=>void;
const EN=['MON','TUE','WED','THU','FRI','SAT','SUN'],KO='월화수목금토일';
const num=(n:number)=>Math.round(n).toLocaleString('ko-KR');
const pop=(n:number)=>(Math.round(n*10)/10).toLocaleString('ko-KR');
const plus=(n:number,f=num)=>(n>0?'+':n<0?'−':'')+f(Math.abs(n));
const clock=(at:number)=>[Math.floor(at%1440/60),at%60].map(n=>String(n).padStart(2,'0')).join(':');

/** 확정표(읽기 전용) · 직접 바꾸기: DEC-196 활동 화면을 그대로 연다. 잠긴 주는 그 화면이 읽기 전용이 된다. */
function WeekView({s,run,back}:{s:GameState;run:Run;back:()=>void}){
  // HOME의 주간표와 같은 틀(뒤로 = ‹)
  return <div class="home-a df-week" data-home="a"><div class="hm-detail" data-home-detail><PickHead title="주간표" back="돌아가기" onBack={back}/><div class="hm-detail-body"><Studio s={s} run={run}/></div></div></div>;
}

// ── 월요일 ──────────────────────────────────────────────
/** DEC-210: 월요일은 네 장 고르기 대신 하루씩 고르는 일주일 화면(주간표)에서 시작한다. */
export function MondayWeek({s,run}:{s:GameState;run:Run}){
  return <div class="home-a df-week" data-home="a"><div class="hm-detail" data-home-detail><div class="hm-detail-body"><Studio s={s} run={run}/></div></div></div>;
}

// ── 하루 ────────────────────────────────────────────────
const DAY_KO=['월','화','수','목','금','토','일'];
const firstSentence=(t='')=>{const f=t.trim().split(/(?<=[.!?])\s/)[0]??'';return f.length>60?f.slice(0,58)+'…':f};
/** 평일 다섯 날의 그림(data/week-art.json). 토 · 일은 매니저의 방 */
function artOfWeek(s:GameState,w:StudioState){
  const monday=w.week*7;
  return weekArt(Array.from({length:5},(_,d)=>{const job=(w.actual?.[d]??dayJobs(w,d))[0];
    return job&&{task:job.task,approach:job.approach,shoot:shootDay(s,w,monday+d,R)}}),hasArt)
    .map(p=>p||'scene/portrait/practice-room.webp').concat('weekend/room.webp','weekend/room.webp'); // DEC-203
}
export function DayScreen({s,run,todo,mailItem,guide,after:more,goRoom,onPick}:{s:GameState;run:Run;onPick:(id:string)=>void;todo?:{key:string;text:string;on:()=>void}[];mailItem?:(m:Message)=>ComponentChildren;
  /** 첫 주 LINK 안내 · 그날 덧붙는 카드 */ guide?:ComponentChildren;after?:ComponentChildren;goRoom?:(room:string)=>void}){
  const [ending,setEnding]=useState(false);
  const [week,setWeek]=useState(false);
  const [record,setRecord]=useState(false);
  const [eve,setEve]=useState(false);
  const [notes,setNotes]=useState(false); // 밤의 알림 목록(DEC-247)
  const [talk,setTalk]=useState('');
  const [review,setReview]=useState('');
  const [reaction,setReaction]=useState(false);
  const [answer,setAnswer]=useState(''); // 답할 일(사건)
  const [extra,setExtra]=useState<''|'story'|'after'|'moment'>('');
  const [toast,setToast]=useState<{id:string;room:string;at:number;text:string}>();
  const [boardOpen,setBoard]=useState(false);
  useShellRequest(['weekly'],()=>setWeek(true));
  const chips=useHomeChips(s,room=>{setToast(undefined);setTalk(room)},run),half=urgentLine(s);
  const say=urgentSay(s),asking=say?.ask?say:null; // DEC-274: 급한 톡은 말풍선으로
  const w=draft(s,R),day=s.day%7,friday=day===4;
  const flow=s.dayFlow?.day===s.day?s.dayFlow:undefined;
  const blocked=!!needsChoice(s,R);
  // 오늘 업무 결과는 이 화면에서 본 것으로 둠
  useLayoutEffect(()=>{if(s.results.some(c=>c.work&&!c.work.viewed&&c.day<=s.day))run(x=>{for(const c of x.results)if(c.work&&c.day<=x.day)c.work.viewed=true})},[s.day]);
  useEffect(()=>{setTalk('');setToast(undefined);setWeek(false);setExtra('');setReview('');setAnswer('');setRecord(false);setNotes(false);setBoard(false)},[s.day]);
  // 알림은 장면이 자리 잡은 뒤 한 건씩. 대화 · 선택 · 전화 중에는 멈춤.
  useEffect(()=>{
    if(talk||week||extra||answer||blocked||byeActive(s))return;
    if(toast){const t=setTimeout(()=>setToast(undefined),R.weekDaily.toastMs);return ()=>clearTimeout(t)}
    const next=nextToast(s,R);
    if(!next)return;
    const wait=s.dayFlow!.shown.length?R.weekDaily.toastGapMs:R.weekDaily.toastDelayMs;
    const t=setTimeout(()=>{setToast(next);run(x=>markToast(x,next.ids))},wait);
    return ()=>clearTimeout(t);
  },[s.day,toast,talk,week,extra,answer,blocked,s.chat?.threads.length]);
  if(week)return <WeekView s={s} run={run} back={()=>setWeek(false)}/>;
  // DEC-210: 호흡이 가득 찬 날은 그날 결과 위에 한 번
  const full=duoFullToday(s)[0];
  if(full)return <DuoFull s={s} pair={full} label={KO[day]!} done={()=>run(x=>{x.dayFlow?.shown.push(duoFullMark(x.day))})}/>;
  if(review)return <WordReview s={s} run={run} uid={review} origin="HOME" back={()=>setReview('')}/>;

  const contacts=dayContacts(s);
  const pending=nextToast(s,R);
  const faces=contacts.filter(c=>c.old||c.read||!pending||c.ids.some(id=>flow?.shown.includes(id))).slice(-6);
  const yesterday=faces.filter(c=>c.old&&!c.read).length,due=faces.filter(c=>c.due&&!c.read).length,unread=faces.filter(c=>!c.read).length;
  const cards=s.results.filter(c=>c.day===s.day&&(c.work||c.slot));
  const label=dayName(s,R,w,s.day),art=artOfWeek(s,w);
  // DEC-226: 퇴근길이 있는 금요일은 다른 요일과 같은 하루 장면. 첫 주 금요일은 지금처럼 한 주 정리
  const byeDay=byeFriday(s),sum=friday&&!byeDay;
  const line=firstSentence(cards.find(c=>c.text)?.text)||label+' 일정을 마쳤어요.'; // _todo: codex 문구(업무 결과 글이 없는 날)
  const gains=flow&&gainsSince(s,R,flow.before);
  const tired=tiredMembers(s,R);
  const gain=(from:number,to:number)=>points(to,R)-points(from,R);
  const skillToday=gains?gain(evalAverage(s,R)-gains.skill,evalAverage(s,R)):0;
  const weekGains=flow&&gainsSince(s,R,flow.start);
  const approvals=weekReview(s).approvals;
  // DEC-197: 하루에 하나만 진행을 멈추고, 나머지 사건은 여기서 답함. 답하지 않고 넘기면 기본값으로 처리됨
  const waiting=openIncidents(s).filter(i=>!i.blocking);
  const answering=answer?s.inbox.find(m=>m.incident===answer):undefined;
  // 퇴근 전 생활 장면(#349 · 2026-12-22): 고를 것이 있는 이야기가 먼저, 없으면 짧은 관찰. 옛 밤 화면과 같은 조건.
  const candidate=!dueReviews(s).length&&!busyForExtras(s)?selectEvening(s,R):undefined;
  const duplicate=candidate&&s.chat?.threads.some(t=>t.vars?.source===candidate.source||t.vars?._fu===candidate.source);
  // 고른 대로 마친 둘의 장면은 그날만 볼 수 있다. 아직 열지 않은 첫 이야기는 다음 밤으로 미루고, 이어지는 이야기 · 이미 연 이야기는 그대로 먼저
  // DEC-338 저녁 반응은 하룻밤에 하나: 내일이 바뀌는 반응이 이미 연 이야기 다음으로 먼저
  const trace=blocked?null:eveView(s,R,F),asks=!!trace?.options.length&&!tonight(s);
  const story=tonight(s)??(!asks&&!duplicate&&!(candidate&&!candidate.parent&&pairSeen(s))&&candidate);
  const after=!story&&!blocked&&!dueReviews(s).length?dailyAfter(s):undefined; // 방송 뒤 장면(#350)
  const moment=!story&&!blocked&&!after?pairMoment(s,R)??(asks?undefined:quietMoment(s)):undefined;
  // 남은 일이 있으면 「하루를 마칠까요?」 한 장. 목록은 「답할 일」 얼굴과 같은 것(DEC-213)
  const daily=dailyWeek(s);
  const remaining=endDayItems(s,!!s.firstWeek08&&(s.day>=7||!!s.firstWeek08.free));
  const next=(sure?:boolean)=>{
    if(sure!==true&&remaining.length){if(tryStartDay(s.day+1))setEnding(true);return}
    if(approvals.length){setReview(approvals[0]!.id);return} // 오늘 마감 게시물을 검수하기 전에는 날을 넘기지 않음
    setEnding(false);
    // DEC-199: 금요일 「주말로」 앞에 읽을 팬 반응이 있으면 한 장. 여기까지 온 밤은 남은 일을 이미 확인했으므로 팬 반응의 「다음」은 다시 묻지 않음
    if(friday&&!reaction&&weekReactionReady(s)){setToast(undefined);setTalk('');setReaction(true);return}
    setReaction(false);
    setToast(undefined);setTalk('');
    // DEC-226: 「퇴근」 → 퇴근길 네 장면 → 「주말로」
    if(byeDue(s)){run(x=>startBye(x,R));return}
    leave();
  };
  function leave(){
    const from=s.day;
    gateDay(s,run,x=>{if(x.day!==from||x.phase!=='night')return;finishBye(x);rememberShoot(x);if(dailyWeek(x))act.week.next(x,from,d=>tryStartDay(d),{morning:true});else act.endDay(x)});
  }
  if(byeActive(s)&&!blocked)return <FridayBye s={s} run={run} go={leave}/>;
  const arc=!friday&&companyDay(s); // DEC-228: 회사 일정이 있던 날의 밤. 구성은 다른 날과 같음(DEC-272)
  const rank=arc?rankToday(s):null;
  const fill=(t:string,n:number)=>t.replace('{n}',String(n));
  const rankText=rank?[`${rank.show} ${rank.rank}${ARC_TEXT.rankUnit}`,rank.diff==null?'':rank.diff>0?fill(ARC_TEXT.rankUp,rank.diff):rank.diff<0?fill(ARC_TEXT.rankDown,-rank.diff):ARC_TEXT.rankSame].filter(Boolean).join(' · '):STAGE_TEXT.ui.rankOpen;
  const fandomToday=cards.reduce((n,c)=>n+c.changes.reduce((k,ch)=>k+(ch.by>0&&ch.label.endsWith(ARC_TEXT.fandom)&&!s.members.some(m=>ch.label.startsWith(m.name+' '))?displayChange(ch,R):0),0),0);
  const openExtra=()=>{setToast(undefined);if(story)setExtra('story');else if(after){run(readAfter);setExtra('after')}else setExtra('moment')};
  const extraChip=(story||after||moment)&&<button class="arc-chip" onClick={openExtra}>{story?story.title:after?afterTitle(after):moment!.title}　›</button>;
  const contactLabel=yesterday?'어제 못 본 연락 '+yesterday:due?'오늘까지 답할 연락 '+due:unread?'넘기기 전에 볼 수 있어요':'';
  const faceRow=faces.map(c=><button key={c.room} data-room={c.room} class={c.read?'is-read':''} style={{'--c':colorOf(c.room)}}
    aria-label={roomName(s,c.room)+(c.read?' 읽은 연락':' 새 연락')} onClick={()=>{setNotes(false);setToast(undefined);setTalk(c.room)}}>
    {s.members.some(m=>m.id===c.room)?<PxFace id={c.room}/>:<Pfp link who={c.room} size={36}/>}{!c.read&&<i aria-hidden="true"/>}</button>);
  // DEC-247: 데뷔 전의 밤은 알림을 한 줄로 모음. 급한 순서 = 답할 톡 → 오늘 마감 → 답할 일 → 제안 · 그 밖 → 첫 LINK → 저녁 이야기 → 못 본 연락
  const shut=(f:()=>void)=>()=>{setNotes(false);setToast(undefined);f()};
  const link=guide?linkPrompt(s):null;
  const chipRow=(c:(typeof chips)[number])=>({key:c.key,chip:c.kind as string|undefined,text:c.label+'　›',on:shut(c.open)});
  const talks=chips.filter(c=>c.kind==='talk'&&!(asking&&c.key.startsWith('talk:'))); // 앞에 선 사람(밤) · 말풍선 단추(회사 일정 날)가 대신
  const showTrace=!!trace&&!trace.plain&&(asks||!story&&!after&&!moment);
  // LINK로 온 말은 LINK 방에서 읽고 답한다. 숙소 · PULSE처럼 방이 없는 반응만 작은 창으로
  const eveAnswered=(room:string)=>trace?.place==='link'&&trace.who===room&&trace.pick!==undefined&&!s.chat?.threads.some(t=>t.room===room&&t.status==='wait');
  const openTrace=()=>trace?.place==='link'&&trace.who?setTalk(trace.who):setEve(true);
  const rows=[
    ...(showTrace&&trace!.pick===undefined&&asks?[{key:'eve',chip:'eve' as string|undefined,text:eveChip(s,trace!)+'　›',on:shut(openTrace)}]:[]),
    ...talks.map(chipRow),
    ...(arc&&(rank||s.activity?.phase==='live')?[{key:'rank',chip:undefined,text:rankText+'　›',on:shut(()=>setBoard(true))}]:[]),
    ...(arc&&dailyFrom(s)?[{key:'week',chip:undefined,text:ARC_TEXT.week+'　›',on:shut(()=>setWeek(true))}]:[]),
    ...approvals.map(a=>({key:'a'+a.id,chip:undefined,text:'오늘 마감 · '+a.title+' 검수　›',on:shut(()=>setReview(a.id))})),
    ...waiting.map(i=>({key:i.uid,chip:undefined,text:'답할 일 · '+incidentDef(i.id)?.title+'　›',on:shut(()=>setAnswer(i.uid))})),
    ...chips.filter(c=>c.kind!=='talk').map(chipRow),
    ...(link?[{key:'link',chip:undefined,text:link.name+' · LINK '+link.open+'　›',on:shut(()=>{let room='';run(x=>{room=(act.t4.openLink(x) as string|null)??''});if(room)setTalk(room)})}]:[]),
    ...((blocked||!daily)&&todo?todo.map(t=>({key:t.key,chip:undefined,text:t.text+'　›',on:shut(t.on)})):[]),
    ...(showTrace&&!(trace!.pick===undefined&&asks)?[{key:'eve',chip:undefined,text:eveChip(s,trace!)+'　›',on:shut(openTrace)}]:[]),
    ...(story||after||moment?[{key:'extra',chip:undefined,text:(story?story.title:after?afterTitle(after):moment!.title)+'　›',on:shut(openExtra)}]:[]),
  ];
  const count=rows.length+(faces.length?1:0);
  const nightLine=(count>0||!!half)&&<ul class="df-todo sun-todo">
    {half&&<li class="df-half" data-half-line role="status">{half}</li>}
    {rows[0]?<li><button data-chip={rows[0].chip} onClick={rows[0].on}>{rows[0].text}</button></li>
      :faces.length>0&&<li><button class="sun-contacts" data-sun-contacts onClick={()=>setNotes(true)}>{contactLabel||'오늘 온 연락 '+faces.length}　›</button></li>}
    {count>1&&<li><button class="more" data-chip-more aria-label={'알림 '+(count-1)+'건 더 보기'} onClick={()=>setNotes(true)}>+{count-1}</button></li>}
  </ul>;
  const board=boardOpen?weekBoard(s,R):null;
  return <section class={'df df-day arc arc-night sun sun-night'+(talk?' is-talking':'')+(nightLine?' has-line':'')} data-day={day} data-arc={arc?'night':undefined} data-sun={arc?undefined:'night'}>
    {reaction&&<WeekReaction s={s} next={()=>next(true)}/>}
    <SunNight s={s} run={run} w={w} goRoom={room=>{setToast(undefined);setTalk(room)}} tools={<>
      <button class="sun-front-open" data-sun-record onClick={()=>setRecord(true)}>{SUN_TEXT.record}　›</button>
    </>}/>
    {board&&<WeekBoard b={board} s={s} close={()=>setBoard(false)}/>}
    {record&&<Sheet class="sun-sheet sun-record" label={SUN_TEXT.record} onDismiss={()=>setRecord(false)}>
      <header><b>{DAY_KO[day]}요일 · {SUN_TEXT.record}</b><button type="button" onClick={()=>setRecord(false)}>닫기</button></header>
      {sum?<>
        <p>{missionEvidence(w)?missionName(w)+'　'+missionEvidence(w):'이번 주 평일을 마쳤어요.'}</p>
        {weekGains&&<p class="nums"><b>이번 주 실력 {plus(gain(evalAverage(s,R)-weekGains.skill,evalAverage(s,R)))||'0'}</b><b>인기 {plus(weekGains.popularity,pop)||'0'}</b></p>}
      </>:<>
        {(cards.filter(c=>c.text).length?cards.filter(c=>c.text).map(c=><p key={c.id}>{firstSentence(c.text)}</p>):<p>{line}</p>)}
        {gainsOn(s,s.day).length>0&&<p class="nums" data-visit-gains>{gainsOn(s,s.day).map((g,i)=><b key={i}>{g.who.map(id=>s.members.find(m=>m.id===id)?.name.slice(1)).join(' · ')} {g.rel==='sync'?CARD_TEXT.sync:REL_LABEL[g.rel]} +{g.rel==='sync'?R.morningCard.sync:R.morningCard.by}</b>)}</p>}
        <p class="nums">{!!fandomToday&&<b>{ARC_TEXT.fandom} +{(Math.round(fandomToday*10)/10).toLocaleString('ko-KR')}</b>}{!!skillToday&&<b>실력 {plus(skillToday)}</b>}{!!gains?.popularity&&<b>인기 {plus(gains.popularity,pop)}</b>}{tired.map(m=><b key={m.id}>{m.name.slice(1)} 체력 {m.stamina}</b>)}</p>
      </>}
    </Sheet>}
    {!!w.left?.length&&<p class="df-left" role="status">{w.left.join(' ')}</p>}
    {nightLine}
    {eve&&trace&&<EveTrace s={s} v={trace} run={run} close={()=>setEve(false)}/>}
    {notes&&<Sheet class="sun-sheet list" label="지금 답할 일" onDismiss={()=>setNotes(false)}>
      <header><b>지금 답할 일</b><button type="button" onClick={()=>setNotes(false)}>닫기</button></header>
      <ul>{rows.map(r=><li key={r.key}><button type="button" data-chip={r.chip} onClick={r.on}>{r.text}</button></li>)}
        {link&&<li><button type="button" data-link-later onClick={()=>run(x=>act.t4.later(x))}>{link.name}　{link.later}</button></li>}</ul>
      {faces.length>0&&<><p class="sun-contact-head">{contactLabel||'오늘 온 연락'}</p><div class="df-faces">{faceRow}</div></>}
    </Sheet>}
    <footer class="df-foot">
      <div class="df-side">
        <button class="arc-go df-go" disabled={blocked} onClick={()=>next()}>{arc?ARC_TEXT.leave:byeDue(s)?'퇴근':friday?'주말로':KO[(day+1)%7]+'요일로'}</button>
      </div></footer>
    <div role="status">{toast&&!talk&&!answer&&<button class="df-toast" data-room={toast.room} style={{'--c':colorOf(toast.room),'--stay':R.weekDaily.toastMs+'ms'}} onClick={()=>{setTalk(toast.room);setToast(undefined)}}>
      {s.members.some(m=>m.id===toast.room)?<FaceCrop id={toast.room} size={36} round/>:<Pfp link who={toast.room} size={36}/>}<span><b>{roomName(s,toast.room)}</b>{toast.text}</span><time class="fl-time">{clock(toast.at)}</time></button>}</div>
    {talk&&<aside class="df-talk" aria-label={roomName(s,talk)+' 대화'}>
      <Room key={talk} s={s} run={run} choose={(inc,opt)=>{justAnswered(inc.uid);run(x=>act.choose(x,inc.uid,opt))}} room={talk} back={()=>setTalk('')} openCard={()=>{}} embedded/>
      <button class="df-later" onClick={()=>setTalk('')}>{eveAnswered(talk)?'닫기':'닫고 나중에 답하기'}</button>
    </aside>}
    {answering&&<aside class="df-talk" aria-label="답할 일">
      <div class="df-extra-body"><section class="se-card">{mailItem?.(answering)}</section></div>
      <button class="df-later" onClick={()=>setAnswer('')}>닫기</button>
    </aside>}
    {extra&&<aside class="df-talk" aria-label="퇴근 전 한 장면">
      <div class="df-extra-body">{extra==='story'?<StudioEvent s={s} run={run}/>:extra==='after'?after&&<AfterMoment after={after} run={run}/>:moment&&<section class="se-card"><strong>{moment.title}</strong>{(moment.text??'').split('\n').map(t=><p key={t}>{t}</p>)}</section>}</div>
      <button class="df-later" onClick={()=>setExtra('')}>닫기</button>
    </aside>}
    {more}
    {ending&&<EndDaySheet items={remaining} close={()=>setEnding(false)} reply={room=>{setEnding(false);room?setTalk(room):goRoom?.('')}} review={uid=>{setEnding(false);setReview(uid)}} finish={()=>next(true)}/>}
  </section>;
}

// ── 하루가 도는 중 ──────────────────────────────────────
/** 진행 중 확인 질문에 답한 뒤의 한마디(data/run-a2.json). 없으면 undefined. */
export function checkInReaction(s:GameState):string|undefined{
  const studio=s.studio?.started===s.day?s.studio:undefined;
  const c=studio?.checkIn?.day===s.day?studio.checkIn:undefined;
  if(!c?.answer)return undefined;
  const w=draft(s,R);
  const quartet=w.goal===0&&['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id));
  const reaction=c.formation?(c.cameraRow===undefined&&!c.practiceV2?(c.answer==='yes'?script.formation.moved:script.formation.adjusted):undefined)
    :quartet&&!c.special?(c.answer==='yes'?script.accepted:script.declined):script.responses[w.goal]?.[c.special?2:c.answer==='yes'?1:0];
  if(!reaction)return undefined;
  const who=ST.interrupts[w.goal]?.who;
  return (who?who+'　':'')+reaction;
}
/** 진행 중에 오는 확인 질문. 조건 · 종료 시각 · 보상 문구는 옛 진행 화면과 같음. */
export function CheckInCard({s,run}:{s:GameState;run:Run}){
  const c=pendingCheckIn(s)!,w=s.studio!;
  const t=c.formation?{...ST.interrupts[w.goal]!,...(c.practiceV2?practiceQuestion:script.formation)}:ST.interrupts[w.goal]??ST.interrupts[0]!;
  const camera=c.cameraRow!==undefined;
  const answers=camera?cameraChoices():t;
  const opt=specialOption(s,R),end=gridEnd(s,R),extra=c.formation?0:taskMinutes(c.job);
  const choices:(boolean|'special')[]=camera?[false,true]:c.formation?[true,false]:[true,false,'special'];
  return <section class="st-call df-call" aria-live="polite">
    <b>{c.formation?t.who:'일정 변경 · '+t.who}　{clock(s.minute)}</b><p>{t.line}</p>
    <div>{choices.map(a=>{
      const special=a==='special',yes=a===true;
      const text=special?t.special:yes?answers.yes:answers.no;
      const note=camera?'':c.practiceV2?(yes?practiceQuestion.film:practiceQuestion.watch)
        :special?(opt.open?'가능':'잠김')+' · '+opt.name+' '+opt.current+'/'+opt.required+' · '+(opt.ready?'✓':'○')+' '+t.condition+(opt.enough?'':' · 체력 부족')+' · '+taskMinutes(c.job)+'분 추가 · '+clock(end+extra)+' 종료'
        :yes&&!c.formation?taskDef(c.job.task)?.name+' · '+durationText(extra)+' 추가 · '+clock(end+extra)+' 종료'
        :'기존 일정 유지 · '+clock(end)+' 종료';
      const reward=c.formation?'':special?t.benefit+(opt.cost?' −'+opt.cost:''):yes?t.preview:'';
      return <button type="button" key={String(a)} disabled={special&&!opt.open} onClick={()=>run(x=>{if(pendingCheckIn(x)===c)answerCheckIn(x,R,a)})}>
        <span>{text}</span>{reward&&<em>{reward}</em>}{note&&<small>{note}</small>}</button>;
    })}</div>
  </section>;
}
