import {describe} from '../core/week-ac';
import {WeekAC} from "./WeekAC";
import {SoloPractice,GrowthSheet} from './WeekGrowth';
import {project} from '../core/plan-tools';
import {WeekStatus,WeekStage} from './WeekStage';
import {repeatPlan,repeatable,vacant,type Cell} from '../core/week-repeat';
import {jobCost} from '../core/studio';
import { PersonalSchedule } from './PersonalSchedule';
import {Fragment} from 'preact';
import {shortIntro} from '../core/tutorial-b';
import {Spotlight} from './TutorialB';
import {placeJoint} from '../core/first-week08';
import {editCost,planScore} from '../core/week-plan';

import {PlanTools} from './PlanTools';
import {firstWeekend} from '../core/first-week08';
import {useState,useRef,useLayoutEffect} from 'preact/hooks';
import {R} from '../game';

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
export function WeekGrid({s,w,put,goalControl,confirmPlan,initialHalf,start,blocked,initialIndex,initialDay,finishEdit}:{goalControl?:import('preact').ComponentChildren;initialDay?:number;initialIndex?:number;finishEdit?:()=>void;s:GameState;w:StudioState;put:(w:StudioState)=>void;confirmPlan?:()=>void;initialHalf?:Half;start:()=>void;blocked:string}){
  const today=studioDay(s);
  const days=Array.from({length:5},(_,i)=>timetable(i<today?w.actual?.[i]??[]:dayJobs(w,i),R));
  const guide=shortIntro(s)&&s.day<2?firstJoint(s,R)?.job:undefined;
  const pm=s.day===1&&s.firstWeek08?.day2==='plan';
  const fixedAM=s.day===1&&!!guide;
  const guided=guide&&(s.day===0||!w.jobs.length);
  const disabled=(half:Half,d:number)=>d!==today?false:pm?half==='am':fixedAM?half==='pm'||w.jobs.length>0:!!guide&&half==='pm'&&!w.jobs.length;
  const locked=(day:number)=>firstWeekend(s,w.week*7+day)||day<today||
    (day===today&&!guide&&!!firstJoint(s,R)&&!(s.firstWeek08&&s.day===1))||(!w.week&&day>today&&R.opening.fixed4.cardDays.includes(day))||
    dilemma({...s,day:w.week*7+day},w,R)||(day===3&&route(w)===0);
  const entry=initialDay??today;
  const [pick,setPick]=useState<Pick|null>(()=>entry>=0&&entry<5&&initialHalf&&!disabled(initialHalf,entry)&&!(s.firstWeek08&&s.day===1&&initialHalf==='am')&&!locked(entry)?{day:entry,half:initialHalf,index:initialIndex??days[entry]!.find(r=>r.half===initialHalf)?.index??-1}:null);
  const [focus,focusOn]=useState('');
  const [practice,setPractice]=useState('vocal');
  const [slot,point]=useState<Cell|null>(null);
  const [extra,repeat]=useState<Cell[]>([]);
  const [chosen,select]=useState<Job|null>(null);
  const [section,sub]=useState<number|null>(null);
  const [report,showReport]=useState(false);
  const [confirm,setConfirm]=useState(false);
  const [cat,filter]=useState(()=>{
    const j=days[entry]?.find(row=>row.half===initialHalf)?.job;
    return j?category(j):0;
  });
  const ref=useRef<HTMLDivElement>(null);
  const saved=useRef(0);
  useLayoutEffect(()=>{
    const body=ref.current?.closest('.hm-detail-body');
    if(body)body.scrollTop=pick||report?0:saved.current;
  },[!!pick,chosen?.task,confirm,report]);
  function close(){sub(null);repeat([]);finishEdit?.();setPick(null);select(null);setConfirm(false)}
  const count=10;
  const filled=(pm?1:0)+days.slice(0,count/2).reduce((n,rows)=>n+new Set(rows.map(r=>r.half)).size,0);
  const [ask,setAsk]=useState(false);
  const score=w.plan&&planScore({...w.plan,weekdaysOnly:true});
  if(!pick&&report)return <div class="wg wg-edit wk-editor" ref={ref}>
    <header><button onClick={()=>showReport(false)}>‹　편성</button><b>예상 성적표 · {w.week+1}주차</b></header>
    <GrowthSheet s={s} w={w}/>
    {ask&&confirmPlan&&!score?<><small>확정 후 오늘·내일 일정을 바꾸면 기력이 들 수 있어요. 빈칸 추가는 무료예요.</small>
     <button class="wg-cta" onClick={()=>{confirmPlan();setAsk(false);showReport(false)}}>이대로 확정</button></>:
     <button class="wg-cta" onClick={()=>showReport(false)}>시간표로 돌아가기</button>}
  </div>;
  const direct=!guide&&!pm&&today<5&&s.members.length>0&&programsFor(s,R).some(p=>p.task==='train_solo');
  const empty=days.flatMap((rows,day)=>locked(day)?[]:halves.filter(h=>!disabled(h,day)&&!rows.some(r=>r.half===h)&&!w.pinned?.includes(day+'-'+h)).map(half=>({day,half})));
  const targetSlot=empty.find(v=>v.day===slot?.day&&v.half===slot.half)??empty[0];
  const chosenMember=s.members.find(m=>m.id===focus)??s.members[0];
  const quickJob:Job={task:'train_solo',approach:practice,members:chosenMember?[chosenMember.id]:[]};
  const quick=direct&&!pick&&targetSlot;
  const draftSlot=quick?replaceJob(w,quick.day,quick.half,-1,quickJob,R):null;
  const projected=quick?project(s,quick.day,R):s;
  const warning=quick&&draftSlot?(editCost(s,w,draftSlot,R).error||issue(projected,{...draftSlot,day:projected.day,jobs:dayJobs(draftSlot,quick.day)},R)):'';
  function edit(day:number,half:Half,index:number,j?:Job){
    saved.current=ref.current?.closest('.hm-detail-body')?.scrollTop??0;
    filter(guided&&day===today?category(guide):j?category(j):0);
    setPick({day,half,index});
  }
  if(!pick&&direct&&w.week>0)return <WeekAC s={s} w={w} put={put} start={start} blocked={blocked} locked={locked} goalControl={goalControl} edit={edit} report={()=>{setAsk(!!confirmPlan&&!score);showReport(true)}}/>;
  if(!pick)return <div class={'wg wk-board'+(quick?' quick-week':'')} ref={ref}>
    {quick?<SoloPractice goalControl={goalControl} s={projected} j={quickJob} day={quick.day} half={quick.half}
      choose={j=>{focusOn(j.members[0]!);setPractice(j.approach)}}
      openAll={()=>{edit(quick.day,quick.half,-1);select(quickJob)}}>
      <WeekStatus s={s} w={w} filled={filled} count={count} slot={quick}/>
    </SoloPractice>:<>
    {goalControl}
    <WeekStage s={s} w={w} filled={filled} count={count} focus={focus} onFocus={focusOn}/>
    {!guide&&!direct&&s.company.debutDay!=null&&<small>개인 연습은 데뷔 준비 기간에 편성할 수 있어요.</small>}
    </>}
    {w.week>0&&today<5&&<PlanTools s={s} w={w} put={put} locked={locked}/>}
    <div class="wk-hints">
    {s.day===2&&s.firstWeek08?.day3==='plan'&&<small>개인 영상 11개 · 단체 영상 0개<br/>그룹 연습이나 단체 촬영에서 넷을 함께 찍을 수 있어요.</small>}
    {pm&&!w.jobs.length&&<small>오전 합동 연습을 마쳤어요. 오후에는 원하는 일정을 하나 골라 보세요.</small>}
    {fixedAM&&w.jobs.length>0&&<small>오후 일정은 오전 연습을 마친 뒤에 정해요.</small>}
    {guided&&w.jobs.length<2&&<small>{!w.jobs.length?'오전 칸을 눌러 네 명의 합동 연습을 잡아 주세요.':'오후에도 네 명이 함께 연습해요. 연습 방식을 골라 보세요.'}</small>}
    {guide&&s.day===0&&!w.jobs.length&&<Spotlight target='.wg .current button[data-half="am"]' label="1주차 · 월요일 오전 고르기"/>}
    </div>
    <div class="wk-grid">
    <div class="wg-row wg-label"><span>요일</span><span>오전</span><span>오후</span></div>
    {days.map((rows,day)=><Fragment key={day}><div data-col={day} class={'wg-row '+(day===today?'current':'')}>
      <b aria-current={day===today?'date':undefined}>{'월화수목금'[day]}<small>{day===today?'오늘':String(w.week*7+day+1).padStart(2,'0')}</small></b>
      {halves.map(half=>{
        if(day===today&&half==='am'&&pm)return <div key={half}><button disabled data-day={day} data-half={half}><strong>합동 연습</strong><small>완료</small></button></div>;
        if(day===today&&half==='pm'&&fixedAM)return <div class="fw8-personal" key={half}>연습 후 편성</div>;
        const items=rows.filter(r=>r.half===half);
        return <div key={half}>{(items.length?items:[null]).map(row=>{
          const j=row?.job,ids=j?participants(s,j):[];
          return <button key={row?.index??-1} disabled={locked(day)||disabled(half,day)||!!(!guide&&s.firstWeek08&&s.day===1&&day===today&&half==='am')} data-half={half} data-day={day}
            data-kind={j?category(j):undefined} data-match={focus&&j?(ids.includes(focus)?'yes':'no'):undefined}
            aria-label={`DAY ${w.week*7+day+1} ${labels[half]} ${j?title(j):'일정 추가'}`}
            data-target={quick&&quick.day===day&&quick.half===half?'yes':undefined}
            onClick={()=>{
              if(!j&&quick&&empty.some(v=>v.day===day&&v.half===half)){
                if(day!==quick.day||half!==quick.half){point({day,half});return}
              }
              edit(day,half,row?.index??-1,j);
            }}>
            {j?<><img class="wk-tile" alt="" src={portraitUrl(artOf(j)??backdropOf(j.task,hasArt),.5)}/>
              <strong>{title(j)}</strong>
              <small>{ids.length===s.members.length?'단체':ids.map(id=>s.members.find(m=>m.id===id)?.name).join('·')||'매니저'}</small>
              {w.pinned?.includes(day+'-'+half)&&<i class="wk-pin">고정</i>}
            </>:locked(day)?(day<today?'—':day===1&&!w.week?(half==='am'?'합동 연습':'연습 후 편성'):'고정'):'＋'}
          </button>
        })}</div>
      })}
    </div></Fragment>)}
    </div>
    {quick&&draftSlot&&<>
      {warning&&<small role="status">{warning}</small>}
      <button class="quick-insert" disabled={!!warning} onClick={()=>{put(draftSlot);point(null)}}>
       <span>{'월화수목금'[quick.day]} {labels[quick.half]} · {chosenMember?.name}</span><b>{title(quickJob)} 넣기　→</b>
      </button>
    </>}
    <PersonalSchedule s={s} days={days.map((_,i)=>w.week*7+i)}/>
    <div class="wk-actions">
    {w.week>0&&confirmPlan&&score&&<div class="wg-plan"><span>원안 이행　<b>{score.done} / {score.total}</b></span><small>변경 {new Set(w.plan!.edits.filter(e=>Number(e.slot[0])<5).map(e=>e.slot)).size}칸</small></div>}
    <button disabled={!filled} onClick={()=>{setAsk(!!confirmPlan&&w.week>0&&!score);showReport(true)}}>{w.week>0&&confirmPlan&&!score?'주간 일정 확정　›':'예상 성적표　›'}</button>
    {!locked(today)&&<>{blocked&&!(pm&&!w.jobs.length)&&<small>{blocked}</small>}<button class="wg-cta st-go" disabled={!!blocked} onClick={start}>{pm?'오후 일정 시작':fixedAM?'오전 연습 시작':'오늘 일정 시작'}　→</button></>}
    </div>
  </div>;
  const {day,half,index}=pick;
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
  const groupOf=(j:Job)=>j.task==='lesson_ext'?2:j.task==='train_solo'||taskDef(j.task)?.arity===1?0:1;
  const groups=['개인','단체','레슨'];
  const available=guiding?[old??guide]:options.filter(j=>category(j)===cat);
  const counts=groups.map((_,i)=>available.filter(j=>groupOf(j)===i).length);
  const group=section??(old&&category(old)===cat&&counts[groupOf(old)]?groupOf(old):counts.findIndex(Boolean));
  const list=cat===0?available.filter(j=>groupOf(j)===group):available;
  const solo=list.find(j=>j.task==='train_solo'&&!j.card);
  const personal=!guiding&&solo&&!chosen&&!confirm&&s.members.length>0;
  const initial=old?.task==='train_solo'&&!old.card&&list.some(j=>j.approach===old.approach)?old:solo;
  const defaultId=s.members.find(m=>m.id===(old?.members[0]||focus))?.id??s.members[0]?.id;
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
  const cards=<div class="wg-cards">{other.map(j=><button onClick={()=>{repeat([]);select(j)}}>
    <span class="wg-frame">{art(j)}<i>{cats[category(j)]}</i></span>
    <b>{title(j)}</b><small>{jobCost(target,j,R).toLocaleString('ko-KR')}원 · {participants(s,j).length?participants(s,j).length+'명':taskDef(j.task)?.arity?taskDef(j.task)?.arity+'명':'매니저'}　{durationText(taskMinutes(j))}</small>
    <small>{settleView(s,j,R).line.text}</small></button>)}</div>;
  return <div class="wg wg-edit wk-editor" ref={ref}>
    <header><button onClick={()=>confirm?setConfirm(false):chosen&&!focused?(()=>{select(null);repeat([])})():close()}>‹　{(chosen&&!focused)||confirm?'뒤로':'주간 일정'}</button>
    <b>{'월화수목금'[day]}요일 {labels[half]}　·　DAY {w.week*7+day+1}</b></header>
    {!confirm&&(!job||focused)&&tabs}
    {old&&!guiding&&!confirm&&(!job||focused)&&<div class="grow-old"><b>{describe(s,old)}</b><button onClick={()=>{select(null);repeat([]);setConfirm(true)}}>일정 빼기</button></div>}
    {confirm&&old?<>{(old.watch||old.alongside)&&<p>교체할 시간대 전체　{describe(s,old)}</p>}<LossBox s={s} w={w} from={old} to={job} day={day} candidate={candidate} mode={job?'change':'remove'}/>
      {job&&<p>변경 후　{title(job)} · {durationText(taskMinutes(job))}</p>}
      {cost.text&&<p class="wg-cost">{cost.text}</p>}<small>{problem}</small><button disabled={!!problem} class="wg-cta" onClick={commit}>{job?'일정 변경':'일정 빼기'}</button>
      <button onClick={close}>기존 일정 유지</button></>:job&&def?<>{focused?<><SoloPractice s={target} j={job} choose={j=>{select(j);repeat([])}} day={day} half={half}
        board={days.map(rows=>halves.map(h=>rows.filter(r=>r.half===h).map(r=>title(r.job).split('(')[0]).join(' · ')||null))}/>
        {other.length>0&&<details><summary>{other.map(j=>title(j)).join(' · ')}</summary>{cards}</details>}</>:<>{art(job,true)}
      <h2>{title(job)}</h2><p>{durationText(taskMinutes(job))}　{settleView(s,job,R).line.text}</p>
      {!future&&fixedAM&&<p>트레이너가 순서를 짚는다</p>}
      {(future||!fixedAM)&&def.approaches.length>1&&job.task!=='train_solo'&&<div class="wg-tabs">{def.approaches.map(a=><button disabled={!approachOpen(target,a,R)} aria-pressed={job.approach===a.id} onClick={()=>select({...job,approach:a.id})}>{a.label}</button>)}</div>}
      {!!def.arity&&<><b>참여 멤버　{job.members.length} / {def.arity}</b>
      <div class="wg-people">{s.members.map(m=>{
        const on=job.members.includes(m.id);
        return <button aria-pressed={on} disabled={!!job.card} onClick={()=>{repeat([]);select({...job,members:on?job.members.filter(id=>id!==m.id):[...job.members,m.id].slice(-def.arity)})}}>
          <FaceCrop id={m.id} size={42}/>{m.name}<small>체력 {Math.floor(m.state.stamina)}</small></button>
      })}</div></>}
      {valid&&effectLines(s,job,R).all.map(l=><small data-effect={l.tone}>{l.text}</small>)}
      </>}
      {allow&&<details class="wk-multi"><summary>같은 일정 반복{extra.length?' · 추가 '+extra.length+'칸':''}</summary>
        <small>추가할 빈칸을 눌러 주세요. 다시 누르면 해제돼요.</small>
        <div>{[...'월화수목금'].map((name,d)=><div key={name}><b>{name}</b>{halves.map(h=>{
          const first=day===d&&h===half;
          const found=extra.find(v=>v.day===d&&v.half===h);
          const slot={day:d,half:h};
          return <button key={h} disabled={first||locked(d)||disabled(h,d)||!vacant(s,w,slot,R)} aria-label={name+'요일 '+labels[h]}
            aria-pressed={first||!!found} onClick={()=>repeat(found?extra.filter(v=>v!==found):[...extra,slot])}>
            {first?'선택':found?'✓':labels[h]}</button>
        })}</div>)}</div>
        {batch&&!batch.error&&<p>{1+extra.length}칸 · 일정 비용 {batch.price.toLocaleString('ko-KR')}원　{batch.change}</p>}
      </details>}
      <p role="status">{problem||batch?.error}</p><button class="wg-cta" disabled={!valid||!!problem||!!batch?.error} onClick={()=>unchanged?close():old?setConfirm(true):commit()}>{focused?title(job)+' · 시간표에 넣기':'시간표에 넣기'}{batch?' · '+(1+extra.length)+'칸':''}{joint&&day===0&&half==='am'&&!old?' · 오전과 오후':''}</button>
    </>:<>
      {cards}
      {!list.length&&<p>현재 배치할 수 있는 일정이 없어요.</p>}
    </>}
  </div>
}
