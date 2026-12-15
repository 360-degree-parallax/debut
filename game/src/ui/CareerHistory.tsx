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
