import {phaseGoal} from '../core/weekly-agenda';
import {report} from '../core/weekly-record';
import type { GameState } from '../core/model';
import { levelView, type Graduation } from '../core/group-level';
import { R } from '../game';
import './group-level.css';

export function GroupLevel({s}:{s:GameState}) {
  const g = levelView(s,R);
  const goal=phaseGoal(s,R);
  const week=report(s,s.day-s.day%7,R);
  const top = g.level===g.max;
  const until = g.anniversary==null ? null : g.anniversary-s.day;
  return <div role="group" class="gl-progress" aria-label="그룹 레벨">
    <div>
      <b>그룹 Lv.{g.level}</b>
      {!g.graduation&&<progress value={g.percent} max={100} aria-label={top ? "최고 레벨" : "다음 레벨 진행률"}/>}
      <span>{g.graduation?'졸업':top?'MAX':'다음 레벨까지 '+(g.next-g.xp).toLocaleString('ko-KR')+' XP'}</span>
    </div>
    {s.day>=7&&<details class="weekly-details">
      <summary>{goal?.label??'이번 주 성장'}　{goal?.detail.split(' · ')[0]}</summary>
      {goal&&<p>{goal.detail}</p>}
      {!g.graduation&&<p>{week.base!=null?'이번 주 기본 +'+week.base+' XP · 성과 +'+week.bonus+' XP':s.day%7===0?'첫날을 마치면 이번 주 경험치가 표시돼요.':'주 시작 기록이 없어요.'}</p>}
    </details>}
    {g.graduation ? <small>1부 졸업　·　{venue(g.graduation)}　·　DAY {g.graduation.day+1}</small>
      : g.raised ? <small role="status">{top ? s.group.name+' · 그룹 최고 레벨 달성' : '그룹 레벨이 '+g.level+'로 올랐어요.'}</small>
      : until!=null && until>0 && until<=R.idol.monthDays && <small>데뷔 2주년 콘서트　D−{until}</small>}
  </div>;
}

const venue = (g:Graduation) => g.venue==='large' ? '대형 공연장' : '소극장';

export function GraduationCard({result,done,read}:{result:Graduation;done:()=>void;read?:()=>void}) {
  return <section class="gl-result">
    <small>1부 졸업　/　DAY {result.day+1}</small>
    <h2>{result.name}<br/>데뷔 2주년 콘서트</h2>
    <dl>
      <dt>공연장</dt><dd>{venue(result)}</dd>
      <dt>그룹 레벨</dt><dd>Lv.{result.level}</dd>
    </dl>
    {read&&<button type="button" class="primary" onClick={read}>〈한 곡만요〉 읽기</button>}
    <button type="button" class={read?'ghost':'primary'} onClick={done}>{read?'수첩에 남기고 계속하기':'졸업 기록하고 계속하기'}</button>
  </section>;
}
