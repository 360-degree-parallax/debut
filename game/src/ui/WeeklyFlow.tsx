import {postCounts} from '../core/post';
import {participants} from '../core/studio';
import {WeeklyRecord} from './WeeklyRecord';
import {useLayoutEffect,useRef} from 'preact/hooks';
import type {GameState} from '../core/model';
import {RULES as R} from '../core/config';
import {careerCalendar} from '../core/calendar';
import {focusPrompt,resolveFocus,weekOf} from '../core/week-choice';
import {weekReview} from '../core/week-review';
import {dayJobs,jobName,timetable} from '../core/week-grid';

const days=['월','화','수','목','금','토','일'];
const pad=(n:number)=>String(n).padStart(2,'0');
type Run=(fn:(x:GameState)=>unknown)=>void;

export function CurrentWork({s}:{s:GameState}){
  if(!s.running)return null;
  const job=s.running.order;
  const ids=participants(s,job);
  const names=s.members.filter(m=>ids.includes(m.id)).map(m=>m.name);
  return <div class="wf-live">{days[s.day%7]}요일 {pad(Math.floor(s.minute/60))}:{pad(s.minute%60)}　{jobName(job)} · {names.join(' · ')||'매니저'}</div>;
}
export function FocusChoice({s,run}:{s:GameState;run:Run}){
  const prompt=focusPrompt(s,R);
  const discard=!!prompt&&prompt.options.length<2;
  useLayoutEffect(()=>{if(discard)run(x=>resolveFocus(x,R))},[discard,s.day]);
  if(!prompt||discard)return null;
  return <section class="wf-focus">
    <small>{careerCalendar(s,R).label}　/　{days[s.day%7]}요일</small>
    <h2>{prompt.week===4?'촬영 방식 조정':prompt.week===7?'파트 연습 순서':'평가 영상 점검'}</h2>
    <p>{prompt.week===10?'촬영 기록을 보고 남은 연습 방식을 선택하세요.':'지금 진행 중인 일정에 적용돼요.'}</p>
    {prompt.options.map(o=><button key={o.id} onClick={()=>run(x=>resolveFocus(x,R,o.id))}>
      {o.label}<span>{o.id===prompt.current?'유지':o.delta?(o.delta>0?'+':'')+o.delta+'분':'변경'}　›</span></button>)}
  </section>;
}
export function WeekStrip({s,open}:{s:GameState;open:()=>void}){
  const {count}=weekReview(s);
  return <button type="button" class="wf-strip" onClick={open}>
    <strong>W{pad(weekOf(s.day))}</strong>
    {days.map((d,i)=><span key={d} aria-current={i===s.day%7?'date':undefined}>{d}</span>)}
    <b>{count?'마감 '+count:'주간 일정'} ›</b>
  </button>;
}
export function WeekSheet({s,close,review,finish}:{s:GameState;close:()=>void;review:(id:string)=>void;finish?:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const el=ref.current!;el.showModal();return ()=>el.close();
  },[]);
  const day=s.day%7,week=weekOf(s.day);
  const [start,end]=[s.day-day+1,s.day-day+7];
  const {cards,approvals,incidents,count}=weekReview(s);
  const w=s.studio?.week===week-1?s.studio:null;
  return <dialog class="wf-sheet" ref={ref} aria-label="주간 일정과 마감" onCancel={close}>
    <div class="wf-label"><b>{careerCalendar(s,R).label}</b><span>DAY {pad(start)} – {pad(end)}</span>
      <button aria-label="닫기" onClick={close}>×</button></div>
    <div class="wf-scroll">
      <h2>오늘 마감 <em>{pad(count)}</em></h2>
      <p>POST 전체 회신 대기 {postCounts(s,R).action}건 · 보류 포함</p>
      {!count&&<p>오늘까지 처리할 일이 없어요.</p>}
      {approvals.map(a=><button class="wf-line" key={a.id} onClick={()=>review(a.id)}>
        <small>PULSE</small><b>{a.title}</b><span>{a.held?'보류 중':'검수'} ›</span></button>)}
      {finish&&approvals.length>0&&<p>오늘 마감인 게시물 {approvals.length}건을 하나씩 확인해 주세요. 보류한 글은 이 목록에 남아요.</p>}
      {incidents.map(a=><div class="wf-line" key={a.id}><small>답변</small><b>{a.title}</b></div>)}
      {cards.map(c=><div class="wf-line" key={c.id}><small>{c.urgent?'긴급':'카드'}</small><b>{c.title}</b><span>{c.held?'보류 · ':''}오늘까지</span></div>)}
      {cards.length>0&&<p>{finish?'하루를 마치면 미사용 카드가 만료돼요.':'오늘 쓸 카드는 일정 시작 전에 주간표에 넣어 주세요.'}</p>}
      <WeeklyRecord s={s}/>
      <h2>이번 주 일정</h2>
      <div class="wf-cols"><b></b><small>오전</small><small>오후</small></div>
      {days.map((label,i)=>{
        const jobs=w?.actual?.[i]??(w?dayJobs(w,i):[]);
        const items=i>=5&&s.company.debutDay==null?
          ['am','pm'].map(h=>w?.personal?.[i+'-'+h]??'개인 시간'):
          ['am','pm'].map(h=>timetable(jobs,R).filter(j=>j.half===h).map(j=>jobName(j.job)).join(' · ')||'—');
        return <div class="wf-date" key={label} aria-current={day===i?'date':undefined}>
          <b>{label}</b>{items.map((item,index)=><span key={index}>{item}</span>)}</div>;
      })}
    </div>
    <footer>{finish&&<button class="wf-back" onClick={close}>돌아가기</button>}
      <button class="wf-next" onClick={finish&&approvals.length?()=>review(approvals[0]!.id):finish??close}>{finish?(approvals.length?'게시물 검수하기':day===6?'다음 주로':'하루 마치기'):'닫기'}　→</button></footer>
  </dialog>;
}
