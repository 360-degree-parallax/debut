// 그날의 업무 결과 · 듀엣 결과 · 스튜디오 기록 · 연습 성장(옛 「업무 기록」에서 옮김).
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {nightView} from '../../core/today';
import {completed,kindOf} from '../work-summary';
import {WorkResult} from '../WorkSummary';
import type {Run} from './common';
import {ResultBlocks} from '../DayHand';
import {personalDay} from '../../core/week-plan';
import {DuoResult} from '../Duo';
import {PracticeGains} from '../PracticeResult';
import {GrowthSheet} from '../WeekGrowth';
import {StudioLog} from '../Studio';
import {PersonalSchedule} from '../PersonalSchedule';

const cardsOn=(s:GameState,day:number)=>day===s.day?completed(s):s.results.filter(c=>c.day===day&&(c.work||c.slot));
export const hasDetail=(s:GameState,day:number)=>day===s.day?true:cardsOn(s,day).length>0;

export function Detail({s,run,day,member}:{s:GameState;run:Run;day:number;member:(id:string)=>void}){
  const today=day===s.day,cards=cardsOn(s,day),w=s.studio,night=today?nightView(s,R):undefined;
  const off=today&&personalDay(s);
  const personal=(half:string)=>w?.personal?.[s.day%7+'-'+half]??'개인 시간';
  return <div class="ws">
    {today&&s.firstWeek08&&s.day<3&&<PracticeGains s={s}/>}
    {today&&<DuoResult s={s}/>}
    {off?<p>{'오전 '+personal('am')+'　·　오후 '+personal('pm')}</p>:cards.length?cards.map(c=>kindOf(c)
      ?<WorkResult key={c.id} s={s} c={c} run={run} member={member} history/>
      :<ResultBlocks key={c.id} s={s} rows={[{id:c.id,title:c.title,slot:null,grade:c.roll?.grade??null,top:c.changes.filter(x=>x.label!=='신임'),more:0}]}/>)
      :<p>{today?'오늘은 진행한 업무가 없어요.':'진행한 업무가 없어요.'}</p>}
    {today&&w&&w.week===Math.floor(s.day/7)&&s.day%7>=4&&<GrowthSheet s={s} w={w} final/>}
    {night?.note&&<p>{night.note}</p>}
    {today&&w?.started===s.day&&<StudioLog s={s}/>}
    {today&&<PersonalSchedule s={s} days={[day]}/>}
  </div>;
}
