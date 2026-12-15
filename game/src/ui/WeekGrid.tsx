import {missionName} from '../core/mission-flow';
import { PersonalSchedule } from './PersonalSchedule';
import {Fragment} from 'preact';
import {shortIntro} from '../core/tutorial-b';
import {Spotlight} from './TutorialB';
import {placeJoint} from '../core/first-week08';
import {personalDay,editCost,planScore} from '../core/week-plan';
import {people} from '../core/weekend';
import {PlanTools} from './PlanTools';
import {firstWeekend} from '../core/first-week08';
import {useState,useRef,useLayoutEffect} from 'preact/hooks';
import {R,F} from '../game';
import {weekday,calOf,careerCalendar} from '../core/calendar';
import {hasArt} from '../art';
import {portraitUrl} from './Face';
import type {GameState} from '../core/model';
import {jobName as title,dayJobs,timetable,replaceJob,type Half} from '../core/week-grid';
import {studioDay,issue,participants,route,dilemma,firstJoint,ST,offerList,fanOffers,type Job,type StudioState} from '../core/studio';
import {programsFor} from '../core/hand';
import {taskDef,taskMinutes,approachOpen} from '../core/tasks';
import {backdropOf,durationText,effectLines,settleView} from '../core/offer-card';
import {FaceCrop} from './DayParts';
import {Thumb,LossBox,artOf} from './StudioWeek';

const halves=['am','pm'] as const;
const labels={am:'오전',pm:'오후'};
const cats=['연습','콘텐츠','케어','매니저'];
function category(j:Job){
  if(/^(train|lesson|practice|song)/.test(j.task))return 0;
  if(/^(care|rest|rel)/.test(j.task))return 2;
  return /^(field|fan|concert|variety|pr_fan)/.test(j.task)?1:3;
}
type Pick={day:number;half:Half;index:number};
export function WeekGrid({s,w,put,confirmPlan,initialHalf,start,blocked,initialIndex,initialDay,finishEdit}:{initialDay?:number;initialIndex?:number;finishEdit?:()=>void;s:GameState;w:StudioState;put:(w:StudioState)=>void;confirmPlan?:()=>void;initialHalf?:Half;start:()=>void;blocked:string}){
  const today=studioDay(s);
  const days=Array.from({length:7},(_,i)=>timetable(i<today?w.actual?.[i]??[]:dayJobs(w,i),R));
  const guide=shortIntro(s)&&s.day<2?firstJoint(s,R)?.job:undefined;
  const pm=s.day===1&&s.firstWeek08?.day2==='plan';
  const fixedAM=s.day===1&&!!guide;
  const guided=guide&&(s.day===0||!w.jobs.length);
  const disabled=(half:Half,d:number)=>d!==today?false:pm?half==='am':fixedAM?half==='pm'||w.jobs.length>0:!!guide&&half==='pm'&&!w.jobs.length;
  const locked=(day:number)=>firstWeekend(s,w.week*7+day)||day<today||
    (day===today&&!guide&&!!firstJoint(s,R)&&!(s.firstWeek08&&s.day===1))||(!w.week&&day>today&&R.opening.fixed4.cardDays.includes(day))||
    dilemma({...s,day:w.week*7+day},w,R)||(day===3&&route(w)===0);
  const entry=initialDay??today;
  const [pick,setPick]=useState<Pick|null>(()=>initialHalf&&!disabled(initialHalf,entry)&&!(s.firstWeek08&&s.day===1&&initialHalf==='am')&&!locked(entry)?{day:entry,half:initialHalf,index:initialIndex??days[entry]!.find(r=>r.half===initialHalf)?.index??-1}:null);
  const [job,select]=useState<Job|null>(null);
  const [confirm,setConfirm]=useState(false);
  const [cat,filter]=useState(()=>{
    const j=days[entry]?.find(row=>row.half===initialHalf)?.job;
    return j?category(j):0;
  });
  const ref=useRef<HTMLDivElement>(null);
  const saved=useRef(0);
  useLayoutEffect(()=>{
    const body=ref.current?.closest('.hm-detail-body');
    if(body)body.scrollTop=pick?0:saved.current;
  },[!!pick,job?.task,confirm]);
  function close(){finishEdit?.();setPick(null);select(null);setConfirm(false)}
  const split=personalDay(s,w.week*7+5)||firstWeekend(s,w.week*7+5);
  const count=split?10:14;
  const filled=(pm?1:0)+days.slice(0,count/2).reduce((n,rows)=>n+new Set(rows.map(r=>r.half)).size,0);
  const [ask,setAsk]=useState(false);
  const score=w.plan&&planScore(w.plan);
  if(!pick)return <div class={'wg'+((pm||fixedAM||s.day===2&&s.firstWeek08?.day3==='plan')&&w.jobs.length?' wg-day2-ready':'')} ref={ref}>
    <header><b>{w.week===0?'1주차':careerCalendar(s,R).label}　{w.week?missionName(w):guide&&!s.naming?.group?'첫 합동 연습':s.group.name}</b><small>{split?'평일 업무 ':''}{filled} / {count}</small></header>
    {w.week>0&&today<5&&<PlanTools s={s} w={w} put={put} locked={locked}/>}
    {split&&s.day>=2&&<div class="we-rail" aria-hidden="true">{Array.from({length:count},(_,i)=><i key={i} class={i<filled?'lit':''}/>)}</div>}
    {w.week>0&&confirmPlan&&(score?<div class="wg-plan"><span>원안 이행　<b>{score.done} / {score.total}</b></span><small>변경 {new Set(w.plan!.edits.map(e=>e.slot)).size}칸</small></div>:
      ask?<><small>확정 후 오늘·내일 일정을 바꾸면 기력이 들 수 있어요. 빈칸 추가는 무료예요.</small>
      <button onClick={()=>setAsk(false)}>취소</button><button class="wg-confirm" onClick={confirmPlan}>이대로 확정</button></>:
      <button disabled={!filled} onClick={()=>setAsk(true)}>주간 일정 확정　›</button>)}
    {s.day===2&&s.firstWeek08?.day3==='plan'&&<small>개인 영상 11개 · 단체 영상 0개<br/>그룹 연습이나 단체 촬영에서 넷을 함께 찍을 수 있어요.</small>}
    {pm&&!w.jobs.length&&<small>오전 합동 연습을 마쳤어요. 오후에는 원하는 일정을 하나 골라 보세요.</small>}
    {fixedAM&&w.jobs.length>0&&<small>오후 일정은 오전 연습을 마친 뒤에 정해요.</small>}
    {guided&&w.jobs.length<2&&<small>{!w.jobs.length?'오전 칸을 눌러 네 명의 합동 연습을 잡아 주세요.':'오후에도 네 명이 함께 연습해요. 연습 방식을 골라 보세요.'}</small>}
    {guide&&s.day===0&&!w.jobs.length&&<Spotlight target='.wg .current button[data-half="am"]' label="1주차 · 월요일 오전 고르기"/>}
    <div class="wg-row wg-label"><span>요일</span><span>오전</span><span>오후</span></div>
    {days.map((rows,day)=><Fragment key={day}>{split&&day===5&&s.day>=2&&<div class="we-offline">매니저 휴무<small>개인 시간은 당일 선택</small></div>}<div class={'wg-row '+(day===today?'current':'')}>
      <b aria-current={day===today?'date':undefined}>{'월화수목금토일'[weekday(w.week*7+day,calOf(s,F))]}<small>{day===today?'오늘':String(w.week*7+day+1).padStart(2,'0')}</small></b>
      {halves.map(half=>{
        if(split&&day>=5){
          if(s.day<2)return <div key={half} class="fw8-personal">개인 일정</div>;
          const current=w.personal?.[day+'-'+half];
          const booked=people.find(p=>p.name===current);
          return <button key={half} class={'we-slot '+(booked?'we-book':'')} disabled={day<today}
            onClick={()=>{saved.current=ref.current?.closest('.hm-detail-body')?.scrollTop??0;setPick({day,half,index:-1})}}>
            {booked?<><small>{half==='am'?'11:00':'14:00'}　약속</small><strong>{booked.name}</strong></>:<><span>☕︎</span>개인 시간</>}
          </button>
        }
        if(day===today&&half==='am'&&pm)return <div key={half}><button disabled data-day={day} data-half={half}><strong>합동 연습</strong><small>완료</small></button></div>;
        if(day===today&&half==='pm'&&fixedAM)return <div class="fw8-personal" key={half}>연습 후 편성</div>;
        const items=rows.filter(r=>r.half===half);
        return <div key={half}>{(items.length?items:[null]).map(row=>{
          const j=row?.job,ids=j?participants(s,j):[];
          return <button key={row?.index??-1} disabled={locked(day)||disabled(half,day)||!!(!guide&&s.firstWeek08&&s.day===1&&day===today&&half==='am')} data-half={half} data-day={day}
            aria-label={`DAY ${w.week*7+day+1} ${labels[half]} ${j?title(j):'일정 추가'}`}
            onClick={()=>{
              saved.current=ref.current?.closest('.hm-detail-body')?.scrollTop??0;
              filter(guided&&day===today?category(guide):j?category(j):0);setPick({day,half,index:row?.index??-1});
            }}>
            {j?<><strong>{title(j)}</strong><span>{ids.map(id=><FaceCrop key={id} id={id} size={20} round/>)}</span>
            {ids.length<=2&&<small>{ids.map(id=>s.members.find(m=>m.id===id)?.name).join(' · ')||'매니저'}</small>}</>:locked(day)?(day<today?'—':day===1&&!w.week?(half==='am'?'합동 연습':'연습 후 편성'):'고정'):'＋'}
          </button>
        })}</div>
      })}
    </div><PersonalSchedule s={s} days={[w.week*7+day]}/></Fragment>)}
    {!locked(today)&&<><small>{pm&&!w.jobs.length?"":blocked}</small><button class="wg-cta st-go" disabled={!!blocked} onClick={start}>{pm?'오후 일정 시작':fixedAM?'오전 연습 시작':'오늘 일정 시작'}　→</button></>}
  </div>;
  const {day,half,index}=pick;
  if(split&&day>=5){
    const slot=day+'-'+half, reserved=w.personal?.[slot];
    const other=w.personal?.[day+'-'+(half==='am'?'pm':'am')];
    const book=(name?:string)=>{
      const personal={...w.personal};
      if(name)personal[slot]=name;else delete personal[slot];
      put({...w,personal});close();
    };
    return <div class="wg wg-edit">
      <header><button onClick={close}>‹ 주간 일정</button><b>{day===5?'토요일':'일요일'}　{labels[half]}</b></header>
      <strong>주말 약속　{half==='am'?'11:00':'14:00'}</strong>
      <small>약속이 없으면 당일에 자유롭게 활동할 수 있어요.</small>
      {people.filter(p=>p.name!==other).map(p=><button key={p.id} aria-pressed={reserved===p.name}
        onClick={()=>book(p.name)}>{reserved===p.name?'✓ ':''}{p.name}　{p.role}<small>{p.hint}</small></button>)}
      {reserved&&<button onClick={()=>book()}>개인 시간으로 비우기</button>}
    </div>;
  }
  const old=days[day]?.[index]?.job;
  const future=day!==today;
  const abs=w.week*7+day;
  // 미래 날짜는 검증용 상태에만 적용하고 오늘의 제안은 옮기지 않는다.
  const target=future?{...s,day:abs,minute:R.dayStartMinute,hand:s.hand?{...s.hand,day:abs,cards:[]}:null}:s;
  const options:Job[]=programsFor(target,R).flatMap(p=>{
    const base={task:p.task,approach:p.approach,members:[]};
    return p.task==='train_solo'?taskDef(p.task)!.approaches.filter(a=>approachOpen(target,a,R)).map(a=>({...base,approach:a.id})):[base];
  });
  if(!future)options.push(...offerList(s,R).filter(o=>!s.firstWeek08||s.day!==1||o.job.task!=='train_team4').map(o=>o.job));
  if(!future&&(pm||s.day===2&&s.firstWeek08?.day3==='plan'&&half==='pm')&&!options.some(j=>j.task==='co_report'))options.push({task:'co_report',approach:'plain',members:[]});
  options.push(...fanOffers(target,R).filter(o=>!o.block).map(o=>o.job));
  const guiding=guided&&!future;
  const list=guiding?[old??guide]:options.filter(j=>category(j)===cat);
  const joint=guiding&&job?{...guide,approach:job.approach}:null;
  const candidate=joint?(old?{...w,jobs:w.jobs.map((j,i)=>i===index?{...j,approach:joint.approach}:j)}:placeJoint(s,w,joint,half)):replaceJob(w,day,half,index,job,R);
  const jobs=dayJobs(candidate,day);
  const preview={...candidate,day:target.day,jobs};
  const cost=editCost(s,w,candidate,R);
  const problem=cost.error||(joint&&s.day===0&&jobs.length===1?'':jobs.length?issue(target,preview,R):'');
  const art=(j:Job,big=false)=>artOf(j)?<Thumb job={j} big={big}/>:<img class={'stw-art'+(big?' big':'')} alt="" src={portraitUrl(backdropOf(j.task,hasArt))}/>;
  const def=job&&taskDef(job.task);
  const valid=job&&def&&job.members.length===def.arity;
  const unchanged=old&&job&&old.task===job.task&&old.approach===job.approach&&old.members.join()===job.members.join()&&old.card===job.card;
  function commit(){
    if(problem||locked(day)||(!job&&!old))return;
    const pair=joint&&day===0&&half==='am'&&!old?placeJoint(s,candidate,joint,'pm'):candidate;
    put(pair!==candidate&&issue(s,pair,R)?candidate:pair);close();
  }
  return <div class="wg wg-edit" ref={ref}>
    <header><button onClick={()=>confirm?setConfirm(false):job?select(null):close()}>‹　{job||confirm?'뒤로':'주간 일정'}</button>
    <b>DAY {w.week*7+day+1}　{labels[half]}</b></header>
    {confirm&&old?<><LossBox s={s} w={w} from={old} to={job} day={day} candidate={candidate} mode={job?'change':'remove'}/>
      {job&&<p>변경 후　{title(job)} · {durationText(taskMinutes(job))}</p>}
      {cost.text&&<p class="wg-cost">{cost.text}</p>}<small>{problem}</small><button disabled={!!problem} class="wg-cta" onClick={commit}>{job?'일정 변경':'일정 빼기'}</button>
      <button onClick={close}>기존 일정 유지</button></>:job&&def?<>{art(job,true)}
      <h2>{title(job)}</h2><p>{durationText(taskMinutes(job))}　{settleView(s,job,R).line.text}</p>
      {!future&&fixedAM&&<p>트레이너가 순서를 짚는다</p>}
      {(future||!fixedAM)&&def.approaches.length>1&&job.task!=='train_solo'&&<div class="wg-tabs">{def.approaches.map(a=><button disabled={!approachOpen(target,a,R)} aria-pressed={job.approach===a.id} onClick={()=>select({...job,approach:a.id})}>{a.label}</button>)}</div>}
      {!!def.arity&&<><b>참여 멤버　{job.members.length} / {def.arity}</b>
      <div class="wg-people">{s.members.map(m=>{
        const on=job.members.includes(m.id);
        return <button aria-pressed={on} disabled={!!job.card} onClick={()=>select({...job,members:on?job.members.filter(id=>id!==m.id):[...job.members,m.id].slice(-def.arity)})}>
          <FaceCrop id={m.id} size={42}/>{m.name}<small>체력 {Math.floor(m.state.stamina)}</small></button>
      })}</div></>}
      {valid&&effectLines(s,job,R).all.map(l=><small data-effect={l.tone}>{l.text}</small>)}
      <p role="status">{problem}</p><button class="wg-cta" disabled={!valid||!!problem} onClick={()=>unchanged?close():old?setConfirm(true):commit()}>시간표에 넣기{joint&&day===0&&half==='am'&&!old?' · 오전과 오후':''}</button>
    </>:<>
      {old&&!guiding&&<header><b>{title(old)}</b><button onClick={()=>setConfirm(true)}>일정 빼기</button></header>}
      <div class="wg-tabs">{cats.map((c,i)=><button disabled={guiding?category(guide)!==i:!future&&pm&&!options.some(j=>category(j)===i)} aria-pressed={cat===i} onClick={()=>filter(i)}>{c}</button>)}</div>
      <div class="wg-cards">{list.map(j=><button onClick={()=>select(j)}>
        {<span class="wg-frame">{art(j)}<i>{artOf(j)?.split('/').pop()?.split('.')[0]}</i></span>}
        <b>{title(j)}</b><small>{participants(s,j).length?participants(s,j).length+'명':taskDef(j.task)?.arity?taskDef(j.task)?.arity+'명':'매니저'}　{durationText(taskMinutes(j))}</small>
        <small>{settleView(s,j,R).line.text}</small></button>)}</div>
      {!list.length&&<p>현재 배치할 수 있는 일정이 없어요.</p>}
    </>}
  </div>
}
