import {R} from '../game';
import type {GameState} from '../core/model';
import {dayLabel} from '../core/calendar';
import {report} from '../core/weekly-record';

const delta=(v?:number|null,unit='')=>v==null?'비교 불가':(v>0?'+':'')+v.toLocaleString('ko-KR')+unit;
export function WeeklyRecord({s}:{s:GameState}){
  const start=s.day-s.day%7-7;
  if(start<0)return null;
  const last=report(s,start,R),prev=report(s,start-7,R);
  const promises=s.life?.promises.filter(p=>p.status==='open')??[];
  return <details class="weekly-details">
    <summary>지난주 정산　{dayLabel(start)} – {start+7}</summary>
    <p>팬 {delta(last.fans,'명')}　·　순현금흐름 {delta(last.cash,'원')}</p>
    <small>그 전 주　팬 {delta(prev.fans,'명')}　·　{delta(prev.cash,'원')}</small>
    <p>기본 {delta(last.base,' XP')}　·　성과 {delta(last.bonus,' XP')}</p>
    <b>멤버별 본업 평균</b>
    {last.members?.map(m=><details key={m.id}><summary>{m.name}　{delta(m.gain)}</summary>
      {last.rows.map(r=><div key={r.after.day}>{dayLabel(r.after.day-1)}　{r.before?.members.find(x=>x.id===m.id)?.score??'—'} → {r.after.members.find(x=>x.id===m.id)?.score??'—'}</div>)}</details>)??<p>주 시작 기록이 없어요.</p>}
    <b>날짜별 업무</b>
    {last.rows.map(r=><details key={r.after.day}><summary>{dayLabel(r.after.day-1)}　{delta(r.before?r.after.cash-r.before.cash:null,'원')}</summary>
      {r.work.join(' · ')||'따로 남은 업무 기록이 없어요.'}</details>)}
    <p>남은 약속 {promises.length}건</p>
    {promises.map(p=><div>{s.members.find(m=>m.id===p.member)?.name}　{dayLabel(p.due)}까지</div>)}
  </details>;
}
