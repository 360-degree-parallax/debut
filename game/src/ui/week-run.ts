// 평일 이어 가기(주간 일정 A+B). 확정 전이면 먼저 확정하고, 하루 넘김마다 구매 문(tryStartDay)을 같은 방식으로 지난다.
import type {GameState} from '../core/model';
import {act,R} from '../game';
import {draft,pendingCheckIn} from '../core/studio';
import {confirmWeek} from '../core/week-plan';
import {autoReason,needsChoice,type RunLog} from '../core/week-auto';
import {confirmMorning} from '../core/morning-detail';
import type {Picks} from '../core/morning-card';
import {dailyFrom} from '../core/day-flow';
import {tryStartDay} from './edition-store';
import {withLive} from './live-play';

export function runWeek(run:(f:(x:GameState)=>void)=>void,onError?:(e:string)=>void){
  run(x=>{
    if(!x.studio?.plan||x.studio.week!==Math.floor(x.day/7)){
      if(!confirmWeek(x,draft(x,R),R,{daily:dailyFrom(x)})){onError?.('주간 일정을 다시 확인해 주세요.');return}
    }
    withLive(x,()=>act.week.run(x,d=>tryStartDay(d),{morning:true}));
  });
}
/** 아침 「하루 시작」: 고른 포토카드로(DEC-319 · DEC-338). 오늘 한 번만 확정하고 그날 밤까지 이어 간다. */
export function startMorning(run:(f:(x:GameState)=>void)=>void,picks?:Picks,onError?:(e:string)=>void){
  run(x=>{
    const e=confirmMorning(x,R,picks);
    if(e){onError?.(e);return}
    withLive(x,()=>act.week.run(x,d=>tryStartDay(d),{morning:true}));
  });
}

/** 이번 진행 기록에 든 업무 결과(시간순)와 실제로 진행한 첫날 · 마지막 날. 밤에 멈췄으면 그날(log.to)까지 든다. */
export function weekRange(s:GameState,log:RunLog){
  const cards=s.results.filter(c=>c.day>=log.from&&c.day<=log.to&&(c.work||c.slot))
    .sort((a,b)=>a.day-b.day||a.minute-b.minute);
  const last=Math.max(log.from,cards.at(-1)?.day??log.to-1);
  return {cards,first:log.from,last};
}

/** 잠깐 멈췄다가 스스로 이어 가는 멈춤(연락 · 사건 · 장면 · 하루 수 한도). 그 밖의 멈춤은 주간 결과 카드로 끝냄 */
export const PAUSE=new Set(['choice','event','limit']);
const sameWeek=(s:GameState,log:RunLog)=>Math.floor(log.from/7)===Math.floor(s.day/7)&&s.day>=log.from;

/** HOME에 주간 결과 카드를 띄울 기록: 이번 주 평일이 끝났거나(주말) 더 진행할 수 없어 멈췄고, 아직 안 봄. */
export function weekCard(s:GameState):RunLog|undefined{
  const log=s.studio?.runLog;
  if(!log||log.seen||log.stop==='day'||log.stop==='morning'||PAUSE.has(log.stop))return;
  if(s.firstWeek08?.free&&log.from<7)return; // DEC-237: 1주차는 2주차처럼 하루 화면만
  return log;
}

/** 이번 주 평일 진행이 잠깐 멈춘 상태(답할 일이 끝나면 버튼 없이 이어 감). */
export function paused(s:GameState):RunLog|undefined{
  const log=s.studio?.runLog;
  if(!log||log.seen||!PAUSE.has(log.stop)||!sameWeek(s,log))return;
  return log;
}

/**
 * 멈춘 이유가 풀렸는지(2026-12-17 무트: 「전화 · 비주얼노벨 등이 오면 시간이 멈췄다가 그 뒤 다시 가면 된다」).
 * 답할 연락 · 장면 · 막는 사건이 남아 있거나 진행 중 확인 질문이 있으면 아직 멈춤. 풀렸으면 같은 runWeek로 남은 평일을 이어 간다.
 */
export function canResume(s:GameState){
  if(!paused(s)||autoReason(s,R)==='unconfirmed'||needsChoice(s,R))return false;
  if(s.phase==='running')return !pendingCheckIn(s);
  return s.phase==='morning'||s.phase==='queue'||s.phase==='night';
}
