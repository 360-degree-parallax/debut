// 평일 이어 가기(주간 일정 A+B). 확정 전이면 먼저 확정하고, 하루 넘김마다 계정 활력 문(tryStartDay)을 같은 방식으로 지난다.
// 평일 안에서는 새 주가 시작되지 않으므로 활력은 차감되지 않는다(core/vigor.ts spendWeek).
import type {GameState} from '../core/model';
import {act,R} from '../game';
import {draft} from '../core/studio';
import {confirmWeek} from '../core/week-plan';
import {autoReason,needsChoice,type RunLog} from '../core/week-auto';
import {tryStartDay} from './vigor-store';

export function runWeek(run:(f:(x:GameState)=>void)=>void,onError?:(e:string)=>void){
  run(x=>{
    if(!x.studio?.plan||x.studio.week!==Math.floor(x.day/7)){
      if(!confirmWeek(x,draft(x,R),R)){onError?.('주간 일정을 다시 확인해 주세요.');return}
    }
    act.week.run(x,d=>tryStartDay(d));
  });
}

/** 이번 진행 기록에 든 업무 결과(시간순)와 실제로 진행한 첫날 · 마지막 날. 밤에 멈췄으면 그날(log.to)까지 든다. */
export function weekRange(s:GameState,log:RunLog){
  const cards=s.results.filter(c=>c.day>=log.from&&c.day<=log.to&&(c.work||c.slot))
    .sort((a,b)=>a.day-b.day||a.minute-b.minute);
  const last=Math.max(log.from,cards.at(-1)?.day??log.to-1);
  return {cards,first:log.from,last};
}

/**
 * HOME에 주간 결과 카드를 띄울 기록. 아직 안 본 기록이면 그대로.
 * 본 기록이라도 같은 주 평일 밤이고 답할 일이 없으면 다시 띄운다(「오늘의 정산 → 하루 마치기」 대신 평일 이어 가기).
 */
export function weekCard(s:GameState):RunLog|undefined{
  const log=s.studio?.runLog;
  if(!log)return;
  if(!log.seen)return log;
  if(s.phase!=='night'||Math.floor(log.from/7)!==Math.floor(s.day/7)||s.day<log.from)return;
  if(autoReason(s,R)||needsChoice(s,R))return;
  return log;
}
