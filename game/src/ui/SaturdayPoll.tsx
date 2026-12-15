import type {GameState} from '../core/model';
import {lunchThread,saturday,saturdayMorning,voteLunch} from '../core/day6';
import {Pfp} from './Pfp';

export function SaturdayPoll({s,run,onVote,reading}:{onVote:()=>void;reading?:boolean;s:GameState;run:(f:(x:GameState)=>unknown)=>void}){
  const chosen=lunchThread(s)?.chosen[0];
  const open=!chosen&&saturdayMorning(s);
  return <section class="lunch-poll" aria-label="점심 투표" aria-live="polite">
    <div class="lunch-label">
      <svg viewBox="0 0 20 20" width="18" height="18" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M4 17V9M10 17V3M16 17V6"/></svg>
      표승재 님의 투표<span>{open?'오전까지':chosen?'투표 완료':'마감'}</span>
    </div>
    <h3>{saturday.question}</h3>
    {saturday.options.map(o=>{
      const mine=chosen===o.id, count=o.voters.length+Number(mine);
      const names=o.voters.map(id=>s.members.find(m=>m.id===id)?.name);
      return <button key={o.id} class="lunch-row" disabled={!open || reading} aria-pressed={mine}
        aria-label={[o.name,count+'표',...names,mine?'나':''].filter(Boolean).join(' · ')}
        onClick={()=>{run(x=>voteLunch(x,o.id));onVote()}}>
        <span class="lunch-fill" style={{width:count/(chosen?5:4)*100+'%'}}/>
        <b class="lunch-menu">{o.name}
          {!open&&<small>{names.join(' · ')}{mine?' · 나':''}</small>}
        </b>
        <span class="lunch-voters" aria-hidden="true">{o.voters.map(id=><Pfp link key={id} who={id} size={24}/>)}{mine&&<i>나</i>}</span>
        <strong>{count}표</strong>
      </button>;
    })}
    <small>{open?'이름 공개 · 한 번만 투표할 수 있어요':chosen?'매니저님이 투표했습니다.':'오전 투표가 끝났어요.'}</small>
  </section>;
}
