import {DormStoryBody} from './DormStoryArt';
import { PracticeStill } from './StoryStill';
import { answerStory, openEvening, selectEvening, tonight } from '../core/studio-events';
import './studio-events.css';
import {DuoResult} from './Duo';
import {secondPracticeLog,afternoonLog} from '../core/day2-practice';
import {practiceLog} from '../core/day1-practice';
import {personalDay,planScore} from '../core/week-plan';
import { tryStartDay } from './vigor-store';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { hasArt } from '../art';
import { RULES as R } from '../core/config';
import { arrived } from '../core/chat';
import { WordReview } from './pulse/WordReview';
import { dueReviews } from '../core/wordReview';
import { pulseView } from '../core/feed';
import { waitingRoom } from '../core/firstweek';
import { GRADE_NAME } from '../core/judge';
import type { GameState, ResultCard } from '../core/model';
import { band3 } from '../core/relations';
import { nightView } from '../core/today';
import { workKinds } from '../core/work-receipt';
import { bodyStillPath } from './bodyPath';
import { MemberFace, portraitUrl } from './Face';
import { ResultBody } from './ResultCard';
import { cashToday, completed, epilogue, failed, kindOf, workLines } from './work-summary';
import './work-summary.css';

type Run = (fn: (s: GameState) => void) => void;
const fmt = (n: number, sign = false) => (sign && n > 0 ? '+' : '') + n.toLocaleString('ko-KR',{maximumFractionDigits:1});
const won = (n: number, sign = false) => fmt(n, sign) + '원';
const clock = (m: number) => [Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':');
const tone = (n: number) => n < 0 ? 'ws-down' : n > 0 ? 'ws-up' : '';
function Face({id}:{id:string}) {
  const path = bodyStillPath(id);
  return <span class="ws-face">{hasArt(path) ? <img alt="" src={portraitUrl(path)}/> : <MemberFace id={id} size={40}/>}</span>;
}
function Sheet({title, close, children}:{title:string;close:()=>void;children:ComponentChildren}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(()=>{ const el=ref.current!; el.showModal(); return ()=>{if(el.open)el.close();}; },[]);
  return <dialog class="ws-sheet" ref={ref} aria-label={title} onClose={close} onCancel={close}
    onClick={e=>{if(e.target===ref.current)close();}}>
    <div class="ws"><div class="ws-row"><strong>{title}</strong><button aria-label="닫기" onClick={close}>×</button></div>{children}</div>
  </dialog>;
}
function Row({label,value,unit=''}:{label:string;value:number;unit?:string}) {
  return <div class="ws-row"><span>{label}</span><b class={tone(value)}>{fmt(value,true)}{unit}</b></div>;
}
function Meter({label,from,to}:{label:ComponentChildren;from:number;to:number}) {
  const v=Math.round(to), change=to-from;
  return <div class="ws-meter"><span>{label}</span><meter min="0" max="100" value={v} aria-label={String(v)}/><b>{v}</b><b class={tone(change)}>{fmt(change,true)}</b></div>;
}
const cuts = [['C03','안무 영상'],['C02','숏폼 촬영'],['C01','비하인드']] as const;
const image = (code:string)=>portraitUrl('activity-cards/'+code+'.webp');
export function WorkResult({s,c,run,member,history=false}:{s:GameState;c:ResultCard;run:Run;member:(id:string)=>void;history?:boolean}) {
  const top = useRef<HTMLElement>(null);
  useEffect(()=>{ if (!history) top.current?.closest('.pane-today')?.scrollTo(0,0); },[history]);
  const [cut,setCut]=useState(0);
  const [sheet,setSheet]=useState<'detail'|'saved'>();
  const start=useRef(0);
  const kind=kindOf(c);
  if(!kind || !c.work)return null;
  const {before,after}=c.work;
  const money=after.balance-before.balance;
  const shoot=kind==='field_shoot', talk=kind==='care_talk', fan=kind==='pr_fan', meeting=kind==='ext_meeting';
  const gallery=shoot && !failed(c);
  const [code,caption]=cuts[cut]!;
  const key=c.id+'/'+code;
  const saved=s.savedWorkShots?.includes(key);
  const shelf=(s.savedWorkShots??[]).flatMap(id=>{
    const match=cuts.find(([code])=>id.endsWith('/'+code));
    const day=/^d(\d+):/.exec(id)?.[1];
    return match&&day ? [{id,day:Number(day)+1,code:match[0],name:match[1]}] : [];
  });
  const flip=(d:number)=>setCut(n=>(n+d+cuts.length)%cuts.length);
  const hero=shoot ? gallery ? code : 'C07' : fan ? 'C08' : meeting ? 'S06' : talk ? 'H01' : 'H04';
  const person=after.people[0], old=before.people[0];
  const portrait='roster/pixel/member-bust/'+person?.id+'/'+(failed(c)?'tired':'neutral')+'.webp';
  const posts=fan ? pulseView(s,R).filter(p=>!p.scheduled && p.src?.id===c.id) : [];
  const common=(field:'stamina'|'mental',label:string)=>{
    const diffs=after.people.map((m,i)=>m[field]-before.people[i]![field]);
    if(!diffs.length || !diffs.some(Boolean))return null;
    return diffs.every(n=>n===diffs[0]) ? <Row label={'전원 '+label} value={diffs[0]!}/> :
      diffs.map((n,i)=><Row key={i} label={after.people[i]!.name+' '+label} value={n}/>);
  };
  const lines = workLines(c);
  return <section ref={top} class="ws">
    <div class="ws-head"><small>{clock(c.minute)} 종료　·　{c.approach}</small><h2>{workKinds[kind]}</h2></div>
    <div class="ws-scene" style={{backgroundImage:'url('+image(hero)+')'}}
      onTouchStart={e=>start.current=e.touches[0]!.clientX}
      onTouchEnd={e=>{const d=e.changedTouches[0]!.clientX-start.current;if(gallery&&Math.abs(d)>42)flip(d<0?1:-1);}}>
      {talk&&hasArt(portrait)&&<img src={portraitUrl(portrait)} alt=""/>}
      {gallery&&<><small>{cut+1} / {cuts.length}　{caption}</small>
        <button aria-pressed={!!saved} class="ws-save" onClick={()=>run(x=>{
          const ids=new Set(x.savedWorkShots); if(ids.has(key))ids.delete(key);else ids.add(key);
          x.savedWorkShots=[...ids];
        })}>{saved?'저장됨':'컷 저장'}</button>
        <button aria-label="이전 컷" onClick={()=>flip(-1)}>‹</button><button aria-label="다음 컷" onClick={()=>flip(1)}>›</button></>}
    </div>
    {lines.map(([who,line])=><p class="ws-story" key={who}><small class="ws-accent">{who}</small>{line}</p>)}
    {(!lines.length||shoot)&&<p class={lines.length?'ws-caption':'ws-story'}>{c.text}</p>}
    <DuoResult s={s} event={c.id}/>
    <div class="ws-paper">
      <div class="ws-row"><strong>{shoot?'촬영 기록':talk?'면담 기록':meeting?'회사 잔액 변동':fan?'방송 후 팬 반응':'체력 회복'}</strong>
        <b class={failed(c)?'ws-down':'ws-accent'}>{c.roll?GRADE_NAME[c.roll.grade]:'완료'}{shoot&&failed(c)&&' · 촬영 지연'}</b></div>
      {shoot&&<><Row label="촬영 수익" value={money} unit="원"/>{c.changes.filter(x=>x.label==='인기').map(x=><Row label="인지도" value={x.by}/>)}{common('stamina','체력')}{common('mental','멘탈')}
        {gallery&&<button class="ws-link" onClick={()=>setSheet('saved')}>저장한 컷 보기　›</button>}</>}
      {talk&&person&&old&&<>
        <Meter label="멘탈" from={old.mental} to={person.mental}/>
        <Meter label="의욕" from={old.motivation} to={person.motivation}/>
        {old.chemi!=null&&person.chemi!=null&&<Meter label="호감도" from={old.chemi} to={person.chemi}/>}
        {c.relationNotes.length===0&&<p class="ws-observe"><small>오늘의 면담 기록</small>{c.text}</p>}
        {c.relationNotes.map(t=><p>{t}</p>)}
        <button class="ws-link" onClick={e=>{e.currentTarget.closest('dialog')?.close();member(person.id);}}>{person.name}의 수첩　›</button>
      </>}
      {meeting&&<><strong class={'ws-big '+tone(money)}>{won(money,true)}</strong>
        <div class="ws-row">미팅 전<b>{won(before.balance)}</b></div><div class="ws-row">미팅 후<b>{won(after.balance)}</b></div></>}
      {fan&&<>{after.fans!=null&&before.fans!=null ? <Row label={'팬 '+fmt(after.fans)+'명'} value={after.fans-before.fans} unit="명"/> :
        <Row label={'팬덤 '+fmt(after.fandom)} value={after.fandom-before.fandom}/>}
        {posts.length?posts.slice(0,3).map(p=><p key={p.id}><small>{p.author}　·　PULSE</small><br/>{p.text}</p>):<p>아직 올라온 반응이 없어요.</p>}</>}
      {!shoot&&!meeting&&!fan&&!talk&&after.people.map((m,i)=><Meter key={m.id} label={<><Face id={m.id}/>{m.name}</>} from={before.people[i]!.stamina} to={m.stamina}/>)}
    </div>
    <div class="ws-actions"><button onClick={()=>setSheet('detail')}>상세 보기</button>
      {!history&&<button class="ws-go" onClick={()=>run(x=>{if(c.work)c.work.viewed=true;})}>{completed(s).some(v=>v!==c&&kindOf(v)&&!v.work?.viewed)?'다음 결과':s.phase==='night'?'오늘의 정산':'다음 일정'}　›</button>}</div>
    {sheet&&<Sheet title={sheet==='saved'?'저장한 컷':c.title} close={()=>setSheet(undefined)}>
      {sheet==='detail'?<ResultBody c={{...c,changes:c.changes.filter(x=>x.label!=='신임')}} s={s}/>:
        shelf.length ? shelf.map(item=><figure key={item.id}>
          <img loading="lazy" src={image(item.code)} alt={item.name}/>
          <figcaption class="ws-row">DAY {item.day}　{item.name}
            <button onClick={()=>run(x=>{x.savedWorkShots=x.savedWorkShots?.filter(id=>id!==item.id);})}>해제</button>
          </figcaption>
        </figure>):<p>마음에 드는 컷에서 ‘컷 저장’을 눌러 주세요.</p>}
    </Sheet>}
  </section>;
}

function StudioEvent({s,run}:{s:GameState;run:Run}){
  const current=tonight(s);
  const e=current??selectEvening(s,R);
  if(!e)return null;
  const answer=e.answer===undefined?undefined:e.options?.[e.answer];
  const member=s.members.find(m=>m.id===e.lead);
  return <section class="se-card" aria-label="퇴근 전 한 장면">
    <header><small>{e.parent?'지난 이야기의 뒷일':e.source.startsWith('visit/')?'퇴근 후 · 숙소':'퇴근 전'}　/　{member?.name??'업무 수첩'}</small></header>
    {!current?<button class="se-open" onClick={()=>run(x=>{openEvening(x,R)})}>{e.title}<span>읽기　›</span></button>:
      <><strong>{e.title}</strong><DormStoryBody entry={e} log={s.studio?.stories}/>
        {answer?<div class="se-response" aria-live="polite"><small>{answer.label}</small><p>{answer.result}</p></div>:
          e.options?.map((a,i)=><button key={a.label} onClick={()=>run(x=>{answerStory(x,e.id,e.source,i)})}>{a.label}</button>)}
        {e.options&&!answer&&<small>선택 없이 하루를 마치면 이 이야기는 여기서 끝나요.</small>}
      </>}
  </section>;
}

export function NightSummary({s,run,member,room,finish,pending,children,records}:{
  run:Run;
  s:GameState;member:(id:string)=>void;room:(id:string|null)=>void;finish:()=>void;
  pending:number;children:ComponentChildren;records:ComponentChildren;
}) {
  const [sheet,setSheet]=useState<'cash'|'records'|'confirm'|'practice'>();
  const close=()=>setSheet(undefined);
  const cards=completed(s), cash=cashToday(s), waiting=waitingRoom(s);
  const who=s.members.find(m=>m.id===waiting);
  const thread=s.chat?.threads.find(t=>t.room===waiting && t.status==='wait' && arrived(s,t));
  const preview=thread?.lines.filter(l=>l.from!=='manager'&&!l.kind&&arrived(s,l)).at(-1)?.text;
  const notes=cards.filter(c=>c.relationNotes.length||kindOf(c)==='care_talk');
  const last=notes.at(-1);
  const [stamina, setStamina]=useState<string>();
  const selected=s.members.find(m=>m.id===stamina);
  const tired=s.members.find(m=>band3(m.state.stamina,R.bandEdges)==='낮음');
  const night=nightView(s,R);
  const off=personalDay(s);
  const personal=(day:number,half:string)=>s.studio?.personal?.[day%7+'-'+half]??'개인 시간';
  const dayLog='오전 '+personal(s.day,'am')+'　·　오후 '+personal(s.day,'pm');
  const top=useRef<HTMLDivElement>(null);
  useEffect(()=>{top.current?.closest('.pane-today')?.scrollTo(0,0);},[]);
  const [review,openReview] = useState<string>();
  const due = dueReviews(s);
  const score=s.studio?.plan&&planScore(s.studio.plan);
  if (review) return <WordReview s={s} run={run} uid={review} origin="오늘의 정산" back={()=>openReview(undefined)}/>;
  const reviewLinks = due.map(t=><button class="ws-link" key={t.uid} onClick={()=>{close();openReview(t.uid)}}>
    <small class="ws-accent">오늘 마감 · PULSE{t.heldReview?' · 보류 중':''}</small>
    {s.members.find(m=>m.id===t.member)?.name} 게시물 검수　›
  </button>);
  return <div class="ws night"  ref={top}>
    <div class="ws-scene ws-night"  style={{backgroundImage:'url('+portraitUrl(off?'weekend/room.webp':'studio/night.webp')+')'}}>
      <h2>오늘의 정산</h2><div><small>{off?'매니저 휴무':clock(s.minute)+'　연습실'}</small><p>{off?dayLog:epilogue(cards)}</p></div>
    </div>
    {!off&&!due.length&&<StudioEvent s={s} run={run}/>}
    <div class="ws-paper">
      <DuoResult s={s}/>
      <div class="ws-row"><strong>업무 수첩</strong><b class="ws-accent">{off?'개인 일정 완료':'일정 '+cards.length+'건 완료'}</b></div>
      <button class="ws-row ws-cash" onClick={()=>setSheet('cash')}>
        <span><small>오늘 통장 변동</small><b class={'ws-big '+tone(cash.total)}>{won(cash.total,true)}</b></span>
        <span><small>현재 잔액　›</small><b>{won(s.company.balance)}</b></span>
      </button>
      {last&&<button class="ws-link" onClick={()=>setSheet('records')}><b class="ws-accent">새 기록 {notes.length}　</b>{last.relationNotes[0]??last.title}　›</button>}
    </div>
    {s.day===1&&s.firstWeek08?.day2==='afternoon'&&<>
      <button class="ws-link" onClick={()=>setSheet('practice')}>오늘의 연습 · 대화 다시 읽기　›</button>
      {sheet==='practice'&&<Sheet title="오늘의 연습" close={close}>
        <div class="practice-recap">{[...secondPracticeLog(s,R.dayStartMinute),
          ...(s.studio?.jobs??[]).flatMap(j=>afternoonLog(s,j,R.dayStartMinute+R.hand.slotMinutes.am))].map((line,i)=>
          <p key={i}>{line.who&&<b>{clock(line.at)}　{line.who}</b>}{line.text}{!line.who && <PracticeStill day={s.day} text={line.text}/>}</p>)}</div>
      </Sheet>}
    </>}
    {s.day===0&&s.firstWeek08?.practiceAnswer&&<>
      <button class="ws-link" onClick={()=>setSheet('practice')}>첫 합동 연습 · 대화 다시 읽기　›</button>
      {sheet==='practice'&&<Sheet title="첫 합동 연습" close={close}>
        <div class="practice-recap">{practiceLog(R.dayStartMinute,s.manager.name,s.firstWeek08.practiceAnswer).map((line,i)=>
          <p key={i}>{line.who&&<b>{clock(line.at)}　{line.who}</b>}{line.text}{!line.who && <PracticeStill day={s.day} text={line.text}/>}</p>)}</div>
      </Sheet>}
    </>}
    <div class="ws-row"><strong>멤버 체력</strong><small>밤 회복 전</small></div>
    <div class="ws-crew">{s.members.map(m=><button key={m.id} onClick={()=>setStamina(m.id)} class={band3(m.state.stamina,R.bandEdges)==='낮음'?'ws-down':''}>
      <Face id={m.id}/><span>{m.name}　<b>{Math.round(m.state.stamina)}</b></span>
      <meter aria-label={m.name+' 체력'} min="0" max="100" value={m.state.stamina}/></button>)}</div>
    {selected&&<Sheet title={selected.name+' · 체력'} close={()=>setStamina(undefined)}>
      {cards.map(c=>{
        const a=c.work?.before.people.find(m=>m.id===selected.id);
        const b=c.work?.after.people.find(m=>m.id===selected.id);
        if(!a||!b)return null;
        return <Row key={c.id} label={c.title} value={b.stamina-a.stamina}/>;
      })}
      <div class="ws-row">현재 체력<b>{fmt(selected.state.stamina)}</b></div>
      <button class="ws-link" onClick={()=>{setStamina(undefined);member(selected.id);}}>멤버 수첩　›</button>
    </Sheet>}
    {score&&<div class="ws-row">주간 원안 이행<b>{score.done} / {score.total}　{Math.floor(score.ratio*100)}%</b></div>}
    {reviewLinks}
    {waiting?<button class="ws-link" onClick={()=>room(waiting)}><small class="ws-accent">● 답장 대기　·　{who?.name??'LINK'}</small>{preview??'답장을 기다리는 연락 보기'}　›</button>:
      <div class="ws-link"><small>내일 아침</small><p>{personalDay(s,s.day+1)?'개인 일정 · '+personal(s.day+1,'am'):tired?(tired.name.length===3?tired.name.slice(1):tired.name)+'의 체력이 낮아요.':night.goal.text}</p></div>}
    {night.note&&<p>{night.note}</p>}
    {children}
    <div class="ws-actions"><button onClick={()=>setSheet('records')}>{off?'개인 일정':'업무 기록'}</button>
      <button class="ws-go mainbtn go" onClick={()=>{if(!pending && !due.length)finish();else if(tryStartDay(s.day+1,true))setSheet('confirm');}}>하루 마치기　›</button></div>
    {sheet&&sheet!=='practice'&&<Sheet title={sheet==='cash'?'회사 통장':sheet==='records'?(off?'오늘의 개인 일정':'오늘의 업무 기록'):due.length?'오늘 마감인 검수가 남아 있어요':'답하지 않은 연락이 남아 있어요'} close={close}>
      {sheet==='cash'?<>
        <div class="ws-row">시작 잔액<b>{won(cash.start)}</b></div>
        {cash.entries.map((e,i)=><Row key={i} label={e.label} value={e.by} unit="원"/>)}
        <Row label="오늘 통장 변동" value={cash.total} unit="원"/>
        <div class="ws-row">현재 잔액<b>{won(s.company.balance)}</b></div>
        <small>하루를 마친 뒤 나가는 고정비는 아직 포함되지 않았어요.</small>
      </>:sheet==='records'?off?<p>{dayLog}</p>:cards.length?records:<p>오늘은 진행한 업무가 없어요.</p>:<>
        {due.length>0&&<><p>하루를 마치면 검수하지 않은 글 {due.length}건이 원문으로 공개돼요.</p>{reviewLinks}</>}
        {pending>0&&<p>{waiting?'지금 하루를 마치면 답하지 않은 연락은 밤에 멤버가 직접 결정해요.':'아직 처리하지 않은 사건이 있어요. 그대로 하루를 마칠까요?'}</p>}
        <button class="ws-link" onClick={()=>{close();finish();}}>그대로 하루 마치기　›</button>
        <button class="ws-go" onClick={()=>{close();if(waiting)room(waiting);}}>{waiting?'답장하러 가기':'돌아가기'}　›</button>
      </>}
    </Sheet>}
  </div>;
}
