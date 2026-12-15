// Account balance. Local civil time; a week starts at internal day 7, 14, ...
export interface VigorRules {
  cap:number;
  passCap:number;
  morningHour:number;
  eveningHour:number;
  weekCost:number;
  tutorialDays:number;
  adWaitSec:number;
}
export interface Vigor {version:2;value:number;at:number}
export interface VigorState {value:number;cap:number;nextInMs:number|null;fullInMs:number}
export const capOf=(r:VigorRules,pass:boolean)=>pass?r.passCap:r.cap;
export const isTutorialDay=(day:number,r:VigorRules)=>day<r.tutorialDays;
export const startsWeek=(day:number,r:VigorRules)=>!isTutorialDay(day,r)&&(day-r.tutorialDays)%7===0;

export function newVigor(now:number,r:VigorRules):Vigor{
  return {version:2,value:r.cap,at:now};
}
export function parseVigor(raw:string|null,now:number,r:VigorRules):Vigor{
  if(raw)try{
    const j=JSON.parse(raw);
    if(Number.isSafeInteger(j.value)&&Number.isFinite(new Date(j.at).getTime())&&typeof j.at==='number'){
      if(j.version===2)return {version:2,value:Math.max(0,j.value),at:j.at};
      // Both old caps scale by 8/7. Preserve the unused portion of an expired gold pass.
      if(j.version===1)return {version:2,value:Math.ceil(Math.min(14,Math.max(0,j.value))*r.cap/7),at:now};
    }
  }catch{ /* corrupted account data */ }
  return newVigor(now,r);
}

function nextGrant(at:number,r:VigorRules){
  const d=new Date(at);
  d.setHours(r.morningHour,0,0,0);
  if(d.getTime()<=at)d.setHours(r.eveningHour);
  if(d.getTime()<=at){d.setDate(d.getDate()+1);d.setHours(r.morningHour)}
  return d.getTime();
}
type Pass=boolean|((at:number)=>boolean);
const active=(p:Pass,t:number)=>typeof p==='function'?p(t):p;

export function vigorState(v:Vigor,now:number,r:VigorRules,pass:Pass=false):VigorState{
  const cap=capOf(r,active(pass,now));
  let value=v.value;
  // Settle the first windows before jumping over a long absence. A pass may
  // have expired while away, in which case the account keeps its earned balance.
  let t=nextGrant(v.at,r);
  for(let i=0;i<2&&t<=now;i++){
    const max=capOf(r,active(pass,t));
    if(value<max)value=Math.min(max,value+max/2);
    t=nextGrant(t,r);
  }
  if(t<now-3*86400000)t=nextGrant(now-3*86400000,r);
  while(t<=now){
    const max=capOf(r,active(pass,t));
    if(value<max)value=Math.min(max,value+max/2);
    t=nextGrant(t,r);
  }
  const nextInMs=value>=cap?null:t-now;
  return {value,cap,nextInMs,fullInMs:nextInMs===null?0:value>=cap/2?nextInMs:nextGrant(t,r)-now};
}
export function settle(v:Vigor,now:number,r:VigorRules,pass:Pass=false){
  const st=vigorState(v,now,r,pass);
  v.at=Math.max(v.at,now);
  v.value=st.value;
  return st;
}
export function spendWeek(v:Vigor,now:number,r:VigorRules,pass:Pass,day:number){
  if(!startsWeek(day,r))return true;
  settle(v,now,r,pass);
  if(v.value<r.weekCost)return false;
  v.value-=r.weekCost;
  return true;
}
