import {greetingDay} from '../core/weekly-prologue';
import { Still } from './StoryStill';
import { lineupArt } from './StoryArt';
import {shortIntro} from '../core/tutorial-b';
import {useLayoutEffect,useRef,useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import type {Job,StudioState} from '../core/studio';
import {issue} from '../core/studio';
import {PersonalWeekend} from './PersonalWeekend';
import {introRole,introCopy,introReady,materialLabel,placeJoint} from '../core/first-week08';
import {portraitUrl} from './Face';
import {hasArt} from '../art';
import {FaceCrop} from './DayParts';
import {WeekGrid} from './WeekGrid';
import {act,R} from '../game';
import {editIntro} from '../core/tutscene';
import {timeOpen,officialLeft} from '../core/feed';
import { bustArt } from './new-art';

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
  {Array.from('월화수목금').map((day,i)=><div class={'fw8-row '+(i===s.day?'today':'')} key={day}>
    <b>{day}</b>{['오전','오후'].map((l,j)=>{
      const done=i<s.day || (i===s.day&&j<n);
      const active=i===s.day&&j===n&&!choose;
      return <button key={l} data-day={i} data-half={j?'pm':'am'} disabled={!active}
        onClick={()=>setChoose(true)}>{done?<><strong>합동 연습</strong><span>{joint.members.map(id=><FaceCrop id={id} key={id} size={21} round/>)}</span></>:i===s.day?'＋ '+l+' 고르기':'잠김'}</button>
    })}
  </div>)}
  <div class="fw8-hint" aria-live="polite"><FaceCrop id="T02" size={46}/><span><b>진태건</b>{hint}</span></div>
  {choose?<button class="st-first" onClick={()=>{put(placeJoint(s,w,joint,half));setChoose(false)}}>{label}에 합동 연습 넣기　›</button>
   :<button class="st-go" disabled={!!issue(s,w,R)} onClick={start}>하루 시작　›</button>}
 </div>;
 return first?<dialog ref={modal} class="fw8-dialog" aria-label="진태건의 주간 일정 안내" onCancel={e=>e.preventDefault()}>{content}</dialog>:content;
}


type SceneProps={s:GameState;run:(f:(x:GameState)=>void)=>void};
export function Weekend08({s,run,openRoom}:SceneProps & {openRoom:(room:string)=>void}){
 return <section class="today pane pane-today is-scene"><PersonalWeekend openRoom={openRoom} key={s.day} s={s} run={run}/></section>;
}

export function Pulse08({s,run}:SceneProps){
 const w=s.firstWeek08!;
 const edit=(action:Parameters<typeof editIntro>[1])=>run(x=>editIntro(x,action));
 const post=(time:'morning'|'evening')=>run(x=>act.feed.post(x,'intro08','plain',time));
 const assets=w.reference==='face'?['profile','team'] as const:['team','profile'] as const;
 const role=introRole(w,'T03');
 const saved=w.decision==='keep'&&s.day===greetingDay(s);
 const [changing,setChanging]=useState(false);
 const panel=useRef<HTMLElement>(null);
 // 좁은 화면에서 검수 요청과 답변이 같은 화면에 오도록 피드 안에서만 이동한다.
 useLayoutEffect(()=>{
   const el=panel.current,box=el?.closest<HTMLElement>('.pu-scrollbox');
   if(!el||!box||changing||!w.review)return;
   const align=()=>{
     const end=el.getBoundingClientRect().bottom-box.getBoundingClientRect().bottom;
     if(end>0)box.scrollTop+=end;
   };
   align();
   window.addEventListener('resize',align);
   return ()=>window.removeEventListener('resize',align);
 },[w.review,changing,w.decision]);
 if(w.decision==='posted')return null;
 const reviewing=w.review==='requested';
 const approved=w.review==='name'||w.review==='team';
 const canPost=introReady(s)&&officialLeft(s,R)>0;
 const phase=s.day===0?'읽기 전용':s.day===1?'자료 확인':saved?'보관됨':reviewing?'팀 확인 중':approved?'확인 완료':'나만 보기';
 const showAssets=changing||!w.review;
 return <article ref={panel} class="fw8-card pu-intro">
  <div class="pi-meta">
    <div><small>{s.company.name}　·　{phase}</small>
      <h2>{s.group.name} <span>{s.day<2?'연습실 공지':'첫 인사'}</span></h2>
    </div>
    {s.day===greetingDay(s)&&w.draft&&!saved&&<button class="pi-keep" onClick={()=>edit('keep')}>
      <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M4 3h12v14l-6-4-6 4Z"/></svg>일단 보관</button>}
  </div>
  <div class="pi-cast">{s.members.map(m=>{
    const path=bustArt(m.id);
    const pending=reviewing&&m.id==='T03';
    return <div key={m.id} class={pending?'pi-pending':''}>
      <div class="pi-photo">
        {hasArt(path)?<img alt="" src={portraitUrl(path)}/>:<FaceCrop id={m.id} size={48}/>}
        {w.review&&<i aria-label={pending?'수정 요청':'확인 완료'}>{pending?'!':'✓'}</i>}
      </div>
      <b>{m.name}</b>
    </div>
  })}</div>
  {s.day===0?<p>연습실 이전 안내 · 오늘부터 새 연습실을 사용합니다.</p>:s.day===1?<>
    <p>연습 영상에서 먼저 볼 부분을 저장해 두세요.</p>
    <div class="pi-row">{(['full','face'] as const).map(id=><button key={id} aria-pressed={w.reference===id}
      onClick={()=>run(x=>{if(x.firstWeek08&&x.day===1)x.firstWeek08.reference=id})}>{id==='full'?'동작 전체':'표정 위주'}</button>)}</div>
  </>:saved?<p>비공개 보관 중 · 월요일에 다시 볼 수 있어요.</p>:<>
    <p class="pi-copy">{introCopy(s)}</p>
    {w.review&&<div class="pi-file">
      <span>{materialLabel(s)}</span>
      {w.video&&<button onClick={()=>setChanging(!changing)} aria-expanded={changing}>{changing?'닫기':'변경'}</button>}
      <strong>{reviewing?'3/4':'4/4'} 확인</strong>
    </div>}
    {w.video && (showAssets || w.draft==='team') && <div style={{width:'min(100%, 96dvh, 520px)',margin:'0 auto'}}>
      <Still wide src={lineupArt(s.members.map(m=>m.id),'w1-11')}/>
    </div>}
    {showAssets&&<>
      <small>{changing?'자료를 바꾸면 팀 확인을 다시 받아요.':w.draft?'비공개 초안 저장됨':'첫 인사에 쓸 자료를 골라 주세요.'}</small>
      {!w.video&&<small>네 명이 나온 영상 0건 · 개인 파일은 내부용이에요.</small>}
      <div class="pi-row">{assets.filter(a=>a==='profile'||w.video).map(a=>
        <button key={a} aria-pressed={w.draft===a} onClick={()=>{edit(a);setChanging(false)}}>
          <svg aria-hidden="true" viewBox="0 0 20 20">{a==='team'?<path d="M3 4h14v12H3z M8 7l5 3-5 3z"/>:<path d="M3 3h14v14H3z M3 14l5-5 4 4 2-2 3 3 M13 7h1"/>}</svg>
          {a==='team'?'단체 연습 영상':'프로필 4장'}{w.draft===a?' ✓':' 저장'}</button>)}</div>
    </>}
    {reviewing&&<section class="pi-review" aria-label="남도하 수정 요청">
      <div class="pi-from"><FaceCrop id="T03" size={28} round/><b>남도하</b><small>LINK</small>
        <span>남도하 <mark>〈{role} 역〉</mark></span></div>
      <p>매니저님 저 이름이 틀렸어요</p>
      <p class="pi-mine">{role}?</p>
      <p>네<br/>근데 아까부터 다들 저거부터 읽어요</p>
    </section>}
    {s.day>=3&&w.draft&&(!approved||canPost)&&<div class="pi-row pi-actions">
      {!w.review&&<button class="pi-primary" onClick={()=>edit('ask')}>LINK로 팀에 확인받기</button>}
      {reviewing&&<><button onClick={()=>edit('group')}>그럼 이번엔 이름만 쓰자.</button><button onClick={()=>edit('name')}>첫 줄을 네가 써 볼래?</button></>}
      {canPost&&<><button class="pi-primary" onClick={()=>post('morning')}>지금 게시</button>
        {timeOpen(s,R,'evening')&&<button onClick={()=>post('evening')}>저녁 예약</button>}</>}
    </div>}
  </>}
  {s.day<4&&<p>공식 게시와 멤버 글 검수는 금요일부터 열려요.</p>}
 </article>;
}
