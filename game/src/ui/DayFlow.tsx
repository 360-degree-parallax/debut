import { routed, light } from './backgrounds';
import { cssUrl } from './Face';
import {dayStop} from '../core/incidents'
import {LifeBook} from './LifeBook'
import './life-book.css'
// DEC-197 「한 번 정하고 하루씩」 화면: 월요일 목표 네 장(시안 JC1) · 하루 한 장면(JC2) · 금요일은 퇴근길(DEC-226, FridayBye) · 연락 알림(K1~K4).
// 값과 저장 상태는 core/day-flow.ts, 진행은 act.week.next. 화면은 고른 것을 보여 주고 부르기만 한다.
import { NightMoon } from './night-moon';
import {nightItems,nightText,type NightItem} from './night-moon-view';
import {given} from './week-lights';
import {dueReviews} from '../core/wordReview';
import {storyWait} from '../core/story-wait';
import NIGHT from '../../data/home-night.json';
import {WeekBoard} from './StageDay';
import {STAGE_TEXT,weekBoard} from '../core/stage-day';
import {useEffect,useLayoutEffect,useState} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import {act,F,R} from '../game';
import type {GameState,Message} from '../core/model';
import {openIncidents} from '../core/incidents';
import {draft,pendingCheckIn,participants,specialOption,answerCheckIn,ST} from '../core/studio';
import {markToast,nextToast,dailyWeek} from '../core/day-flow';
import {dayJobs,endOfDay as gridEnd} from '../core/week-grid';
import {durationText} from '../core/offer-card';
import {taskDef,taskMinutes} from '../core/tasks';
import {practiceQuestion} from '../core/day1-practice';
import {cameraChoices} from '../core/day3-practice';
import script from '../../data/run-a2.json';
import RUN from '../../data/day-running.json';
import {linkPrompt} from '../core/fixed4';
import {needsChoice} from '../core/week-auto';
import {rememberShoot} from '../core/week-choice';
import {linkOpen,roomName} from '../core/chat';
import {clock,LinkToast} from './LinkToast';
import {Room} from './Chat';
import {useHomeChips,urgentLine} from './home-chips';
import {urgentSay} from './urgent-say';
import {Studio} from './Studio';
import {PickHead} from './DayParts';
import {WordReview} from './pulse/WordReview';
import {WeekReaction,weekReactionReady} from './pulse/WeekReaction';
import {StudioEvent,AfterMoment} from './WorkSummary';
import {endDayItems} from '../core/end-day';
import {justAnswered} from './incident-done';
import {byeActive,byeDue,byeFriday,startBye,finishBye} from '../core/friday-bye';
import {FridayBye} from './FridayBye';
import {readAfter,afterTitle} from '../core/after-broadcast';
import {nightExtra} from '../core/night-rhythm';
import {eveLink,eveView} from '../core/evening';
import {answerDrop,dropMember,dropScene,endDrop,startDrop} from '../core/life/drop-in';
import {MeetScene} from './MeetScene';
import {endTake,pickTake,takeView} from '../core/album-take';
import {eveArt} from './day-dial-view';
import {weekendUi} from '../core/life/weekend-own';
import {openEvening,tonight} from '../core/studio-events';
import {requestPulsePost,requestShell,useShellRequest} from './shell-nav';
import {gateDay} from './PurchaseGate';
import {tryStartDay} from './edition-store';
import {DuoFull,duoFullMark,duoFullToday} from './DuoFull';
import './day-flow.css';
import {TeaserSheet} from './AlbumScene';
import {companyDay,rankToday,topLine,ARC_TEXT} from './day-arc-view';

type Run=(f:(x:GameState)=>unknown)=>void;
const EN=['MON','TUE','WED','THU','FRI','SAT','SUN'],KO='월화수목금토일';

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
export function DayScreen({s,run,todo,mailItem,goRoom,goLink,guide,after:more}:{s:GameState;run:Run;onPick:(id:string)=>void;todo?:{key:string;text:string;on:()=>void}[];mailItem?:(m:Message)=>ComponentChildren;
  /** 첫 주 LINK 안내 · 그날 덧붙는 카드 */ guide?:ComponentChildren;after?:ComponentChildren;goRoom?:(room:string)=>void;/** 뒤로 가면 HOME으로 오는 LINK 방 */goLink?:(room:string)=>void}){
  const [week,setWeek]=useState(false);
  const [talk,setTalk]=useState('');
  const [review,setReview]=useState('');
  const [reaction,setReaction]=useState(false);
  const [answer,setAnswer]=useState(''); // 답할 일(사건)
  const [extra,setExtra]=useState<''|'story'|'after'|'moment'>('');
  const [toast,setToast]=useState<{id:string;room:string;at:number;text:string}>();
  const [boardOpen,setBoard]=useState(false);
  const [sceneFor,setScene]=useState<number|null>(null); // #378 영상 티저에 담을 장면
  useShellRequest(['weekly'],()=>setWeek(true));
  // DEC-425: 밤에는 대화창을 따로 띄우지 않고 LINK 방으로 간다(뒤로 가면 다시 밤). LINK가 아직 잠긴 때만 옆에 연다
  const openRoom=(room:string)=>{setToast(undefined);if(linkOpen(s,R)&&goLink){setTalk('');goLink(room)}else setTalk(room)};
  const chips=useHomeChips(s,openRoom,run),half=urgentLine(s);
  const say=urgentSay(s),asking=say?.ask?say:null; // DEC-274: 급한 톡은 말풍선으로
  const w=draft(s,R),day=s.day%7,friday=day===4;
  const flow=s.dayFlow?.day===s.day?s.dayFlow:undefined;
  const reason=needsChoice(s,R),blocked=!!reason;
  const stop=openIncidents(s).find(i=>i.blocking)??dayStop(s);
  // 저녁에 저절로 생기는 만남. 꼭 답할 일 · 이야기 · 검수가 있는 밤은 그 일부터
  const meet=dropScene(s),calm=!meet&&!blocked&&!guide&&!byeActive(s)&&!asking&&!dueReviews(s).length&&!storyWait(s)&&!nightExtra(s,R,false,false).story;
  // 녹음 · 안무를 마친 날의 확인 하나(#381). 저절로 생기는 만남보다 먼저
  const take=calm?takeView(s,R):null,free=calm&&!take&&!!dropMember(s,R),evening=!!meet||!!take||free;
  useLayoutEffect(()=>{if(free&&!talk&&!answer)run(x=>{startDrop(x,R)})},[s.day,free,!talk&&!answer]);
  // 오늘 업무 결과는 이 화면에서 본 것으로 둠
  useLayoutEffect(()=>{if(s.results.some(c=>c.work&&!c.work.viewed&&c.day<=s.day))run(x=>{for(const c of x.results)if(c.work&&c.day<=x.day)c.work.viewed=true})},[s.day]);
  useEffect(()=>{setTalk('');setToast(undefined);setWeek(false);setExtra('');setReview('');setAnswer('');setBoard(false)},[s.day]);
  // 알림은 장면이 자리 잡은 뒤 한 건씩. 대화 · 선택 · 전화 중에는 멈춤.
  useEffect(()=>{
    if(talk||week||extra||answer||blocked||evening||byeActive(s))return;
    if(toast){const t=setTimeout(()=>setToast(undefined),R.weekDaily.toastMs);return ()=>clearTimeout(t)}
    const next=nextToast(s,R);
    if(!next)return;
    const wait=s.dayFlow!.shown.length?R.weekDaily.toastGapMs:R.weekDaily.toastDelayMs;
    const t=setTimeout(()=>{setToast(next);run(x=>markToast(x,next.ids))},wait);
    return ()=>clearTimeout(t);
  },[s.day,toast,talk,week,extra,answer,blocked,evening,s.chat?.threads.length]);
  if(week)return <WeekView s={s} run={run} back={()=>setWeek(false)}/>;
  // DEC-210: 호흡이 가득 찬 날은 그날 결과 위에 한 번
  const full=duoFullToday(s)[0];
  if(full)return <DuoFull s={s} pair={full} label={KO[day]!} done={()=>run(x=>{x.dayFlow?.shown.push(duoFullMark(x.day))})}/>;
  if(review)return <WordReview s={s} run={run} uid={review} origin="HOME" back={()=>setReview('')}/>;

  // DEC-226: 퇴근길이 있는 금요일은 다른 요일과 같은 하루 장면. 첫 주 금요일은 지금처럼 한 주 정리
  const byeDay=byeFriday(s),sum=friday&&!byeDay;
  const due=dueReviews(s)[0],story1=storyWait(s);
  // DEC-197: 하루에 하나만 진행을 멈추고, 나머지 사건은 여기서 답함. 답하지 않고 넘기면 기본값으로 처리됨
  const waiting=openIncidents(s).filter(i=>!i.blocking);
  const answering=answer?s.inbox.find(m=>m.incident===answer):undefined;
  // 퇴근 전 생활 장면(#349 · 2026-12-22): 고를 것이 있는 이야기가 먼저, 없으면 짧은 관찰. 옛 밤 화면과 같은 조건.
  // DEC-338 저녁 반응은 하룻밤에 하나: 내일이 바뀌는 반응이 이미 연 이야기 다음으로 먼저. 나머지 순서는 night-rhythm.ts
  const trace=blocked?null:eveView(s,R,F),asks=!!trace?.options.length&&!tonight(s);
  const {story,after,moment,resume}=nightExtra(s,R,blocked,asks);
  // 검수 말고 남은 일은 답하지 않고 넘겨도 됨(오늘이 지나면 정해진 대로). 남은 일이 있으면 구매 문을 먼저 확인
  const daily=dailyWeek(s);
  const remaining=endDayItems(s,!!s.firstWeek08&&(s.day>=7||!!s.firstWeek08.free));
  const next=(sure?:boolean)=>{
    // DEC-403: 오늘 마감 게시물이 남으면 날을 넘기지 않고 그 검수를 바로 엶
    if(due){setReview(due.uid);return}
    // 이야기 LINK는 답해야 하루를 마친다. 그 방을 바로 엶
    if(story1){openRoom(story1.room);return}
    if(sure!==true&&remaining.length&&!tryStartDay(s.day+1))return;
    // DEC-199: 금요일 「주말로」 앞에 읽을 팬 반응이 있으면 한 장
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
  if(meet&&!talk&&!answer)return <MeetScene s={s} id={meet.id} kind="evening" title={meet.place+' | '+s.members.find(m=>m.id===meet.id)!.name} place={meet.place} lines={meet.lines} bg={eveArt(meet.place)}
    choices={meet.choices} pick={id=>run(x=>{answerDrop(x,R,id)})} picked={meet.picked} rel={meet.rel.map(k=>weekendUi[k])} done={()=>run(endDrop)}/>;
  if(take&&!talk&&!answer)return <MeetScene s={s} id={take.who[0]??take.kind} with={take.kind==='rec'?take.who:s.members.map(m=>m.id)} kind="take" title={take.place} place={take.place} lines={take.lines}
    bg={'scene/portrait/'+(take.kind==='rec'?'recording-booth':'practice-room')+'.webp'} choices={take.choices} pick={id=>run(x=>{pickTake(x,R,id)})} picked={take.picked} done={()=>run(endTake)}/>;
  const arc=!friday&&companyDay(s); // DEC-228: 회사 일정이 있던 날의 밤. 구성은 다른 날과 같음(DEC-272)
  const rank=arc?rankToday(s):null;
  const fill=(t:string,n:number)=>t.replace('{n}',String(n));
  const rankText=rank?[`${rank.show} ${rank.rank}${ARC_TEXT.rankUnit}`,rank.diff==null?'':rank.diff>0?fill(ARC_TEXT.rankUp,rank.diff):rank.diff<0?fill(ARC_TEXT.rankDown,-rank.diff):ARC_TEXT.rankSame].filter(Boolean).join(' · '):STAGE_TEXT.ui.rankOpen;
  const openExtra=()=>{
    setToast(undefined);
    if(story){
      if(!w.stories?.some(e=>e.day===s.day))run(x=>openEvening(x,R));
      setExtra('story');
    }else if(after){run(readAfter);setExtra('after')}
    else if(moment)setExtra('moment');
  };
  // DEC-378: 알림 · 「오늘 기록」 · 「하루를 마칠까요?」 창 없이 한 장에서
  const link=guide?linkPrompt(s):null;
  const showTrace=!!trace&&!trace.plain&&(asks||!story&&!after&&!moment);
  // 멤버의 말은 LINK 방에서 읽고 답하고, 팬 글 반응은 PULSE에서 그 글을 연다
  const eveAnswered=(room:string)=>trace?.place==='link'&&trace.who===room&&trace.pick!==undefined&&!s.chat?.threads.some(t=>t.room===room&&t.status==='wait');
  const openTrace=()=>{
    if(trace?.place==='link'&&trace.who){run(x=>eveLink(x,R,F));openRoom(trace.who)} // eveLink: 이 밤을 옛 판에서 저장했으면 아직 톡이 없다
    else if(trace?.post)requestPulsePost(trace.post);
  };
  const extraTitle=story?.title??(after?afterTitle(after):moment?.title);
  const openLink=()=>{let room='';run(x=>{room=(act.t4.openLink(x) as string|null)??''});if(room)openRoom(room)};
  const items=nightItems(s,R,{asking:asking?.id,chips,blocked,
    eve:showTrace?{label:trace!.who?given(s,trace!.who)+' · '+trace!.name:trace!.name,who:trace!.who,room:trace!.place==='link'?trace!.who:undefined,asks:trace!.pick===undefined&&asks,answered:trace!.pick!==undefined}:undefined,
    extra:extraTitle?{title:extraTitle,resume:!!resume,asks:!!story}:undefined,
    rank:rank?rankText:undefined,
    link:link?{room:link.room,label:link.name+' · LINK '+link.open}:undefined,
    todo:(blocked||!daily)&&todo?todo:[]});
  const press=(x:NightItem)=>{
    setToast(undefined);
    const a=x.act;
    if(a.type==='talk')openRoom(a.room);
    else if(a.type==='review')setReview(a.uid);
    else if(a.type==='incident')setAnswer(a.uid);
    else if(a.type==='chip')chips.find(c=>c.key===a.key)?.open();
    else if(a.type==='firstLink')openLink();
    else if(a.type==='todo')todo?.find(t=>t.key===a.key)?.on();
    else if(a.type==='eve')openTrace();
    else if(a.type==='extra')openExtra();
    else if(a.type==='teaser')setScene(a.comeback);
    else setBoard(true);
  };
  // 못 마치는 날: 단추에 할 일을 짧게 쓰고 누르면 거기로 감. 목록에 적힌 제목은 되풀이하지 않음
  const first=items.find(i=>i.act.type==='todo')??items.find(i=>i.act.type==='firstLink');
  const talking=items.find(i=>i.act.type==='talk'&&i.due==='today')??items.find(i=>i.act.type==='talk');
  const stuck:{key:keyof typeof NIGHT.stop;go:()=>void}|undefined=!blocked?undefined
    :stop&&(reason==='incident'||reason==='morning'&&stop.blocking)?{key:'incident',go:()=>setAnswer(stop.uid)}
    :first?{key:first.act.type==='todo'?'todo':'link',go:()=>press(first)}
    :reason==='scene'||reason==='invite'?{key:reason,go:()=>goRoom?.('')}
    :talking?{key:'talk',go:()=>press(talking)}
    :{key:'other',go:()=>goRoom?.('')};
  const jobIds=(w.actual?.[day]??dayJobs(w,day)).flatMap(j=>participants(s,j));
  const board=boardOpen?weekBoard(s,R):null;
  return <section class={'df df-day arc arc-night sun sun-night night-moon'+(talk?' is-talking':'')} data-day={day} data-arc={arc?'night':undefined} data-sun={arc?undefined:'night'}>
    {reaction&&<WeekReaction s={s} next={()=>next(true)}/>}
    <NightMoon s={s} R={R} studio={w} jobIds={jobIds} run={run} dday={topLine(s,R)} week={sum} items={items} act={press}
      go={openRoom} half={half&&<p class="nm-half" data-half-line role="status">{half}</p>}/>
    {sceneFor!==null&&<TeaserSheet s={s} run={run} comeback={sceneFor} close={()=>setScene(null)}/>}
    {board&&<WeekBoard b={board} s={s} close={()=>setBoard(false)}/>}
    {!!w.left?.length&&<p class="df-left" role="status">{w.left.join(' ')}</p>}
    <footer class="df-foot">
      <div class="df-side">
        <button class="arc-go df-go" data-next={due?'review':story1?'link':undefined} data-stuck={stuck?.key} onClick={()=>stuck?stuck.go():next()}>{stuck?NIGHT.stop[stuck.key]:due?nightText(NIGHT.reviewGo,{이름:given(s,due.member)||'멤버'}):story1?(story1.room==='group'?NIGHT.linkGroup:nightText(NIGHT.linkGo,{이름:given(s,story1.room)||roomName(s,story1.room)})):arc?ARC_TEXT.leave:byeDue(s)?'퇴근':friday?'주말로':KO[(day+1)%7]+'요일로'}</button>
      </div></footer>
    <div role="status">{toast&&!talk&&!answer&&<LinkToast s={s} room={toast.room} text={toast.text} at={toast.at} style={{'--stay':R.weekDaily.toastMs+'ms'}} open={()=>openRoom(toast.room)}/>}</div>
    {talk&&<aside class="df-talk" aria-label={roomName(s,talk)+' 대화'}>
      <Room key={talk} s={s} run={run} choose={(inc,opt)=>{justAnswered(inc.uid);run(x=>act.choose(x,inc.uid,opt))}} room={talk} back={()=>setTalk('')} openCard={()=>{}} embedded/>
      <button class="df-later" onClick={()=>setTalk('')}>{eveAnswered(talk)?'닫기':'닫고 나중에 답하기'}</button>
    </aside>}
    {answering&&<aside class="df-talk" aria-label="답할 일">
      <div class="df-extra-body"><section class="se-card">{mailItem?.(answering)}</section></div>
      <button class="df-later" onClick={()=>setAnswer('')}>닫기</button>
    </aside>}
    {((extra==='story'&&story)||(extra==='after'&&after)||(extra==='moment'&&moment))&&<aside class="df-talk" style={extra==='after' && after ? {backgroundImage: 'linear-gradient(#150d2880,#150d28dc),'+cssUrl(routed('AFTER/'+after.kind,s.minute) ?? light('BG03',s.minute)),backgroundSize:'cover',backgroundPosition:'center'} : undefined} aria-label="퇴근 전 한 장면" >
      <div class="df-extra-body">{extra==='story'?<StudioEvent s={s} run={run}/>:extra==='after'?after&&<AfterMoment after={after} run={run}/>:moment&&<section class="se-card"><strong>{moment.title}</strong>{(moment.text??'').split('\n').map(t=><p key={t}>{t}</p>)}</section>}</div>
      <button class="df-later" onClick={()=>setExtra('')}>닫기</button>
    </aside>}
    {more}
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
