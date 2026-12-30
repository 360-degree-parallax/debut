import {confirmWeek,saveEdit} from '../core/week-plan';
import {dailyFrom} from '../core/day-flow';
import {timetable} from '../core/week-grid';
import {FirstGrid} from './FirstWeek08';
import {WeekGrid} from './WeekGrid';
import {tutGet} from '../core/tutscene';
import {TutScene} from './TutScene';
import {DormStoryBody} from './DormStoryArt';
import { gain } from '../core/points';
import {reunionText} from '../core/studio-scenes';
import {useState} from 'preact/hooks';
import {act,R} from '../game';
import type {GameState} from '../core/model';
import {capacity,draft,firstJoint,issue,jobCost,launch,minutesByMember,summary,ST,studioDay,type Mode,type StudioState} from '../core/studio';
import {money} from './num';
import './studio.css';

type Run=(cb:(x:GameState)=>unknown)=>void;
const modes:Mode[]=['dance','vocal','rest','phone'];
const action={dance:'안무',vocal:'보컬',rest:'휴식',phone:'연락'};
const name=(s:GameState,id:string)=>s.members.find(m=>m.id===id)?.name??'';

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
export function Studio({s,run,initialHalf,initialIndex,initialDay,review:requestStart,finishEdit,onPick}:{initialDay?:number;initialIndex?:number;review?:()=>void;finishEdit?:()=>void;initialHalf?:"am"|"pm"|"eve";s:GameState;run:Run;onPick?:(id:string)=>void}){
  const w=draft(s,R),jobs=w.jobs,notice=issue(s,w,R);
  const [showPractice, setShowPractice] = useState(false);
  const practice = s.day === 0 && jobs[0]?.task === 'train_team4' ? tutGet(s,R,'d1.rehearsal') : null;
  const startDay = () => run(x => {
    if (launch(x,w,R,true)) {
      if (practice) act.tut.done(x,practice.id);
      act.start(x);
    } else setError('일정이 바뀌었어요. 다시 확인해 주세요.');
    setShowPractice(false);
  });
  const [error,setError]=useState('');
  const joint=firstJoint(s,R);
  const put=(next:StudioState)=>run(x=>{
    const before=w.jobs.filter(j=>j.card&&x.post?.cases[j.card]?.status==='booked');
    if(before.some(j=>!next.jobs.some(n=>n.card===j.card&&n.task===j.task&&n.approach===j.approach&&n.members.join()===j.members.join()&&(!j.alongside?.length||JSON.stringify(n.alongside)===JSON.stringify(j.alongside))))){
      setError('확정한 섭외는 POST에서 확인해 주세요.');return;
    }
    setError(saveEdit(x,w,next,R));
  });
  if (showPractice && practice) return <TutScene s={s} v={practice} run={run} keep onEnd={startDay} />;
  if(joint&&s.firstWeek08&&!(s.day===1&&s.firstWeek08.day2==='plan'))return <div class="studio"><FirstGrid run={run} initialIndex={initialIndex} initialHalf={initialHalf} finishEdit={finishEdit} s={s} w={w} joint={joint.job} put={put} start={()=>practice?setShowPractice(true):(requestStart??startDay)()}/></div>;
  return <div class="studio">
    <WeekGrid run={run} onPick={onPick} initialDay={initialDay} confirmPlan={()=>run(x=>{if(!confirmWeek(x,w,R,{daily:dailyFrom(x)}))setError("주간 일정을 다시 확인해 주세요.")})} s={s} w={w} put={put} initialHalf={initialHalf} initialIndex={initialIndex} finishEdit={finishEdit} start={requestStart??startDay} blocked={!jobs.length?notice:''}/>
    {error&&<div class="st-save-error" role="alert"><span>{error}</span><button onClick={()=>setError('')}>닫기</button></div>}
  </div>
}
