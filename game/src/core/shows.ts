import rules from '../../config/rules.json';
import {announceShow} from './feed';
import {studioTimeMult} from './company-growth';
import type {GameState} from './model';
import type {Rules} from './config';
import {applyConcert,baseSell,checkPlan,isFlop,setPlan,type ConcertPlan} from './concert';
import {gameYearDays,weekday} from './calendar';
import {scheduleConflict,isHard} from './solo-career';
import products from '../../data/costume-products.json';

// 공연용 음원 녹음은 곡당 한 시간으로 가정한다.
export const recordMinutes=(s:GameState,n:number)=>Math.round(n*rules.showOperations.value.recordMinutes*studioTimeMult(s));
const options={products:products.products};
export function showDates(s:GameState,R:Rules,tier:number){
  const first=s.day+R.concert.tiers[tier-1]!.prepWeeks*7;
  const end=(s.company.debutDay??s.day)+2*gameYearDays(R);
  const dates:number[]=[];
  for(let d=first;d<end&&dates.length<rules.showOperations.value.dates;d++){
    if(s.calendar&&weekday(d,s.calendar)>=5)continue;
    if(s.members.some(m=>scheduleConflict(s,m.id,[d],R).some(x=>isHard(x.kind))))continue;
    dates.push(d);
  }
  return dates;
}
export function reserveShow(s:GameState,R:Rules,draft:ConcertPlan){
  if(s.concert?.plan)return false;
  const {tier,kind,price,day,setlist,costume,encore}=draft;
  const p:ConcertPlan={tier,kind,price,day,setlist:setlist.map(t=>({...t,members:[...t.members]})),costume,encore};
  if(checkPlan(s,R,p,options)||!showDates(s,R,tier).includes(day))return false;
  if(encore&&!setlist.some(t=>t.song===encore))return false;
  if(setlist.some(t=>new Set(t.members).size!==t.members.length)||new Set(setlist.map(t=>t.song)).size!==setlist.length)return false;
  p.bookedSell=baseSell(s,R,p);
  p.recording=recordMinutes(s,setlist.length);
  setPlan(s,p);
  announceShow(s,R,day,kind,p.bookedSell===1?'전석 매진':'예매 오픈');
  return true;
}
export function finishShow(s:GameState,R:Rules){
  const p=s.concert?.plan;
  if(!p||s.day<p.day)return false;
  return applyConcert(s,R,p,options);
}
export function rescueShow(s:GameState,R:Rules,choice:'discount'|'invite'|'cancel'){
  const p=s.concert?.plan;
  if(!p||p.rescue||!isFlop(s,R,p)||s.day>p.day)return false;
  p.rescue=choice;
  announceShow(s,R,p.day,p.kind,({cancel:'공연 취소',invite:'초대권 신청 안내',discount:'추가 할인 안내'})[choice]);
  if(choice==='cancel')return applyConcert(s,R,p,options);
  return true;
}
