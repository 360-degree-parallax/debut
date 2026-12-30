import { light, routed } from './backgrounds';
// 매니저의 방(WeekendRoom) 밖에서 쓰는 주말 부품: 옛 저장에 남은 주말 장면. 금요일 약속 제안은 LINK 대화(InviteTalk, DEC-238).
// 예전의 활동 고르기 화면(외출 · 자기계발 · 약속 · 조사)은 첫 주말까지 방으로 바뀌어 지움.
import {useLayoutEffect} from 'preact/hooks';
import type {GameState} from '../core/model';
import {pendingWeekendScene,answerWeekendStory,finishWeekendStory} from '../core/weekend';
import {VnStage} from './VnStage';
import {vnClock} from './vn-logic';
import {closeScene} from '../core/pending';
import './weekend.css';

/** 주말 활동을 마친 뒤의 비주얼노벨 장면(2026-12-18 무트). 저장(pendingScene)에 남아 「주말 일정으로」를 누를 때까지 다시 나온다. */
export function WeekendScene({s,run}:{s:GameState;run:(f:(x:GameState)=>void)=>void}){
  const v=pendingWeekendScene(s);
  // 원고를 찾지 못하면 멈춰 있지 않게 비운다
  useLayoutEffect(()=>{if(!v&&s.pendingScene)run(closeScene)},[!v]);
  if(!v)return null;
  const id=v.a.id,day=s.day,stage=s.pendingScene?.stage;
  return <VnStage key={day+id+(stage??'legacy')} state={s} label={v.title} modal="wide" bg={routed('WEEKEND/'+id,s.minute) ?? light('BG20',s.minute)} picture={v.a.tab===2?'weekend/meeting-'+v.a.image+'.webp':null} chapter={v.title} clock={vnClock(s)}
    cast={[]} lines={v.lines} attrs={{'data-weekend-scene':v.a.id}}
    choices={v.answers?<div class="choices weekend-answers">{v.answers.map((label,index)=>
      <button class="choice" key={index} onClick={()=>run(x=>{answerWeekendStory(x,id,day,index)})}>{label}</button>)}</div>:
      <div class="we-scene-end"><p>{v.result}</p><button class="we-go" onClick={()=>run(x=>{finishWeekendStory(x,id,day)})}>주말 일정으로<span>→</span></button></div>}/>;
}
