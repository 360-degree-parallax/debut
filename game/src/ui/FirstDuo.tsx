// DEC-214 첫 주 수요일의 「둘이」 고르기 화면(DayLights 둘이 판 그대로). 안내 화면은 첫 주 배우기 쪽이 덮어 씀.
import {R} from '../game';
import type {GameState} from '../core/model';
import {firstDuoOpen,firstDuoPlan,putFirstDuo} from '../core/first-duo';
import {draft} from '../core/studio';
import {BLOCKS} from '../core/week-blocks';
import {roomBg} from './WeekBlocks';
import {DayLights} from './DayLights';
import {Back} from './week-lights';
import {useBack} from './navigation';
import './week-blocks.css';
import './week-duo.css';

type Run=(f:(s:GameState)=>unknown)=>void;
/** 여는 법: firstDuoOpen(s,R)일 때 <FirstDuo s={s} run={run} close={…} done={…}/>를 띄움. 넣으면 done(), 뒤로는 close(). */
export function FirstDuo({s,run,close,done}:{s:GameState;run:Run;close:()=>void;done?:()=>void}){
  useBack('today',close,4);
  if(!firstDuoOpen(s,R))return null;
  const w=draft(s,R),b=R.duoPractice.firstWeekDay;
  return <div class="wkd wkd-pick wb wb-pick is-lights wkd-first-duo" style={roomBg()}>
    <header class="wkd-head"><button class="wb-back" aria-label="뒤로" onClick={close}><Back/></button><h2>{BLOCKS[b]!.label}요일</h2></header>
    <DayLights s={s} w={w} b={b} mode={1} first={firstDuoPlan(s,R)} apply={duo=>putFirstDuo(s,R,duo)}
      assign={(_,duo)=>{const r=putFirstDuo(s,R,duo);if(r.error)return r.error;run(x=>{x.studio=r.next});(done??close)();return ''}}/>
  </div>;
}
