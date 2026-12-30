import { scheduleConflict, isHard } from './solo-career';
import { activeBrand, brandOffer, issueBrand, renewalCandidate, signBrand } from './project-brand';
import { queueRelease, publishDue } from './project-release';
import { fieldScene, fieldScore, respondField, type FieldChoice } from './project-field';
import { castingEncounter, appeal, recordRequest, bookedDate, bookedMember, castingBrief, confirmCasting, dates } from './project-casting';
export { bookedMember } from './project-casting';
import rules from '../../config/rules.json';
import type { GameState, MonthReport } from './model';
import { RULES, type Rules } from './config';
import { applyEvent } from './events';
import { note } from './story-mark';

const { preparation, projects } = rules.notebook.personalSettlement.value;
export const preparationOf = (id:string) =>
  Object.hasOwn(preparation,id) ? preparation[id as keyof typeof preparation] : undefined;

// 다음 달에 수행할 기본 외주. 계약을 확정할 때 기존 사건 장부에 대상과 귀속 월을 남긴다.
export function offerFor(st:GameState, month:number) {
  const debut = st.company.debutDay;
  if (typeof debut !== 'number' || !projects.length) return;
  const first = Math.floor((debut+1)/rules.idol.monthDays.value)+1;
  if (month < first) return;
  return projects[(month-first)%projects.length];
}
const market=rules.notebook.personalSettlement.value.casting;
type Offer=typeof projects[number];
const quoteKey=(month:number,id:string,member:string)=>`personal:quote:${month}:${id}:${member}:`;
export function quote(s:GameState,month:number,job:Offer,member:string) {
  const deal=job.id==='advert'?brandOffer(s,month,member):undefined;
  if(deal?.signed) return deal.fee;
  const key=quoteKey(month,job.id,member);
  const value=s.processed.find(k=>k.startsWith(key));
  return value?Number(value.slice(key.length)):job.fee;
}

const secondKey=(month:number)=>'personal:second:'+month+':';
export function offersFor(s:GameState,month:number) {
  const primary=offerFor(s,month);
  if(!primary) return [];
  const key=secondKey(month);
  const second=s.processed.find(k=>k.startsWith(key))?.slice(key.length);
  const extra=projects.find(p=>p.id===second);
  return extra?[primary,extra]:[primary];
}

// 제안 발송 때 후보별 견적과 재섭외를 고정한다. 과거 저장은 기본 계약액을 유지한다.
export function issueOffers(s:GameState,month:number) {
  const primary=offerFor(s,month);
  if(!primary || s.processed.includes('personal:issued:'+month)) return;
  const hits=s.processed.filter(k=>k.startsWith('personal:hit:'+month+':'))
    .map(k=>k.split(':')).filter(row=>s.members.some(m=>m.id===row[4]) && (row[3]!=='advert'||!activeBrand(s,month+1,row[4]!)))
    .sort((a,b)=>Number(b[5])-Number(a[5]));
  const renew=renewalCandidate(s,month);
  const second=renew && primary.id!=='advert'?'advert':hits.find(row=>row[3]!==primary.id)?.[3];
  const star=castingBrief(s,month,primary.id).request;
  const popular=appeal(s,primary.id,star)>=market.popularAt;
  const extra=second ?? (popular?projects.filter(p=>p.id!==primary.id && castingBrief(s,month,p.id).request===star)
    .sort((a,b)=>appeal(s,b.id,star)-appeal(s,a.id,star))[0]?.id:undefined);
  if(extra) s.processed.push(secondKey(month)+extra);
  for(const job of offersFor(s,month)){
    recordRequest(s,month,job.id,(job.id==='advert'?renew:undefined) ?? hits.find(row=>row[3]===job.id)?.[4]);
    for(const m of s.members){
      const premium=appeal(s,job.id,m.id)*market.feePremium/100;
      const single=Math.round(job.fee*(1+premium));
      s.processed.push(quoteKey(month,job.id,m.id)+single);
      if(job.id==='advert') issueBrand(s,month,m.id,single);
    }
  }
  s.processed.push('personal:issued:'+month);
}

/** DEC-220 섭외 메일: 정산을 마친 가장 최근 달의 제안. 마지막 참여일 전날까지 받을 수 있다(안 고르면 그냥 지나감). */
export function castingMail(st:GameState) {
  const rep=st.reports?.at(-1);
  if(!rep?.sheets?.length || rep.sheets.some(r=>!r.done) || (rep.topics && !rep.submit)) return;
  const offers=offersFor(st,rep.month);
  if(!offers.length) return;
  const until=rep.month*rules.idol.monthDays.value+Math.max(...dates)-2;
  return {rep,offers,until,open:st.day<=until};
}

/** 월말에 받은 다음 달 제안. 계약서에서 제공한 참여일만 대체일로 쓸 수 있다. */
export function projectAvailability(st:GameState, month:number, member:string, date:number, extra=false) {
  const day = month * RULES.idol.monthDays + date - 1;
  const other = bookedMember(st,month,!extra);
  const reserved = !!other && bookedDate(st,month,!extra) === date;
  const conflicts = scheduleConflict(st,member,[day]);
  const hard = reserved ? 'booked' : conflicts.find(c => isHard(c.kind))?.kind;
  const practice = !hard && conflicts.some(c=>c.kind==='practice');
  return { day, hard, practice };
}

// 배정 취소와 연습 유지는 다시 고를 수 있다. 제안별로 마지막 답만 만료 때 확정한다.
const skipKey = (month:number, extra:boolean) => 'personal:skip:'+month+':'+Number(extra)+':';
function clearSkip(st:GameState, month:number, extra:boolean) {
  const index=st.processed.findIndex(k=>k.startsWith(skipKey(month,extra)));
  if(index>=0) return st.processed.splice(index,1)[0];
}
export function skipConflict(st:GameState, month:number, member:string, day:number, extra:boolean) {
  const mail=castingMail(st);
  if(!mail?.open || month!==mail.rep.month || !mail.offers[Number(extra)] || bookedMember(st,month,extra)
    || !dates.includes(day) || !st.members.some(m=>m.id===member)) return false;
  const slot=projectAvailability(st,month,member,day,extra);
  if(slot.day<=st.day || (!slot.hard && !slot.practice)) return false;
  clearSkip(st,month,extra);
  st.processed.push(skipKey(month,extra)+(slot.hard?'cancel':'keep'));
  return true;
}
export function expireConflicts(st:GameState,R:Rules) {
  const month=st.reports?.at(-1)?.month;
  if(month===undefined || st.day!==month*R.idol.monthDays+Math.max(...dates)-2) return;
  for(const extra of [false,true]){
    const skip=clearSkip(st,month,extra);
    if(!skip || bookedMember(st,month,extra)) continue;
    if(skip.endsWith(':cancel')) note(st,R,'SOLO/conflict','cancel','hard');
    else note(st,R,'SOLO/conflict','keep','free');
  }
}
export function bookProject(st:GameState, month:number, member:string, day=dates[0]!,extra=false,exclusive=false,movedFrom?:number) {
  const mail=castingMail(st);
  const job=offersFor(st,month)[extra?1:0];
  if (!mail?.open || month!==mail.rep.month || !job || !st.members.some(m=>m.id===member)) return false;
  if(month*rules.idol.monthDays.value+day-1<=st.day) return false; // 지난 날(오늘 포함)로는 못 잡음
  if(exclusive && (job.id!=='advert' || !brandOffer(st,month,member))) return false;
  const slot=projectAvailability(st,month,member,day,extra);
  if(slot.hard) return false;
  const moved=movedFrom!==undefined && dates.includes(movedFrom) && movedFrom!==day && projectAvailability(st,month,member,movedFrom,extra).hard;
  if(!confirmCasting(st,month,job.id,member,day,RULES,extra)) return false;
  clearSkip(st,month,extra);
  if(moved) note(st,RULES,'SOLO/conflict','move','hard');
  if(slot.practice) note(st,RULES,'SOLO/conflict','swap','free');
  if(exclusive) signBrand(st,month,member);
  if(job.id==='advert' && member==='T20' && !st.four?.ad && st.opening?.flow==='fixed4'){
    const adult=(st.members.find(m=>m.id===member)?.age ?? 0)>=19;
    if(adult && !exclusive && st.members.some(m=>m.id==='T01') && slot.day>=st.day+2 &&
        !st.processed.some(x=>/^personal:release:\d+:advert:T20:/.test(x))){
      (st.four??={}).ad={month,extra,shoot:slot.day,status:'pending',fee:quote(st,month,job,member),
        partnerFee:activeBrand(st,month,'T01') || scheduleConflict(st,'T01',[slot.day]).some(c=>isHard(c.kind)) ? 0 : quote(st,month,job,'T01')};
    }
  }
  note(st,RULES,`JOB/${job.id}/cast`,member,'assign'); note(st,RULES,`JOB/${job.id}/cast`);
  if(job.id==='advert')note(st,RULES,`JOB/${job.id}/cast`,exclusive?'exclusive':'single','contract');
  return true;
}

export function projectsFor(st:GameState, month:number) {
  return offersFor(st,month-1).flatMap((offer,index)=>{
    const extra=index===1;
    const member=bookedMember(st,month-1,extra);
    if(!member || !st.members.some(m=>m.id===member)) return [];
    const project={...offer,member,extra,date:bookedDate(st,month-1,extra),fee:quote(st,month-1,offer,member)};
    const ad=st.four?.ad;
    if(!ad || offer.id!=='advert' || ad.month!==month-1 || extra!==ad.extra || member!=='T20') return [project];
    if(ad.status==='lost'||ad.status==='declined') return [];
    if(ad.status==='solo') return ad.signed==null && st.day>=ad.shoot ? [] : [{...project,fee:Math.round(ad.fee/2)}];
    if(ad.status==='duo') return [project,{...project,member:'T01',fee:ad.partnerFee,cost:0}];
    return [project];
  });
}

export function postProject(st:GameState, month:number, R:Rules) {
  for(const job of projectsFor(st,month)){
    const ad=st.four?.ad;
    const revised=job.id==='advert' && ad?.month===month-1 && ad.extra===job.extra && ad.status!=='pending';
    if(revised && !st.processed.includes('personal:work:'+ad.shoot)) continue;
    const partner=revised && job.member==='T01';
    applyEvent(st, {id:'personal:pay:'+month+(job.extra?':extra':'')+(partner?':T01':''),day:st.day,minute:st.minute,kind:'personal_project',
      deltas:[{kind:'company',key:'balance',cat:'개인 활동 · '+job.title,by:job.fee},
        ...(job.cost ? [{kind:'company' as const,key:'balance' as const,cat:'개인 경비 · '+job.expense,by:-job.cost}] : [])],
      contacts:[],memories:[]},R);
  }
}

// 회사 장부에는 합계만 유지한다. 멤버별 실비는 해당 날짜의 레슨 결제 기록으로 대조한다.
export function lessonFees(st:GameState, from:number, total:number) {
  const fees = new Map<string,number>();
  if (!total) return fees;
  const start = st.reports?.at(-1)?.day;
  for (const item of st.processed) {
    if (!item.startsWith('lessonFee:')) continue;
    const [,day,cost,people] = item.split(':');
    if (!people || Number(day)<from || (start!==undefined && Number(day)<=start) || Number(day)>st.day) continue;
    for (const id of people.split('+')) fees.set(id,(fees.get(id)??0)+Number(cost));
  }
  return fees;
}

export function firstPaid(st:Pick<GameState,'processed'>,rep:Pick<MonthReport,'month'>,member:string) {
  return st.processed.includes(`m${rep.month}:settle:${member}:black`);
}

// 하루 단위와 공백기 일괄 진행이 같은 날짜를 사용한다. 계약금은 월말에만 기장한다.
export function assignmentAt(st:GameState, day:number) {
  const period=rules.idol.monthDays.value;
  const month=Math.floor(day/period);
  if (!dates.includes(day%period+1)) return;
  const job=projectsFor(st,month+1).find(j=>j.date===day%period+1);
  if (!job) return;
  return {...job,day,name:st.members.find(m=>m.id===job.member)!.name,brief:castingBrief(st,month,job.id)};
}
export function currentField(s:GameState) {
  return fieldScene(s,assignmentAt(s,s.day));
}

export function chooseField(s:GameState,day:number,choice:FieldChoice) {
  return s.day===day && respondField(s,currentField(s),choice);
}

// 전날 실제로 끝난 계약의 선택을 한 번만 이어 쓴다. 관계 효과는 선택 시 이미 적용됐다.
function sendCastingFollowup(st:GameState) {
  const day=st.day-1;
  if(day<0 || !dates.includes(day%rules.idol.monthDays.value+1)) return;
  const id='personal:followup:'+day;
  if(st.processed.includes(id) || !st.processed.includes('personal:work:'+day)) return;
  const job=assignmentAt(st,day);
  if(!job) return;
  const month=Math.floor(day/rules.idol.monthDays.value);
  const scene=castingEncounter(st,month,job.extra);
  if(!scene?.followup || !st.members.some(m=>m.id===scene.peer)) return;
  const {sender,lines}=scene.followup;
  st.processed.push(id);
  lines.forEach((text,i)=>st.inbox.push({id:id+':'+i,day:st.day,minute:st.minute,channel:'dm',
    from:sender,to:'manager',text,read:false}));
}

export function completeAssignment(st:GameState) {
  publishDue(st);
  sendCastingFollowup(st);
  const job=assignmentAt(st,st.day);
  if (!job) return;
  const id='personal:work:'+st.day;
  if (st.processed.includes(id)) return;
  st.processed.push(id);
  const m=st.members.find(row=>row.id===job.member)!;
  const skill=market.performanceSkill[job.id as keyof typeof market.performanceSkill] as keyof typeof m.skills;
  const score=(m.skills[skill]+appeal(st,job.id,m.id))/2+fieldScore(st,st.day);
  const hit=score>=market.performanceAt;
  queueRelease(st,job.id,m.id,score);
  if(st.four?.ad?.status==='duo' && st.four.ad.shoot===st.day && job.id==='advert'){
    const partner=st.members.find(row=>row.id==='T01');
    if(partner) queueRelease(st,job.id,partner.id,(partner.skills[skill]+appeal(st,job.id,partner.id))/2);
  }
  const month=Math.floor(st.day/rules.idol.monthDays.value)+1;
  if(hit) st.processed.push(`personal:hit:${month}:${job.id}:${m.id}:${score}`);
  st.inbox.push({id,day:st.day,minute:st.minute,channel:'dm',from:job.member,to:'manager',text:job.brief.result+(hit?' 끝나고 다음 일정도 물어보셨어요.':''),read:false});
  st.log.push({day:st.day,minute:st.minute,eventId:id,text:job.name+' · '+job.title+' 완료'});
}
