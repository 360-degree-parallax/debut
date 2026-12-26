// 평일 아침에 전체 메뉴 「주간표」를 눌렀을 때: 밤과 같은 주간표를 읽기 전용으로 열고 뒤로 가면 아침으로.
import type {GameState} from '../core/model';
import {Studio} from './Studio';
import {WeekReadOnly} from './WeekBlocks';
import {PickHead} from './DayParts';

export function MorningWeek({s,run,back}:{s:GameState;run:(f:(x:GameState)=>void)=>void;back:()=>void}){
  return <WeekReadOnly.Provider value><div class="home-a df-week" data-home="a" data-morning-week><div class="hm-detail" data-home-detail><PickHead title="주간표" back="돌아가기" onBack={back}/><div class="hm-detail-body"><Studio s={s} run={run}/></div></div></div></WeekReadOnly.Provider>;
}
