import { note } from './story-mark';
import demoSongs from '../../data/songs.json';
import rules from '../../config/rules.json';
import {announceShow} from './feed';
import {studioTimeMult} from './company-growth';
import type {GameState} from './model';
import type {Rules} from './config';
import {applyConcert,baseSell,checkPlan,isFlop,openTiers,ownedSongs,setPlan,type ConcertPlan} from './concert';
import stage from '../../data/big-stage.json';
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
  for(const [ans,beat] of [[(['small','mid','arena','dome','tour'])[tier-1]!,'hall'],[kind,'kind'],[price,'price']] as const)note(s,R,'SHOW/plan',ans,beat);
  note(s,R,'SHOW/plan');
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
  note(s,R,'SHOW/rescue',choice,'pick');note(s,R,'SHOW/rescue');
  announceShow(s,R,p.day,p.kind,({cancel:'공연 취소',invite:'초대권 신청 안내',discount:'추가 할인 안내'})[choice]);
  if(choice==='cancel')return applyConcert(s,R,p,options);
  return true;
}
/** DEC-221: 조건이 되면 대표가 POST로 한 번(체급마다) 공연을 제안. 글만 더하고 값은 바꾸지 않음. */
export function offerShow(s:GameState,R:Rules){
  if(s.concert?.plan||!ownedSongs(s).length)return;
  const tier=openTiers(s,R,options).at(-1);
  if(!tier||!showDates(s,R,tier).length)return;
  const id=`concert:offer:${tier}`;
  if(s.inbox.some(m=>m.id===id))return;
  const text='대표: 「'+stage.concert.offerText.replace('{무대}',stage.concert.halls[tier-1]??'')+'」';
  s.inbox.push({id,day:s.day,minute:s.minute,channel:'mail',from:'system',to:'manager',text,read:false});
}
/** 개발자 도구(화면 시험): 공연 조건 · 곡 셋 · 잔고를 채움. today = 오늘이 공연일인 계획까지. */
export function devShow(s:GameState,today:boolean,sell?:number,cancel?:boolean){
  s.company.debutDay??=0;
  s.group.fandom=Math.max(s.group.fandom,70);s.group.popularity=Math.max(s.group.popularity,80);
  s.company.balance=Math.max(s.company.balance,30000000);
  const shelf=s.albumShelf??=[];
  for(const [i,name] of [...demoSongs.songs.map(x=>x.title),'CUT 01'].entries())
    if(!shelf.some(a=>a.name===name))shelf.push({cycle:i,day:s.day-(3-i),name,theme:'',visual:'',sound:'',title:null});
  if(today){
    const ids=s.members.map(m=>m.id);
    setPlan(s,{tier:1,kind:'concert',price:'normal',day:s.day,encore:`title:${s.day-1}`,
      setlist:[{song:`title:${s.day-3}`,members:ids},{song:`title:${s.day-2}`,members:ids.slice(0,2)},{song:`title:${s.day-1}`,members:ids}]});
    if(sell!==undefined&&s.concert?.plan){s.concert.plan.bookedSell=sell;if(cancel)s.concert.plan.rescue='cancel';}
  }else if(s.concert)delete s.concert.plan;
}
