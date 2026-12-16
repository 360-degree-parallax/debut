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
import {R} from '../game';
import {FaceCrop,FacePh} from './DayParts';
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
  const end=endOfDay(s,R),extra=c&&!c.formation?taskMinutes(c.job):0;
  const log=useRef<HTMLDivElement>(null),follow=useRef(true),anchor=useRef({key:'',offset:0});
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
  const memberFor=(name?:string)=>{
    if(!name)return;
    const exact=s.members.find(m=>m.name===name);
    if(exact)return exact;
    const aliases=name.length>1?s.members.filter(m=>m.name.endsWith(name)):[];
    return aliases.length===1?aliases[0]:undefined;
  };
  const speaker=last && !last.kind && s.minute-last.at<(brief?18:2) ? memberFor(last.who)?.id : undefined;
  const cue=waiting ? undefined : camera && c.cameraRow===index
    ? practiceCue('camera',s.minute-r.startedAt,c.answer)
    : morning && jobs[index]?.half==='am' ? practiceCue('second',s.minute-R.dayStartMinute)
    : dialogue && c ? practiceCue('first',s.minute-c.at+practiceQuestion.at,c.answer)
    : undefined;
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
      if(document.hidden || w.paused || pending || s.running!==r || s.minute!==minute)return 0;
      if(!reading)return Math.min(limit,waiting?r.startedAt-minute:r.endsAt-minute);
      if(!follow.current)return 0;
      remaining.current-=250;
      return remaining.current>0 ? 0 : advance(limit);
    });
  });
  const jump=()=>{
    const el=log.current;if(!el)return;
    follow.current=true;
    el.scrollTop=el.scrollHeight;
  };
  useLayoutEffect(()=>{window.addEventListener(latest,jump);return()=>window.removeEventListener(latest,jump)},[]);
  useLayoutEffect(()=>{
    const el=log.current;if(!el||!el.clientHeight)return;
    if(follow.current)jump();
    else{
      const a=anchor.current,node=el.querySelector<HTMLElement>('[data-row="'+a.key+'"]');
      if(node)el.scrollTop=node.offsetTop+a.offset;
    }
  },[shown.length,pending,r.order.uid]);
  const choices=camera?[false,true] as const:[true,false,'special'] as const;
  return <section class={'run a2 a2-live'+(brief?' brief':'')+(pending?' pending':'')}>
    <header>
      <b>{jobName(r.order)} <small>{pad(index+1)} / {pad(jobs.length)}</small></b>
      <progress aria-label="현재 일정 진행률" max={1} value={v.progress}/>
      <em role="status" title={pending?'응답할 때까지 일시 정지 · 오늘 '+clock(end)+' 종료':undefined}>{pending?'응답 대기　Ⅱ':w.paused?'일시 정지':waiting?clock(r.startedAt)+' 시작':durationText(r.endsAt-s.minute)+' 남음'}</em>
      <button class="a2-pause" type="button" disabled={pending} aria-label={w.paused?'계속하기':'일시 정지'} title={w.paused?'계속하기':'일시 정지'}
        onClick={()=>run(x=>{if(x.running===r&&!pendingCheckIn(x))x.studio!.paused=!w.paused})}>{w.paused?'▷':'Ⅱ'}</button>
    </header>
    <div class="a2-workspace">
      <div class="a2-stage"><StudioScene key={r.order.uid} playback={!!dialogue && !!c && !waiting && watchingPractice(s.minute-c.at+practiceQuestion.at,c.answer)} s={s} w={w} speaker={speaker} cue={cue} j={waiting?undefined:r.order} onPick={onPick}/></div>
      <div class="a2-window">
        <div role="log" aria-label="연습 대화" tabIndex={0} class="a2-log" ref={log} onScroll={e=>{
          const el=e.currentTarget;if(!el.clientHeight)return;
          follow.current=el.scrollHeight-el.clientHeight-el.scrollTop<12;
          const line=Array.from(el.querySelectorAll<HTMLElement>('[data-row]')).find(n=>n.offsetTop+n.offsetHeight>=el.scrollTop);
          if(line)anchor.current={key:line.dataset.row!,offset:el.scrollTop-line.offsetTop};
        }}>
          {shown.map((l,i)=>{
            const member=memberFor(l.who);
            return <div key={i} data-row={i} class={l.kind==='break'?'a2-break':l.kind||(!l.who?'note':'say')} data-latest={i===shown.length-1&&!l.kind||undefined}>
              {l.who&&<b class="a2-speaker" data-person={l.who} title={clock(l.at)}>{member?<FaceCrop id={member.id} round size={17}/>:<FacePh label={l.who} round size={17}/>}<span>{l.who}</span></b>}
              {l.kind==='break' ? <>
                <div class="break"><time>{clock(l.at)}　</time>{l.text}</div>
                {!brief&&<Still src={taskStill(l.task)} wide/>}
              </> : <div class="a2-text">{l.text}{!brief && !l.who && <PracticeStill day={s.day} text={l.text}/>}</div>}
            </div>;
          })}
          {pending&&c&&<div class="a2-choices st-call">
            {c.formation&&!camera&&<Spotlight target=".a2-choices" label={c.practiceV2?'준희의 회전 동작':'두 답변 중 하나를 고르세요'}/>}
            {choices.filter(a=>!c.formation||a!=='special').map(a=>{
              const text=a==='special'?t.special:a?answers.yes:answers.no;
              const effect=camera?'':c.practiceV2?(a?practiceQuestion.film:practiceQuestion.watch):
                clock(end+(a?extra:0))+' 종료 · '+(c.formation?'기존 일정 유지':a?durationText(extra)+' 추가 · '+(a==='special'?t.benefit:t.preview):'기존 일정 유지');
              const requirement=a==='special'?(opt.open?'가능':'잠김')+' · '+opt.name+' '+opt.current+'/'+opt.required+' · '+(opt.ready?'✓':'○')+' '+t.condition+(!opt.enough?(w.goal===2?' · 기력 부족':' · 체력 부족'):''):'';
              const detail=a==='special'&&!opt.open?'잠김 · '+(!opt.enough?(w.goal===2?'기력 부족':'체력 부족'):!opt.ready?'조건 미충족':opt.current+'/'+opt.required):clock(end+(a?extra:0))+' 종료';
              return <button type="button" class={c.formation?"formation-answer":undefined} key={String(a)} disabled={a==='special'&&!opt.open}
                aria-label={[text,effect,requirement].filter(Boolean).join(' · ')} title={[text,effect,requirement].filter(Boolean).join(' · ')}
                onClick={()=>{follow.current=true;run(x=>{if(pendingCheckIn(x)===c)answerCheckIn(x,R,a)})}}>
                <span>{text}</span>
                {!c.formation&&<small>{detail}</small>}
              </button>;
            })}
          </div>}
        </div>
      </div>
    </div>
    <PracticeGains s={s} live compact/>
  </section>
}
