import {dailyCosts} from './fixed-cost';
import type {GameState} from './model';
import type {Rules} from './config';
import {dayJobs} from './week-grid';
import {jobCost} from './studio';
import {cashRows} from './ledger';

export function cashFlow(s:GameState,R:Rules){
 const monday=s.day-s.day%7;
 const events=cashRows(s,monday-21,s.day);
 const weeks=Array.from({length:4},(_,i)=>{
   const start=monday-i*7;
   const rows=events.filter(e=>e.day>=start&&e.day<start+7);
   const income=rows.reduce((n,e)=>n+Math.max(0,e.by),0);
   const spent=rows.reduce((n,e)=>n+Math.max(0,-e.by),0);
   return {start,rows,income,spent,net:income-spent};
 }).filter(v=>v.start>=0&&v.rows.length);
 const daily=Object.entries(dailyCosts(s,R)).reduce((n,[k,v])=>n+Math.round(v*(s.ops?.cuts?.[k]??1)),0);
 let fixed=0,booked=0;
 const w=s.studio;
 for(let day=s.day;day<monday+7;day++){
   if(!s.processed.includes('fx'+day))fixed+=daily;
   if(!w||w.week!==Math.floor(day/7)||day===s.day&&(w.started===day||s.phase!=='morning'))continue;
   for(const j of dayJobs(w,day%7))booked+=jobCost(s,j,R);
 }
 // 아직 확정되지 않은 앨범 매출은 예상 잔고에 넣지 않는다.
 const a=s.activity;
 const due=a?.comeback==null?-1:a.comeback+R.offseason.calendar.activeDays-1;
 const production=a?.productionDue&&due>=s.day&&due<monday+7?a.production:0;
 return {weeks,fixed,booked,production,remaining:s.company.balance-fixed-booked-production};
}
