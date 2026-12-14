import {shortIntro} from '../core/tutorial-b';
import {useLayoutEffect,useRef,useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import type {Job,StudioState} from '../core/studio';
import {issue} from '../core/studio';
import {studies} from '../core/week-plan';
import {firstWeekend,introCopy,introReady,materialLabel,placeJoint} from '../core/first-week08';
import {FaceCrop} from './DayParts';
import {WeekGrid} from './WeekGrid';
import {act,R} from '../game';
import {weekday} from '../core/calendar';
import {WeekendResearch} from './pulse/WordReview';
import {gateDay} from './VigorGate';
import {editIntro} from '../core/tutscene';
import {timeOpen,officialLeft} from '../core/feed';

type Props={initialIndex?:number;initialHalf?:'am'|'pm';finishEdit?:()=>void;s:GameState;w:StudioState;joint:Job;put:(w:StudioState)=>void;start:()=>void};
export function FirstGrid(p:Props){
 const {s,w,put,start}=p;
 if(shortIntro(s)||(s.day===1 && w.jobs.length))return <WeekGrid initialHalf={p.initialHalf} initialIndex={p.initialIndex} finishEdit={p.finishEdit} s={s} w={w} put={put} start={start} blocked={issue(s,w,R)??''}/>;
 return <GuidedGrid {...p}/>;
}
function GuidedGrid({s,w,joint,put,start}:Props){
 const modal=useRef<HTMLDialogElement>(null);
 const [choose,setChoose]=useState(false);
 const first=s.day===0, n=w.jobs.length, half=n?'pm':'am';
 useLayoutEffect(()=>{
  if(!first)return;
  const node=modal.current!;
  node.showModal();return ()=>node.close();
 },[first]);
 useLayoutEffect(()=>{
  const node=modal.current;
  node?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
 },[n,choose]);
 const label=n?'오후':'오전';
 const hint=!first?'오늘은 오전 합동 연습부터 넣어 주세요.':!n?'오전 칸에 합동 연습 넣으시면 돼요.':n===1?'애들 셋 다 와 있어요.\n오후도 셋 다 시간 괜찮대요.':'이제 시작하시면…….\n아. 저까지 네 명이요.';
 const content=<div class="fw8-grid">
  <header><b>주간 일정</b><small>1주차　DAY 0{s.day+1}</small></header>
  <strong class="fw8-title">오늘 일정부터 잡아 볼까요?</strong>
  <div class="fw8-row"><span/><small>오전</small><small>오후</small></div>
  {Array.from('월화수목금토일').map((day,i)=><div class={'fw8-row '+(i===s.day?'today':'')} key={day}>
    <b>{day}</b>{['오전','오후'].map((l,j)=>{
      const done=i<s.day || (i===s.day&&j<n);
      const active=i===s.day&&j===n&&!choose;
      return <button key={l} data-day={i} data-half={j?'pm':'am'} disabled={!active}
        onClick={()=>setChoose(true)}>{done?<><strong>합동 연습</strong><span>{joint.members.map(id=><FaceCrop id={id} key={id} size={21} round/>)}</span></>:i===s.day?'＋ '+l+' 고르기':i>=5?'개인 일정':'잠김'}</button>
    })}
  </div>)}
  <div class="fw8-hint" aria-live="polite"><FaceCrop id="T02" size={46}/><span><b>진태건</b>{hint}</span></div>
  {choose?<button class="st-first" onClick={()=>{put(placeJoint(s,w,joint,half));setChoose(false)}}>{label}에 합동 연습 넣기　›</button>
   :<button class="st-go" disabled={!!issue(s,w,R)} onClick={start}>하루 시작　›</button>}
 </div>;
 return first?<dialog ref={modal} class="fw8-dialog" aria-label="진태건의 주간 일정 안내" onCancel={e=>e.preventDefault()}>{content}</dialog>:content;
}


type SceneProps={s:GameState;run:(f:(x:GameState)=>void)=>void};
const days=[['빵집','조조 영화'],['친구와 네 컷','음반점'],['빨래방','산책'],['라디오','동네 상영회']];
export function Weekend08({s,run}:SceneProps){
 const day=s.day,sat=weekday(day,s.calendar!)===5;
 return <section class="today pane pane-today is-scene"><div class="fw8-card fw8-rest">
   <header><b>매니저 휴무</b><em>{sat?'토요일':'일요일'}</em></header>
   <h2>오늘은 개인 일정만 있어요.</h2>
   <p>비워 둔 시간에는 쉬어요. 회사 비용은 들지 않아요.</p>
   {['오전','오후'].map((time,i)=>{
     const index=(sat?0:2)+i;
     const selected=s.firstWeek08!.personal[index]||'휴식';
     return <section key={time}><b>{time}</b><div class="fw8-actions">{[...days[index]!,'휴식',...studies.map(x=>x.label)].map(label=>
       <button key={label} aria-pressed={selected===label} onClick={()=>run(x=>{
         if(x.day===day&&firstWeekend(x))x.firstWeek08!.personal[index]=label;
       })}>{label}</button>)}</div></section>
   })}
   <WeekendResearch s={s} run={run}/>
   <button class="primary" onClick={()=>gateDay(s,run,x=>{if(x.day===day&&firstWeekend(x))act.endDay(x)})}>
    {sat?'일요일로':'월요일 출근'}　›</button>
 </div></section>;
}


export function Pulse08({s,run}:SceneProps){
 const w=s.firstWeek08!;
 const edit=(action:Parameters<typeof editIntro>[1])=>run(x=>editIntro(x,action));
 const post=(time:'morning'|'evening')=>run(x=>act.feed.post(x,'intro08','plain',time));
 const assets=w.reference==='face'?['profile','team'] as const:['team','profile'] as const;
 const saved=w.decision==='keep'&&s.day===4;
 if(w.decision==='posted')return null;
 return <article class="fw8-card">
  <header><b>{s.company.name}</b><em>{s.day===0?'읽기 전용':w.review?'팀 확인':'나만 보기'}</em></header>
  <h2>{s.group.name}　{s.day<2?'연습실 공지':'첫 인사'}</h2>
  <div class="fw8-actions">{s.members.map(m=><span key={m.id}><FaceCrop id={m.id} size={48}/>{m.name}</span>)}</div>
  {s.day===0?<p>연습실 이전 안내 · 오늘부터 새 연습실을 사용합니다.</p>:s.day===1?<>
    <p>연습 영상에서 먼저 볼 부분을 저장해 두세요.</p>
    <div class="fw8-actions">{(['full','face'] as const).map(id=><button key={id} aria-pressed={w.reference===id}
      onClick={()=>run(x=>{if(x.firstWeek08&&x.day===1)x.firstWeek08.reference=id})}>{id==='full'?'동작 전체':'표정 위주'}</button>)}</div>
  </>:saved?<p>비공개 보관 중 · 월요일에 다시 볼 수 있어요.</p>:<>
    <p>{introCopy(s)}</p>
    {!w.video&&<small>네 명이 나온 영상 0건 · 개인 파일은 내부용이에요.</small>}
    <div class="fw8-actions">{assets.filter(a=>a==='profile'||w.video).map(a=>
      <button key={a} aria-pressed={w.draft===a} onClick={()=>edit(a)}>{a==='team'?'단체 연습 영상':'프로필 4장'}{w.draft===a?' ✓':' 저장'}</button>)}</div>
    {w.draft&&<p>{materialLabel(s)} · {w.review==='requested'?'3/4 확인':w.review?'4/4 확인':'비공개 초안 저장됨'}</p>}
    {s.day>=3&&w.draft&&!w.review&&<button class="primary" onClick={()=>edit('ask')}>LINK로 팀에 확인받기</button>}
    {w.review==='requested'&&<>
      <b>남도하　“매니저님 저 이름이 틀렸어요”</b>
      <p>“근데 아까부터 다들 저거부터 읽어요”</p>
      <div class="fw8-actions"><button onClick={()=>edit('group')}>그럼 이번엔 이름만 쓰자.</button><button onClick={()=>edit('name')}>첫 줄을 네가 써 볼래?</button></div>
    </>}
    {introReady(s)&&officialLeft(s,R)>0&&<div class="fw8-actions">
      <button class="primary" onClick={()=>post('morning')}>지금 게시</button>
      {timeOpen(s,R,'evening')&&<button onClick={()=>post('evening')}>저녁 예약</button>}
    </div>}
    {s.day===4&&w.draft&&<button onClick={()=>edit('keep')}>일단 보관</button>}
  </>}
  {s.day<4&&<p>공식 게시와 멤버 글 검수는 금요일부터 열려요.</p>}
 </article>;
}
