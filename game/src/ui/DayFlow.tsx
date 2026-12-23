// DEC-197 「한 번 정하고 하루씩」 화면: 월요일 목표 네 장(시안 JC1) · 하루 한 장면(JC2) · 금요일 정리(JA5) · 연락 알림(K1~K4).
// 값과 저장 상태는 core/day-flow.ts, 진행은 act.week.next. 화면은 고른 것을 보여 주고 부르기만 한다.
import {WeekBoardButton} from './StageDay';
import {useEffect,useLayoutEffect,useState} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import {act,R,F} from '../game';
import type {GameState,Message} from '../core/model';
import {incidentDef,openIncidents} from '../core/incidents';
import {draft,type StudioState} from '../core/studio';
import {dayContacts,dayName,fillGoal,gainsSince,shootDay,lights,markToast,nextToast,previewGoal,tiredMembers,dailyWeek} from '../core/day-flow';
import {chooseMission,displayMission,missionById,missionEvidence,missionName} from '../core/mission-flow';
import {dayJobs} from '../core/week-grid';
import {saveEdit} from '../core/week-plan';
import {needsChoice} from '../core/week-auto';
import {evalAverage} from '../core/week-preview';
import {weekReview} from '../core/week-review';
import {rememberShoot} from '../core/week-choice';
import {roomName} from '../core/chat';
import {goalArt,weekArt} from '../core/week-art';
import {todayGoal} from '../core/today';
import {points} from '../core/points';
import {hasArt} from '../art';
import {cssUrl,portraitUrl} from './Face';
import {Pfp} from './Pfp';
import {Room} from './Chat';
import {DayScene} from './DayScene';
import {Studio} from './Studio';
import {PickHead} from './DayParts';
import {WordReview} from './pulse/WordReview';
import {WeekReaction,weekReactionReady} from './pulse/WeekReaction';
import {StudioEvent,AfterMoment} from './WorkSummary';
import {EndDaySheet} from './EndDaySheet';
import {endDayItems} from '../core/end-day';
import {justAnswered} from './incident-done';
import {dailyAfter,readAfter,afterTitle} from '../core/after-broadcast';
import {busyForExtras,quietMoment} from '../core/daily-rhythm';
import {selectEvening,tonight} from '../core/studio-events';
import {dueReviews} from '../core/wordReview';
import {requestShell,useShellRequest} from './shell-nav';
import {gateDay} from './VigorGate';
import {tryStartDay} from './vigor-store';
import {runWeek} from './week-run';
import {colorOf} from './WeekBlocks';
import './day-flow.css';

type Run=(f:(x:GameState)=>unknown)=>void;
const EN=['MON','TUE','WED','THU','FRI','SAT','SUN'],KO='월화수목금토일';
const num=(n:number)=>Math.round(n).toLocaleString('ko-KR');
const pop=(n:number)=>(Math.round(n*10)/10).toLocaleString('ko-KR');
const plus=(n:number,f=num)=>(n>0?'+':n<0?'−':'')+f(Math.abs(n));
const clock=(at:number)=>[Math.floor(at%1440/60),at%60].map(n=>String(n).padStart(2,'0')).join(':');

function Head({s,children,extra}:{s:GameState;children?:ComponentChildren;extra?:ComponentChildren}){
  return <header class="df-head"><b>{Math.floor(s.day/7)+1}주차</b><div class="df-goals">{children}</div>
    {/* DEC-204: 활동기에는 「이번 주 순위」가 하루 화면 윗줄에서도 눌림 */}
    {s.activity?.phase==='live'&&<WeekBoardButton s={s}/>}
    {extra}
    <span class="df-money fl-time">₩{Math.round(s.company.balance).toLocaleString('ko-KR')}</span>
    <button class="df-menu" aria-label="전체 메뉴" onClick={()=>requestShell('menu')}>☰</button></header>;
}
function Goals({s,after}:{s:GameState;after?:{skill:number;popularity:number}}){
  const g=todayGoal(s,R),skill=points(evalAverage(s,R),R),target=g.target!=null?points(g.target,R):0,popNow=s.group.popularity;
  const bar=(v:number,t:number)=>t?<u><i style={{width:Math.max(0,Math.min(100,v/t*100))+'%'}}/></u>:null;
  return <>
    <p class="is-skill">실력 {after?<><span>{num(skill)} →</span> <b>{num(after.skill)}</b></>:<><b>{num(skill)}</b>{target?<s> / {num(target)}</s>:null}</>}{bar(after?.skill??skill,target)}</p>
    <p class="is-pop">인기 {after?<><span>{pop(popNow)} →</span> <b>{pop(after.popularity)}</b></>:<><b>{pop(popNow)}</b>{g.popTarget?<s> / {g.popTarget}</s>:null}</>}{bar(after?.popularity??popNow,g.popTarget??0)}</p>
  </>;
}
function Lights({s,w,open}:{s:GameState;w:StudioState;open?:()=>void}){
  const rows=lights(s,R,w);
  const body=rows.map(x=><span key={x.label} class={'is-'+x.state}><i aria-hidden="true"/><small>{x.label}　{x.name}</small></span>);
  return open?<button class="df-lights" aria-label={'이번 주 일정 보기　'+rows.map(x=>x.label+' '+x.name).join(', ')} onClick={open}>{body}</button>
    :<div class="df-lights">{body}</div>;
}
/** 확정표(읽기 전용) · 직접 바꾸기: DEC-196 활동 화면을 그대로 연다. 잠긴 주는 그 화면이 읽기 전용이 된다. */
function WeekView({s,run,back}:{s:GameState;run:Run;back:()=>void}){
  // HOME의 주간표와 같은 틀(뒤로 = ‹)
  return <div class="home-a df-week" data-home="a"><div class="hm-detail" data-home-detail><PickHead title="주간표" back="돌아가기" onBack={back}/><div class="hm-detail-body"><Studio s={s} run={run} onPick={()=>{}}/></div></div></div>;
}

// ── 월요일 ──────────────────────────────────────────────
export function MondayGoals({s,run}:{s:GameState;run:Run}){
  const [manual,setManual]=useState(false);
  const [edited,setEdited]=useState(false);
  const [error,setError]=useState('');
  useShellRequest(['weekly'],()=>{setManual(true);setEdited(true)});
  const w=draft(s,R),m=w.mission;
  if(manual)return <WeekView s={s} run={run} back={()=>setManual(false)}/>;
  const list=(m?.slate.ids??[]).flatMap(id=>{const def=missionById(id);return def?[displayMission(def,m)]:[]});
  const chosen=m?.selected;
  const previews=Object.fromEntries(list.filter(x=>!m!.blocked.includes(x.id)).map(x=>[x.id,previewGoal(s,R,F,x.id)]));
  const picked=chosen?previews[chosen]:undefined;
  const plan=edited?w:fillGoal(s,w,R,chosen);
  const need=!chosen&&Object.keys(previews).length>0;
  const start=()=>{
    let stop='';
    if(!edited)run(x=>{const now=draft(x,R);stop=saveEdit(x,now,fillGoal(x,now,R,now.mission?.selected),R);setError(stop)});
    if(!stop)runWeek(run,setError);
  };
  const art=goalArt(list,hasArt);
  return <section class="df df-monday" style={{'--df-art':cssUrl('scene/portrait/practice-room.webp')}}>
    <Head s={s} extra={<button class="df-manual" onClick={()=>{setManual(true);setEdited(true)}}>직접 바꾸기</button>}><Goals s={s} after={picked&&{skill:points(picked.skill,R),popularity:picked.popularity}}/></Head>
    <div class="df-title"><h1>이번 주는 어떤 한 주로 할까?</h1>
      {error&&<p role="alert">{error}</p>}{w.left?.map(t=><p key={t} role="status">{t}</p>)}</div>
    <div class="df-cards">{list.map((x,i)=>{
      const blocked=m!.blocked.includes(x.id),p=previews[x.id];
      const skill=p?points(p.skill,R)-points(p.skillFrom,R):0;
      return <button key={x.id} class="df-card" data-mission={x.id} disabled={blocked} aria-pressed={chosen===x.id}
        style={{'--df-card':cssUrl(art[i]||'scene/portrait/practice-room.webp')}}
        onClick={()=>{setEdited(false);run(state=>chooseMission(state,x.id,R))}}>
        {chosen===x.id&&<em aria-hidden="true">✓</em>}
        <span><strong>{x.name}</strong><small>{x.condition}</small>
          {blocked?<small>이번 주에 가능한 일정이 없어요</small>:p&&<small class={'df-gain'+(p.stamina>=10&&p.popularity===p.popularityFrom?' has-stamina':'')}>
            {p.stamina>=10&&<b class="is-pop">체력 +{Math.round(p.stamina)}</b>}
            <b class="is-skill">실력 {plus(skill)||'0'}</b><b class="is-pop is-popn">인기 {plus(p.popularity-p.popularityFrom,pop)||'0'}</b></small>}
        </span></button>;
    })}</div>
    <footer class="df-foot"><Lights s={s} w={plan}/>
      <div class="df-side"><button class="df-go" disabled={need} onClick={start}>이대로 한 주 시작 <i aria-hidden="true">→</i></button></div></footer>
  </section>;
}

// ── 하루 ────────────────────────────────────────────────
const firstSentence=(t='')=>{const f=t.trim().split(/(?<=[.!?])\s/)[0]??'';return f.length>60?f.slice(0,58)+'…':f};
/** 평일 다섯 날의 그림(data/week-art.json). 하루 화면과 금요일 컷이 같은 것을 씀 */
function artOfWeek(s:GameState,w:StudioState){
  const monday=w.week*7;
  return weekArt(Array.from({length:5},(_,d)=>{const job=(w.actual?.[d]??dayJobs(w,d))[0];
    return job&&{task:job.task,approach:job.approach,shoot:shootDay(s,w,monday+d)}}),hasArt)
    .map(p=>p||'scene/portrait/practice-room.webp');
}
export function DayScreen({s,run,todo,mailItem,guide,after:more,goRoom,preview}:{s:GameState;run:Run;todo?:{key:string;text:string;on:()=>void}[];mailItem?:(m:Message)=>ComponentChildren;
  /** 내일 예고 한 줄(DEC-152 ②) */ preview?:ComponentChildren;
  /** 첫 주 LINK 안내 · 그날 덧붙는 카드 */ guide?:ComponentChildren;after?:ComponentChildren;goRoom?:(room:string)=>void}){
  const [ending,setEnding]=useState(false);
  const [week,setWeek]=useState(false);
  const [talk,setTalk]=useState('');
  const [review,setReview]=useState('');
  const [reaction,setReaction]=useState(false);
  const [answer,setAnswer]=useState(''); // 답할 일(사건)
  const [extra,setExtra]=useState<''|'story'|'after'|'moment'>('');
  const [toast,setToast]=useState<{id:string;room:string;at:number;text:string}>();
  useShellRequest(['weekly'],()=>setWeek(true));
  const w=draft(s,R),day=s.day%7,friday=day===4;
  const flow=s.dayFlow?.day===s.day?s.dayFlow:undefined;
  const blocked=!!needsChoice(s,R);
  // 오늘 업무 결과는 이 화면에서 본 것으로 둠
  useLayoutEffect(()=>{if(s.results.some(c=>c.work&&!c.work.viewed&&c.day<=s.day))run(x=>{for(const c of x.results)if(c.work&&c.day<=x.day)c.work.viewed=true})},[s.day]);
  useEffect(()=>{setTalk('');setToast(undefined);setWeek(false);setExtra('');setReview('');setAnswer('')},[s.day]);
  // 알림은 장면이 자리 잡은 뒤 한 건씩. 대화 · 선택 · 전화 중에는 멈춤.
  useEffect(()=>{
    if(talk||week||extra||answer||blocked)return;
    if(toast){const t=setTimeout(()=>setToast(undefined),R.weekDaily.toastMs);return ()=>clearTimeout(t)}
    const next=nextToast(s,R);
    if(!next)return;
    const wait=s.dayFlow!.shown.length?R.weekDaily.toastGapMs:R.weekDaily.toastDelayMs;
    const t=setTimeout(()=>{setToast(next);run(x=>markToast(x,next.ids))},wait);
    return ()=>clearTimeout(t);
  },[s.day,toast,talk,week,extra,answer,blocked,s.chat?.threads.length]);
  if(week)return <WeekView s={s} run={run} back={()=>setWeek(false)}/>;
  if(review)return <WordReview s={s} run={run} uid={review} origin="HOME" back={()=>setReview('')}/>;

  const contacts=dayContacts(s);
  const pending=nextToast(s,R);
  const faces=contacts.filter(c=>c.old||c.read||!pending||c.ids.some(id=>flow?.shown.includes(id))).slice(-6);
  const yesterday=faces.filter(c=>c.old&&!c.read).length,due=faces.filter(c=>c.due&&!c.read).length,unread=faces.filter(c=>!c.read).length;
  const cards=s.results.filter(c=>c.day===s.day&&(c.work||c.slot));
  const label=dayName(s,R,w,s.day),art=artOfWeek(s,w);
  const line=firstSentence(cards.find(c=>c.text)?.text)||label+' 일정을 마쳤어요.'; // _todo: codex 문구(업무 결과 글이 없는 날)
  const gains=flow&&gainsSince(s,R,flow.before);
  const tired=tiredMembers(s,R);
  const gain=(from:number,to:number)=>points(to,R)-points(from,R);
  const skillToday=gains?gain(evalAverage(s,R)-gains.skill,evalAverage(s,R)):0;
  const weekGains=flow&&gainsSince(s,R,flow.start);
  const cuts=friday?[...(s.dayFlow?.week===w.week?s.dayFlow.cuts:[]).filter(c=>c.day<s.day),
    {day:s.day,title:label||'여유',skill:gains?.skill??0,popularity:gains?.popularity??0}]:[];
  const approvals=weekReview(s).approvals;
  // DEC-197: 하루에 하나만 진행을 멈추고, 나머지 사건은 여기서 답함. 답하지 않고 넘기면 기본값으로 처리됨
  const waiting=openIncidents(s).filter(i=>!i.blocking);
  const answering=answer?s.inbox.find(m=>m.incident===answer):undefined;
  // 퇴근 전 생활 장면(#349 · 2026-12-22): 고를 것이 있는 이야기가 먼저, 없으면 짧은 관찰. 옛 밤 화면과 같은 조건.
  const candidate=!dueReviews(s).length&&!busyForExtras(s)?selectEvening(s,R):undefined;
  const duplicate=candidate&&s.chat?.threads.some(t=>t.vars?.source===candidate.source||t.vars?._fu===candidate.source);
  const story=tonight(s)??(!duplicate&&candidate);
  const after=!story&&!blocked&&!dueReviews(s).length?dailyAfter(s):undefined; // 방송 뒤 장면(#350)
  const moment=!story&&!blocked&&!after?quietMoment(s):undefined;
  // 남은 일이 있으면 「하루를 마칠까요?」 한 장. 목록은 「답할 일」 얼굴과 같은 것(DEC-213)
  const daily=dailyWeek(s);
  const remaining=endDayItems(s,!!s.firstWeek08&&(s.day>=7||!!s.firstWeek08.free));
  const next=(sure?:boolean)=>{
    if(sure!==true&&remaining.length){if(tryStartDay(s.day+1,true))setEnding(true);return}
    if(approvals.length){setReview(approvals[0]!.id);return} // 오늘 마감 게시물을 검수하기 전에는 날을 넘기지 않음
    setEnding(false);
    // DEC-199: 금요일 「주말로」 앞에 읽을 팬 반응이 있으면 한 장
    if(friday&&!reaction&&weekReactionReady(s)){setToast(undefined);setTalk('');setReaction(true);return}
    setReaction(false);
    const from=s.day;
    setToast(undefined);setTalk('');
    gateDay(s,run,x=>{if(x.day!==from||x.phase!=='night')return;rememberShoot(x);if(dailyWeek(x))act.week.next(x,from,d=>tryStartDay(d));else act.endDay(x)});
  };
  return <section class={'df df-day'+(friday?' is-friday':'')+(talk?' is-talking':'')} data-day={day}
    style={friday?undefined:{'--df-art':cssUrl(art[day]!)}}>
    {reaction&&<WeekReaction s={s} next={next}/>}
    <Head s={s}><Goals s={s}/></Head>
    {friday&&<ol class="df-cuts">{Array.from({length:5},(_,d)=>{
      const cut=cuts.find(c=>c.day%7===d),name=dayName(s,R,w,w.week*7+d);
      return <li key={d} style={{'--df-card':cssUrl(art[d]!)}}><b>{KO[d]}</b><span>{name||cut?.title||'여유'}</span>
        {cut&&<em>실력 {plus(points(cut.skill,R))||'0'}</em>}</li>;
    })}</ol>}
    <DayScene head={EN[day]!} text={friday?(missionEvidence(w)?missionName(w)+'　'+missionEvidence(w):'이번 주 평일을 마쳤어요.'):line}
      gains={friday?<>
        {weekGains&&<><b class="is-skill">이번 주 실력 {plus(gain(evalAverage(s,R)-weekGains.skill,evalAverage(s,R)))||'0'}</b>
          <b class="is-pop">인기 {plus(weekGains.popularity,pop)||'0'}</b></>}
      </>:<>
        {!!skillToday&&<b class="is-skill">실력 {plus(skillToday)}</b>}
        {!!gains?.popularity&&<b class="is-pop">인기 {plus(gains.popularity,pop)}</b>}
        {tired.map(m=><b key={m.id} class="is-warn">{m.name.slice(1)} 체력 {m.stamina}</b>)}
      </>}
      extra={story?{title:story.title!,cta:'이야기',open:()=>{setToast(undefined);setExtra('story')}}
        :after?{title:afterTitle(after),cta:'잠깐 보기',open:()=>{setToast(undefined);run(readAfter);setExtra('after')}}
        :moment?{title:moment.title!,cta:'잠깐 보기',open:()=>{setToast(undefined);setExtra('moment')}}:undefined}/>
    {!!w.left?.length&&<p class="df-left" role="status">{w.left.join(' ')}</p>}
    {(approvals.length>0||waiting.length>0||(blocked||!daily)&&todo&&todo.length>0||!!guide)&&<ul class="df-todo">
      {waiting.map(i=><li key={i.uid}><button onClick={()=>{setToast(undefined);setAnswer(i.uid)}}>답할 일 · {incidentDef(i.id)?.title}　›</button></li>)}
      {approvals.map(a=><li key={a.id}><button onClick={()=>setReview(a.id)}>오늘 마감 · {a.title} 검수　›</button></li>)}
      {guide&&<li>{guide}</li>}
      {(blocked||!daily)&&todo?.map(t=><li key={t.key}><button onClick={t.on}>{t.text}　›</button></li>)}</ul>}
    {/* 금요일은 컷이 요일 줄을 대신함 */}
    <footer class="df-foot">{!friday&&<Lights s={s} w={w} open={s.day<7?undefined:()=>setWeek(true)}/>}
      <div class="df-side">
        {preview}
        {faces.length>0&&<div class="df-faces"><small>{yesterday?'어제 못 본 연락 '+yesterday:due?'오늘까지 답할 연락 '+due:unread?'넘기기 전에 볼 수 있어요':''}</small>
          {faces.map(c=><button key={c.room} class={c.read?'is-read':''} style={{'--c':colorOf(c.room)}}
            aria-label={roomName(s,c.room)+(c.read?' 읽은 연락':' 새 연락')} onClick={()=>{setToast(undefined);setTalk(c.room)}}>
            <Pfp link who={c.room} size={36}/>{!c.read&&<i aria-hidden="true"/>}</button>)}
        </div>}
        <button class="df-go" disabled={blocked} onClick={()=>next()}>{friday?'주말로':KO[(day+1)%7]+'요일로'} <i aria-hidden="true">→</i></button>
      </div></footer>
    <div role="status">{toast&&!talk&&!answer&&<button class="df-toast" style={{'--c':colorOf(toast.room)}} onClick={()=>{setTalk(toast.room);setToast(undefined)}}>
      <Pfp link who={toast.room} size={36}/><span><b>{roomName(s,toast.room)}</b>{toast.text}</span><time class="fl-time">{clock(toast.at)}</time></button>}</div>
    {talk&&<aside class="df-talk" aria-label={roomName(s,talk)+' 대화'}>
      <Room key={talk} s={s} run={run} choose={(inc,opt)=>{justAnswered(inc.uid);run(x=>act.choose(x,inc.uid,opt))}} room={talk} back={()=>setTalk('')} openCard={()=>{}} embedded/>
      <button class="df-later" onClick={()=>setTalk('')}>닫고 나중에 답하기</button>
    </aside>}
    {answering&&<aside class="df-talk" aria-label="답할 일">
      <div class="df-extra-body"><section class="se-card">{mailItem?.(answering)}</section></div>
      <button class="df-later" onClick={()=>setAnswer('')}>닫기</button>
    </aside>}
    {extra&&<aside class="df-talk" aria-label="퇴근 전 한 장면">
      <div class="df-extra-body">{extra==='story'?<StudioEvent s={s} run={run}/>:extra==='after'?after&&<AfterMoment after={after} run={run}/>:moment&&<section class="se-card"><strong>{moment.title}</strong><p>{moment.text}</p></section>}</div>
      <button class="df-later" onClick={()=>setExtra('')}>닫기</button>
    </aside>}
    {more}
    {ending&&<EndDaySheet items={remaining} close={()=>setEnding(false)} reply={room=>{setEnding(false);room?setTalk(room):goRoom?.('')}} review={uid=>{setEnding(false);setReview(uid)}} finish={()=>next(true)}/>}
  </section>;
}
