import {episode} from '../core/weekly-prologue';
import {targets,markReference,sameAir} from '../core/ending';
import { buzzRecords, sourceName } from '../core/buzzNotes';
import { BuzzClip } from './PublicMotion';
import {scraps} from './pulse/Stories';
import {missionName,missionHint} from '../core/mission-flow';
import { repairs } from '../core/fandom-repair';
import { appointments } from '../core/fandom-promise';
import { Fragment } from 'preact';
import { PersonalSchedule, currentDays } from './PersonalSchedule';
import { assignmentAt } from '../core/personal-settlement';
import {extras,shortIntro} from '../core/tutorial-b';
import {useState} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import {reviewHistory} from '../core/wordReview';
import {knownSources,dueToday,pastScenes} from '../core/book-pages';
import {noteViews} from '../core/notes';
import {todayGoal} from '../core/today';
import {PRESSURE_TEXT} from '../core/pressure-state';
import {dayJobs,jobName,timetable} from '../core/week-grid';
import {draft,ST,weekNo,weeklyProgress,participants,available} from '../core/studio';
import {tutScene,tutView} from '../core/tutscene';
import {TutScene} from './TutScene';
import {dayTitle,seenWeek} from './chapter';
import {FaceCrop} from './DayParts';
import {BodySprite} from './BodySprite';
import {portraitUrl} from './Face';
import {memberDetail} from './notebook-view';
import {SKILL_GROUPS} from '../core/model';
import { PRACTICE_BG } from './new-art';

export const padDay=(d:number)=>'DAY '+String(d+1).padStart(2,'0');
export function Dash({s,pick,open}:{s:GameState;pick:(id:string)=>void;open?:(id:string)=>void}){
  const [week,show]=useState(false);
  const w=available(s,R)?draft(s,R):s.studio?.week===weekNo(s)?s.studio:null;
  const due=dueToday(s,R);
  const goal=todayGoal(s,R);
  const targets=goal.avg!==null&&goal.target!==null;
  const latest=w&&weeklyProgress(w);
  const done=!!latest?.reached;
  const today=s.day%7;
  const dates=w ? Array.from({length:7},(_,i)=>w.week*7+i) : currentDays(s);
  const hasWeek=!!w || dates.some(d=>assignmentAt(s,d)) || appointments(s).some(p=>dates.includes(p.day)) || repairs(s).some(p=>dates.includes(p.day));
  if(week&&hasWeek)return <div class="bk-week">
    <header><b>이번 주　{padDay(dates[0]!)}–{dates[6]!+1}</b><button onClick={()=>show(false)}>오늘 보기　›</button></header>
    <div class="bk-wrow"><small>DAY</small><small>오전</small><small>오후</small></div>
    {dates.map((day,i)=>{
      const rows=w?timetable(i<today?w.actual?.[i]??[]:dayJobs(w,i),R):[];
      const fixed=s.activity?.sched[day];
      return <Fragment key={day}><div class={'bk-wrow '+(day===s.day?'now':'')}><b>{String(day+1).padStart(2,'0')}{day===s.day&&<small>오늘</small>}</b>
      {(['am','pm'] as const).map(h=><div key={h}>{!w&&fixed?.[h]?.label}{rows.filter(x=>x.half===h).map(({job,index})=><div key={index}>
        <span>{participants(s,job).map(id=><FaceCrop key={id} id={id} size={21} round/>)}</span>{jobName(job)}</div>)}</div>)}</div><PersonalSchedule s={s} days={[day]}/></Fragment>
    })}
    <button class="bk-cta" onClick={()=>show(false)}>오늘 일정으로 돌아가기　›</button>
  </div>;
  return <div class="bk-dash">
    <header><b><em>{padDay(s.day)}</em>　오늘의 업무</b>{hasWeek&&<button onClick={()=>show(true)}>주간 보기　›</button>}</header>
    <PersonalSchedule s={s} days={dates}/>
    <article class="nb-leaf bk-paper" data-leaf="today"><header><b><em>01</em>　오늘 마감</b><small>미처리 {due.length}건</small></header>
      {!due.length&&<p>오늘 마감할 업무가 없어요.</p>}
      {due.map(row=><button class="bk-row" key={row.id} onClick={()=>open?.(row.id)} disabled={!open}>
        {row.face?<FaceCrop id={row.face} size={32} round/>:<em>{row.deadline!%1440===1439?'오늘':String(Math.floor(row.deadline!%1440/60)).padStart(2,'0')+':'+String(row.deadline!%60).padStart(2,'0')}</em>}
        <span>{row.title}<small>{row.senderName}　·　{row.id.startsWith('rv:')?'PULSE':'POST'}</small></span>›</button>)}
    </article>
    <header><b>멤버 컨디션</b><small>체력</small></header>
    <div class="bk-crew" style={{backgroundImage:'url('+portraitUrl(PRACTICE_BG)+')'}}>
      {s.members.map(m=><button key={m.id} onClick={()=>pick(m.id)} class={m.state.stamina<R.notebook.lowBar?'low':''}>
        <BodySprite id={m.id}/><span>{m.name}</span><b>{Math.round(m.state.stamina)}</b>
        <progress max={100} value={m.state.stamina} aria-label={m.name+' 체력'}/></button>)}
    </div>
    <div class="bk-goal"><header><b>이번 주 목표</b><span>{w?.week?missionName(w):goal.name}</span></header>
      {w?.week?<small>{done?'달성 완료':(missionHint(w)||ST.brief[w.goal])}</small>:<small>{goal.done?'달성 완료':goal.left+'일 남음'}</small>}
    </div>
    <div class="bk-goal"><header><b>데뷔 준비도</b><small>{goal.name}</small></header>
      {targets?<><header><small>본업 평균</small><em>{goal.avg} / {goal.target}</em></header>
        <progress max={goal.target!} value={goal.avg!} aria-label="본업 평균"/>
        {goal.popTarget!==null&&<><header><small>{goal.popLater?PRESSURE_TEXT.evalStage.later:PRESSURE_TEXT.evalStage.label}</small><em>{goal.pop} / {goal.popTarget}</em></header><progress max={goal.popTarget} value={goal.pop??0} aria-label="인기"/>
          {(goal.pop??0)<goal.popTarget&&PRESSURE_TEXT.evalStage.how&&<small>{PRESSURE_TEXT.evalStage.how}</small>}</>}</>:<small>{goal.done?'평가 완료':'평가 기준 공개 전'}</small>}
    </div>
    {due[0]&&open&&<button class="bk-cta" onClick={()=>open(due[0]!.id)}>{due[0].title}　›</button>}
  </div>
}
export function MemberList({s,pick}:{s:GameState;pick:(id:string)=>void}){
  const crew=s.members.map(m=>({m,notes:noteViews(s,m.id),d:memberDetail(s,m.id,R,SKILL_GROUPS)}));
  const latest=crew.filter(c=>c.notes.length).sort((a,b)=>b.notes.at(-1)!.day-a.notes.at(-1)!.day)[0];
  return <div class="bk-people">
    <header><b>담당 멤버　<em>{String(crew.length).padStart(2,'0')}</em></b><small>{padDay(s.day)}</small></header>
    {latest&&<article class="bk-paper"><header><b>관찰 노트</b><small>{padDay(latest.notes.at(-1)!.day)}</small></header>
      <button class="bk-row" onClick={()=>pick(latest.m.id)}><FaceCrop id={latest.m.id} size={50} round/><span>{latest.m.name}<small>{latest.notes.at(-1)!.text}</small></span>›</button>
    </article>}
    <ul class="nb-cards">{crew.map(({m,notes,d})=><li key={m.id}>
      <button class="nb-mcard bk-row" onClick={()=>pick(m.id)} aria-label={m.name+' 자세히 보기'}>
        <FaceCrop id={m.id} size={48} round/><span><strong>{m.name}</strong>
        <small>{notes.at(-1)?.text??d?.observation??d?.card.profileLine}</small></span>
        <small class={m.state.stamina<R.notebook.lowBar?'low':''}>체력 {Math.round(m.state.stamina)}</small>
      </button></li>)}</ul>
  </div>
}
export function Sources({s,all=false,onAll,run,openWeek,only}:{only?:"keywords"|"scraps";s:GameState;openWeek?:()=>void;run?:(f:(s:GameState)=>void)=>void;all?:boolean;onAll?:()=>void}){
  const list=only==='scraps'?[]:knownSources(s);
  const history=all&&only!=='scraps'?reviewHistory(s):[];
  const notes=all&&only!=='keywords'?buzzRecords(s,R):[];
  const saved=all&&only!=='keywords'?scraps(s):[];
  const endings=only==='scraps'?[]:s.endingRecords??[];
  if(only==='scraps'&&!notes.length&&!saved.length)return <p>스크랩한 글이 없어요.</p>;
  if(!endings.length && !list.length && !history.length && !saved.length && !s.feed?.buzzNotes?.length)return all?<p class="muted">아직 획득한 키워드가 없어요.</p>:null;
  return <article class="bk-paper"><header><b>{only==='scraps'?'스크랩':'수첩 키워드'}　<em>{only==='scraps'?notes.length+saved.length:list.length}</em></b>{!all&&<button onClick={onAll}>전체 보기　›</button>}</header>
    {!all && !!s.feed?.buzzNotes?.length && <p>BUZZ 스크랩　{s.feed.buzzNotes.length}건</p>}
    {notes.length>0&&<><h3>BUZZ 스크랩</h3>{notes.map(({note,post,clip,expired})=>
      <details key={note.id+'-'+note.line}>
        <summary>{sourceName[note.source]} · {padDay(Math.floor(note.at/1440))}
          <small>{expired?'원문 만료':post?'원문 보기':'열람 불가'}</small>
        </summary>
        {(expired||post)&&<p>“{note.quote}”</p>}
        {run&&note.stage&&(post||expired)&&<div class="ep-list">{targets(s).length?targets(s).map(a=>{
          const marked=!!note.air&&sameAir(note.air,a);
          return <button key={a.day} class="ep-action" aria-pressed={marked} onClick={()=>run(x=>markReference(x,note.id,note.line,a))}>
            {a.label} · {marked?'참고 해제':'다음 무대에 참고'}</button>
        }):<small>연결할 방송이 없어요.</small>}
          {openWeek&&note.air&&targets(s).some(a=>sameAir(a,note.air!))&&
           (available(s,R)&&s.day%7<5?<button class="ep-action" onClick={openWeek}>주간표 열기 ›</button>:<small>평일 편성 시간에 주간표에서 확인하세요.</small>)}</div>}
        {post&&<div class="bz-body"><strong>{post.title}</strong><p>{post.body}</p>{clip&&<BuzzClip clip={clip}/>}</div>}
      </details>)}</>}
    {all&&endings.length>0&&<><h3>무대 준비 기록</h3>{endings.slice().reverse().map(e=>
      <details key={e.cycle+'-'+e.day}>
        <summary>{padDay(e.day)} · {e.aired==='duo'?'두 사람 엔딩':e.aired?'준희 단독 엔딩':e.day<s.day?'방송 기록 없음':'방송 전'}</summary>
        {e.kind!=='keep'&&<p>{padDay(e.prepared)}　{e.kind==='duo'?'두 사람 리허설':'태건 개인 촬영'} {e.ok?'완료':'미완료'}</p>}
        {e.kind==='solo'&&e.ok&&<p>{e.published?'공식 영상 공개':'영상 보관 중'}</p>}
        {e.kind==='duo'&&e.ok&&e.aired==='single'&&<p>리허설은 마쳤지만 방송에는 단독 구도가 쓰였다.</p>}
        {e.aired&&<div class="bz-body ep-outcome"><BuzzClip clip={{kind:'stage',shot:e.shot,ids:e.aired==='duo'?['T20','T02']:['T20']}}/></div>}
      </details>)}</>}
    {saved.length>0&&<><h3>PULSE 스크랩</h3>{saved.map(p=><details key={p.id}><summary>{p.author} · {padDay(Math.floor(p.at/1440))}</summary><p>{p.text}</p></details>)}</>}
    {history.length>0&&<><h3>검수 기록</h3>{history.map((v,j)=><details key={j}>
      <summary>{s.members.find(m=>m.id===v.member)?.name} · {{ok:'원문 게시',fix:'교정 후 게시',block:'게시 반려',expired:'기한 만료'}[v.action]}　{padDay(v.day)}</summary>
      <p>{v.original}</p>{v.edited&&<p>↳ {v.edited} · {v.reason}</p>}
      {v.photo&&<small>{v.photo==='omit'?'첨부 제외':'준희 셀카로 교체'}</small>}
    </details>)}</>}
    {list.slice(0,all?list.length:2).map(c=><details key={c.id}><summary>{c.title}<small>{c.from}　·　{padDay(c.day)}</small></summary><p>{c.memo}</p></details>)}
  </article>
}
export function SharedScenes({s,pair}:{s:GameState;pair:string}){
  const [sel,select]=useState('');
  const ids=pair.split('|');
  const scenes=pastScenes(s,R,ids);
  const sc=sel&&scenes.some(x=>x.id===sel)?tutScene(sel):null;
  if(!scenes.length)return null;
  return <div class="bk-shared"><h3>함께 본 장면</h3>
    {scenes.map(x=><button key={x.id} class="bk-row" onClick={()=>select(x.id)}>
      <span><em>{seenWeek(x.day)}</em>　{x.title}<small>{x.quote}</small></span>대본　›</button>)}
    {sc&&<TutScene modal s={s} v={tutView(s,R,sc)} run={()=>{}} replay={()=>select('')}/>}
  </div>
}
export function ScriptIndex({s,select}:{s:GameState;select:(id:string)=>void}){
  const scenes=pastScenes(s,R);
  const last=scenes[0];
  if(!last)return null;
  const bonus=shortIntro(s)?extras.filter(p=>p.id!=='b.drama'&&s.day>=p.day):[];
  return <article class="bk-paper"><header><b>최근에 읽은 장면</b><small>{seenWeek(last.day)}</small></header>
    <button class="bk-row nb-replay-btn" data-replay={last.id} onClick={()=>select(last.id)}>
      <span>{dayTitle(episode(last.id))??last.title}<small>{last.quote}</small></span>›</button>
    {!!bonus.length&&<><header><b>첫 주 번외</b></header>{bonus.map(p=><button class="bk-row" key={p.id} onClick={()=>select(p.id)}>{p.title}　›</button>)}</>}</article>
}
