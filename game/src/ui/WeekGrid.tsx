import {schedule,allowed,additions} from '../core/schedule';
import {EndingPlan} from './EndingPlan';
import {targets} from '../core/ending';
import {category,categories as cats,describe,scheduleOptions} from '../core/week-ac';
import {WeekExtra} from './WeekExtra';
import EXTRA from '../../data/week-extra.json';
import {SoloPractice} from './WeekGrowth';
import {money} from './num';
import {missionName,missionHint} from '../core/mission-flow';
import {useBack} from './navigation';
import {jobCost} from '../core/studio';
import {shortIntro} from '../core/tutorial-b';
import {placeJoint} from '../core/first-week08';
import {editCost,planScore} from '../core/week-plan';

import {PlanTools} from './PlanTools';
import {firstWeekend} from '../core/first-week08';
import {useState,useRef,useLayoutEffect,useEffect} from 'preact/hooks';
import {act,R} from '../game';
import {WeekBlocks} from './WeekBlocks';

import {requestLinkRoom} from './shell-nav';
import {INVITE_ROOM} from './InviteTalk';
import {runWeek} from './week-run';
import {dailyWeek} from '../core/day-flow';
import {needsChoice} from '../core/week-auto';

import {hasArt} from '../art';
import {portraitUrl} from './Face';
import {PxFace} from './pixel';
import type {GameState} from '../core/model';
import {jobName as title,dayJobs,timetable,replaceJob,type Half} from '../core/week-grid';
import {studioDay,issue,participants,route,dilemma,firstJoint,ST,weeklyPrograms,type Job,type StudioState} from '../core/studio';
import {taskDef,taskMinutes,approachOpen} from '../core/tasks';
import {backdropOf,durationText,effectLines,settleView} from '../core/offer-card';
import {FaceCrop} from './DayParts';
import {Thumb,LossBox,artOf} from './StudioWeek';

const halves=['am','pm','eve'] as const;
const labels={am:'오전',pm:'오후',eve:'저녁'};
type Pick={day:number;half:Half;index:number};
export function WeekGrid({s,w,put,confirmPlan,initialHalf,start,blocked,initialIndex,initialDay,finishEdit,onPick,run}:{onPick?:(id:string)=>void;run:(f:(x:GameState)=>void)=>void;initialDay?:number;initialIndex?:number;finishEdit?:()=>void;s:GameState;w:StudioState;put:(w:StudioState)=>void;confirmPlan?:()=>void;initialHalf?:Half;start:()=>void;blocked:string}){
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
  const [tools,openTools]=useState(false);
  const [chosen,select]=useState<Job|null>(null);
  const [section,sub]=useState<number|null>(null);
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
  },[!!pick,chosen?.task,confirm,tools]);
  useBack('today',confirm?()=>{setConfirm(false)}:pick?close:tools?()=>openTools(false):undefined,2);
  function close(){sub(null);finishEdit?.();setPick(null);select(null);setConfirm(false)}
  const score=w.plan&&planScore({...w.plan,weekdaysOnly:true});
  const startWeek=()=>{
    if(!w.plan){unlock(undefined);confirmPlan?.();return}
    if(needsChoice(s,R)==='invite'){requestLinkRoom(INVITE_ROOM);return} // DEC-238: 답은 LINK 대화에서
    if(dailyWeek(s))runWeek(run);else start(); // DEC-197: 확정한 주는 오늘 하루를 마치고 밤에서 멈춤
  };
  const weekLabel=w.plan?'오늘 일정 시작':'이번 주 일정 확정';
  function edit(day:number,half:Half,index:number,j?:Job){
    saved.current=ref.current?.closest('.hm-detail-body')?.scrollTop??0;
    filter(guided&&day===today?category(guide):j?category(j):0);
    setPick({day,half,index});
  }
  if(ending)return <EndingPlan s={s} w={w} put={put} back={()=>prep(false)}/>;
  // 다른 화면에 자리가 없는 것만 모은 한 장(☰ 「그 밖의 일정」)
  if(!pick&&tools)return <div class="wg wx" ref={ref}>
    <header><button onClick={()=>openTools(false)}>‹　주간 일정</button><b>{EXTRA.title}</b></header>
    <WeekExtra s={s} w={w} put={put} onPick={onPick}/>
    {targets(s).length>0&&<button class="wx-btn" onClick={()=>prep(true)}>엔딩 준비　›</button>}
    {(w.week>0||!!s.firstWeek08?.free)&&today<5&&<PlanTools s={s} w={w} put={put} locked={locked}/>}
    {score&&<div class="wg-plan"><span>원안 이행　<b>{score.done} / {score.total}</b></span><small>변경 {new Set(w.plan!.edits.filter(e=>Number(e.slot[0])<5).map(e=>e.slot)).size}칸</small></div>}
  </div>;
  // 일주일 화면은 하나(데뷔 뒤 · 공백기 포함). 예전 「예상 성적표」가 있던 판은 지움(DEC-379)
  if(!pick)return <WeekBlocks run={run} s={s} w={w} put={put} blocked={blocked}
    saveFocus={f=>{let e='';run(x=>{e=act.week.focus(x,f)});return e}}
    confirm={startWeek} confirmLabel={weekLabel} sealed={sealed}
    changeLock={w.plan?()=>unlock(sealed?w.week:undefined):undefined}
    more={{label:EXTRA.title,open:()=>openTools(true)}}
    notice={w.mission?.selected?missionName(w)+' · '+missionHint(w):undefined}/>;
  const {day,half,index}=pick;
  const old=days[day]?.[index]?.job;
  const future=day!==today;
  const abs=w.week*7+day;
  // 미래 날짜는 검증용 상태에만 적용하고 오늘의 제안은 옮기지 않는다.
  const target=future?{...s,day:abs,minute:R.dayStartMinute,hand:s.hand?{...s.hand,day:abs,cards:[]}:null}:s;
  const options=[...scheduleOptions(s,day,R),...((w.week>0||s.firstWeek08?.free)?additions.map((x):Job=>({task:x.id,approach:x.approaches[0]!.id,members:[]})):[])].filter(j=>allowed(j.task,half)).filter(j=>!j.card||!s.firstWeek08||s.firstWeek08.free||s.day!==1||j.task!=='train_team4');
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
   <div class="wg-tabs">{cats.map((c,i)=><button disabled={guiding?category(guide)!==i:!options.some(j=>category(j)===i)} aria-pressed={cat===i} onClick={()=>{filter(i);sub(null);select(null)}}>{c}</button>)}</div>
   {cat===0&&<div class="wg-tabs">{groups.map((c,i)=><button disabled={!counts[i]} aria-pressed={group===i} onClick={()=>{sub(i);select(null)}}>{c} {counts[i]!+(i===0&&solo?taskDef('train_solo')!.approaches.filter(a=>!approachOpen(target,a,R)).length:0)}</button>)}</div>}
  </div>;
  const joint=guiding&&job?{...guide,approach:job.approach}:null;
  const candidate=joint?(old?{...w,jobs:w.jobs.map((j,i)=>i===index?{...j,approach:joint.approach}:j)}:placeJoint(s,w,joint,half==='am'?'am':'pm')):replaceJob(w,day,half,index,job,R);
  const jobs=dayJobs(candidate,day);
  const preview={...candidate,day:target.day,jobs};
  const cost=editCost(s,w,candidate,R);
  const problem=cost.error||(joint&&s.day===0&&jobs.length===1?'':jobs.length?issue(target,preview,R):'');
  const art=(j:Job,big=false)=>artOf(j)?<Thumb job={j} big={big}/>:<img class={'stw-art'+(big?' big':'')} alt="" src={portraitUrl(backdropOf(j.task,hasArt))}/>;
  const def=job&&taskDef(job.task);
  const valid=job&&def&&job.members.length===def.arity;
  const basicOnly=job&&!job.card&&weeklyPrograms(target,R).some(p=>p.task===job.task);
  const unchanged=old&&job&&old.task===job.task&&old.approach===job.approach&&old.members.join()===job.members.join()&&old.card===job.card;
  function commit(){
    if(problem||locked(day)||(!job&&!old))return;
    const pair=joint&&day===0&&half==='am'&&!old?placeJoint(s,candidate,joint,'pm'):candidate;
    put(pair!==candidate&&issue(s,pair,R)?candidate:pair);close();
  }
  const pickCard=(j:Job)=>{
    const arity=taskDef(j.task)?.arity??0;
    const initialMembers=j.card?j.members:arity===1&&defaultId?[defaultId]:arity===s.members.length?s.members.map(m=>m.id):j.members;
    select({...j,members:initialMembers});
  };
  const same=(a:Job,b:Job)=>a.task===b.task&&a.approach===b.approach&&a.card===b.card;
  const cards=<div class="wg-cards wk-card-list">{other.map(j=><button class="wk-activity" aria-pressed={!!job&&same(job,j)} onClick={()=>pickCard(j)}>
    <span class="wg-frame">{art(j)}</span>
    <span><b>{title(j)}</b><small>{money(jobCost(target,j,R))} · {durationText(taskMinutes(j))}</small></span></button>)}</div>;
  if(confirm&&old)return <div class="wg wg-edit wk-editor wk-flow" ref={ref}>
   <header class="wk-flow-head"><button onClick={()=>setConfirm(false)}>‹　편성 변경</button><small>{'월화수목금'[day]}요일 {labels[half]}</small></header>
   <div class="wk-change-scroll">{(old.watch||old.alongside)&&<p>교체할 시간대 전체　{describe(s,old)}</p>}<LossBox s={s} w={w} from={old} to={job} day={day} candidate={candidate} mode={job?'change':'remove'}/>
    {job&&<p>변경 후　{title(job)} · {durationText(taskMinutes(job))}</p>}{cost.text&&<p class="wg-cost">{cost.text}</p>}<small>{problem}</small></div>
   <footer class="wk-flow-foot"><div/><button onClick={close}>기존 일정 유지</button><button disabled={!!problem} class="wg-cta" onClick={commit}>{job?'일정 변경':'일정 빼기'}</button></footer>
  </div>;
  const members=job?.members??(defaultId?[defaultId]:[]);
  const setMember=(id:string)=>{
    focusOn(id);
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
      {old&&!guiding&&<div class="wk-existing"><small>{describe(s,old)}</small><button onClick={()=>{select(null);setConfirm(true)}}>일정 빼기</button></div>}
      {focused&&job?<SoloPractice s={target} j={job} choose={select} day={day} half={half}/>:
       <div class="wk-fallback-cards">{cards}{!list.length&&<p>현재 배치할 수 있는 일정이 없어요.</p>}</div>}
      {focused&&other.length>0&&<details class="wk-more-cards"><summary>다른 카드 {other.length}개</summary>{cards}</details>}
      {job&&def&&!focused&&<div class="wk-selected-context">
       <small>{schedule[job.task]?.hint}</small><small>{title(job)} · {durationText(taskMinutes(job))}</small>
       {!future&&fixedAM&&<small>트레이너가 순서를 짚는다</small>}
       {(future||!fixedAM)&&!basicOnly&&def.approaches.length>1&&job.task!=='train_solo'&&<div class="wg-tabs wk-approach">{def.approaches.map(a=><button disabled={!approachOpen(target,a,R)} aria-pressed={job.approach===a.id} onClick={()=>select({...job,approach:a.id})}>{a.label}</button>)}</div>}
       <small>{settleView(s,job,R).line.text}</small>
       {valid&&effectLines(s,job,R).all.map(l=><small data-effect={l.tone}>{l.text}</small>)}
      </div>}
     </div>
    </div>
    <footer class="wk-flow-foot"><div><b>{job?'예정 지출 '+money(jobCost(target,job,R)):'일정을 골라 주세요.'}</b><small role="status">{problem||(job?durationText(taskMinutes(job)):'')}</small></div>
     <button onClick={close}>취소</button>
     <button class="wg-cta" disabled={!valid||!!problem} onClick={()=>unchanged?close():old?setConfirm(true):commit()}>시간표에 넣기{joint&&day===0&&half==='am'&&!old?' · 오전과 오후':''}　›</button>
    </footer>
  </div>;
}
