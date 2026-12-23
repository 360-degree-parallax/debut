// 매니저의 방(WeekendRoom) 밖에서 쓰는 주말 부품: 금요일 약속 제안 창과, 옛 저장에 남은 주말 장면.
// 예전의 활동 고르기 화면(외출 · 자기계발 · 약속 · 조사)은 첫 주말까지 방으로 바뀌어 지움.
import {useState,useLayoutEffect} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import {firstWeekend} from '../core/first-week08';
import {weekendInvite,answerWeekend,inviteConflict,reward,pendingWeekendScene,answerWeekendStory,finishWeekendStory,type Activity} from '../core/weekend';
import {VnStage} from './VnStage';
import {Sheet} from './kit';
import {vnClock} from './vn-logic';
import {closeScene} from '../core/pending';
import {portraitUrl} from './Face';
import './weekend.css';

const positions=['left top','right top','left bottom','right bottom'];
const art=(key:string)=>'url('+portraitUrl('weekend/'+key+'.webp')+')';
function Shot({a}:{a:Activity}){
  if(a.image===undefined)return null;
  return <span class={a.tab===2?'we-face':'we-shot'} style={{backgroundImage:art(a.tab===2?'meeting-'+a.image:'places'),backgroundPosition:a.tab===2?'center 30%':positions[a.image],backgroundSize:a.tab===2?'cover':undefined}}/>;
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
