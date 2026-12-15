import {PracticeNext} from './PracticeNext';
import { taskStill } from './StoryArt';
import { Still, PracticeStill } from './StoryStill';
import {bindReader,hasPracticeScript,readingMs,readingPage} from './practice-reading';
import {cameraLog,cameraChoices,thirdAfternoon} from '../core/day3-practice';
import {secondPracticeLog,afternoonLog} from '../core/day2-practice';
import {practiceLog,practiceQuestion} from '../core/day1-practice';
import {firstContact} from '../core/tutorial-b';
import {Spotlight} from './TutorialB';
import {spread,firstHighlights,secondHighlights,cameraHighlights} from '../core/practice-highlights';
import {PracticeGains} from './PracticeResult';
import {pendingWork} from './work-summary';
import {useLayoutEffect,useMemo,useRef,useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {pendingCheckIn,specialOption,answerCheckIn,ST,participants} from '../core/studio';
import {jobName,endOfDay,timetable} from '../core/week-grid';
import {runView} from '../core/today';
import {durationText} from '../core/offer-card';
import {taskMinutes} from '../core/tasks';
import {act,R} from '../game';
import {beforeReply} from '../core/link-follow';
import {watchingPractice} from './studioPerformance';
import {practiceCue} from './bodyPath';
import {StudioScene} from './Studio';
import script from '../../data/run-a2.json';

const pad=(n:number)=>String(n).padStart(2,'0');
const clock=(m:number)=>pad(Math.floor(m/60))+':'+pad(m%60);
const latest='debut-run-latest';
export function ReturnBar({s,home}:{s:GameState;home:()=>void}){
  if(firstContact(s)||s.studio?.started!==s.day||(!s.running&&s.phase!=='night'))return null;
  const r=s.running,receipt=pendingWork(s);
  return <button class="a2-back" onClick={()=>{
    home();
    requestAnimationFrame(()=>{
      window.dispatchEvent(new Event(latest));
      if(!r)document.querySelector('.wf-night')?.scrollIntoView({block:'start'});
    });
  }}><b>{receipt?.title??(r?jobName(r.order):'오늘 일정')}</b>
    <span>{!r||receipt?'완료 · 결과 보기':pendingCheckIn(s)?'연락이 왔어요 · 답장하기':s.studio.paused?'일시 정지':durationText(r.endsAt-s.minute)+' 남음'}　›</span></button>
}
type Props={s:GameState;run:(fn:(x:GameState)=>void)=>void;onPick:(id:string)=>void};
export function RunA2({s,run,onPick}:Props){
  const w=s.studio!,r=s.running!,v=runView(s,R)!;
  const c=w.checkIn?.day===s.day?w.checkIn:undefined;
  const pending=!!pendingCheckIn(s), opt=specialOption(s,R),t=c?.formation?{...ST.interrupts[w.goal]!,...(c.practiceV2?practiceQuestion:script.formation)}:ST.interrupts[w.goal]??ST.interrupts[0]!;
  const camera=c?.cameraRow!==undefined;
  const answers=camera?cameraChoices():t;
  const chosen=w.selectedReply, end=endOfDay(s,R),extra=c&&!c.formation?taskMinutes(c.job):0;
  const log=useRef<HTMLDivElement>(null),follow=useRef(true),anchor=useRef({key:'',offset:0});
  const [away,setAway]=useState(false);
  const [read,setRead]=useState(0);
  const waiting=s.minute<r.startedAt;
  const day2=s.day===1&&s.firstWeek08?.day2;
  const jobs=timetable(day2==='afternoon'?w.actual?.[1]??w.jobs:w.jobs,R);
  const index=Math.max(0,jobs.length-s.queue.length-1);
  const lines:{at:number;who?:string;text:string;task?:string;kind?:string}[]=[];
  const dialogue=useMemo(()=>c?.practiceV2
    ? firstHighlights(practiceLog(c.at-practiceQuestion.at,s.manager.name,c.answer),c.at-practiceQuestion.at,c.answer):null,
    [c?.practiceV2,c?.at,c?.answer,s.manager.name]);
  const morning=useMemo(()=>day2==='training'?secondHighlights(secondPracticeLog(s,R.dayStartMinute),R.dayStartMinute,s.firstWeek08?.practiceAnswer):null,[day2,s.firstWeek08?.practiceAnswer,s.manager.name]);
  const first=jobs[0]?.job;
  const quartet=(c?.formation||first?.task==='practice_group'&&w.goal===0)&&c&&s.members.length===4&&
    ['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id));
  const brief=!!s.firstWeek08&&s.day<7;
  for(const row of jobs.slice(brief?index:0,index+1)){
    const at=R.dayStartMinute+row.start;
    if(!brief)lines.push({at,task:row.job.task,text:jobName(row.job)+' 시작'+(jobs[row.index+1]?'　·　다음 '+jobName(jobs[row.index+1]!.job):''),kind:'break'});
    const response=s.day===2&&s.firstWeek08?.day3&&row.half==='pm'?thirdAfternoon(s,row.job,at):day2==='afternoon'&&row.half==='pm'?afternoonLog(s,row.job,at):[];
    if(camera&&row.index===c.cameraRow){
      if(c.cameraPlan===undefined)lines.push(...cameraHighlights(cameraLog(s,at,c.answer),at,R.dayStartMinute+row.end,c.answer));
    }else if(morning&&row.half==='am'){
      lines.push(...morning);
    }else if(dialogue){
      for(const l of dialogue)if(l.at>=at&&l.at<R.dayStartMinute+row.end)lines.push(l);
    }else if(!camera&&row.index===0&&quartet){
      for(const l of script.practice)if(at+l.at<c.at)lines.push({at:at+l.at,who:s.members.find(m=>m.id===l.id)?.name,text:l.text});
    }else if(!camera&&c?.formation&&c.answer&&row.index===1){
      for(const l of script.formation[c.answer==='yes'?'move':'camera'])lines.push({at:at+l.at,who:s.members.find(m=>m.id===l.id)?.name,text:l.text});
    }else{
      lines.push(...spread(response,at,R.dayStartMinute+row.end));
      if(response.length)continue;
      const ids=participants(s,row.job);
      const who=s.members.filter(m=>ids.includes(m.id)).map(m=>m.name).join(' · ');
      if(!response.length)lines.push({at,text:who||'매니저'});
      // 세 단계의 관찰 문구를 같은 업무 ID로 복원해 탭 이동이나 재접속에도 사라지지 않게 한다.
      const order=row.index===index?r.order:{...row.job,uid:'q'+row.index};
      let last='';
      for(let k=response.length?1:0;k<3;k++){
        const minute=at+Math.ceil(taskMinutes(row.job)*k/3);
        const line=runView({...s,minute,running:{order,startedAt:at,endsAt:at+taskMinutes(row.job)}},R)?.line;
        if(line&&line!==last)lines.push({at:minute,text:line});
        last=line??'';
      }
    }
    if(row.index<index)lines.push({at:R.dayStartMinute+row.end,text:jobName(row.job)+' 완료',kind:'break'});
  }
  if(c&&!camera&&!dialogue&&s.minute>=c.at){
    lines.push({at:c.at,text:c.formation?'연습실 · 자리 조정':'일정 변경 요청',kind:'break'},{at:c.at,who:t.who,text:t.line});
    if(c.answer){
      const yes=c.answer==='yes';
      lines.push({at:c.at,kind:'receipt',who:s.manager.name,text:(c.special?t.special:yes?t.yes:t.no)+'\n'+(yes&&!c.formation?durationText(extra)+' 추가':'기존 일정 유지')+(w.replyEnd?'　·　'+clock(w.replyEnd)+' 종료':'')});
      const reaction=c.formation?(yes?script.formation.moved:script.formation.adjusted):quartet&&!c.special?(yes?script.accepted:script.declined):script.responses[w.goal]?.[c.special?2:yes?1:0];
      if(reaction)lines.push({at:c.at,who:t.who,text:reaction});
    }
  }
  if(waiting)lines.push({at:s.minute,text:clock(r.startedAt)+' 시작 예정 · '+jobName(r.order)});
  const tutorial=hasPracticeScript(s);
  const reading=!brief && tutorial && !waiting && !pending && !!(dialogue || (morning && jobs[index]?.half==='am') || (camera && c.cameraRow===index));
  const minute=s.minute;
  const [cursor,setCursor]=useState({minute:-1,offset:0});
  const offset=cursor.minute===minute?cursor.offset:0;
  const {shown,more,nextAt}=readingPage(lines,minute,offset,reading);
  const last=shown.at(-1);
  const speaker=last && !last.kind && s.minute-last.at<(brief?18:2) ? s.members.find(m=>m.name===last.who)?.id : undefined;
  const cue=waiting ? undefined : camera && c.cameraRow===index
    ? practiceCue('camera',s.minute-r.startedAt,c.answer)
    : morning && jobs[index]?.half==='am' ? practiceCue('second',s.minute-R.dayStartMinute)
    : dialogue && c ? practiceCue('first',s.minute-c.at+practiceQuestion.at,c.answer)
    : undefined;
  const holding=useRef(false);
  const remaining=useRef(0);
  useLayoutEffect(()=>{
    remaining.current=reading && last?.at===minute && !last.kind ? readingMs(last.text) + 250 : 0;
  },[reading,minute,offset,last?.text,r.order.uid]);
  const advance=(limit:number)=>{
    if(more){
      setCursor({minute,offset:offset+1});
      return 0;
    }
    return Math.min(limit,nextAt-minute,r.endsAt-minute);
  };
  useLayoutEffect(()=>{
    if(!tutorial)return;
    return bindReader(s,limit=>{
      if(holding.current || document.hidden || w.paused || pending || s.running!==r || s.minute!==minute)return 0;
      if(!reading)return Math.min(limit,waiting?r.startedAt-minute:r.endsAt-minute);
      if(!follow.current)return 0;
      remaining.current-=250;
      return remaining.current>0 ? 0 : advance(limit);
    });
  });
  const nextLine=()=>{
    if(!reading || s.running!==r || s.minute!==minute)return;
    if(!follow.current){jump();return;}
    const step=advance(Infinity);
    if(step>0)run(x=>{
      const paused=w.paused;
      if(paused)w.paused=false;
      act.tick(x,beforeReply(x,step));
      if(paused && x.running===r && !pendingCheckIn(x))w.paused=true;
    });
  };
  const jump=()=>{
    const el=log.current;if(!el)return;
    const request=el.querySelector<HTMLElement>('.a2-choices:not(:has(.a2-confirm))');
    const prompt=request?.previousElementSibling as HTMLElement|null;
    el.scrollTop=prompt?Math.max(0,prompt.offsetTop-12):el.scrollHeight;
    follow.current=true;setAway(false);setRead(shown.length);
  };
  useLayoutEffect(()=>{window.addEventListener(latest,jump);return()=>window.removeEventListener(latest,jump)},[]);
  useLayoutEffect(()=>{
    const el=log.current;if(!el||!el.clientHeight)return;
    if(follow.current)jump();
    else{
      const a=anchor.current,node=el.querySelector<HTMLElement>('[data-row="'+a.key+'"]');
      if(node)el.scrollTop=node.offsetTop+a.offset;
    }
  },[shown.length,pending,chosen,r.order.uid]);
  const label=chosen==='special'?t.special:chosen?answers.yes:answers.no;
  const choices=camera?[false,true] as const:[true,false,'special'] as const;
  return <section class={'run a2'+(brief?' brief':'')+(pending?' pending':'')}>
    <div class="a2-stage"><StudioScene key={r.order.uid} playback={!!dialogue && !!c && !waiting && watchingPractice(s.minute-c.at+practiceQuestion.at,c.answer)} s={s} w={w} speaker={speaker} cue={cue} j={waiting?undefined:r.order} onPick={onPick}/></div>
    <header><b>{jobName(r.order)} <small>{pad(index+1)} / {pad(jobs.length)}</small></b>
      <em>{pending?'응답 대기　Ⅱ':w.paused?'일시 정지':waiting?clock(r.startedAt)+' 시작':durationText(r.endsAt-s.minute)+' 남음'}</em>
      {(!brief||pending)&&<progress aria-label={jobName(r.order)} max={1} value={v.progress}/>}</header>
    <div class="a2-window">
      <div role="log" aria-label="현장 대화" tabIndex={0} class="a2-log" ref={log} onScroll={e=>{
        const el=e.currentTarget;if(!el.clientHeight)return;
        const request=el.querySelector<HTMLElement>('.a2-choices');
        const prompt=request?.previousElementSibling as HTMLElement|null;
        follow.current=el.scrollHeight-el.clientHeight-el.scrollTop<12||!!(prompt&&el.scrollTop>=prompt.offsetTop-14);
        if(follow.current||!away)setRead(shown.length);
        setAway(!follow.current);
        const line=Array.from(el.querySelectorAll<HTMLElement>('[data-row]')).find(n=>n.offsetTop+n.offsetHeight>=el.scrollTop);
        if(line)anchor.current={key:line.dataset.row!,offset:el.scrollTop-line.offsetTop};
      }}>
        {shown.map((l,i)=><div key={i} data-row={i} class={l.kind==='break'?undefined:l.kind||(!l.who?'note':'say')}>
          {l.who&&<b data-person={l.who}>{l.who} <time>{clock(l.at)}</time></b>}
          {l.kind==='break' ? <>
            <div class="break"><time>{clock(l.at)}　</time>{l.text}</div>
            {!brief&&<Still src={taskStill(l.task)} wide/>}
          </> : <>{l.text}{!brief && !l.who && <PracticeStill day={s.day} text={l.text}/>}</>}
        </div>)}
        {pending&&c&&<div class="a2-choices st-call">
          {c.formation&&!camera&&chosen===undefined&&<Spotlight target=".a2-choices" label={c.practiceV2?'준희의 회전 동작':'두 답변 중 하나를 고르세요'}/>}
          {choices.filter(a=>!c.formation||a!=='special').map(a=><button class={c.formation?"formation-answer":undefined} key={String(a)} disabled={a==='special'&&!opt.open} aria-pressed={chosen===a}
            onClick={()=>{follow.current=true;run(x=>{if(pendingCheckIn(x)===c)x.studio!.selectedReply=a})}}>
            {a==='special'?t.special:a?answers.yes:answers.no}
            {camera?null:c.practiceV2?<small>{a?practiceQuestion.film:practiceQuestion.watch}</small>:<small>{clock(end+(a?extra:0))} 종료　·　{c.formation?'기존 일정 유지':a?durationText(extra)+' 추가　'+(a==='special'?t.benefit:t.preview):'기존 일정 유지'}</small>}
            {a==='special'&&<small>{opt.open?'가능':'잠김'}　{opt.name} {opt.current}/{opt.required} · {opt.ready?'✓':'○'} {t.condition}{!opt.enough&&(w.goal===2?' · 기력 부족':' · 체력 부족')}</small>}
          </button>)}
          {chosen!==undefined&&<button class="a2-confirm" aria-label={'답변 확정 '+label} onClick={()=>{follow.current=true;run(x=>{
            if(pendingCheckIn(x)===c&&x.studio?.selectedReply===chosen)answerCheckIn(x,R,chosen)
          })}}>답변 확정　·　{clock(end+(chosen?extra:0))} 종료　→</button>}
        </div>}
      </div>
      {away&&<button class="a2-jump" onClick={jump}>↓ {pending?'선택지로 이동':shown.length>read?'새 대화 '+(shown.length-read)+'개':'최신 대화'}</button>}
    </div>
    {brief&&<div class="brief-bottom">
      <PracticeGains s={s} live/>
      {!pending&&<progress aria-label="현재 일정 진행률" max={1} value={v.progress}/>}
    </div>}
    <footer class={reading?"reading":undefined}>{pending?<><span>선택할 때까지 시간 정지</span><em>오늘 {clock(end)} 종료</em></>:<>
      <button onClick={()=>run(x=>{if(x.running===r)x.studio!.paused=!w.paused})}>{w.paused?'▷　계속하기':'Ⅱ　일시 정지'}</button>
      {reading&&<PracticeNext key={r.order.uid} holding={holding} next={nextLine}
        repeatable={!away && (more||nextAt<r.endsAt)}
        label={away?'최신 대화':more||nextAt<r.endsAt?'다음 대사 ›':jobs[index+1]?'다음 일정 ›':'결과 보기 ›'}/>}
      <button disabled={w.paused} onClick={()=>run(x=>{if(x.running===r&&!pendingCheckIn(x))act.tick(x,beforeReply(x,r.endsAt-x.minute))})}>{reading?'건너뛰기 »':'이번 업무 건너뛰기　›'}</button>
    </>}</footer>
  </section>
}
