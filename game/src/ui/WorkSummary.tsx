import { displayChange } from '../core/points';
import { crowdPoints } from '../core/crowd';
import {dailyAfter, afterTitle, afterChoices, chooseAfter} from '../core/after-broadcast';
import { useMemo } from 'preact/hooks';
import { DiceFX } from './RevealFX';
import {DormStoryBody} from './DormStoryArt';
import { answerStory, openEvening, selectEvening, tonight } from '../core/studio-events';
import './studio-events.css';
import {DuoResult} from './Duo';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { hasArt } from '../art';
import { RULES as R } from '../core/config';
import { pulseView } from '../core/feed';
import { GRADE_NAME } from '../core/judge';
import type { GameState, ResultCard } from '../core/model';
import { workKinds } from '../core/work-receipt';
import { MemberFace, portraitUrl } from './Face';
import { ResultBody } from './ResultCard';
import { completed, failed, kindOf, workLines } from './work-summary';
import './work-summary.css';
import './report-a.css';
import { faceArt } from './new-art';

type Run = (fn: (s: GameState) => void) => void;
const fmt = (n: number, sign = false) => (sign && n > 0 ? '+' : '') + n.toLocaleString('ko-KR',{maximumFractionDigits:1});
const won = (n: number, sign = false) => fmt(n, sign) + '원';
const clock = (m: number) => [Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':');
const tone = (n: number) => n < 0 ? 'ws-down' : n > 0 ? 'ws-up' : '';
function Face({id}:{id:string}) {
  return <span class="ws-face"><MemberFace id={id} size={40}/></span>;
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
const rolled=new WeakSet<ResultCard>();
export function WorkResult({s,c,run,member,history=false}:{s:GameState;c:ResultCard;run:Run;member:(id:string)=>void;history?:boolean}) {
  const top = useRef<HTMLElement>(null);
  useEffect(()=>{ if (!history) top.current?.closest('.pane-today')?.scrollTo(0,0); },[history]);
  const [cut,setCut]=useState(0);
  const [sheet,setSheet]=useState<'detail'|'saved'>();
  const start=useRef(0);
  const [finished,setFinished]=useState<ResultCard>();
  const first=useMemo(()=>!history && !rolled.has(c),[history,c]);
  useEffect(()=>{ if(!history&&c.roll)rolled.add(c); },[history,c]);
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
  const portrait=faceArt(person?.id ?? '');
  const posts=fan ? pulseView(s,R).filter(p=>!p.scheduled && p.src?.id===c.id) : [];
  const common=(field:'stamina'|'mental',label:string)=>{
    const diffs=after.people.map((m,i)=>m[field]-before.people[i]![field]);
    if(!diffs.length || !diffs.some(Boolean))return null;
    return diffs.every(n=>n===diffs[0]) ? <Row label={'전원 '+label} value={diffs[0]!}/> :
      diffs.map((n,i)=><Row key={i} label={after.people[i]!.name+' '+label} value={n}/>);
  };
  if(!history&&first&&c.roll&&finished!==c&&typeof matchMedia==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    return <DiceFX key={c.id} roll={c.roll} ms={c.strong?900:450} onDone={()=>setFinished(c)}/>;
  const lines = workLines(c);
  return <section ref={top} class={history?"ws":"ws result-wide"}>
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
    <div class="result-copy">
    {lines.map(([who,line])=><p class="ws-story" key={who}><small class="ws-accent">{who}</small>{line}</p>)}
    {(!lines.length||shoot)&&<p class={lines.length?'ws-caption':'ws-story'}>{c.text}</p>}
    <DuoResult s={s} event={c.id}/>
    <div class="ws-paper">
      <div class="ws-row"><strong>{shoot?'촬영 기록':talk?'면담 기록':meeting?'회사 잔액 변동':fan?'방송 후 팬 반응':'체력 회복'}</strong>
        <b class={failed(c)?'ws-down':'ws-accent'}>{c.roll?GRADE_NAME[c.roll.grade]:'완료'}{shoot&&failed(c)&&' · 촬영 지연'}</b></div>
      {shoot&&<><Row label="촬영 수익" value={money} unit="원"/>{c.changes.filter(x=>x.label==='인기').map(x=><Row label="인지도" value={displayChange(x,R)}/>)}{common('stamina','체력')}{common('mental','멘탈')}
        {gallery&&<button class="ws-link" onClick={()=>setSheet('saved')}>저장한 컷 보기　›</button>}</>}
      {talk&&person&&old&&<>
        <Meter label="멘탈" from={old.mental} to={person.mental}/>
        <Meter label="의욕" from={old.motivation} to={person.motivation}/>
        {old.chemi!=null&&person.chemi!=null&&<Meter label="호감도" from={old.chemi} to={person.chemi}/>}
        {c.relationNotes.length===0&&<p class="ws-observe"><small>오늘의 면담 기록</small>{c.text}</p>}
        {c.relationNotes.map(t=><p>{t}</p>)}
        <button class="ws-link" onClick={e=>{e.currentTarget.closest('dialog')?.close();member(person.id);}}>{person.name}의 프로필　›</button>
      </>}
      {meeting&&<><strong class={'ws-big '+tone(money)}>{won(money,true)}</strong>
        <div class="ws-row">미팅 전<b>{won(before.balance)}</b></div><div class="ws-row">미팅 후<b>{won(after.balance)}</b></div></>}
      {fan&&<>{after.fans!=null&&before.fans!=null ? <Row label={'팬 '+fmt(after.fans)+'명'} value={after.fans-before.fans} unit="명"/> :
        <Row label={'팬덤　'+fmt(crowdPoints(before.fandom,'fandom',R))+' → '+fmt(crowdPoints(after.fandom,'fandom',R))} value={crowdPoints(after.fandom,'fandom',R)-crowdPoints(before.fandom,'fandom',R)}/>}
        {posts.length?posts.slice(0,3).map(p=><p key={p.id}><small>{p.author}　·　PULSE</small><br/>{p.text}</p>):null}</>}
      {!shoot&&!meeting&&!fan&&!talk&&after.people.map((m,i)=><Meter key={m.id} label={<><Face id={m.id}/>{m.name}</>} from={before.people[i]!.stamina} to={m.stamina}/>)}
    </div>
    </div>
    <div class="ws-actions"><button onClick={()=>setSheet('detail')}>{c.roll?.review?'판정과 후속 조치':'상세 보기'}</button>
      {!history&&<button class="ws-go" onClick={()=>run(x=>{if(c.work)c.work.viewed=true;})}>{completed(s).some(v=>v!==c&&kindOf(v)&&!v.work?.viewed)?'다음 결과':'다음 일정'}　›</button>}</div>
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

/** 방송 뒤 장면(#350). 밤 요약과 하루 화면이 같이 씀 */
export function AfterMoment({after,run}:{after:NonNullable<ReturnType<typeof dailyAfter>>;run:Run}){
  return <section class="se-card" data-after-detail={after.kind}>
    <strong>{afterTitle(after)}</strong>
    {after.lines.map((line,i)=><p key={i}>{line}</p>)}
    {after.kind==='prerec'&&(after.choice==null?
      afterChoices.map((choice,i)=><button class="ra-line" key={i} onClick={()=>run(x=>chooseAfter(x,i))}>{choice.text}</button>):
      <><p>{afterChoices[after.choice]?.text}</p><p>{afterChoices[after.choice]?.result}</p></>)}
  </section>;
}
export function StudioEvent({s,run}:{s:GameState;run:Run}){
  const current=tonight(s);
  const e=current??selectEvening(s,R);
  if(!e)return null;
  const answer=e.answer===undefined?undefined:e.options?.[e.answer];
  const member=s.members.find(m=>m.id===e.lead);
  const card=<section class="se-card" aria-label="퇴근 전 한 장면">
    <header><small>{e.parent?'지난 이야기의 뒷일':e.source.startsWith('visit/')?'퇴근 후 · 숙소':'퇴근 전'}　/　{member?.name??'업무 수첩'}</small></header>
    {!current?<button class="se-open" onClick={()=>run(x=>{openEvening(x,R)})}>{e.title}<span>읽기　›</span></button>:
      <><strong>{e.title}</strong><DormStoryBody entry={e} log={s.studio?.stories}/>
        {answer?<div class="se-response" aria-live="polite"><small>{answer.label}</small><p>{answer.result}</p></div>:
          e.options?.map((a,i)=><button key={a.label} onClick={()=>run(x=>{answerStory(x,e.id,e.source,i)})}>{a.label}</button>)}
        {e.options&&!answer&&<small>선택 없이 하루를 마치면 이 이야기는 여기서 끝나요.</small>}
      </>}
  </section>;
  return card;
}
