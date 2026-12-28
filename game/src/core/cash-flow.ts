import {economicIndex,amount,investStart,reliefStart} from './economy';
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
 const daily=Object.entries(R.notebook.fixedCostPerDay[s.company.tier]??{}).reduce((n,[k,v])=>n+Math.round(v*(s.ops?.cuts?.[k]??1)),0);
 let fixed=0,booked=0;
 const w=s.studio;
 for(let day=s.day;day<monday+7;day++){
   if(!s.processed.includes('fx'+day))fixed+=daily;
   if(!w||w.week!==Math.floor(day/7)||day===s.day&&(w.started===day||s.phase!=='morning'))continue;
   for(const j of dayJobs(w,day%7)){
     const i=economicIndex(j.task);
     booked+=i>=investStart&&i<reliefStart?-amount(s,i):jobCost(s,j,R);
   }
 }
 return {weeks,fixed,booked,remaining:s.company.balance-fixed-booked};
}
