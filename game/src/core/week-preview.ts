import {rememberDiscovery} from './discovery';
import {rubric} from './life/rubric'
import {bandGains,partsOf} from './gain-band';
import {duoDone,duoOrder} from './duo-practice';
// 주간 일정 예상(DEC-196). 「평소대로 했을 때」: 이번 주에 넣은 모든 칸을 성공 결과로 순서대로 이어 계산한다
// (앞 칸의 성장 · 체력이 뒤 칸에 반영, 밤 회복은 실제 규칙). 저장 상태는 복사본만 바꾸고 난수를 쓰지 않는다.
// 성장 한계(potential.ceiling)와 성공 확률은 돌려주는 값에 넣지 않는다. 화면 · 브라우저 API를 쓰지 않는다.
import type {Rules,Fixture} from './config';
import type {GameState,SkillId,TaskOrder} from './model';
import {SKILLS} from './model';
import type {Rng} from './rng';
import {resolveOrder} from './activity';
import {nightRecovery,recoveryGrowth} from './day';
import {shapeTaskResult,recordTaskDone,familiarNight} from './raising';
import {applyEvent} from './events';
import {exam} from './month-exam';
import {dayJobs,bundle,timetable} from './week-grid';
import {BLOCKS} from './week-blocks';
import type {StudioState} from './studio';

export interface PreviewMember{id:string;skills:Record<SkillId,number>;stamina:number;mental:number;motivation:number}
export interface PreviewSnap{
  /** 평가가 실제로 쓰는 본업 평균(원래 단위, month-exam) */
  average:number;
  /** 팀워크 · 라이브 · 무대 부족으로 오른 기준(준비도 예상용, life/rubric) */
  extra:number;
  popularity:number;fandom:number;opinion:number;
  /** 매니저와의 호감도 평균 · 회사 자금 */
  chemi:number;balance:number;
  members:PreviewMember[];
}
export interface WeekPreview{
  now:PreviewSnap;
  /** 이번 주를 다 마친 뒤 */
  after:PreviewSnap;
  /** BLOCKS 순서. 남은 날이 없으면 null */
  blocks:({before:PreviewSnap;after:PreviewSnap}|null)[];
  /** 첫날(오늘)의 오전 · 오후 한 칸씩(아침 세부, DEC-319) */
  halves:Partial<Record<'am'|'pm'|'eve',{before:PreviewSnap;after:PreviewSnap}>>;
}

/** 지금 목표인 평가가 쓰는 점수(month-exam): 데뷔 평가면 데뷔조 인원 상위, 월말은 전원 본업 평균. */
export function evalAverage(s:GameState,R:Rules):number{return exam(s,R).avg}

export function snapOf(s:GameState,R:Rules):PreviewSnap{
  const near=s.members.map(m=>s.rel.mgr[m.id]?.chemi??0);
  return {extra:rubric(s,R).extra,average:evalAverage(s,R),popularity:s.group.popularity,fandom:s.group.fandom,opinion:s.group.opinion,chemi:near.reduce((n,x)=>n+x,0)/Math.max(1,near.length),balance:s.company.balance,
    members:s.members.map(m=>({id:m.id,skills:Object.fromEntries(SKILLS.map(k=>[k,m.skills[k]])) as Record<SkillId,number>,stamina:m.state.stamina,mental:m.state.mental,motivation:m.state.motivation}))};
}

// 예상은 판정을 하지 않으므로 난수가 필요 없다. 실수로 쓰면 바로 알 수 있게 막는다.
const noRng={int:()=>{throw new Error('week-preview: rng')},next:()=>{throw new Error('week-preview: rng')}} as unknown as Rng;

// 예상에서는 성장 한계에서 끊지 않는다. 끊긴 값이 보이면 한계가 그대로 드러남.
// 성장량 자체는 실제 규칙 그대로이고, 저장에 반영되는 값은 applyEvent가 한계를 지킨다.
function applyUncapped(st:GameState,ev:Parameters<typeof applyEvent>[1],R:Rules){
  const rows=new Map<string,{id:string;skill:SkillId;to:number}>();
  for(const d of ev.deltas)if(d.kind==='skill'&&d.by>0){
    const m=st.members.find(x=>x.id===d.member);
    if(!m)continue;
    const key=d.member+':'+d.skill,row=rows.get(key)??{id:d.member,skill:d.skill,to:m.skills[d.skill]};
    row.to+=d.by;rows.set(key,row);
  }
  applyEvent(st,ev,R);
  for(const row of rows.values())st.members.find(x=>x.id===row.id)!.skills[row.skill]=Math.min(100,row.to);
}

export function previewWeek(s:GameState,w:StudioState,R:Rules,F:Pick<Fixture,'dailyRecovery'>):WeekPreview{
  return simulate(s,w,R,F,5).out;
}
/** 그 요일 하루의 변화(previewWeek의 blocks[b]와 같은 값). 뒤 요일은 셈하지 않아 후보를 여럿 견줄 때 빠르다 */
export function previewDay(s:GameState,w:StudioState,R:Rules,F:Pick<Fixture,'dailyRecovery'>,b:number):WeekPreview['blocks'][number]{
  return simulate(s,w,R,F,b+1).out.blocks[b]!;
}
/** 오늘 하루만, 오전 · 오후로 나눠 본 변화 */
export function previewToday(s:GameState,w:StudioState,R:Rules,F:Pick<Fixture,'dailyRecovery'>):WeekPreview['halves']{
  return simulate(s,w,R,F,s.day%7+1).out.halves;
}
/** 편집본대로 앞 요일을 마쳤다고 본 그날 아침 상태(복사본). 추천(익숙함 · 호흡 · 체력)이 앞 요일을 반영하게 함. */
export function previewBefore(s:GameState,w:StudioState,R:Rules,F:Pick<Fixture,'dailyRecovery'>,day:number):GameState{
  return simulate(s,w,R,F,day).st;
}
function simulate(s:GameState,w:StudioState,R:Rules,F:Pick<Fixture,'dailyRecovery'>,until:number):{out:WeekPreview;st:GameState}{
  const st=structuredClone(s),week=structuredClone(w);
  st.studio=week;
  const now=snapOf(st,R);
  const blocks:WeekPreview['blocks']=BLOCKS.map(()=>null),halves:WeekPreview['halves']={};
  const today=s.day%7,weekStart=s.day-today;
  // 다른 주의 편집본(다음 주 미리 짜기)은 월요일부터
  const first=week.week*7===weekStart?today:0;
  // 오늘 일이 이미 돌았으면(밤) 오늘은 건너뜀
  const todayDone=week.week*7===weekStart&&s.phase==='night';
  st.day=week.week*7+first;
  for(let day=first;day<5;day++){
    if(day>first){nightRecovery(st,R,F);familiarNight(st,R);st.day++;}
    if(day>=until)break;
    if(day===first&&todayDone)continue;
    const b=BLOCKS.findIndex(x=>(x.days as readonly number[]).includes(day));
    const before=blocks[b]?.before??snapOf(st,R);
    const used=new Set<string>(),dayStart=structuredClone(st);
    timetable(dayJobs(week,day),R).forEach(({job,start},i)=>{
      const slot:'am'|'pm'|'eve'=start<R.hand.slotMinutes.am?'am':start<R.hand.slotMinutes.am+R.hand.slotMinutes.pm?'pm':'eve';
      const from=day===first?halves[slot]?.before??snapOf(st,R):undefined;
      bundle(job).forEach((x,k)=>{
        const order:TaskOrder={uid:`preview:${day}:${i}:${k}`,task:x.task,approach:x.approach,members:[...x.members],individual:x.individual,
          ...(x.shortform?{shortform:true}:{}),...(x.share?{share:x.share}:{}),...(x.duoSync?{duoSync:duoOrder(dayStart,x)}:{}),...(x.ending?{ending:x.ending}:{}),...(k?{concurrent:true}:{})};
        if(!k&&!used.has(slot)){order.slot=slot;used.add(slot)}
        const res=resolveOrder(st,order,st.minute,noRng,R,'success');
        shapeTaskResult(st,res,R);
        bandGains(res.event.deltas,res.def.id,R,partsOf(order,st.members.length),order);
        recoveryGrowth(st,res,R);
        applyUncapped(st,res.event,R);
        rememberDiscovery(st,res.discovery);
        duoDone(st,R,order); // 복사본에만 반영
        recordTaskDone(st,res,R);
      });
      if(from)halves[slot]={before:from,after:snapOf(st,R)};
    });
    blocks[b]={before,after:snapOf(st,R)};
  }
  return {out:{now,after:snapOf(st,R),blocks,halves},st};
}
