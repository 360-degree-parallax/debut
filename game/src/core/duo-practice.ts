// 둘이 연습(DEC-210 §1): 네 명을 두 짝으로 나눠 하루 연습. 판정 · 성장식은 개인 연습(train_solo) 그대로 쓰고,
// 여기서는 끌어 주기 · 호흡(공개 값 0~max) · 듀엣 영상만 더함. 난수를 쓰지 않고, 숨김 값(콤비)은 읽지도 쓰지도 않음.
import type {GameState,Grade,SkillId,TaskOrder} from './model';
import {pairKey} from './model';
import type {Rules} from './config';
import type {GameEvent} from './events';
import {approachOf,taskDef} from './tasks';
import {focusScore,REC_FOCI,type RecFocus} from './recommend';
import {incidentDef} from './incidents';
import {render} from '../text/josa';
import {bundle} from './week-grid';
import type {Job} from './studio';
import type {Focus} from './week-blocks';
import TEXT from '../../data/duo-practice.json';

export const DUO_PRACTICE_TEXT=TEXT;
/** 저장되는 짝별 상태. n = 지금 칸, full = 가득 찬 날, opened = 듀엣 영상이 열림, video = 찍은 날과 찍은 사람 */
export type DuoSync={n:number;day:number;full?:number;opened?:true;video?:{day:number;members:string[]}};
/** 일 · 주문에 붙는 표시. low = 그날 종목이 짝보다 낮아 끌어 주기를 받음 */
export type DuoTag={with:string;video?:true;low?:true};
export type DuoPlan={split:number;focus:[Focus,Focus]};

/** 네 명을 두 짝으로 나누는 세 가지(멤버 순서 기준). */
export function duoSplits(s:GameState):[[string,string],[string,string]][]{
  const [a,b,c,d]=s.members.map(m=>m.id);
  if(s.members.length!==4)return [];
  return [[[a!,b!],[c!,d!]],[[a!,c!],[b!,d!]],[[a!,d!],[b!,c!]]];
}
/** 화면에 보이는 호흡 칸. 가득 찬 날은 max, 다음부터 0에서 다시. */
export function syncOf(s:GameState,R:Rules,a:string,b:string):number{
  const e=s.duoSync?.[pairKey(a,b)];
  return !e?0:e.full===s.day?R.duoPractice.max:e.n;
}
/** 그날 이 짝의 둘이 연습이 가득 차는 날인가(상태를 바꾸지 않음). */
export function burstToday(s:GameState,R:Rules,a:string,b:string):boolean{
  const e=s.duoSync?.[pairKey(a,b)];
  return e?.full===s.day||(e?.day!==s.day&&(e?.n??0)===R.duoPractice.max-1);
}
/** 종목이 키우는 실력 축(업무 정의의 방식에서 읽음). week-blocks를 값으로 부르면 순환 참조가 됨. */
const growOf=(f:string)=>approachOf(taskDef('train_solo')!,f)?.grow as SkillId|undefined;
const skillOf=(s:GameState,id:string,f:Focus)=>s.members.find(m=>m.id===id)!.skills[growOf(f)!];
/** 그날 시작 때의 실력으로 끌어 주기 대상을 정함(주문을 만들 때 한 번). */
export function duoOrder(s:GameState,j:{approach:string;members:string[];duoSync?:DuoTag}):DuoTag|undefined{
  const t=j.duoSync;
  if(!t||!s.members.some(m=>m.id===t.with))return;
  const me=j.members[0]!,f=j.approach as Focus;
  const low=!t.video&&!!growOf(f)&&skillOf(s,me,f)<skillOf(s,t.with,f);
  return {with:t.with,...(t.video?{video:true as const}:{}),...(low?{low:true as const}:{})};
}

/** 판정 결과(event)에 둘이 연습 · 듀엣 영상의 값을 얹음. resolveTask에서 부름. */
export function shapeDuo(s:GameState,R:Rules,order:TaskOrder,ev:GameEvent,grade:Grade){
  const tag=order.duoSync,me=order.members[0];
  if(!tag||!me)return;
  const V=R.duoPractice,good=grade==='great'||grade==='success';
  if(tag.video){
    const e=s.duoSync?.[pairKey(me,tag.with)];
    if(!e?.opened||e.video&&(e.video.day!==s.day||e.video.members.includes(me)))return;
    for(const d of ev.deltas)if(d.kind==='skill'&&d.skill==='allure')d.by*=V.videoMult;
    // 인기: 자체 콘텐츠(영상 편지) 값의 videoMult배. 데뷔 뒤에도 오름.
    ev.deltas=ev.deltas.filter(d=>!(d.kind==='group'&&d.key==='popularity'));
    const t=taskDef(order.task)!,base=(t.success as Record<string,number>)['pre.group.popularity']??0;
    if(good)ev.deltas.push({kind:'group',key:'popularity',by:base*(approachOf(t,order.approach)?.scale??1)*R.gradeScale[grade]*V.videoMult});
    return;
  }
  const mult=V.growMult*(tag.low?1+V.lowBonus:1)*(burstToday(s,R,me,tag.with)?V.burstMult:1);
  // 체력: 개인 연습과 합동 연습(네 명)의 중간
  const half=(k:'success'|'fail')=>{
    const solo=(taskDef(order.task)![k] as Record<string,number>)['m.stamina']!;
    const team=(taskDef(V.teamTask)![k] as Record<string,number>)['m.stamina']!;
    return (solo+team)/2/solo;
  };
  for(const d of ev.deltas){
    if(d.kind==='skill'&&d.by>0)d.by*=mult;
    else if(d.kind==='state'&&d.stat==='stamina')d.by*=half(good?'success':'fail');
  }
}
/** 주문 하나가 끝난 뒤 호흡 · 영상 기록. 같은 날 짝의 호흡은 한 번만 오름. */
export function duoDone(s:GameState,R:Rules,order:TaskOrder){
  const tag=order.duoSync,me=order.members[0];
  if(!tag||!me)return;
  const key=pairKey(me,tag.with),all=(s.duoSync??={});
  const e=(all[key]??={n:0,day:-1});
  if(tag.video){
    if(!e.opened)return;
    if(!e.video)e.video={day:s.day,members:[me]};
    else if(e.video.day===s.day&&!e.video.members.includes(me))e.video.members.push(me);
    return;
  }
  if(e.day===s.day)return;
  e.day=s.day;e.n++;
  if(e.n>=R.duoPractice.max){e.n=0;e.full=s.day;e.opened=true}
}

/** 추천: 나누는 방법 3 × 짝마다 종목(보컬 · 댄스 · 랩, 개인 연습과 같은 점수) 가운데 예상 성장 합이 가장 큰 것. 같으면 호흡이 더 찬 쪽. */
export function recommendDuo(s:GameState,R:Rules):DuoPlan|null{
  let best:{plan:DuoPlan;gain:number;sync:number}|null=null;
  duoSplits(s).forEach((pairs,split)=>{
    let gain=0,sync=0;
    const chosen=pairs.map(([a,b])=>{
      const f=pairFocus(s,R,a,b);
      gain+=(burstToday(s,R,a,b)?R.duoPractice.burstMult:1)*pairScore(s,R,a,b,f);
      sync+=syncOf(s,R,a,b);
      return f;
    }) as [Focus,Focus];
    if(!best||gain>best.gain+1e-9||Math.abs(gain-best.gain)<=1e-9&&sync>best.sync)best={plan:{split,focus:chosen},gain,sync};
  });
  return (best as {plan:DuoPlan}|null)?.plan??null;
}
const pairScore=(s:GameState,R:Rules,a:string,b:string,f:RecFocus)=>[a,b].reduce((n,id)=>
  n+(skillOf(s,id,f)<skillOf(s,id===a?b:a,f)?1+R.duoPractice.lowBonus:1)*focusScore(s,R,id,f),0);
/** 이 짝에게 추천하는 종목. */
export function pairFocus(s:GameState,R:Rules,a:string,b:string):RecFocus{
  return REC_FOCI.reduce<RecFocus>((x,y)=>pairScore(s,R,a,b,y)>pairScore(s,R,a,b,x)?y:x,'vocal');
}
/** 한 사람의 종목을 정해 둔 나누기(DEC-210 추천과 같은 점수). pal이 있으면 그 짝 그대로. 다른 짝은 추천 종목 */
export function planWith(s:GameState,R:Rules,who:string,focus:Focus,pal?:string):DuoPlan|null{
  let best:{plan:DuoPlan;gain:number;sync:number}|null=null;
  duoSplits(s).forEach((pairs,split)=>{
    if(pal&&!pairs.some(p=>p.includes(who)&&p.includes(pal)))return;
    const chosen=pairs.map(([a,b])=>a===who||b===who?focus:pairFocus(s,R,a,b)) as [Focus,Focus];
    const gain=pairs.reduce((n,[a,b],i)=>n+pairScore(s,R,a,b,chosen[i] as RecFocus),0),sync=pairs.reduce((n,[a,b])=>n+syncOf(s,R,a,b),0);
    if(!best||gain>best.gain+1e-9||Math.abs(gain-best.gain)<=1e-9&&sync>best.sync)best={plan:{split,focus:chosen},gain,sync};
  });
  return (best as {plan:DuoPlan}|null)?.plan??null;
}
const soloJob=(id:string,f:Focus,other:string):Job=>({task:'train_solo',approach:f,members:[id],duoSync:{with:other}});
const bundled=([main,...rest]:Job[]):Job=>({...main!,alongside:rest});
/** 고른 나누기 · 종목으로 한 칸의 일을 만듦. */
export function duoJob(s:GameState,plan:DuoPlan):Job|null{
  const pairs=duoSplits(s)[plan.split];
  if(!pairs)return null;
  return bundled(pairs.flatMap(([a,b],i)=>[soloJob(a,plan.focus[i]!,b),soloJob(b,plan.focus[i]!,a)]));
}
/** 열려 있고 아직 안 찍은 짝. */
export function videoPairs(s:GameState):string[][]{
  return Object.entries(s.duoSync??{}).filter(([,e])=>e.opened&&!e.video).map(([k])=>k.split('|'));
}
/** 듀엣 영상이 있는 칸: 그 짝은 영상, 나머지 둘은 자체 콘텐츠(영상 편지). */
export function videoJob(s:GameState):Job|null{
  const pair=videoPairs(s)[0];
  if(!pair)return null;
  const letter=(id:string):Job=>({task:'pr_fan',approach:'letter',members:[id]});
  return bundled([...pair.map((id,i)=>({...letter(id),duoSync:{with:pair[1-i]!,video:true as const}})),
    ...s.members.filter(m=>!pair.includes(m.id)).map(m=>letter(m.id))]);
}
/** 고를 수 없는 이유(없으면 ''). 아픔 = 체력이 급한 일(sick) 선 이하. 휴가 · 외부 일정은 그날 칸이 고정이라 assignBlock이 막음. */
export function duoLock(s:GameState):string{
  if(s.members.length!==4)return TEXT.lock.members;
  const sick=s.members.find(m=>m.state.stamina<=(incidentDef('sick')?.t?.hard??0));
  return sick?render(TEXT.lock.sick,{이름:sick.name})??'':'';
}
/** 칸의 일이 어떤 활동인지(없으면 ''). */
export function duoActOf(j:Job):string{
  const tags=bundle(j).flatMap(x=>x.duoSync??[]);
  return !tags.length?'':tags.some(t=>t.video)?'duovideo':'duo';
}
/** 같은 일인지 가릴 때 쓰는 짝 · 종목 표시. */
export const duoSig=(j?:Job|null)=>j?JSON.stringify(bundle(j).map(x=>x.duoSync?[x.members,x.approach,x.duoSync.with]:0).filter(Boolean)):'[]';
