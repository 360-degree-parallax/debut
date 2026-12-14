import { bookedDate, bookedMember, castingBrief, confirmCasting, dates } from './project-casting';
export { bookedMember } from './project-casting';
import rules from '../../config/rules.json';
import type { GameState, MonthReport } from './model';
import type { Rules } from './config';
import { applyEvent } from './events';

const { preparation, projects } = rules.notebook.personalSettlement.value;
export const preparationOf = (id:string) =>
  Object.hasOwn(preparation,id) ? preparation[id as keyof typeof preparation] : undefined;

// 다음 달에 수행할 외주 한 건. 계약을 확정할 때 기존 사건 장부에 대상과 귀속 월을 남긴다.
export function offerFor(st:GameState, month:number) {
  const debut = st.company.debutDay;
  if (typeof debut !== 'number' || !projects.length) return;
  const first = Math.floor((debut+1)/rules.idol.monthDays.value)+1;
  if (month < first) return;
  return projects[(month-first)%projects.length];
}
export function bookProject(st:GameState, month:number, member:string, day=dates[0]!) {
  const rep = st.reports?.find(r=>!r.closed);
  if (!rep || month!==rep.month || !rep.sheets?.length || rep.sheets.some(r=>!r.done) ||
      (rep.topics && !rep.submit) || !offerFor(st,month) || bookedMember(st,month) ||
      !st.members.some(m=>m.id===member)) return false;
  return confirmCasting(st,month,offerFor(st,month)!.id,member,day);
}

export function projectFor(st:GameState, month:number) {
  const member = bookedMember(st,month-1);
  const offer = offerFor(st,month-1);
  if (!offer || !member || !st.members.some(m=>m.id===member)) return;
  return {...offer,member};
}

// 이미 기록한 외주 매출은 그룹 공동 배분 대상에서 제외한다.
export function postProject(st:GameState, month:number, R:Rules) {
  const job = projectFor(st,month);
  if (!job) return;
  applyEvent(st, {id:'personal:pay:'+month,day:st.day,minute:st.minute,kind:'personal_project',
    deltas:[{kind:'company',key:'balance',cat:'개인 활동 · '+job.title,by:job.fee},
      ...(job.cost ? [{kind:'company' as const,key:'balance' as const,cat:'개인 경비 · '+job.expense,by:-job.cost}] : [])],
    contacts:[],memories:[]},R);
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
  if (day%period+1!==bookedDate(st,month)) return;
  const job=projectFor(st,month+1);
  if (!job) return;
  return {...job,day,name:st.members.find(m=>m.id===job.member)!.name,brief:castingBrief(st,month,job.id)};
}
export function completeAssignment(st:GameState) {
  const job=assignmentAt(st,st.day);
  if (!job) return;
  const id='personal:work:'+st.day;
  if (st.processed.includes(id)) return;
  st.processed.push(id);
  st.inbox.push({id,day:st.day,minute:st.minute,channel:'dm',from:job.member,to:'manager',text:job.brief.result,read:false});
  st.log.push({day:st.day,minute:st.minute,eventId:id,text:job.name+' · '+job.title+' 완료'});
}
