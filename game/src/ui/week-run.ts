// 평일 이어 가기(주간 일정 A+B). 확정 전이면 먼저 확정하고, 하루 넘김마다 계정 활력 문(tryStartDay)을 같은 방식으로 지난다.
// 평일 안에서는 새 주가 시작되지 않으므로 활력은 차감되지 않는다(core/vigor.ts spendWeek).
import type {GameState} from '../core/model';
import {act,R} from '../game';
import {draft} from '../core/studio';
import {confirmWeek} from '../core/week-plan';
import {tryStartDay} from './vigor-store';

export function runWeek(run:(f:(x:GameState)=>void)=>void,onError?:(e:string)=>void){
  run(x=>{
    if(!x.studio?.plan||x.studio.week!==Math.floor(x.day/7)){
      if(!confirmWeek(x,draft(x,R),R)){onError?.('주간 일정을 다시 확인해 주세요.');return}
    }
    act.week.run(x,d=>tryStartDay(d));
  });
}
