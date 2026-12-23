// 다른 탭에 있을 때 「오늘 일정」으로 돌아가는 줄. 일정이 도는 동안과 끝난 밤에만.
import type {GameState} from '../core/model';
import {pendingCheckIn} from '../core/studio';
import {jobName} from '../core/week-grid';
import {durationText} from '../core/offer-card';
import {firstContact} from '../core/tutorial-b';
import {pendingWork} from './work-summary';

export function ReturnBar({s,home}:{s:GameState;home:()=>void}){
  if(firstContact(s)||s.studio?.started!==s.day||(!s.running&&s.phase!=='night'))return null;
  const r=s.running,receipt=pendingWork(s);
  return <button class="a2-back" onClick={()=>{
    home();
    if(!r)requestAnimationFrame(()=>document.querySelector('.wf-night')?.scrollIntoView({block:'start'}));
  }}><b>{receipt?.title??(r?jobName(r.order):'오늘 일정')}</b>
    <span>{!r||receipt?'완료 · 결과 보기':pendingCheckIn(s)?'연락이 왔어요 · 답장하기':s.studio.paused?'일시 정지':durationText(r.endsAt-s.minute)+' 남음'}　›</span></button>
}
