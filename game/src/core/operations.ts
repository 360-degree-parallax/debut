import type {GameState} from './model';
import type {Rules} from './config';
import {agenda,phaseGoal} from './weekly-agenda';
import {projectsFor} from './personal-settlement';
import {reportView} from './month-report';
import {checkIn,claimPass,chatTotal,type Wallet,type WalletRules} from './wallet';

// The notebook reads the same schedules, evaluation and signed reports as play.
export function deskView(s:GameState,R:Rules) {
  const month=Math.floor(s.day/R.idol.monthDays)+1;
  const rows=agenda(s,R);
  const signed=(s.reports??[]).filter(r=>r.submit&&r.day<=s.day).at(-1);
  return {month, goal:phaseGoal(s,R), rows,
    promises:rows.filter(row=>row.title.includes('약속')),
    projects:[month,month+1].flatMap(n=>projectsFor(s,n).map(job=>({...job,month:n}))),
    report:signed&&reportView(signed,R)?.submitted,reportMonth:signed?.month};
}

export type Receipt={before?:number;date:string;amount:number;pass:number;streak:number;base:number};
export function collectAttendance(wallet:Wallet,date:string,R:WalletRules):Receipt|'past'|'already' {
  const before=chatTotal(wallet);
  const check=checkIn(wallet,date,R);
  if(!check.ok)return check.why;
  const pass=claimPass(wallet,date,R);
  return {date,before,amount:chatTotal(wallet)-before,pass,streak:(check.reward.streak??0),
    base:check.reward.chat-(check.reward.streak??0)};
}

// Only the pass entry immediately AFTER check-in belongs to this receipt.
// The ledger can be truncated, so a missing entry must never create a reward.
export function attendanceReceipt(w:Wallet,date:string,R:WalletRules):Receipt|undefined{
  if(w.attend.last!==date)return;
  const index=w.log.findIndex(row=>row.at===date&&row.kind==='attend');
  if(index<0)return;
  const reward=w.log[index]!,next=w.log[index+1];
  const pass=next?.at===date&&next.kind==='pass'?next.amount:0;
  const base=R.attendChat+(R.milestoneDays.includes(Number(date.slice(-2)))?R.milestoneChat:0);
  return {date,before:Number.isSafeInteger(reward.attendanceBefore)?reward.attendanceBefore:undefined,base,pass,streak:reward.amount-base,amount:reward.amount+pass};
}
