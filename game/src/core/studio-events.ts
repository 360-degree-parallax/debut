import {nightDays,unlocked} from './career-scenes';
import {assignmentAt} from './personal-settlement';
import {weekday} from './calendar';
import {personalDay} from './week-plan';
import {drillOn} from './opening';
import {dueReviews} from './wordReview';
import type { GameState } from './model';
import type { Rules } from './config';
import { currentPromise } from './fandom-promise';
import { drawStory } from './weekly-missions';
import { participants, ST, type StudioState } from './studio';
import raw from '../../config/rules.json';
import stories from '../../data/studio-events.json';

export const limits=raw.studioEvents.value;
export const catalog=stories;
type Row=StudioState['receipts'][number];
// delay: 이 선택의 재회가 열리기까지 필요한 최소 일수(부모 사건 날짜 기준). 배송·인화·수선처럼 시간이 걸려야 하는 재회만 적는다.
type Option={label:string;result:string;later:string;delay?:number};
export type Entry={
  id:string;day:number;source:string;lead:string;cast:string[];
  title:string;body:string;parent?:string;options?:Option[];answer?:number;
};
const failed=(r:Row)=>r.grade==='fail'||r.grade==='botch';
export const tonight=(s:GameState)=>s.studio?.stories?.find(e=>e.day===s.day);
const present=(s:GameState,id:string)=>s.members.some(m=>m.id===id);
const team=(s:GameState,r:Row)=>participants(s,{task:r.task,approach:r.approach??'',members:r.members});
const same=(a:string[],b:string[])=>a.length===b.length&&a.every(id=>b.includes(id));

// 한 명만 남으면 그 멤버의 숙소 개인 편은 두 편뿐이다. 같은 주에 재회까지 소진하지 않는다.
function reserveReunion(s:GameState,parent:Entry|undefined){
  const week=Math.floor(s.day/7);
  return !!parent&&s.members.length===1&&s.firstWeek08&&s.company.debutDay==null&&
    week>=limits.firstWeek-1&&week<11&&parent.day>=week*7&&parent.day+limits.followDays>=(week+1)*7;
}

// 완료 기록이 모두 모인 정산 시점에 하루 한 번만 결정한다. 기존 강제 사건과 예약이 먼저다.
export function candidates(s:GameState,R:Rules):Entry[]{
  const w=s.studio,day=s.day;
  if(!w||(!w.mission&&(s.company.debutDay==null||s.opening?.flow!=='fixed4'))||w.week+1<limits.firstWeek||w.week!==Math.floor(day/7)||w.started!==day||
    s.phase!=='night'||s.running||s.queue.length||tonight(s)||currentPromise(s)||
    s.incidents.some(i=>i.status==='open'&&(i.blocking||i.day===day))||
    w.checkIn?.day===day||w.requests?.some(x=>[x.day,x.end,x.reunion].includes(day)))return [];
  const log=w.stories??[];
  const regular=log.filter(e=>!e.source.startsWith('visit/')),last=regular.at(-1);
  const week=regular.filter(x=>Math.floor(x.day/7)===w.week);
  if(week.length>=limits.weekly||(last&&day-last.day<=limits.cooldownDays))return [];
  const allowChoice=week.filter(e=>e.options).length<limits.choices;
  const rows=w.receipts.filter(r=>r.day===day);
  const seen=new Set(log.map(e=>e.id));
  const pool:Entry[]=[];
  for(const def of catalog){
    const parent=log.find(e=>e.id===def.id);
    if(!parent&&!unlocked(s,nightDays[def.id]))continue;
    const id=parent?def.id+'/after':def.id;
    if(seen.has(id)||(!parent&&!allowChoice))continue;
    if(nightDays[def.id]!==undefined&&w.jobs.some(j=>j.task==='care_leave'))continue;
    const answer=parent?.answer===undefined?undefined:parent.options?.[parent.answer];
    if(parent&&(!answer||day-parent.day>limits.followDays||day-parent.day<(answer.delay??0)))continue;
    if(def.approach==='dorm'&&reserveReunion(s,parent))continue;
    if(def.id==='W04'&&s.members.length<2)continue;
    if(def.public&&!s.feed?.posts.some(p=>p.kind==='official'&&p.at<=day*1440+s.minute))continue;
    const lead=def.lead,need=def.cast??[];
    // cast: 그 자리에 모두 있어야 하는 멤버. 숙소 편은 넷(공통) · 두 명(조합)이 실제 참여자여야 한다.
    if(need.some(m=>!present(s,m)))continue;
    if(lead&&(!present(s,lead)||!s.rel.mgr[lead]))continue;
    // 예비 열쇠를 맡기는 대화는 서로 신뢰가 쌓인 뒤에만.
    if(def.trust&&(!lead||!s.rel.mgr[lead]?.high?.rapport))continue;
    const row=rows.find(r=>{
      if(!def.tasks.includes(r.task)||failed(r)||(def.approach&&r.approach!==def.approach))return false;
      if(def.clip&&!['넷이 끝까지 나온 영상','네 명 합동 촬영 완료'].includes(r.note))return false;
      const cast=team(s,r);
      return (!lead||cast.includes(lead))&&need.every(m=>cast.includes(m))&&cast.every(m=>present(s,m))&&
        (!parent||same(parent.cast,cast));
    });
    if(!row)continue;
    pool.push({id,day,lead:lead??def.id,source:row.id,cast:team(s,row),title:def.title,
      body:answer?.later??def.body,parent:parent?.id,options:parent?undefined:def.options});
  }
  // 첫 대화와 후속을 별도 사건으로 취급한다. 두 사람의 동시 참여 시간만 센다.
  ST.pairs.forEach((p,i)=>{
    if(!present(s,p.a)||!present(s,p.b)||w.jobs.some(j=>j.task==='care_leave'&&j.members.some(m=>m===p.a||m===p.b)))return;
    const key='pair/'+i;
    const prior=log.find(e=>e.id===key);
    const again=!!prior||!!w.history?.includes(i);
    const id=again?key+'/after':key;
    if(seen.has(id)||(prior&&day-prior.day>limits.followDays))return;
    const together=rows.filter(r=>r.parallel[p.a]===p.mode&&r.parallel[p.b]===p.mode);
    if(!together.length||together.reduce((n,r)=>n+r.minutes,0)<R.studio.pairMinutes)return;
    pool.push({id,day,source:together.at(-1)!.id,lead:p.a,cast:[p.a,p.b],title:'연습실에서',
      parent:again?key:undefined,body:again?p.again.replace('어제 보낸','전에 보낸'):p.text});
  });
  return pool;
}

// 편집상 주된 분위기. 저장된 구판·미분류 사건도 추첨에서 빠지지 않는다.
const tones: Partial<Record<string,string>> = {
  W01:'comic', W02:'practice', W03:'daily', W04:'daily', W05:'daily', W06:'uneasy',
  W07:'daily', W08:'practice', W09:'comic', W10:'comic', W11:'daily', W12:'practice',
  W13:'daily', W14:'daily', W15:'comic',
  W16:'comic', H02:'comic', H03:'comic', H04:'daily', H05:'comic', H06:'daily',
  H07:'daily', H08:'daily', H09:'daily', H10:'comic', H11:'daily', H12:'daily',
  H13:'practice', H14:'comic', H15:'daily', H16:'comic', H17:'comic', H18:'comic',
  H19:'daily', H20:'comic',
  S01:'comic', T01:'daily', D01:'comic', J01:'uneasy',
  'pair/0':'comic', 'pair/1':'practice', 'pair/2':'practice',
  'pair/3':'daily', 'pair/4':'comic', 'pair/5':'practice',
};
export const storyTone=(e:Entry)=>tones[e.parent??e.id];

export function selectStory(s:GameState,R:Rules){
  const w=s.studio;
  if(!w)return;
  const pool=candidates(s,R);
  return pickStory(s,pool,w.mission?.slate.seed??s.rng);
}
function pickStory(s:GameState,pool:Entry[],seed:number){
  const w=s.studio!;
  if(!pool.length)return;
  const log=w.stories??[],counts=new Map<string,number>();
  for(const e of log)counts.set(e.lead,(counts.get(e.lead)??0)+1);
  const key=[seed,Math.floor(s.day/7),w.mission?.selected,s.day,...pool.map(e=>e.source)].join('/');
  // 후속끼리의 순서와 원래 추첨 키는 보존한다. 다른 분위기의 첫 장면이 있을 때만 조정.
  const last=log.at(-1);
  const tone=last&&storyTone(last);
  const vary=!!tone&&!pool.some(e=>e.parent)&&pool.some(e=>storyTone(e)!==tone);
  const pick=drawStory(key,pool.map(e=>({id:e.id,lead:e.lead,eligible:true,followUp:!!e.parent,
    toneWeight:vary&&storyTone(e)===tone?limits.repeatToneWeight:1})),
    new Set(log.map(e=>e.id)),counts,last?.lead);
  return pool.find(e=>e.id===pick?.id);
}
export function openStory(s:GameState,R:Rules){
  const e=selectStory(s,R);
  if(e)(s.studio!.stories??=[]).push(structuredClone(e));
  return e;
}
export function answerStory(s:GameState,id:string,source:string,index:number){
  const weekly=s.week?.phase==='summary';
  const e=weekly?weekStory(s):tonight(s);
  if((!weekly&&s.phase!=='night')||!e||e.id!==id||e.source!==source||e.answer!==undefined||
    !Number.isInteger(index)||!e.options?.[index])return false;
  e.answer=index;
  return true;
}

// 정규 업무 카드가 없는 평일에만 퇴근 후 숙소 이야기를 선택할 수 있다.
// 업무 영수증을 만들지 않는다. 같은 원고의 두 진입 경로는 이력과 선택을 공유한다.
function visit(s:GameState,R:Rules):Entry|undefined{
  const w=s.studio,day=s.day,week=Math.floor(day/7);
  if(!w||!s.firstWeek08||s.opening?.flow!=='fixed4'||s.company.debutDay!=null||
    week+1<limits.firstWeek||week>=12||personalDay(s)||s.phase!=='night'||s.running||s.queue.length||
    tonight(s)||currentPromise(s)||s.incidents.some(i=>i.status==='open'&&(i.blocking||i.day===day))||
    w.checkIn?.day===day||w.requests?.some(x=>[x.day,x.end,x.reunion].includes(day)))return;
  const drill=drillOn(s)&&s.results.some(c=>c.day===day&&c.work?.task===R.opening.drill.task);
  const regular=w.week===week&&w.started===day&&w.mission&&w.receipts.some(r=>r.day===day);
  if(!regular&&!drill)return;
  if(regular?w.jobs.some(j=>j.task==='care_leave'):s.results.some(c=>c.day===day&&c.work?.task==='care_leave'))return;
  const cast=s.members.map(m=>m.id);
  if(!cast.length||cast.some(id=>!['T01','T02','T03','T20'].includes(id)))return;
  const log=w.stories??[],start=week*7;
  const count=log.filter(e=>e.day>=start).length+(s.duo??[]).filter(e=>e.day>=start).length+
    (w.requests??[]).flatMap(r=>[r.day,r.end,r.reunion]).filter(d=>d!==undefined&&d>=start).length+
    Number((w.checkIn?.day??-1)>=start);
  const target=week>=8?limits.lateVisitTarget:limits.visitTarget;
  if(count>=target)return;
  const pool:Entry[]=[];
  for(const def of catalog){
    if(def.approach!=='dorm'||!def.tasks.includes('rest_dorm'))continue;
    if(def.cast?.some(id=>!cast.includes(id))||(def.lead&&!cast.includes(def.lead)))continue;
    const parent=log.find(e=>e.id===def.id);
    if(!parent&&!unlocked(s,nightDays[def.id]))continue;
    const id=parent?def.id+'/after':def.id;
    if(log.some(e=>e.id===id)||reserveReunion(s,parent))continue;
    const answer=parent?.answer===undefined?undefined:parent.options?.[parent.answer];
    if(parent&&(!answer||!same(parent.cast,cast)||day-parent.day>limits.followDays||
      day-parent.day<Math.max(1,answer.delay??0)))continue;
    pool.push({id,day,source:'visit/'+day,cast,lead:def.lead??def.id,title:def.title,
      body:answer?.later??def.body,parent:parent?.id,options:parent?undefined:def.options});
  }
  // 결원이 생기면 남은 개인·조합 편수를 남은 주에 배분한다. 기한이 임박한 재회는 넘기지 않는다.
  if(cast.length<4){
    const remaining=pool.reduce((n,e)=>n+(e.parent?1:2),0);
    const urgent=pool.some(e=>e.parent&&log.some(p=>p.id===e.parent&&p.day+limits.followDays<start+7));
    if(!urgent&&remaining<12-week)return;
    if(!urgent&&count>=Math.ceil(remaining/(12-week)))return;
  }
  const together=pool.filter(e=>e.parent||catalog.find(d=>d.id===e.id)?.cast?.length===4);
  return pickStory(s,together.length?together:pool,w.mission?.slate.seed??s.rng);
}

export function selectEvening(s:GameState,R:Rules){
  if(personalDay(s)||dueReviews(s).length)return;
  return selectStory(s,R)??visit(s,R);
}
export function openEvening(s:GameState,R:Rules){
  const e=selectEvening(s,R);
  if(e)(s.studio!.stories??=[]).push(structuredClone(e));
  return e;
}

// 공백기에는 주간 결산에서 한 번만 읽는다. 주간 행동을 업무 영수증으로 바꾸지 않는다.
export function weekStory(s:GameState){
  const w=s.week;
  return w?.phase==='summary'?s.studio?.stories?.find(e=>e.source.startsWith('week/')&&w.days.includes(e.day)):undefined;
}

export function selectWeekStory(s:GameState):Entry|undefined{
  const w=s.week,log=s.studio?.stories??[];
  if(!w||w.phase!=='summary'||!s.studio||weekStory(s)||s.company.debutDay==null||
    s.opening?.flow!=='fixed4'||currentPromise(s)||dueReviews(s).length||
    s.incidents.some(i=>i.status==='open'&&i.blocking))return;
  const team=s.members.map(m=>m.id);
  if(!team.length||team.some(id=>!['T01','T02','T03','T20'].includes(id)))return;
  const pool:Entry[]=[];
  for(const def of catalog){
    const offset=nightDays[def.id];
    if(offset===undefined||def.id==='W15')continue;
    const parent=log.find(e=>e.id===def.id);
    const answer=parent?.answer===undefined?undefined:parent.options?.[parent.answer];
    if(parent&&(!answer||log.some(e=>e.parent===def.id)))continue;
    for(const {day,done} of w.routine){
      if(!w.days.includes(day)||day>=s.day||(s.calendar?weekday(day,s.calendar):day%7)>=5||
        !unlocked(s,offset,day)||w.incidents.some(i=>i.day===day&&i.major)||
        log.some(e=>Math.abs(day-e.day)<=limits.cooldownDays)||
        parent&&(day-parent.day>limits.followDays||day-parent.day<Math.max(1,answer?.delay??0)))continue;
      const field=assignmentAt(s,day);
      const action=w.slots.find(r=>r.status==='done'&&r.days.at(-1)===day&&
        r.grade!=='fail'&&r.grade!=='botch'&&r.target.length===1&&
        (def.id==='W14'?r.action==='s_promise':r.action==='s_walk'||r.action==='r_talk'));
      let cast:string[];
      if(def.approach==='dorm'){
        if(!team.every(id=>done[id])||!team.some(id=>done[id]!=='P'))continue;
        cast=team;
      }else if(def.id==='W05'){
        if(!field||!['acting','advert'].includes(field.id)||!s.processed.includes('personal:work:'+day))continue;
        cast=[field.member];
      }else{
        if(!action)continue;
        cast=action.target;
      }
      if(!cast.every(id=>team.includes(id))||def.cast?.some(id=>!cast.includes(id))||
        def.lead&&!cast.includes(def.lead)||parent&&!same(parent.cast,cast))continue;
      pool.push({id:parent?def.id+'/after':def.id,source:'week/'+day,day,lead:def.lead??def.id,
        cast:[...cast],title:def.title,body:answer?.later??def.body,parent:parent?.id,
        options:parent?undefined:def.options});
      break;
    }
  }
  // 실제로 완료한 개인 촬영·면담은 숙소보다 기회가 적다. 재회는 기한 순이다.
  const due=(e:Entry)=>log.find(p=>p.id===e.parent)?.day??Number.MAX_SAFE_INTEGER;
  const dorm=(e:Entry)=>Number(catalog.find(d=>d.id===(e.parent??e.id))?.approach==='dorm');
  return pool.sort((a,b)=>due(a)-due(b)||dorm(a)-dorm(b)||
    nightDays[a.parent??a.id]!-nightDays[b.parent??b.id]!)[0];
}
export function openWeekStory(s:GameState,id:string,source:string){
  const e=selectWeekStory(s);
  if(e?.id!==id||e.source!==source)return;
  (s.studio!.stories??=[]).push(structuredClone(e));
  return e;
}
