import {EndingPlan} from './EndingPlan';
import {targets} from '../core/ending';
import {category,categories as cats,describe,scheduleOptions} from '../core/week-ac';
import {WeekAC,WeekOverview,slotArt} from "./WeekAC";
import {SoloPractice,GrowthSheet,WeekRepeatView} from './WeekGrowth';
import {forecast} from '../core/week-forecast';
import {money} from './num';
import {missionName,missionHint,missionEvidence} from '../core/mission-flow';
import {useBack} from './navigation';
import {WeekStage} from './WeekStage';
import {repeatPlan,repeatable,vacant,type Cell} from '../core/week-repeat';
import {jobCost} from '../core/studio';
import { PersonalSchedule } from './PersonalSchedule';
import {shortIntro} from '../core/tutorial-b';
import {placeJoint} from '../core/first-week08';
import {editCost,planScore} from '../core/week-plan';

import {PlanTools} from './PlanTools';
import {firstWeekend} from '../core/first-week08';
import {useState,useRef,useLayoutEffect,useEffect} from 'preact/hooks';
import {act,R} from '../game';
import {WeekBlocks} from './WeekBlocks';
import {weekendModel} from './WeekendPlanFor';

import {WeekendInviteSheet} from './PersonalWeekend';
import {runWeek} from './week-run';
import {dailyWeek} from '../core/day-flow';
import {needsChoice} from '../core/week-auto';
import {blockGaps,WEEKDAYS} from '../core/week-blocks';

import {hasArt} from '../art';
import {portraitUrl} from './Face';
import type {GameState} from '../core/model';
import {jobName as title,dayJobs,timetable,replaceJob,type Half} from '../core/week-grid';
import {studioDay,issue,participants,route,dilemma,firstJoint,ST,weeklyPrograms,type Job,type StudioState} from '../core/studio';
import {programsFor} from '../core/hand';
import {workCardShown} from '../core/member-work';
import {taskDef,taskMinutes,approachOpen} from '../core/tasks';
import {backdropOf,durationText,effectLines,settleView} from '../core/offer-card';
import {FaceCrop} from './DayParts';
import {Thumb,LossBox,artOf} from './StudioWeek';

const halves=['am','pm'] as const;
const labels={am:'오전',pm:'오후'};
type Pick={day:number;half:Half;index:number};
export function WeekGrid({s,w,put,goalControl,confirmPlan,initialHalf,start,blocked,initialIndex,initialDay,finishEdit,onTools,run}:{run?:(f:(x:GameState)=>void)=>void;goalControl?:import('preact').ComponentChildren;initialDay?:number;initialIndex?:number;finishEdit?:()=>void;s:GameState;w:StudioState;put:(w:StudioState)=>void;confirmPlan?:()=>void;initialHalf?:Half;start:()=>void;blocked:string;onTools?:(opened:boolean)=>void}){
  const today=studioDay(s);
  const [ending,prep]=useState(false);
  const days=Array.from({length:5},(_,i)=>timetable(i<today?w.actual?.[i]??[]:dayJobs(w,i),R));
  const guide=shortIntro(s)&&s.day<2?firstJoint(s,R)?.job:undefined;
  const pm=s.day===1&&s.firstWeek08?.day2==='plan';
  const fixedAM=s.day===1&&!!guide;
  const guided=guide&&(s.day===0||!w.jobs.length);
  const disabled=(half:Half,d:number)=>d!==today?false:pm?half==='am':fixedAM?half==='pm'||w.jobs.length>0:!!guide&&half==='pm'&&!w.jobs.length;
  const [editingWeek,unlock]=useState<number|undefined>(()=>initialIndex!==undefined?w.week:undefined);
  const sealed=!!w.plan&&editingWeek!==w.week;
  const locked=(day:number)=>sealed||firstWeekend(s,w.week*7+day)||day<today||
    (day===today&&!guide&&!!firstJoint(s,R)&&!(s.firstWeek08&&!s.firstWeek08.free&&s.day===1))||(!s.firstWeek08?.free&&!w.week&&day>today&&R.opening.fixed4.cardDays.includes(day))||
    dilemma({...s,day:w.week*7+day},w,R)||(day===3&&route(w)===0);
  const entry=initialDay??today;
  const [pick,setPick]=useState<Pick|null>(()=>entry>=0&&entry<5&&initialHalf&&!disabled(initialHalf,entry)&&!(s.firstWeek08&&!s.firstWeek08.free&&s.day===1&&initialHalf==='am')&&!locked(entry)?{day:entry,half:initialHalf,index:initialIndex??days[entry]!.find(r=>r.half===initialHalf)?.index??-1}:null);
  const [focus,focusOn]=useState('');
  const [cellMode,setCellMode]=useState(false);
  const [tools,openTools]=useState(false);
  const [chooseSlot,openSlots]=useState<Cell|null>(null);
  const [extra,repeat]=useState<Cell[]>([]);
  const [repeatMode,setRepeatMode]=useState(false);
  const [chosen,select]=useState<Job|null>(null);
  const [section,sub]=useState<number|null>(null);
  const [report,showReport]=useState(false);
  const [confirm,setConfirm]=useState(false);
  const [cat,filter]=useState(()=>{
    const j=days[entry]?.find(row=>row.half===initialHalf)?.job;
    return j?category(j):0;
  });
  const toolsVisible=tools&&!pick&&!report&&!ending&&!chooseSlot;
  useEffect(()=>{onTools?.(toolsVisible);return ()=>{if(toolsVisible)onTools?.(false)}},[toolsVisible,onTools]);
  const ref=useRef<HTMLDivElement>(null);
  const saved=useRef(0);
  useLayoutEffect(()=>{
    const body=ref.current?.closest('.hm-detail-body');
    if(body)body.scrollTop=pick||report?0:saved.current;
  },[!!pick,chosen?.task,confirm,report,tools,chooseSlot]);
  useBack('today',repeatMode?()=>{setRepeatMode(false);repeat([])}:report?()=>showReport(false):confirm?()=>{setConfirm(false)}:pick?close:tools?()=>openTools(false):chooseSlot?()=>openSlots(null):undefined,2);
  function close(){sub(null);repeat([]);setRepeatMode(false);finishEdit?.();setPick(null);select(null);setConfirm(false)}
  const count=10;
  const filled=(pm?1:0)+days.slice(0,count/2).reduce((n,rows)=>n+new Set(rows.map(r=>r.half)).size,0);
  const [ask,setAsk]=useState(false);
  const [invite,openInvite]=useState(false); // 금요일 주말 약속 제안: 진행 버튼에서 바로 답하는 창
  const score=w.plan&&planScore({...w.plan,weekdaysOnly:true});
  if(!pick&&report)return <div class="wg wg-edit wk-editor wk-flow wk-growth-report" ref={ref}>
    <header class="wk-flow-head"><button onClick={()=>showReport(false)}>‹　예상 성적표</button><small>{w.week+1}주차 / 편성 결과 예측</small></header>
    <GrowthSheet s={s} w={w}/>
    <footer class="wk-flow-foot"><div><b>{filled}/10칸 편성</b><small>{ask&&confirmPlan&&!score?'확정 후 오늘 일정을 바꾸면 멤버 의욕이 떨어질 수 있어요. 빈칸 추가는 무료예요.':'예상 범위는 컨디션·사건에 따라 변동'}</small></div>
     <button onClick={()=>showReport(false)}>편성으로</button>
     <button class="wg-cta" onClick={()=>{if(ask&&confirmPlan&&!score){confirmPlan();setAsk(false)}showReport(false)}}>{ask&&confirmPlan&&!score?'이대로 확정':'확인'}　›</button>
    </footer>
  </div>;
  // 공백기 기본 프로그램에 개인 연습이 없어도 제작 중인 곡은 작업실 블록으로 편성한다.
  const firstDayPlan=s.day===0&&!!s.firstWeek08?.free;
  const direct=!guide&&!pm&&today<5&&s.members.length>0&&
    (firstDayPlan||workCardShown(s)||programsFor(s,R).some(p=>p.task==='train_solo'));
  const startWeek=()=>{
    if(!w.plan){unlock(undefined);setCellMode(false);confirmPlan?.();return}
    if(needsChoice(s,R)==='invite'){openInvite(true);return}
    if(dailyWeek(s)&&run)runWeek(run);else start(); // DEC-197: 확정한 주는 오늘 하루를 마치고 밤에서 멈춤
  };
  const firstDayGaps=firstDayPlan?blockGaps(s,w,R,WEEKDAYS):null;
  const cellBlocked=blocked||(firstDayGaps?.reason??'');
  const missingSlots=!blocked?firstDayGaps?.gaps.reduce((n,gap)=>n+gap.empty,0):undefined;
  const weekLabel=w.plan?'오늘 일정 시작':'이번 주 일정 확정';
  function edit(day:number,half:Half,index:number,j?:Job){
    saved.current=ref.current?.closest('.hm-detail-body')?.scrollTop??0;
    filter(guided&&day===today?category(guide):j?category(j):0);
    openSlots(null);
    setPick({day,half,index});
  }
  if(ending)return <EndingPlan s={s} w={w} put={put} back={()=>prep(false)}/>;
  if(!pick&&(direct||sealed&&!pm&&today<5)&&(w.week>0||!!s.firstWeek08?.free)&&run&&(!cellMode||sealed))return <><WeekBlocks run={run} s={s} w={w} put={put} blocked={blocked}
    saveFocus={f=>{let e='';run(x=>{e=act.week.focus(x,f)});return e}}
    confirm={startWeek} confirmLabel={weekLabel} sealed={sealed}
    changeLock={w.plan?()=>unlock(sealed?w.week:undefined):undefined}
    detail={()=>setCellMode(true)} weekend={s.day<7?weekendModel(s,run):undefined}
    notice={w.mission?.selected?missionName(w)+' · '+missionHint(w):undefined}/>
    {invite&&<WeekendInviteSheet s={s} run={run} onClose={()=>openInvite(false)}/>}</>;
  if(!pick&&direct&&(w.week>0||!!s.firstWeek08?.free))return <>{run&&<button class="wb-link wb-back-blocks" onClick={()=>setCellMode(false)}>‹　블록 편성으로</button>}<WeekAC s={s} w={w} put={put}
    start={startWeek} startLabel={weekLabel}
    blocked={cellBlocked} missingSlots={missingSlots} locked={locked} goalControl={goalControl} edit={edit} onTools={onTools} report={()=>{setAsk(!firstDayPlan&&!!confirmPlan&&!score);showReport(true)}}/>
    {invite&&run&&<WeekendInviteSheet s={s} run={run} onClose={()=>openInvite(false)}/>}</>;
  if(!pick&&chooseSlot)return <div class="wg wg-edit wk-editor" ref={ref}>
    <header><button onClick={()=>openSlots(null)}>‹　주간 일정</button><b>{'월화수목금'[chooseSlot.day]}요일 {labels[chooseSlot.half]}</b></header>
    {days[chooseSlot.day]!.filter(row=>row.half===chooseSlot.half).map(row=><button onClick={()=>edit(chooseSlot.day,chooseSlot.half,row.index,row.job)}>{describe(s,row.job)}　›</button>)}
  </div>;
  if(!pick&&tools)return <div class="wg wac ac-tools-page" ref={ref}>
    <header><button onClick={()=>openTools(false)}>‹　주간 일정</button><b>편성 도구</b></header>
    {goalControl}
    {w.mission?.selected&&<section><b>{missionName(w)}</b><p>{missionHint(w)}</p><p>{missionEvidence(w)}</p></section>}
    <WeekStage s={s} w={w} filled={filled} count={count} focus={focus} onFocus={focusOn}/>
    {targets(s).length>0&&<button onClick={()=>prep(true)}>엔딩 준비　›</button>}
    {(w.week>0||!!s.firstWeek08?.free)&&today<5&&<PlanTools s={s} w={w} put={put} locked={locked}/>}
    {score&&<div class="wg-plan"><span>원안 이행　<b>{score.done} / {score.total}</b></span><small>변경 {new Set(w.plan!.edits.filter(e=>Number(e.slot[0])<5).map(e=>e.slot)).size}칸</small></div>}
    <PersonalSchedule s={s} days={days.map((_,i)=>w.week*7+i)}/>
  </div>;
  if(!pick){
    const prev=forecast(s,w,R);
    const hint=s.day===2&&s.firstWeek08?.day3==='plan'?'개인 영상 11개 · 단체 영상 0개. 그룹 연습이나 단체 촬영에서 넷을 함께 찍을 수 있어요.':
      pm&&!w.jobs.length?'오전 합동 연습을 마쳤어요. 오후에는 원하는 일정을 하나 골라 보세요.':
      fixedAM&&w.jobs.length>0?'오후 일정은 오전 연습을 마친 뒤에 정해요.':
      guided&&w.jobs.length<2?(!w.jobs.length?'오전 칸을 눌러 네 명의 합동 연습을 잡아 주세요.':'오후에도 네 명이 함께 연습해요. 연습 방식을 골라 보세요.'):'';
    const fixed=(d:number,h:Half)=>locked(d)||disabled(h,d)||!!(!guide&&s.firstWeek08&&!s.firstWeek08.free&&s.day===1&&d===today&&h==='am');
    const fixedCount=days.reduce((n,_,day)=>n+halves.filter(h=>day>=today&&!(pm&&day===today&&h==='am')&&
      (fixed(day,h)||w.pinned?.includes(day+'-'+h))).length,0);
    return <WeekOverview s={s} w={w} viewRef={ref} first={!!guide&&s.day===0&&!w.jobs.length} hint={hint}
      assignedCount={filled} fixedCount={fixedCount} weekForecast={prev} goalControl={goalControl}
      who={focus} select={id=>{focusOn(id);openTools(true)}} tools={()=>openTools(true)}
      blocked={pm&&!w.jobs.length?'':blocked} disabled={!!blocked||locked(today)}
      start={start} startLabel={pm?'오후 일정 시작':fixedAM?'오전 연습 시작':'오늘 일정 시작'}
      reportDisabled={!filled} report={()=>{setAsk(!firstDayPlan&&!!confirmPlan&&(w.week>0||!!s.firstWeek08?.free)&&!score);showReport(true)}}
      slot={(day,half)=>{
         const items=days[day]!.filter(r=>r.half===half),row=items[0],j=row?.job,ids=[...new Set(items.flatMap(r=>participants(s,r.job)))];
         const pinned=!!w.pinned?.includes(day+'-'+half);
         const done=day<today||day===today&&half==='am'&&pm;
         const protectedSlot=fixed(day,half)||pinned;
         const label=done&&day===today?'합동 연습':j?title(j)+(items.length>1?' 외 '+(items.length-1):''):day===today&&half==='pm'&&fixedAM?'연습 후 편성':locked(day)?(day<today?'—':day===1&&!w.week?(half==='am'?'합동 연습':'연습 후 편성'):'예약'):'';
         const single=ids.length===1?s.members.find(m=>m.id===ids[0]):undefined;
         return <button class={'wa-slot'+(j?' booked':' empty')+(protectedSlot?' fixed':'')+(done?' done':'')+(j&&category(j)===1?' content':'')}
          style={slotArt(j)} disabled={protectedSlot} data-day={day} data-half={half} data-kind={j?category(j):undefined}
          aria-label={'DAY '+(w.week*7+day+1)+' '+labels[half]+' '+(label||'일정 추가')}
          onClick={()=>items.length>1?openSlots({day,half}):edit(day,half,row?.index??-1,j)}>
          {protectedSlot&&<small class="wa-lock">{done?'완료':'고정'}</small>}
          {label?<><strong>{label}</strong>{j&&<span class="wa-person">{single&&<img width="18" height="18" alt="" src={portraitUrl('roster/pixel/portrait/'+single.id+'.webp')}/>} {ids.length===s.members.length?'단체':single?.name??(ids.length?ids.length+'명':'매니저')}</span>}</>:<span class="wa-plus">＋</span>}
         </button>
      }}/>;
  }
  const {day,half,index}=pick;
  const old=days[day]?.[index]?.job;
  const future=day!==today;
  const abs=w.week*7+day;
  // 미래 날짜는 검증용 상태에만 적용하고 오늘의 제안은 옮기지 않는다.
  const target=future?{...s,day:abs,minute:R.dayStartMinute,hand:s.hand?{...s.hand,day:abs,cards:[]}:null}:s;
  const options=scheduleOptions(s,day,R).filter(j=>!j.card||!s.firstWeek08||s.firstWeek08.free||s.day!==1||j.task!=='train_team4');
  if(!future&&(pm||s.day===2&&s.firstWeek08?.day3==='plan'&&half==='pm')&&!options.some(j=>j.task==='co_report'))options.push({task:'co_report',approach:'plain',members:[]});
  const guiding=guided&&!future;
  const groupOf=(j:Job)=>j.task==='lesson_ext'?2:j.task==='train_solo'||taskDef(j.task)?.arity===1?0:1;
  const groups=['개인','단체','레슨'];
  const available=guiding?[old??guide]:options.filter(j=>category(j)===cat);
  const counts=groups.map((_,i)=>available.filter(j=>groupOf(j)===i).length);
  const group=section??(old&&category(old)===cat&&counts[groupOf(old)]?groupOf(old):counts.findIndex(Boolean));
  const list=cat===0?available.filter(j=>groupOf(j)===group):available;
  const solo=list.find(j=>j.task==='train_solo'&&!j.card);
  const personal=!guiding&&solo&&!chosen&&!confirm&&s.members.length>0;
  const initial=old?.task==='train_solo'&&!old.card&&list.some(j=>j.approach===old.approach)?old:solo;
  const defaultId=s.members.find(m=>m.id===(focus||old?.members[0]))?.id??s.members[0]?.id;
  const job=chosen??(personal&&initial&&defaultId?{...initial,members:[defaultId]}:null);
  const focused=job?.task==='train_solo'&&!job.card&&!guiding&&!!job.members.length;
  const other=list.filter(j=>!focused||j.task!=='train_solo'||j.card);
  const tabs=<div class="grow-tabs">
   <div class="wg-tabs">{cats.map((c,i)=><button disabled={guiding?category(guide)!==i:!options.some(j=>category(j)===i)} aria-pressed={cat===i} onClick={()=>{filter(i);sub(null);select(null);repeat([])}}>{c}</button>)}</div>
   {cat===0&&<div class="wg-tabs">{groups.map((c,i)=><button disabled={!counts[i]} aria-pressed={group===i} onClick={()=>{sub(i);select(null);repeat([])}}>{c} {counts[i]!+(i===0&&solo?taskDef('train_solo')!.approaches.filter(a=>!approachOpen(target,a,R)).length:0)}</button>)}</div>}
  </div>;
  const joint=guiding&&job?{...guide,approach:job.approach}:null;
  const candidate=joint?(old?{...w,jobs:w.jobs.map((j,i)=>i===index?{...j,approach:joint.approach}:j)}:placeJoint(s,w,joint,half)):replaceJob(w,day,half,index,job,R);
  const jobs=dayJobs(candidate,day);
  const preview={...candidate,day:target.day,jobs};
  const cost=editCost(s,w,candidate,R);
  const problem=cost.error||(joint&&s.day===0&&jobs.length===1?'':jobs.length?issue(target,preview,R):'');
  const art=(j:Job,big=false)=>artOf(j)?<Thumb job={j} big={big}/>:<img class={'stw-art'+(big?' big':'')} alt="" src={portraitUrl(backdropOf(j.task,hasArt))}/>;
  const def=job&&taskDef(job.task);
  const valid=job&&def&&job.members.length===def.arity;
  const basicOnly=job&&!job.card&&weeklyPrograms(target,R).some(p=>p.task===job.task);
  const base={day,half};
  const allow=!!job&&valid&&!old&&!joint&&!finishEdit&&repeatable(job)&&vacant(s,w,base,R);
  const batch=allow&&extra.length?repeatPlan(s,w,job,[base,...extra],R):null;
  const unchanged=old&&job&&old.task===job.task&&old.approach===job.approach&&old.members.join()===job.members.join()&&old.card===job.card;
  function commit(){
    if(problem||batch?.error||locked(day)||(!job&&!old))return;
    if(batch){put(batch.next);close();return}
    const pair=joint&&day===0&&half==='am'&&!old?placeJoint(s,candidate,joint,'pm'):candidate;
    put(pair!==candidate&&issue(s,pair,R)?candidate:pair);close();
  }
  const pickCard=(j:Job)=>{
    repeat([]);setRepeatMode(false);
    const arity=taskDef(j.task)?.arity??0;
    const initialMembers=j.card?j.members:arity===1&&defaultId?[defaultId]:arity===s.members.length?s.members.map(m=>m.id):j.members;
    select({...j,members:initialMembers});
  };
  const same=(a:Job,b:Job)=>a.task===b.task&&a.approach===b.approach&&a.card===b.card;
  const cards=<div class="wg-cards wk-card-list">{other.map(j=><button class="wk-activity" aria-pressed={!!job&&same(job,j)} onClick={()=>pickCard(j)}>
    <span class="wg-frame">{art(j)}</span>
    <span><b>{title(j)}</b><small>{money(jobCost(target,j,R))} · {durationText(taskMinutes(j))}</small></span></button>)}</div>;
  if(repeatMode&&allow&&job){
    const selected=[base,...extra];
    const owner=job.members.length===1?s.members.find(m=>m.id===job.members[0]):undefined;
    return <div class="wg wg-edit wk-editor wk-flow wk-repeat-screen" ref={ref}>
     <WeekRepeatView title={title(job)} person={owner&&{id:owner.id,name:owner.name}} count={selected.length}
      price={money(batch?.price??jobCost(target,job,R))} detail={batch?.change} error={problem||batch?.error}
      back={()=>{repeat([]);setRepeatMode(false)}} apply={commit}
      tiles={days.flatMap((rows,d)=>halves.map(h=>{
       const slot={day:d,half:h},first=day===d&&h===half,found=extra.find(v=>v.day===d&&v.half===h);
       const blockedSlot=locked(d)||disabled(h,d)||!vacant(s,w,slot,R);
       const existing=rows.filter(r=>r.half===h).map(r=>title(r.job)).join(' · ');
       return {day:d,half:h,selected:first||!!found,disabled:first||blockedSlot,fixed:blockedSlot&&!existing,
        title:first||found?title(job):existing||(blockedSlot?'예약':'빈칸'),
        onClick:()=>repeat(found?extra.filter(v=>v!==found):[...extra,slot])};
      }))}/>
    </div>;
  }
  if(confirm&&old)return <div class="wg wg-edit wk-editor wk-flow" ref={ref}>
   <header class="wk-flow-head"><button onClick={()=>setConfirm(false)}>‹　편성 변경</button><small>{'월화수목금'[day]}요일 {labels[half]}</small></header>
   <div class="wk-change-scroll">{(old.watch||old.alongside)&&<p>교체할 시간대 전체　{describe(s,old)}</p>}<LossBox s={s} w={w} from={old} to={job} day={day} candidate={candidate} mode={job?'change':'remove'}/>
    {job&&<p>변경 후　{title(job)} · {durationText(taskMinutes(job))}</p>}{cost.text&&<p class="wg-cost">{cost.text}</p>}<small>{problem}</small></div>
   <footer class="wk-flow-foot"><div/><button onClick={close}>기존 일정 유지</button><button disabled={!!problem} class="wg-cta" onClick={commit}>{job?'일정 변경':'일정 빼기'}</button></footer>
  </div>;
  const members=job?.members??(defaultId?[defaultId]:[]);
  const setMember=(id:string)=>{
    focusOn(id);repeat([]);
    if(guiding||job?.card)return;
    if(job&&def?.arity===1)select({...job,members:[id]});
    else if(job&&def&&def.arity>1){const on=job.members.includes(id);select({...job,members:on?job.members.filter(v=>v!==id):[...job.members,id].slice(-def.arity)})}
  };
  return <div class="wg wg-edit wk-editor wk-flow wk-activity-editor" ref={ref}>
    <header class="wk-flow-head"><button onClick={close}>‹　일정 선택</button><b class="wk-flow-date">{'월화수목금'[day]}요일 {labels[half]} · DAY {w.week*7+day+1}</b></header>
    <div class="wk-editor-body">
     <aside class="wk-member-list wg-people" aria-label="참여 멤버">{s.members.map(m=><button aria-pressed={members.includes(m.id)} disabled={!!job?.card||!!guiding}
      onClick={()=>setMember(m.id)}><FaceCrop id={m.id} round size={28}/><span><b>{m.name}</b><small>체력 {Math.floor(m.state.stamina)}</small></span></button>)}
      {job&&def?.arity===0&&<small>매니저 업무</small>}{job&&def&&def.arity>1&&<small>참여 멤버 {job.members.length}/{def.arity}</small>}
     </aside>
     <div class="wk-activity-panel">
      {tabs}
      {old&&!guiding&&<div class="wk-existing"><small>{describe(s,old)}</small><button onClick={()=>{select(null);repeat([]);setConfirm(true)}}>일정 빼기</button></div>}
      {focused&&job?<SoloPractice s={target} j={job} choose={j=>{select(j);repeat([])}} day={day} half={half}/>:
       <div class="wk-fallback-cards">{cards}{!list.length&&<p>현재 배치할 수 있는 일정이 없어요.</p>}</div>}
      {focused&&other.length>0&&<details class="wk-more-cards"><summary>다른 카드 {other.length}개</summary>{cards}</details>}
      {job&&def&&!focused&&<div class="wk-selected-context">
       <small>{title(job)} · {durationText(taskMinutes(job))}</small>
       {!future&&fixedAM&&<small>트레이너가 순서를 짚는다</small>}
       {(future||!fixedAM)&&!basicOnly&&def.approaches.length>1&&job.task!=='train_solo'&&<div class="wg-tabs wk-approach">{def.approaches.map(a=><button disabled={!approachOpen(target,a,R)} aria-pressed={job.approach===a.id} onClick={()=>{repeat([]);select({...job,approach:a.id})}}>{a.label}</button>)}</div>}
       <small>{settleView(s,job,R).line.text}</small>
       {valid&&effectLines(s,job,R).all.map(l=><small data-effect={l.tone}>{l.text}</small>)}
      </div>}
     </div>
    </div>
    <footer class="wk-flow-foot"><div><b>{job?'예정 지출 '+money(jobCost(target,job,R)):'일정을 골라 주세요.'}</b><small role="status">{problem||(job?durationText(taskMinutes(job)):'')}</small></div>
     {allow&&<button class="wk-repeat-open" onClick={()=>setRepeatMode(true)}>반복 편성</button>}
     <button onClick={close}>취소</button>
     <button class="wg-cta" disabled={!valid||!!problem} onClick={()=>unchanged?close():old?setConfirm(true):commit()}>시간표에 넣기{joint&&day===0&&half==='am'&&!old?' · 오전과 오후':''}　›</button>
    </footer>
  </div>;
}
