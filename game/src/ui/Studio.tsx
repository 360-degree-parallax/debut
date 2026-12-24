import { careerCalendar } from '../core/calendar';
import { acceptUrgent, urgentCardsAll } from '../core/urgent-link';
import HOME_TEXT from '../../data/home-a.json';
import { cardTitle } from '../core/hand';
import {DormStoryBody} from './DormStoryArt';
import {missionName,missionHint,missionEvidence,fridayReview} from '../core/mission-flow';
import {Button,Sheet} from './kit';
import {offerCards} from '../core/post';
import {confirmWeek,editCost,saveEdit} from '../core/week-plan';
import {dailyFrom} from '../core/day-flow';
import { WeekendResearch } from './pulse/WordReview';
import {timetable} from '../core/week-grid';
import {FirstGrid} from './FirstWeek08';
import {WeekGrid} from './WeekGrid';
import {tutGet} from '../core/tutscene';
import {TutScene} from './TutScene';
import { gain } from '../core/points';
import {fixedMorning,TUT} from '../core/fixed4';
import {pending,reunionText} from '../core/studio-scenes';
import {fixedPerMonth} from '../core/company';
import {productionCostAt,recentSupport} from '../core/budget';
import {songDef} from '../core/song';
import {useState} from 'preact/hooks';
import {act,R} from '../game';
import type {GameState} from '../core/model';
import {approachLock,approachOpen,forcedApproach,taskDef,taskMinutes} from '../core/tasks';
import {clientLevel, RECOG_TEXT} from '../core/recognition-state';
import {DORM_TEXT} from '../core/dorm';
import {fanCost} from '../core/dorm';
import {mockRecommend,SIGNPOST_TEXT} from '../core/signpost';
import {ForecastTag} from './Signpost';
import {SUPPORT_TEXT,lessonOver,programsFor} from '../core/hand';
import {taskFamiliarity} from '../core/raising';
import {memberChips} from '../core/today';
import {ceoPaid,doorNotices,fanOffers,offerList,weekHint,examLead,specialOption,pendingCheckIn,answerCheckIn,activity,firstJoint,solo,routine,rest,minutesByMember,capacity,chooseRoute,dilemma,draft,elapsed,independent,issue,jobCost,dropToFit,dropText,FIT_ERROR,launch,participants,proposals,route,ST,studioDay,summary,type Job,type Mode,type StudioState} from '../core/studio';
import {money} from './num';
import {FaceCrop} from './DayParts';
import {forecast} from '../core/week-forecast';
import {jobName,dayJobs} from '../core/week-grid';
import EXTRA from '../../data/week-extra.json';
import {OfferCards} from './OfferCards';
import {effectLines,settleView} from '../core/offer-card';
import {CELL,DETAIL,Faces,LossBox,NowRow,Thumb,fillText,whoText} from './StudioWeek';
import './studio.css';

type Run=(cb:(x:GameState)=>unknown)=>void;
const modes:Mode[]=['dance','vocal','rest','phone'];
const action={dance:'안무',vocal:'보컬',rest:'휴식',phone:'연락'};
const name=(s:GameState,id:string)=>s.members.find(m=>m.id===id)?.name??'';
const clock=(m:number)=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const ids=['T01','T02','T03','T20'];

function Growth({s,w}:{s:GameState;w:StudioState}){
  if(!w.baseline||!w.receipts.length)return null;
  const labels={vocal:'보컬',dance:'안무',rap:'랩'};
  return <section class="st-growth"><b>이번 주 실력 변화</b><small>첫 일정부터 지금까지 · 실력 10,000점 만점</small>
    {s.members.map(m=>{
      const start=w.baseline?.[m.id];if(!start)return null;
      const changes=(Object.keys(labels) as (keyof typeof labels)[]).map(k=>({k,v:gain(start[k],m.skills[k], R)})).filter(x=>x.v!==0);
      return <div key={m.id}><b>{m.name}</b><span>{changes.map(x=>labels[x.k]+' '+(x.v>0?'+':'')+x.v).join(' · ')||'변화 없음'}</span></div>
    })}
  </section>
}
export function StudioLog({s}:{s:GameState}){
  const w=s.studio;
  if(!w)return null;
  const moments=w.moments??[];
  const momentText=(i:number)=>w.history?.includes(i)?ST.pairs[i]?.again:ST.pairs[i]?.text;
  const c=w.checkIn;
  const reunions=(w.requests??[]).filter(x=>x.reunion!==undefined&&Math.floor(x.reunion/7)===w.week);
  const tonight=reunions.find(x=>x.reunion===s.day&&s.phase==='night');
  const todayExtra=c?.done&&c.day===s.day&&s.phase==='night';
  const extraText=!c?'':c.failed?'예정한 만큼 풀리지는 않았다.':c?.special?ST.interrupts[w.goal]!.after:ST.interrupts[w.goal]!.done;
  const today=s.phase==='night'?moments.find(x=>x.day===s.day):null;
  return <>{todayExtra&&<section class="st-box st-moment"><b>추가 일정 · {ST.interrupts[w.goal]!.who}</b>{extraText}<div class="st-earned">{c?.earned?.slice(0,4).map(t=><span>{t}</span>)}{c?.earned&&c.earned.length>4&&<details><summary>변화 {c.earned.length-4}개 더 보기</summary>{c.earned.slice(4).map(t=><p>{t}</p>)}</details>}{!c?.earned?.length&&'실력과 컨디션 변화 없음'}</div></section>}{today&&<div class="st-box st-moment"><b>연습실에서</b>{momentText(today.index)}</div>}
  {tonight&&<section class="st-box st-moment"><b>{ST.weekly.practice} · {name(s,tonight.id)}</b>
    <p style={{whiteSpace:'pre-line'}}>{reunionText(tonight)}</p></section>}
  <details class="st-log" open={studioDay(s)===6&&s.phase==='night'}>
    <summary>{summary(w,studioDay(s)===6&&s.phase==='night')}</summary>
    {reunions.filter(x=>x!==tonight).map(x=><p key={x.id} style={{whiteSpace:'pre-line'}}>DAY {x.reunion!+1} · {name(s,x.id)}　{reunionText(x)}</p>)}
    {!!w.stories?.length&&<details class="se-log"><summary>퇴근 전 이야기 · {w.stories.length}편</summary>
      {[...w.stories].reverse().map(e=>{
        const a=e.answer===undefined?undefined:e.options?.[e.answer];
        return <details key={e.id}><summary>DAY {e.day+1}　{e.title}{e.parent?' · 후속':''}</summary>
          <DormStoryBody entry={e} log={w.stories}/>{a&&<><b>{a.label}</b><p>{a.result}</p></>}</details>;
      })}
    </details>}
    <Growth s={s} w={w}/>
    {!todayExtra&&!c?.formation&&w.checkIn?.answer&&<p>DAY {w.checkIn.day+1} · {ST.interrupts[w.goal]!.who}　{w.checkIn.done?extraText:w.checkIn.answer==='no'?'원래 일정대로 진행':s.phase==='running'&&s.day===w.checkIn.day?'추가 일정 대기 중':'추가 일정 미완료'}</p>}
    {moments.filter(x=>x!==today).map(x=><p>DAY {x.day+1} · {momentText(x.index)}</p>)}
    {w.receipts.map(x=><p key={x.id}>DAY {x.day+1}　{x.title} {x.members.map(id=>name(s,id)).join(' · ')} <b>{x.note}</b></p>)}
    {s.members.filter(m=>modes.some(k=>minutesByMember(w,m.id,k)>0)).map(m=><p>{m.name} · 개별 시간 {modes.map(k=>{const n=minutesByMember(w,m.id,k);return n?action[k]+' '+n+'분':''}).filter(Boolean).join(' / ')||'없음'}</p>)}
    {w.archive.map(x=><p>{x}</p>)}
  </details></>
}
/** 오늘 남은 분 · 예약 비용 한 줄(홈 맨 위 「오늘 브리핑」 카드 안, U1). 옛 위치는 장면 위 한 줄이었음. */
export function StudioMeter({s}:{s:GameState}){
  const w=draft(s,R),jobs=w.jobs,cost=jobs.reduce((v,j)=>v+jobCost(s,j,R),0);
  return <p class="tb-meter" data-studio-meter><b>오늘 · {capacity(s,R)-(timetable(jobs,R).at(-1)?.end??0)}분 남음</b><span>{cost>0?'예약 비용 '+money(cost):''}</span></p>
}
export function Studio({s,run,onPick,initialHalf,initialIndex,initialDay,review:requestStart,finishEdit}:{initialDay?:number;initialIndex?:number;review?:()=>void;finishEdit?:()=>void;initialHalf?:"am"|"pm";s:GameState;run:Run;onPick?:(id:string)=>void}){
  const w=draft(s,R),d=studioDay(s),jobs=w.jobs,notice=issue(s,w,R);
  const [showPractice, setShowPractice] = useState(false);
  const practice = s.day === 0 && jobs[0]?.task === 'train_team4' ? tutGet(s,R,'d1.rehearsal') : null;
  const startDay = () => run(x => {
    if (launch(x,w,R,true)) {
      if (practice) act.tut.done(x,practice.id);
      act.start(x);
    } else setError('일정이 바뀌었어요. 다시 확인해 주세요.');
    setShowPractice(false);
  });
  const [selected,setSelected]=useState(0);
  const [edit,setEdit]=useState<Job|null>(null);
  const [error,setError]=useState('');
  const [tab,setTab]=useState(0);
  const [person,setPerson]=useState('');
  const [add,setAdd]=useState(true);
  const [drop,setDrop]=useState(-1);
  const [askDrop,setAskDrop]=useState(false);
  const reserve=fixedPerMonth(s.company.tier,R,s.ops?.cuts);
  const big=(s.activity?.records.length??0)>0;
  const production=productionCostAt(s,big?'big':'basic',R);
  const support=recentSupport(s,R);
  const song=songDef(s.song?.picked);
  const request=pending(w);
  const hint=w.week===0||w.goal===4?undefined:weekHint(s,w,R);
  const exam=examLead(s,R);
  const rehearsal=s.song?.rehearsal;
  const take=proposals(s,R).find(x=>x.job.task==='song_rehearsal')?.job;
  const withTake=take?{...w,jobs:[...jobs,take]}:null;
  const junhee={...solo('T20'),approach:'dance'};
  const extra={...w,jobs:[...jobs,junhee]};
  const joint=firstJoint(s,R);
  const intro=w.week===0&&!s.firstWeek08?.free;
  const first=jobs[selected]??jobs[0]??joint?.job;
  const put=(next:StudioState)=>run(x=>{
    const before=w.jobs.filter(j=>j.card&&x.post?.cases[j.card]?.status==='booked');
    if(before.some(j=>!next.jobs.some(n=>n.card===j.card&&n.task===j.task&&n.approach===j.approach&&n.members.join()===j.members.join()&&(!j.alongside?.length||JSON.stringify(n.alongside)===JSON.stringify(j.alongside))))){
      setError('확정한 섭외는 POST에서 확인해 주세요.');return;
    }
    setError(saveEdit(x,w,next,R));
  });
  const reviewFriday=fridayReview(s,w,R),friday=reviewFriday?.jobs;
  const [adding,askFriday]=useState(false);
  const removal={...w,jobs:jobs.filter((_,i)=>i!==drop)};
  const removeCost=drop>=0?editCost(s,w,removal,R):null;
  const use=(j:Job)=>{setError('');setEdit(j);setAdd(true)};
  const options=offerList(s,R).filter(o=>!offerCards(s).some(c=>c.uid===o.job.card)),programs=programsFor(s,R),fans=fanOffers(s,R),doors=doorNotices(s,R),rec=intro?null:mockRecommend(s,R),promo=R.signpost.tutPromo.task;
  const need=dilemma(s,w,R),cost=jobs.reduce((v,j)=>v+jobCost(s,j,R),0);
  const review=route(w)===0?w.receipts.some(x=>x.note==='준희가 잘린 영상'):route(w)===1?w.receipts.some(x=>x.note==='넷이 끝까지 나온 영상'):w.receipts.some(x=>x.note==='세 명 연습본');
  const target=edit&&taskDef(edit.task);
  const detail=edit&&target&&target.arity===edit.members.length?settleView(s,edit,R):null;
  const fxAll=detail&&edit?effectLines(s,edit,R):null;
  const client=edit?clientLevel(s,R,edit.task):0;
  const candidate=edit?{...w,jobs:add?[...jobs,edit]:[edit]}:w;
  const costChange=editCost(s,w,candidate,R);
  // DEC-171 ③: 길어서 안 들어가도 오늘 연습을 빼면 들어가면 에러 대신 확인(_todo: codex 문구, data/studio.json dropPractice)
  const dropPlan=edit&&add&&!costChange.error&&issue(s,candidate,R)===FIT_ERROR?dropToFit(s,w,edit,R):null;
  const problem=costChange.error||(dropPlan?'':issue(s,candidate,R));
  if (showPractice && practice) return <TutScene s={s} v={practice} run={run} keep onEnd={startDay} />;
  if(s.day===1&&s.firstWeek08?.day2==='plan')return <div class="studio">
    <WeekGrid s={s} w={w} put={put} initialHalf={initialHalf} initialIndex={initialIndex} finishEdit={finishEdit}
      start={requestStart??startDay} blocked={notice}/>{error&&<p role="alert">{error}</p>}</div>;
  if(joint&&s.firstWeek08)return <div class="studio"><FirstGrid initialIndex={initialIndex} initialHalf={initialHalf} finishEdit={finishEdit} s={s} w={w} joint={joint.job} put={put} start={()=>practice?setShowPractice(true):(requestStart??startDay)()}/></div>;
  const hasCalendar=!joint&&!need&&!(d===3&&route(w)===0);
  const outlook=forecast(s,w,R);
  const focused=s.members.find(m=>m.id===person);
  const booked=focused?Array.from({length:5},(_,day)=>timetable(day<s.day%7?w.actual?.[day]??[]:dayJobs(w,day),R)
    .filter(r=>participants(s,r.job).includes(focused.id)).map(r=>'월화수목금'[day]+' '+(r.half==='am'?'오전':'오후')+' '+jobName(r.job))).flat():[];
  // DEC-224: 「편성 도구」 화면에만 있던 것. 새 주간 일정의 「이번 주 더 보기」 안 카드로 둠
  const listen=urgentCardsAll(s); // DEC-235 급한 일은 일정표에 넣지 않고 들어주기
  const board=<>
    {listen.length>0&&<section class="st-box wx-listen">{listen.map(c=><button key={c.uid} type="button" data-listen={c.uid} onClick={()=>run(x=>{acceptUrgent(x,R,c.uid)})}>{HOME_TEXT.urgent.listenChip.replace('{제목}',cardTitle(c))}</button>)}</section>}
    {w.mission?.selected&&<section class="st-box wx-mission"><b>{missionName(w)}</b><small>{missionHint(w)}</small><small>{missionEvidence(w)}</small></section>}
    {(w.week>0||!!s.firstWeek08?.free)&&<section class="st-box wx-outlook"><b>{outlook.objective}　·　예정 지출 {money(outlook.cost)}</b>
      <small>일정 비용 차감 후 {money(outlook.balance)} · 변동 수입 제외</small>{outlook.warnings.map(v=><small class="wx-warn">{v.text}</small>)}</section>}
    <section class="st-box wx-members">
      <div class="wx-cast">{s.members.map(m=>{const stamina=Math.min(100,Math.max(0,Math.floor(m.state.stamina)));
        return <button key={m.id} type="button" aria-pressed={person===m.id} aria-label={m.name+' 체력 '+stamina+' · 배정 확인'} onClick={()=>setPerson(person===m.id?'':m.id)}>
          <FaceCrop id={m.id} round size={32}/><span>{m.name} <b>{stamina}</b></span><i><i class={stamina<R.notebook.lowBar?'low':''} style={{width:stamina+'%'}}/></i></button>})}</div>
      {focused&&<div class="wx-person" aria-live="polite"><b>{focused.name} · 개별 시간</b><small>{booked.join(' / ')||'배정된 일정이 없어요.'}</small>
        {!intro&&<small>{ST.habits.find(x=>x.id===person)?.text}</small>}
        <div class="st-row"><button aria-pressed={!w.duties[person]} onClick={()=>{delete w.duties[person];put(w)}}>멤버에게 맡기기</button>{modes.slice(0,3).map(m=><button aria-pressed={w.duties[person]===m} onClick={()=>put({...w,duties:{...w.duties,[person]:m}})}>{action[m]}</button>)}{onPick&&<button onClick={()=>onPick(person)}>상태 보기</button>}</div>
        <small>다른 멤버 일정 중 하루 최대 두 시간까지 실력이나 체력이 올라요. 휴가와 단체 일정이 우선이에요.</small></div>}
    </section>
    {reviewFriday?.reason&&<small>오후 추가 불가 · {reviewFriday.reason}</small>}
    {friday&&<div class="st-box"><b>오늘 오후 · {w.goal===0?'합동 영상 재촬영':taskDef(friday.at(-1)!.task)?.name}</b>
      {adding?<><small>오후 빈칸 → {taskDef(friday.at(-1)!.task)?.name} · {taskMinutes(friday.at(-1)!)}분 · 비용 {money(jobCost(s,friday.at(-1)!,R))}</small>
      <button onClick={()=>{put({...w,jobs:friday});askFriday(false)}}>오후에 추가</button><button onClick={()=>askFriday(false)}>취소</button></>:
      <button onClick={()=>askFriday(true)}>남은 목표 일정 보기　›</button>}</div>}
    <section class="st-sec st-today" aria-label="오늘">
    {intro&&<small>{ST.intro[d]}</small>}
    {exam&&<div class="st-box"><b>{s.checkpoint.name} D−{s.checkpoint.day-s.day} · {name(s,exam.id)}</b>{exam.before}</div>}
    {w.calendar[d]?.task==='train_solo'&&!programs.some(p=>p.task==='train_solo'&&p.ok)&&<small>예약한 개인 연습은 지금 잡을 수 없어 다른 일정을 추천했어요.</small>}
    {intro&&d===2&&s.opening?.t4?.flags?.['junhee.how']==='avail'&&!jobs.some(j=>j.task==='train_solo'&&j.members.includes('T20'))&&<div class="st-box"><b>준희 · 연습실</b>일찍 들어간 준희가 아직 혼자 연습 중이다.
      <button disabled={!!issue(s,extra,R)} onClick={()=>put(extra)}>준희 개인 안무 연습 추가 · {taskMinutes(junhee)}분</button><small>{issue(s,extra,R)}</small></div>}
    {request&&!need&&<div class="st-box"><b>LINK · {name(s,request.id)}</b><span>{request.ask}</span>
      <div class="st-row">{[{...solo(request.id),approach:request.mode},{task:'care_talk',members:[request.id],approach:'listen'}].map(j=>{
        const next={...w,jobs:[...jobs,j]};
        const planned=jobs.some(o=>o.task===j.task&&o.approach===j.approach&&o.members.includes(request.id));
        const reason=issue(s,next,R);
        return <button disabled={planned||!!reason} title={reason} onClick={()=>put(next)}>{j.task==='care_talk'?'면담':request.mode==='dance'?'안무 연습':'보컬 연습'} · {planned?'예약됨':taskMinutes(j)+'분'}</button>
      })}</div><small>오늘 일정에 추가할 수 있어요. 시간이 모자라면 아래 일정을 먼저 빼 주세요.</small></div>}
    {joint&&<div class="st-box">
      <b>트레이너 · {joint.title}</b>
      {fixedMorning(s,R)?.lines.filter(l=>l.who!=='narr').map(l=><span>{l.text}</span>)}
      {d===0||forcedApproach(s,joint.job.task)?<button class="st-first" aria-pressed={!!jobs.length} onClick={()=>put({...w,jobs:[joint.job]})}>{d===0?(jobs.length?'오전 합동 연습 예약됨':'오전에 첫 합동 연습 넣기'):jobs.length?TUT.day2.buttonDone:TUT.day2.button}</button>:
        <div class="st-row">{taskDef(joint.job.task)!.approaches.map(a=><button class="st-first" aria-pressed={jobs[0]?.approach===a.id} onClick={()=>put({...w,jobs:[{...joint.job,approach:a.id}]})}>{a.label}</button>)}</div>}
    </div>}
    {need&&w.mission&&<div class="st-box"><b>{ST.routes[route(w)]}</b><button onClick={()=>run(x=>{const next=draft(x,R);next.routes[2]=-1;x.studio=next})}>선택 변경</button></div>}
    {need&&!w.mission&&<div class="st-box"><b>승재 · 녹화 시간 변경</b><p>{ST.call}</p><p>{ST.conflict}</p>{ST.routes.map((t,i)=><button aria-pressed={i===route(w)} onClick={()=>{run(x=>{const next=draft(x,R);chooseRoute(x,next,i,R);x.studio=next});setEdit(null)}}>{t}<small>{ST.costs[i]}</small></button>)}</div>}
    {d===3&&route(w)===0&&<p>어제 못 찍은 영상부터. 오늘 단체 연습을 빼면 내일 같이 볼 게 없다.</p>}
    {review&&(d===4||d===5)&&<div class="st-box"><b>연습실 · 촬영본</b><p>{(d===4?ST.review:ST.reviewNext)[route(w)]}</p>{d===5&&<div class="st-row"><button onClick={()=>put({...w,jobs:[{task:'practice_group',approach:'routine',members:[]}]})}>{ST.redo[route(w)]}</button><button onClick={()=>put({...w,jobs:[{task:'rest_dorm',approach:'dorm',members:[]}]})}>쉬게 한다</button></div>}</div>}
    {jobs.map((j,i)=><div class="st-job"><button onClick={()=>setSelected(i)} aria-pressed={first===j}><b>{clock(s.minute+timetable(jobs,R)[i]!.start)}　{taskDef(j.task)?.name}</b><small>{participants(s,j).map(id=>name(s,id)).join(' · ')||'매니저'}　{taskMinutes(j)}분</small></button>
      {!joint&&!(need&&i===0)&&<button aria-label="일정 빼기" aria-expanded={drop===i} onClick={()=>setDrop(drop===i?-1:i)}>×</button>}</div>)}
    {removeCost&&<small>{removeCost.error||removeCost.text}</small>}
    {drop>=0&&jobs[drop]&&<LossBox day={d} candidate={removal} s={s} w={w} from={jobs[drop]!} to={null} mode="remove" onKeep={()=>setDrop(-1)} onGo={()=>{put({...w,jobs:jobs.filter((_,n)=>n!==drop)});setDrop(-1)}}/>}
    {independent(w,R)&&<small>스스로 맞춰 보는 날엔 남은 멤버가 안무를 연습해요. 직접 정한 일정이 우선이에요.</small>}
    {jobs.some(j=>(taskFamiliarity(s,j.task,j.members,R,j.approach)?.mult??1)<1)&&<small>반복 패널티 · 같은 연습이 이어져서 평소보다 덜 늘어요.</small>}
    {notice&&!joint&&<small role="alert">{notice}</small>}
    {(joint||need||(d===3&&route(w)===0))&&<button class="st-go" disabled={!!notice||!!edit} onClick={() => practice ? setShowPractice(true) : (requestStart??startDay)()}>오늘 일정 시작　→</button>}
    {error&&<p role="alert">{error}</p>}
    </section>
    <section class="st-sec st-week" aria-label="이번 주">
    <div class="st-row"><b>{intro?'첫 주 · '+(s.group.name||'팀 일정'):careerCalendar(s,R).label+' · '+missionName(w)}</b><ForecastTag s={s}/></div>
    {ceoPaid(s,R)&&<small class="st-memo">{ST.ceoMemo}</small>}
    {!intro&&!w.mission&&!w.plan&&!w.receipts.length&&<div class="st-row">{ST.goals.map((t,i)=><Button key={t} variant="inherit" aria-pressed={i===w.goal} data-rec={rec?.goal===i?'yes':undefined} onClick={()=>{put(draft({...s,studio:{...w,goal:i,day:-1}},R));setEdit(null)}}>{t}{rec?.goal===i&&<small>{SIGNPOST_TEXT.mock.recommend.tag}</small>}</Button>)}</div>}
    {!w.mission&&rec&&<small class="st-rec" role="note">{SIGNPOST_TEXT.mock.recommend[rec.kind]}</small>}
    {!intro&&!(w.goal===3&&w.groupOnly)&&<small>{(missionHint(w)||ST.brief[w.goal])}</small>}
    {hint&&<small>{hint}</small>}
    {s.song&&<section class="st-box"><b>{song?.title??'데뷔곡'} · {ST.production[s.song.stage]}</b>
      {s.song.firstVerse&&<small>첫 소절 · {name(s,s.song.firstVerse)}　{s.song.ending&&'엔딩 · '+name(s,s.song.ending)}</small>}
      {rehearsal&&<span>{rehearsal.done?'수정안 리허설 완료':rehearsal.reverted?'원안으로 복귀':'수정안 리허설 · DAY '+(rehearsal.by+1)+'까지'}</span>}
      {withTake&&!jobs.some(j=>j.task==='song_rehearsal')&&<><button disabled={!!issue(s,withTake,R)} onClick={()=>put(withTake)}>오늘 리허설 추가</button><small>{issue(s,withTake,R)}</small></>}
    </section>}
    </section>
    <WeekendResearch s={s} run={run}/>
    {!joint&&<section class="st-sec st-in" aria-label="들어온 일">
    {doors.map(x=><div class="st-box st-door" role="status">{x}</div>)}
    <div class="st-row">{['들어온 일 '+options.length,'직접 일정 잡기','주간 기록'].map((t,i)=><button aria-pressed={tab===i} onClick={()=>{setTab(i);setEdit(null)}}>{t}</button>)}</div>
    {edit&&target?<div class="st-box"><b>{target.name} · {taskMinutes(edit)}분</b>
      {!edit.card&&target.arity>0&&<div class="st-row">{s.members.map(m=><button aria-pressed={edit.members.includes(m.id)} onClick={()=>setEdit({...edit,members:edit.members.includes(m.id)?edit.members.filter(id=>id!==m.id):[...edit.members,m.id].slice(-target.arity)})}>{m.name}</button>)}</div>}
      <div class="st-row">{target.approaches.map(a=><button disabled={!approachOpen(s,a,R)} aria-pressed={edit.approach===a.id} onClick={()=>setEdit({...edit,approach:a.id})}>{a.label}{!approachOpen(s,a,R)&&<small>{approachLock(s,a,R)}</small>}</button>)}</div>
      <div class="st-row"><button aria-pressed={add} onClick={()=>setAdd(true)}>뒤에 추가</button>{!need&&<button aria-pressed={!add} onClick={()=>setAdd(false)}>기존 일정 전부 교체</button>}</div>
      {costChange.text&&<small>{costChange.text}</small>}
      {!add&&jobs.map(j=><LossBox day={d} candidate={candidate} key={j.card??j.task+j.members.join()} s={s} w={w} from={j} to={edit} mode="replace"/>)}
      {client>0&&<b>{RECOG_TEXT.client[client-1]}</b>}
      {detail&&<ul class="oc-list" aria-label={detail.line.label}>{detail.detail.map(l=><li key={l.text} data-tone={l.tone}>{l.text}</li>)}</ul>}
      {fxAll&&<ul class="oc-list">{fxAll.all.map(l=><li key={l.text}>{l.text}</li>)}{fxAll.xp&&<li>{fxAll.xp}</li>}</ul>}
      <small>{problem||(dropPlan?dropText(edit,dropPlan.dropped).hint:`남는 시간 ${capacity(s,R)-(timetable(candidate.jobs,R).at(-1)?.end??0)}분`)}</small>
      <div class="st-row"><button onClick={()=>setEdit(null)}>취소</button><button disabled={!!problem} onClick={()=>{if(dropPlan){setAskDrop(true);return}put(candidate);setSelected(candidate.jobs.length-1);setEdit(null)}}>일정에 넣기</button></div>
      {askDrop&&dropPlan&&(()=>{const T=dropText(edit,dropPlan.dropped);return <Sheet label={T.title} onDismiss={()=>setAskDrop(false)}>
        <h2>{T.title}</h2><p>{T.body}</p>
        <div class="st-row"><Button variant="quiet" onClick={()=>setAskDrop(false)}>{T.cancel}</Button><Button variant="primary" onClick={()=>{put({...w,jobs:dropPlan.jobs});setSelected(dropPlan.jobs.length-1);setAskDrop(false);setEdit(null)}}>{T.ok}</Button></div>
      </Sheet>})()}</div>
    :tab===0?<OfferCards s={s} w={w} offers={options} onOpen={use}/>
    :tab===1?<div class="st-box">{programs.map(p=>{const full=p.task==='lesson_ext'&&lessonOver(s,R,[...jobs,{task:p.task}]);return <button disabled={!p.ok||full} onClick={()=>use({task:p.task,approach:p.approach,members:[]})}>{p.name} · {taskMinutes(p)}분 {p.cost?money(p.cost):''}{p.why==='money'?' · 잔액 부족':''}{p.why==='limit'||full?' · '+SUPPORT_TEXT.ui.lessonLimit:''}</button>})}
      {fans.map(f=><button disabled={!!f.block} onClick={()=>use(f.job)}>{DORM_TEXT.fan.events[f.id].name} · {taskMinutes(f.job)}분 {money(fanCost(s,f.id,R))}{f.block?' · '+f.block:''}</button>)}</div>
    :s.studio?.week===w.week?<StudioLog s={s}/>:<small>일정을 마치면 여기 남아요.</small>}
    <details class="st-log"><summary>제작비와 한 달 고정비 · {money(production+reserve)}</summary>
      <p>{big?'다음 컴백 크게':'데뷔 기본'} {money(production)} + 고정비 {money(reserve)}</p>
      <progress style={{width:'100%'}} max={Math.max(1,production+reserve)} value={Math.max(0,s.company.balance-cost)}/>
      <p>오늘 예약 비용을 빼면 {money(s.company.balance-cost)} · 미팅 수입은 제외</p>
      <p>최근 {R.budget.support.reportDays}일 · 보고서 {support.report?'작성함':'없음'} · 대표 면담 {support.ceo?'진행함':'없음'}</p>
    </details>
    </section>}
  </>;
  return <div class="studio">
    {hasCalendar?<WeekGrid run={run} more={board} moreTitle={EXTRA.title} onMember={setPerson} onLeaveMore={()=>{setEdit(null);setDrop(-1);setAskDrop(false);askFriday(false)}} initialDay={initialDay} goalControl={w.mission?.selected&&!w.plan&&!w.receipts.length&&!d&&<button class="wm-change" onClick={()=>run(x=>{x.studio!.mission!.editing=true})}><span>{missionName(w)}　·　</span>목표 변경　›</button>} confirmPlan={()=>run(x=>{if(!confirmWeek(x,w,R,{daily:dailyFrom(x)}))setError("주간 일정을 다시 확인해 주세요.")})} s={s} w={w} put={put} initialHalf={initialHalf} initialIndex={initialIndex} finishEdit={finishEdit} start={requestStart??startDay} blocked={(!jobs.length?notice:"")|| (edit?'편집을 마쳐 주세요.':'')}/>
      :<div class="wx">{board}</div>}
    {hasCalendar&&error&&<div class="st-save-error" role="alert"><span>{error}</span><button onClick={()=>setError('')}>닫기</button></div>}
  </div>
}
