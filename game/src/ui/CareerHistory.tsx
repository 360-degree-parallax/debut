import type {MonthReport} from '../core/model';
import {cashCheck} from '../core/career-history';
import {reportView} from '../core/month-report';
import {R} from '../game';

export function MonthRecap({rep,archive=false}:{rep:MonthReport;archive?:boolean}) {
  const m=rep.recap, {net,difference}=cashCheck(rep.book);
  const sub=archive?reportView(rep,R)?.submitted:null;
  return <div class="career-log">
    {archive&&<><b>입출금 합계　{net.toLocaleString()}원</b>
      <p>월초 {rep.book.start.toLocaleString()}원 → 마감 {rep.book.end.toLocaleString()}원</p></>}
    {!!difference&&<p>장부와 잔고 차이　{difference.toLocaleString()}원</p>}
    {m&&<>
      <div class="career-weeks">{m.weeks.map((w,i)=><div key={w.day}><small>{i+1}주</small><b>연습 {w.practice}회</b></div>)}</div>
      <p>마감 기준　대중 인기 {m.popularity} · 팬덤 지수 {m.fandom}</p>
      {m.evaluation&&<p>{m.evaluation.name}　{m.evaluation.pass?'통과':m.evaluation.extension?m.evaluation.extension+'일 연장':'미달'}</p>}
    </>}
    {archive&&(sub?<><b>{sub.stampLabel}</b>{sub.lines.map(l=><p key={l.kind}>{l.text}</p>)}<p>{sub.memo}</p></>:<p>제출한 보고서 없음</p>)}
  </div>;
}

import type {Annual} from '../core/career-history';
import {dayLabel} from '../core/calendar';
export function YearRecap({year:y,done}:{year:Annual;done?:()=>void}){
  return <div class="career-log year-recap">
    <small>{dayLabel(y.day)}　데뷔 1주년</small>
    <h2>{y.name}의 첫해</h2>
    <div class="year-numbers">
      <div>팬 순증<b>{y.net==null?'비교 기록 없음':(y.net>0?'+':'')+y.net.toLocaleString()+'명'}</b></div>
      <div>음악방송 최고 순위<b>{y.best==null?'기록 없음':y.best+'위'}</b></div>
    </div>
    {y.prizes.map((p,i)=><p key={i}>{p}</p>)}
    {y.firsts.map(p=><p key={p.name+p.title}><small>{dayLabel(p.day)}</small>　{p.name} · {p.title}</p>)}
    {done&&<button class="primary wide" onClick={done}>일정으로 돌아가기</button>}
  </div>;
}
