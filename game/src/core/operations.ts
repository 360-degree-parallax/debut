import type {GameState} from './model';
import type {Rules} from './config';
import {agenda,phaseGoal} from './weekly-agenda';
import {projectsFor} from './personal-settlement';
import {reportView} from './month-report';
import {checkIn,stampReward,type Wallet,type WalletRules} from './wallet';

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

/** 출석 영수증(DEC-187): 도장 번호와 활력. 활력 잔액 전 · 후는 활력 저장(vigor-store)이 알아서 화면이 붙임. */
export type Receipt={date:string;stamp:number;vigor:number};
/**
 * 지갑에 오늘 도장만 찍는다. 성공했을 때만 Receipt를 돌려주니, 부른 쪽은 그 값이 있을 때만 활력을 올린다.
 * (활력은 다른 저장 칸이라 여기서 못 올림 — 도장을 먼저 확정하고 활력은 한 번만.)
 */
export function collectAttendance(wallet:Wallet,date:string,R:WalletRules):Receipt|'past'|'already' {
  const check=checkIn(wallet,date,R);
  if(!check.ok)return check.why;
  return {date,...check.reward};
}

// The ledger can be truncated, so a missing entry must never create a reward.
export function attendanceReceipt(w:Wallet,date:string,R:WalletRules):Receipt|undefined{
  if(w.attend.last!==date||w.attend.count<1)return;
  if(!w.log.some(row=>row.at===date&&row.kind==='attend'))return;
  const stamp=((w.attend.count-1)%R.stampVigor.length)+1;
  return {date,stamp,vigor:stampReward(stamp,R)};
}
