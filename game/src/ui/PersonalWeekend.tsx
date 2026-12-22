import {sundayEvening,ticketThread} from '../core/day7';
import {lunchThread,saturdayMorning} from '../core/day6';
import {useRef,useState,useLayoutEffect} from 'preact/hooks';
import {act,R} from '../game';
import type {GameState} from '../core/model';
import {firstWeekend} from '../core/first-week08';
import {finishPersonalDay} from '../core/week-plan';
import {people,weekendInvite,answerWeekend,inviteConflict,activities,meeting,weekendInfo,selectActivity,doActivity,reward,pendingWeekendScene,answerWeekendStory,finishWeekendStory,weekendTitle,IDLE_ID,type Activity} from '../core/weekend';
import {VnStage} from './VnStage';
import {Sheet} from './kit';
import {vnClock} from './vn-logic';
import {WeekendShelf} from './WeekendShelf';
import {closeScene} from '../core/pending';
import {availableSources} from '../core/wordReview';
import {jobName,timetable} from '../core/week-grid';

import {WeekendRoomEvidence} from './WeekendRoomEvidence';
import {portraitUrl} from './Face';
import {gateDay} from './VigorGate';
import './weekend.css';
import { faceArt } from './new-art';

const tabs=['외출','자기계발','약속','조사'];
const positions=['left top','right top','left bottom','right bottom'];
const art=(key:string)=>'url('+portraitUrl('weekend/'+key+'.webp')+')';
function Shot({a}:{a:Activity}){
  if(a.image===undefined)return null;
  return <span class={a.tab===2?'we-face':'we-shot'} style={{backgroundImage:art(a.tab===2?'meeting-'+a.image:'places'),backgroundPosition:a.tab===2?'center 30%':positions[a.image],backgroundSize:a.tab===2?'cover':undefined}}/>;
}
const studyArt:Record<string,string>={route:'A10',health:'A02',coach:'A06',negotiate:'A05'};
const placeTitles=['마지막 한 장','책갈피 속 메모','엔딩 크레딧','단골의 비밀'];
function CardArt({a,s}:{a:Activity;s:GameState}){
  if(a.tab===0)return <Shot a={a}/>;
  if(a.tab===1)return <img alt="" src={portraitUrl('activity-cards/'+studyArt[a.id]+'.webp')}/>;
  const member=availableSources(s).find(c=>c.id===a.source)?.member;
  const kind=member?'멤버':a.source==='video'?'영상':a.source==='song'?'음원':'공지';
  return <span class="wke-file" data-kind={kind}>
    {member?<img alt="" src={portraitUrl(faceArt(member))}/>:<i/>}
    <em>{kind}</em>
  </span>;
}
export function PersonalWeekend({s,run,openRoom}:{openRoom?:(room:string)=>void;s:GameState;run:(f:(x:GameState)=>void)=>void}){
  const morning=saturdayMorning(s);
  const ticket=sundayEvening(s)?ticketThread(s):undefined;
  const lunch=morning?lunchThread(s):undefined;
  // 주간 일정 A+B: 본편 주말은 하루 한 가지(첫 주 주말은 승인 원고대로 오전 · 오후)
  const one=!firstWeekend(s);
  const day=s.day, w=weekendInfo(s),half=w.am?'pm':'am',label=one?'오늘':w.am?'오후':'오전';
  const fixed=w.pm?undefined:meeting(s,day,half),later=!w.am?meeting(s,day,'pm'):undefined;
  const list=activities(s);
  const old=firstWeekend(s)?s.firstWeek08?.personal[(day%7-5)*2+Number(half==='pm')]:s.studio?.week===Math.floor(day/7)?s.studio.personal?.[day%7+'-'+half]:undefined;
  const chosen=fixed??list.find(a=>a.id===w.selected)??list.find(a=>!!old&&(a.hint===old||a.name===old));
  const [page,set]=useState<'week'|'research'|null>(null);
  const [tab,change]=useState(chosen?.tab??0),[picked,view]=useState(chosen?.id),[error,warn]=useState('');
  const options=list.filter(a=>a.tab===tab);
  const focus=options.find(a=>a.id===picked)??options[0];
  const offset=Math.floor(Math.max(0,options.findIndex(a=>a.id===focus?.id))/4)*4;
  const ready=chosen&&chosen.id===focus?.id;
  useLayoutEffect(()=>{change(chosen?.tab??0);view(chosen?.id);set(null)},[day,half,chosen?.id]);
  const dialog=useRef<HTMLDialogElement>(null);
  const body=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const d=dialog.current;
    if(!d)return; // 주말 장면(VnStage)을 보이는 동안은 일정 화면 · 시트가 없다
    if(page&&!d.open)d.showModal();
    if(!page&&d.open)d.close();
    if(body.current)body.current.scrollTop=0;
    warn('');
  },[page,tab]);

  // 비워 두기: 활동 없이 이 시간대를 넘긴다(보상 · 회복 없음).
  function leaveEmpty(){
    run(x=>{
      if(selectActivity(x,day,half,IDLE_ID)&&doActivity(x,R,day,half,IDLE_ID))set(null);
      else warn('일정을 다시 확인해 주세요.');
    });
  }
  const chooseTab=(next:number)=>{change(next);view(undefined);warn('');};
  const back=()=>set(null);
  const storeFocus=()=>{
    if(!focus)return;
    run(x=>{
      if(selectActivity(x,day,half,focus.id))set(null);
      else warn('일정을 다시 확인해 주세요.');
    });
  };
  const source=availableSources(s).find(x=>x.id===chosen?.source);
  function execute(line?:number){
    if(!chosen)return;
    run(x=>{
      if(!fixed&&w.selected!==chosen!.id)selectActivity(x,day,half,chosen!.id);
      if(doActivity(x,R,day,half,chosen!.id,line)){
        set(null);
      }
      else warn(line===undefined?'일정을 다시 확인해 주세요.':'기억해 둘 문장을 다시 골라 보세요.');
    });
  }
  function start(){
    if(w.pm){
      if(firstWeekend(s))gateDay(s,run,x=>{if(x.day===day&&weekendInfo(x).pm)act.endDay(x)});
      else run(x=>{finishPersonalDay(x,R,day)});
    }else if(!chosen)return;
    else if(source)set('research');
    else execute();
  }
  const duration=one?'하루':label;
  const weekday=day%7===5?'토요일':'일요일';
  const quickLink=ticket&&openRoom&&!ticket.chosen.length
    ? <button class="we-lunch we-ticket" onClick={()=>openRoom('T20')}>
        <em>LINK</em><b>안준희<small>{ticket.read?'연습실 정기권':ticket.lines[0]!.text}</small></b><span>{ticket.read?'이어서':'읽기'} ›</span>
      </button>
    : morning&&openRoom&&!lunch?.chosen.length
      ? <button class="we-lunch" onClick={()=>openRoom('group')}>
          <em>LINK</em><b>단체 대화방 · 점심 투표</b><span>선택 사항 ›</span>
        </button>
      : null;
  return <div class="we-room we-room-dock wb">
    <div class="wke-head">
      <strong>주말 일정</strong><em>{weekday} · {w.pm?'18:00':w.am?'14:00':'10:32'}</em>
      {quickLink}
      {later&&<b>14:00 {later.name} 약속</b>}
      <button onClick={()=>set('week')}>주간표</button>
      {one&&<WeekendShelf s={s}/>}
      <WeekendRoomEvidence s={s} run={run}/>
    </div>
    {error&&!page&&<div role="alert">{error}</div>}
    {w.pm?<div class="wke-done">
      <strong>{w.result}</strong><button class="wke-action" data-we-start onClick={start}>{one?'오늘의 정산':day===5?'일요일로':'월요일 출근'} →</button>
    </div>:fixed?<div class="wke-date">
      <div class="wke-cg" style={{backgroundImage:art('meeting-'+fixed.image)}}>
        {fixed.name}　·　{fixed.role}<strong>{weekendTitle(s,fixed.id)??fixed.hint}</strong>
      </div>
      <div class="wke-message">
        <em>✓　{weekday} {half==='pm'?'14:00':'11:00'} 약속 확정</em>
        <b>금요일에 받은 LINK</b><p>{fixed.line}</p>
        <small>금요일에 수락한 약속은 변경할 수 없어요.</small>
        <button class="wke-action" data-we-start onClick={start}>{fixed.name} 만나러 가기 →</button>
      </div>
    </div>:<>
      <div class="wke-tabs">
        {tabs.map((t,i)=><button key={t} aria-pressed={tab===i} onClick={()=>chooseTab(i)}>{t}</button>)}
        {tab===3&&<span>미기록 {options.length}건</span>}
        {options.length>4&&<>
          <button aria-label="이전 자료" disabled={!offset} onClick={()=>view(options[offset-4]?.id)}>‹</button>
          {offset/4+1} / {Math.ceil(options.length/4)}
          <button aria-label="다음 자료" disabled={offset+4>=options.length} onClick={()=>view(options[offset+4]?.id)}>›</button>
        </>}
        <button class="wke-idle" onClick={leaveEmpty}>비워 두기</button>
      </div>
      {tab===2?<div class="wke-contacts">
        <div><strong>{later?'오후 약속이 있어요':'잡힌 약속이 없어요'}</strong><p>금요일 LINK에서 제안을 수락하면 토요일에 만날 수 있어요.</p></div>
        {people.map(a=><div key={a.id}><Shot a={a}/>{a.name}<small>{a.role}</small></div>)}
      </div>:<div class="wke-cards">
        {options.slice(offset,offset+4).map(a=><button key={a.id} class="wke-card" aria-pressed={focus?.id===a.id} onClick={()=>{view(a.id);warn('')}}>
          <CardArt a={a} s={s}/>
          <span>{a.tab===0?a.name:a.tab===3?a.hint:'자기계발'}{a.skill&&!weekendTitle(s,a.id)&&<b>{reward(a,R)}</b>}</span>
          <strong>{a.tab===0?weekendTitle(s,a.id)??placeTitles[a.image!]??a.name:a.name}</strong>
        </button>)}
        {!options.length&&<p>모든 자료를 기록했어요. 수첩에서 확인할 수 있어요.</p>}
      </div>}
      <div class="wke-bottom">
        {tab===2||!focus?<button class="wke-action" onClick={()=>chooseTab(0)}>외출 보러 가기 →</button>:<>
          <b>{focus.name} · {duration} 사용</b>
          <small>{tab===3?'조사한 내용은 수첩에 기록돼요.':tab===0?focus.hint:ready?'일정에 담았어요.':''}</small>
          <button class="wke-action" data-we-start onClick={ready?start:storeFocus}>{ready?(tab===3?'조사 시작하기':label+' 시작하기'):tab===3?'조사 일정 담기':(one?weekday:label)+'에 담기'} →</button>
        </>}
      </div>
    </>}
    <dialog class="we-sheet we-focus" data-we-page={page??undefined} aria-label={page==='week'?'주간 일정':'일정 조사'}
      ref={dialog} onCancel={e=>{e.preventDefault();back()}}>
      <header class="we-focus-head">
        <button aria-label={'주말 일정으로 돌아가기'} onClick={back}>‹</button>
        <strong>{page==='week'?'주간 일정':label+' 일정 조사'}</strong>
      </header>
      <div class="we-scroll" ref={body}>
        {page==='week'&&<><div class="we-calendar"><small>DAY</small><small>오전</small><small>오후</small></div>{Array.from({length:7},(_,i)=>{
          const d=day-day%7+i;
          const studio=s.studio?.week===Math.floor(day/7)?s.studio:undefined;
          const rows=timetable(studio?.actual?.[i]??[],R);
          return <div key={d} class="we-calendar"><span>{d+1}　{'월화수목금토일'[i]}</span>
            {(['am','pm'] as const).map(h=><small key={h}>{i<5?
              rows.filter(r=>r.half===h).map(r=>jobName(r.job)).join(' · ')||'—':
              studio?.personal?.[i+'-'+h]??(day===d&&half===h?chosen?.name:undefined)??'개인 시간'}</small>)}
          </div>
        })}</>}
        {page==='research'&&source&&<>
          <p>{source.from}　·　{source.title}</p>
          <p class="we-study-note">구절을 기록하면 {label} 활동이 끝나요.</p>
          {source.quote.map((q,j)=><button key={j} class="we-choice" onClick={()=>execute(j)}>{q}</button>)}
        </>}
        {error&&<p role="alert">{error}</p>}
      </div>
    </dialog>
  </div>
}

/** 주말 활동을 마친 뒤의 비주얼노벨 장면(2026-12-18 무트). 저장(pendingScene)에 남아 「주말 일정으로」를 누를 때까지 다시 나온다. */
export function WeekendScene({s,run}:{s:GameState;run:(f:(x:GameState)=>void)=>void}){
  const v=pendingWeekendScene(s);
  // 원고를 찾지 못하면 멈춰 있지 않게 비운다
  useLayoutEffect(()=>{if(!v&&s.pendingScene)run(closeScene)},[!v]);
  if(!v)return null;
  const id=v.a.id,day=s.day,stage=s.pendingScene?.stage;
  return <VnStage key={day+id+(stage??'legacy')} state={s} label={v.title} modal="wide" bg={v.a.tab===2?'weekend/meeting-'+v.a.image+'.webp':'weekend/room.webp'} chapter={v.title} clock={vnClock(s)}
    cast={[]} lines={v.lines} attrs={{'data-weekend-scene':v.a.id}}
    choices={v.answers?<div class="choices weekend-answers">{v.answers.map((label,index)=>
      <button class="choice" key={index} onClick={()=>run(x=>{answerWeekendStory(x,id,day,index)})}>{label}</button>)}</div>:
      <div class="we-scene-end"><p>{v.result}</p><button class="we-go" onClick={()=>run(x=>{finishWeekendStory(x,id,day)})}>주말 일정으로<span>→</span></button></div>}/>;
}

export function WeekendInvite({s,run,initialOpen=false,onAnswered}:{s:GameState;run:(f:(x:GameState)=>void)=>void;initialOpen?:boolean;onAnswered?:(yes:boolean)=>void}){
  const person=weekendInvite(s,R);
  const [open,toggle]=useState(initialOpen);
  if(!person)return null;
  const day=s.day;
  const conflict=inviteConflict(s,R);
  const answer=(yes:boolean,replace=false)=>{run(x=>{answerWeekend(x,R,day,yes,replace)});toggle(false);onAnswered?.(yes)};
  return <div class="we-invite">
    <button class="we-next" aria-expanded={open} onClick={()=>toggle(!open)}>
      <Shot a={person}/><b>{person.name}　{person.role}<small>토요일{firstWeekend(s,s.day+1)?' 오후 2시':''}　·　{person.hint}</small></b>
      <em>{reward(person,R)}</em>›</button>
    {open&&<><p>{firstWeekend(s,s.day+1)?'토요일 두 시에 시간 괜찮으세요?':'토요일에 시간 괜찮으세요?'}</p>
      {conflict&&<p>토요일에 잡아 둔 「{conflict}」 대신 이 약속이 들어가요.</p>}
      <div><button onClick={()=>answer(false)}>다음에 뵐게요</button><button onClick={()=>answer(true,!!conflict)}>{conflict?'약속으로 바꾸기':'약속 잡기'}</button></div></>}
  </div>
}

/**
 * 금요일 약속에 답하면 창만 닫는다. 오늘 일정 시작은 별도로 누른다.
 */
export function WeekendInviteSheet({s,run,onClose,onAnswered}:{s:GameState;run:(f:(x:GameState)=>void)=>void;onClose:()=>void;onAnswered?:()=>void}){
  if(!weekendInvite(s,R))return null;
  return <Sheet class="we-invite-sheet" label="주말 약속 제안" onDismiss={onClose}>
    <header class="we-invite-head"><b>주말 약속 제안</b><button aria-label="닫기" onClick={onClose}>×</button></header>
    <WeekendInvite s={s} run={run} initialOpen onAnswered={()=>{onClose();onAnswered?.()}}/>
  </Sheet>;
}
