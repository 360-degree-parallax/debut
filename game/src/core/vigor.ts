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

/** 하루 두 번 지급은 늘 자연수: 오전 = 올림(max/2), 오후 = 내림(max/2). 기본 3 → 2 + 1, 골드 6 → 3 + 3. 화면 글도 이 값을 씀. */
export const grantSplit=(max:number)=>({morning:Math.ceil(max/2),evening:Math.floor(max/2)});
/** t 시각에 들어오는 지급 양(오전 창이면 morning, 아니면 evening). */
const grantAt=(t:number,max:number,r:VigorRules)=>{
  const g=grantSplit(max);
  return new Date(t).getHours()===r.morningHour?g.morning:g.evening;
};
/** 자동 지급은 상한보다 적을 때만, 상한까지만 채움. 상한을 넘은 잔액은 건드리지 않음. */
const filled=(value:number,t:number,r:VigorRules,pass:Pass)=>{
  const max=capOf(r,active(pass,t));
  return value<max?Math.min(max,value+grantAt(t,max,r)):value;
};

export function vigorState(v:Vigor,now:number,r:VigorRules,pass:Pass=false):VigorState{
  const cap=capOf(r,active(pass,now));
  let value=v.value;
  // Settle the first windows before jumping over a long absence. A pass may
  // have expired while away, in which case the account keeps its earned balance.
  let t=nextGrant(v.at,r);
  for(let i=0;i<2&&t<=now;i++){
    value=filled(value,t,r,pass);
    t=nextGrant(t,r);
  }
  if(t<now-3*86400000)t=nextGrant(now-3*86400000,r);
  while(t<=now){
    value=filled(value,t,r,pass);
    t=nextGrant(t,r);
  }
  const nextInMs=value>=cap?null:t-now;
  // 가득 찰 때까지: 지금 값에서 다음 지급들을 차례로 더해 상한에 닿는 시각.
  let fullInMs=0;
  if(nextInMs!==null){
    let sim=value,u=t;
    for(let i=0;i<4&&sim<cap;i++){sim=filled(sim,u,r,pass);fullInMs=u-now;u=nextGrant(u,r)}
  }
  return {value,cap,nextInMs,fullInMs};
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
/** 출석 같은 보상으로 활력을 더함. 먼저 자동 지급을 정리한 뒤 상한 없이 더함(상한을 넘겨도 됨). */
export function addVigor(v:Vigor,now:number,n:number,r:VigorRules,pass:Pass=false){
  settle(v,now,r,pass);
  if(Number.isSafeInteger(n)&&n>0)v.value+=n;
  return v.value;
}
