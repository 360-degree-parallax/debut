import type { GameState, MonthReport, ReportStamp, WeekReport } from '../core/model';
import { cashSummary, reviewScenes } from '../core/review';
import { ST, weeklyProgress } from '../core/studio';
import { planScore } from '../core/week-plan';
import { fixedPerMonth } from '../core/company';
import { gain } from '../core/points';
import { R } from '../game';
import { Money } from './num';
import { portraitUrl } from './Face';
import './monthreport.css';

function Meter({ label, value, max, cash = false }: { label: string; value: number; max: number; cash?: boolean }) {
  return <div class="rv-meter"><span>{label}</span>
    <i aria-hidden="true"><i style={{width: (max ? value/max*100 : 0)+'%'}} /></i>
    <b>{cash ? <Money v={value}/> : value+' / '+max}</b>
  </div>;
}

export function FirstCounts({ counts }: Pick<WeekReport,'counts'>) {
  return <div class="rv-counts">{['연습','휴식','카드'].map((label,i) =>
    <span key={label}>{label} <b>{[counts.practice,counts.rest,counts.cards][i]}회</b></span>)}</div>;
}

export function WeeklyReview({ s }: { s: GameState }) {
  const w = s.studio;
  if (!w || s.phase !== 'night' || s.day%7 !== 6 || w.week !== Math.floor(s.day/7)) return null;
  const plan = w.plan && planScore(w.plan);
  const skills = ['vocal','dance','rap'] as const;
  return <section class="rv-panel" aria-label="주간 평가">
    <div class="rv-head"><b>주간 평가　{w.week+1}주차</b><span>업무 {w.receipts.length}건</span></div>
    {w.week > 0 && <p>{ST.goals[w.goal]} · {weeklyProgress(w).reached ? '달성' : '미달성'}</p>}
    {plan && plan.total > 0 && <Meter label="원안 이행" value={plan.done} max={plan.total}/>}
    <div class="rv-head"><span>멤버별 변화</span><small>보컬 · 안무 · 랩</small></div>
    {s.members.map(m => {
      const before = w.baseline?.[m.id];
      return <div class="rv-member" key={m.id}><b>{m.name}</b>{before ? skills.map(k => {
        const d = gain(before[k], m.skills[k], R);
        return <span key={k}>{d>0?'+':''}{d}</span>;
      }) : <small>비교 기록 없음</small>}</div>;
    })}
    <div class="rv-head"><span>회사 잔고</span><Money v={s.company.balance}/></div>
    <div class="rv-head"><span>월 고정비</span><Money v={fixedPerMonth(s.company.tier,R,s.ops?.cuts)}/></div>
  </section>;
}

export function CashReview({ book }: Pick<MonthReport,'book'>) {
  const { income, expense, net, max } = cashSummary(book);
  return <section class="rv-panel" aria-label="이달 회사 장부">
    <div class="rv-head"><b>이달 입출금 차액</b><Money v={net} sign/></div>
    <Meter label="수입" value={income} max={max} cash/>
    <Meter label="지출" value={expense} max={max} cash/>
    <div class="rv-head"><span>마감 잔고</span><Money v={book.end}/></div>
  </section>;
}

export function Signature({ stamp, memo }: { stamp:ReportStamp; memo:string }) {
  const face = {ok:'smile', hold:'pensive', no:'stern'}[stamp];
  return <div class="rv-sign mr-memo" role="status">
    <img width="64" height="64" alt="대표" src={portraitUrl('roster/pixel/npc-bust/ceo/'+face+'.webp')}/>
    <span>{memo}</span>
  </div>;
}

export function SettlementNotes({s,rep}: {s:GameState;rep:MonthReport}) {
  if (!rep.sheets?.length) return null;
  const done = rep.sheets.filter(r=>r.done).length;
  return <section class="rv-panel" aria-label="멤버 정산">
    <Meter label="정산 완료" value={done} max={rep.sheets.length}/>
    {reviewScenes(s, rep.month).map(({key,lines})=>
      <article class="rv-story" key={key}><b>{lines[0]}</b>
        {lines.slice(1).map(line=><p key={line}>{line}</p>)}
      </article>)}
  </section>;
}
