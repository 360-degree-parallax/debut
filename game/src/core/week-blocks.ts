// 주간 일정 A+B(2026-12-17 사용자 채택, 09-handoff/weekly-ab.md).
// 화면의 평일 3블록(월·화 / 수·목 / 금) 선택을 실제 날짜의 오전·오후 일정(calendar · afternoons · 오늘 jobs)으로
// 바꾸는 곳은 여기 한 군데다. 실행 · 판정 · 비용 · 보상은 기존 일 단위 엔진(studio · day · week-plan)을 그대로 쓴다.
// 화면 · 브라우저 API를 쓰지 않는다.
import type {GameState,SkillId} from './model';
import type {Rules} from './config';
import {bestFocus} from './recommend';
import {SKILL_LABEL} from './labels';
import {won} from './ledger';
import {taskDef,approachOf,approachOpen,approachLock} from './tasks';
import {blockOfferTask,programsFor} from './hand';
import {debutedNow} from './life';
import {tierAtLeast} from './recognition-state';
import {TRIP} from './weekly-missions';
import {project} from './plan-tools';
import {arrange,board,scheduleName} from './week-ac';
import {WORK_TASK,workCardLock,workCardShown,workJob} from './member-work';
import MW_TEXT from '../../data/member-work.json';
import {bundle,dayJobs,replaceJob,timetable} from './week-grid';
import {editCost} from './week-plan';
import {issue,jobCost,participants,proposals,rest,routine,type Job,type StudioState} from './studio';
import {preDebutKey} from './effects';
import {CARE,careId,fitMinutes,isCare,type CareId} from './care';
import DUO_PRACTICE_TEXT from '../../data/duo-practice.json'; // 서로 부르는 파일이 많아, 글은 파일에서 바로 읽음(불러오는 순서와 무관하게)
import {duoActOf,duoJob,duoLock,recommendDuo,videoJob,videoPairs,type DuoPlan} from './duo-practice';

export type Focus='vocal'|'dance'|'rap'|'charm';
export const FOCI:Focus[]=['vocal','dance','rap','charm'];
export const FOCUS_LABEL:Record<Focus,string>={vocal:SKILL_LABEL.vocal,dance:SKILL_LABEL.dance,rap:SKILL_LABEL.rap,charm:SKILL_LABEL.allure};
/** 매력 연습은 매혹(allure) 축을 키운다. 개인 연습 · 외부 레슨의 방식 id */
export const FOCUS_SKILL:Record<Focus,SkillId>={vocal:'vocal',dance:'dance',rap:'rap',charm:'allure'};
const soloApproach=(f:Focus)=>f;
const lessonApproach=(f:Focus)=>f==='charm'?'allure':f;

/** DEC-210: 평일은 하루씩 고른다. */
export const BLOCKS=Array.from('월화수목금',(label,day)=>({id:'d'+day,label,days:[day] as const}));
export const blockOf=(day:number)=>day<5?day:-1;

// ── 개인 연습 설정 ─────────────────────────────────────────
/** 멤버별 기본 종목: rules weekBlocks.defaultFocus(시안 초깃값, 가안) → 없으면 지금 가장 높은 종목(동률은 보컬 · 댄스 · 랩 · 매력 순). */
export function strongest(s:GameState,id:string):Focus{
  const m=s.members.find(x=>x.id===id);
  if(!m)return 'vocal';
  return FOCI.reduce((a,b)=>m.skills[FOCUS_SKILL[b]]>m.skills[FOCUS_SKILL[a]]?b:a,'vocal' as Focus);
}
export function defaultFocus(s:GameState,R:Rules,id:string):Focus{
  const f=R.weekBlocks.defaultFocus[id] as Focus|undefined;
  return f&&FOCI.includes(f)?f:strongest(s,id);
}
/** 저장된 종목(바꿀 때까지 유지). 저장이 없거나 잘못된 값이면 그때의 추천 종목(DEC-210, recommend.ts). */
export function practiceFocus(s:GameState,R:Rules):Record<string,Focus>{
  return Object.fromEntries(s.members.map(m=>{
    const f=s.practiceFocus?.[m.id];
    return [m.id,f&&FOCI.includes(f)?f:bestFocus(s,R,m.id)];
  }));
}
/** 설정 저장. 멤버 id → 종목만 받는다. 이미 끝난 일정 기록은 바꾸지 않고, 앞으로 남은 연습 블록의 종목만 새 설정으로 다시 짠다. */
export function savePracticeFocus(s:GameState,R:Rules,next:Record<string,Focus>):string{
  const clean:Record<string,Focus>={};
  for(const m of s.members){
    const f=next[m.id];
    if(f&&!FOCI.includes(f))return '알 수 없는 종목이에요.';
    clean[m.id]=f??practiceFocus(s,R)[m.id]!;
  }
  s.practiceFocus={...(s.practiceFocus??{}),...clean};
  return '';
}

// ── 활동 목록 ────────────────────────────────────────────
export const BLOCK_CATS=['개인 연습','단체 훈련','콘텐츠','외부 활동','휴식'] as const;
type Ctx={s:GameState;R:Rules;day:number;half:'am'|'pm'|'eve';focus:Record<string,Focus>;nth:number;duo?:DuoPlan;/** 챙길 멤버 · 레슨 받을 멤버 */who?:string[]};
export interface BlockAct{
  id:string;cat:number;name:string;art:string;
  /** 이 칸에 들어갈 일. null이면 이 활동은 지금 고를 수 없음(lock이 이유) */
  build:(c:Ctx)=>Job|null;
  lock?:(s:GameState,R:Rules,day:number)=>string;
  /** 블록 목록에 보이는가(DEC-178: 열릴 시기에만 보임). 없으면 늘 보임 */
  show?:(s:GameState,R:Rules)=>boolean;
  /** 하루(블록) 전체가 비어 있어야 고를 수 있음(고정 칸이 있으면 잠김) */
  whole?:string;
  /** 한 사람(둘) 곁에 있는 일(DEC-340): 하루에 한 칸, 고르는 사람 수 */
  care?:1|2;
}
/** 방송국 동행 그림은 가는 멤버에 맞춘다(그림 속 인물). 도하는 라디오 장면(태건과 함께). */
const ESCORT_ART:Record<string,string>={T01:'C13',T02:'A10',T03:'A13',T20:'A11'};
export function actArt(act:BlockAct,s:GameState,R:Rules,jobs:Job[]=[]):string{
  if(act.id!=='escort')return act.art;
  const task=R.weekBlocks.offers.acts.escort;
  const job=jobs.flatMap(bundle).find(x=>x.task===task)??proposals(s,R).filter(o=>o.job.task===task).sort((a,b)=>a.days-b.days)[0]?.job;
  const code=ESCORT_ART[job?.members[0]??''];
  return code?'activity-cards/'+code+'.webp':act.art;
}
/** 함께 하는 일 한 줄(숏폼 표시 유지) */
const side=({task,approach,members,shortform,duoSync,share}:Job)=>({task,approach,members,...(shortform?{shortform}:{}),...(duoSync?{duoSync}:{}),...(share?{share}:{})});
const each=(s:GameState,f:(id:string)=>Job):Job|null=>{
  const [main,...rest]=s.members.map(m=>f(m.id));
  return main?{...main,...(rest.length?{alongside:rest.map(side)}:{})}:null;
};
const soloOf=(focus:Record<string,Focus>)=>(id:string):Job=>({task:'train_solo',approach:soloApproach(focus[id]!),members:[id]});
/** 처음 골라 둘 멤버: 체력이 낮은 순 */
export const careWho=(s:GameState,n:number)=>[...s.members].sort((a,b)=>a.state.stamina-b.state.stamina).slice(0,n).map(m=>m.id);
/** 중재할 두 사람은 들어온 카드가 정한다. 급한 일은 일정에 넣지 않으므로 빠짐(DEC-235) */
const mediateCard=(s:GameState,R:Rules)=>proposals(s,R).find(o=>o.job.task===CARE.mediate.task)?.job;
/** 챙기기 한 칸: 매니저와 그 멤버 + 나머지는 저장된 종목으로 각자 연습(DEC-340) */
const careAct=(id:CareId)=>({s,R,focus,who}:Ctx):Job|null=>{
  const c=CARE[id],card=id==='mediate'?mediateCard(s,R):undefined;
  if(id==='mediate'&&!card)return null;
  const members=card?.members??(who?.length===c.n&&who.every(x=>s.members.some(m=>m.id===x))?who:careWho(s,c.n));
  const rest=s.members.filter(m=>!members.includes(m.id)).map(m=>soloOf(focus)(m.id));
  return fitMinutes({task:c.task,approach:c.approach,...card,members,...(rest.length?{alongside:rest}:{})});
};
/** 이번 주에 열리는 챙기기인가(DEC-178: 열리는 시기에만 보임) */
const careShow=(id:CareId)=>(s:GameState,R:Rules)=>id==='mediate'?!!mediateCard(s,R)
  :[0,1,2,3,4].some(d=>d>=s.day%7&&programsFor(project(s,d,R),R).some(p=>p.task===CARE[id].task));
const all=(task:string,approach:string):Job=>({task,approach,members:[]});
const four=(s:GameState,task:string,approach:string):Job=>({task,approach,members:s.members.map(m=>m.id)});
const needLock=(task:string,approach:string)=>(s:GameState,R:Rules)=>{
  const a=approachOf(taskDef(task)!,approach);
  return a&&!approachOpen(s,a,R)?approachLock(s,a,R):'';
};
const programLock=(task:string)=>(s:GameState,R:Rules,day:number)=>{
  const t=project(s,day,R);
  const p=programsFor(t,R).find(x=>x.task===task);
  if(!p)return R.weekBlocks.text.closed;
  return p.why==='money'?R.weekBlocks.text.money:p.why==='limit'?R.weekBlocks.text.limit:p.why==='member'?R.weekBlocks.text.member:'';
};
const fromDay=(k:keyof Rules['weekBlocks']['fromDay'])=>(s:GameState,R:Rules)=>s.day>=R.weekBlocks.fromDay[k];
/** 블록 첫날(요일 번호)에 쓸 수 있는 제안이 손패에 있는가(DEC-178). 이미 다른 날에 넣었는지는 assignBlock이 본다. */
const offerLock=(id:string)=>(s:GameState,R:Rules,day:number)=>{
  const task=R.weekBlocks.offers.acts[id],abs=s.day-s.day%7+day;
  return proposals(s,R).some(o=>o.job.task===task&&s.day+o.days>=abs)?'':R.weekBlocks.text.offer;
};
/** 시안 순서(왼쪽부터). 기존 판정에 없는 효과는 문구로 약속하지 않는다 — 연결할 일이 없는 카드는 이유와 함께 잠근다. */
/** 넷이 하루(오전 · 오후) 여행 가는 돈. 업무 정의의 성공 결과에 들어 있어 따로 받지 않고, 낼 수 있는지만 본다(DEC-338 단체 휴가) */
export const tripCost=()=>-2*((taskDef(TRIP)?.success['co.balance'] as number|undefined)??0);
export const ACTS:BlockAct[]=[
  {id:'practice',cat:0,name:'연습',art:'activity-cards/T01.webp',
    build:({s,focus})=>each(s,soloOf(focus))},
  {id:'lesson',cat:0,name:'집중 레슨',art:'activity-cards/T02.webp',lock:programLock('lesson_ext'),
    // 레슨은 팀 전체 주 perWeek번까지(rules support.lesson). 블록의 날마다 오전에 한 명씩, 나머지는 같은 종목 연습.
    build:({s,focus,half,nth,who:picked})=>{
      const order=[...s.members].sort((a,b)=>a.skills[FOCUS_SKILL[focus[a.id]!]]-b.skills[FOCUS_SKILL[focus[b.id]!]]||a.id.localeCompare(b.id));
      const who=half==='am'?s.members.find(m=>m.id===picked?.[0])?.id??order[nth%order.length]?.id:undefined;
      const solo=soloOf(focus);
      if(!who)return each(s,solo);
      const rest=s.members.filter(m=>m.id!==who).map(m=>solo(m.id));
      return {task:'lesson_ext',approach:lessonApproach(focus[who]!),members:[who],...(rest.length?{alongside:rest}:{})};
    }},
  {id:'specialty',cat:0,name:'특기 훈련',art:'activity-cards/T03.webp',
    build:({s})=>each(s,id=>({task:'train_solo',approach:soloApproach(strongest(s,id)),members:[id]}))},
  {id:'mock',cat:0,name:'모의 평가',art:'activity-cards/T05.webp',lock:needLock('train_solo','weak'),
    build:({s})=>each(s,id=>({task:'train_solo',approach:'weak',members:[id]}))},
  {id:'joint',cat:1,name:'합동 연습',art:'activity-cards/T07.webp',build:({s})=>four(s,'train_team4','free')},
  {id:'choreo',cat:1,name:'안무 합 맞추기',art:'activity-cards/T08.webp',build:({s})=>four(s,'train_team4','order')},
  {id:'live',cat:1,name:'라이브 연습',art:'activity-cards/T06.webp',build:()=>routine()},
  {id:'rehearsal',cat:1,name:'무대 리허설',art:'activity-cards/T09.webp',lock:(s,R,day)=>proposals(project(s,day,R),R).some(x=>x.job.task==='song_rehearsal')?'':R.weekBlocks.text.song,build:({s})=>four(s,'song_rehearsal','order')},
  // DEC-210 둘이 연습 · 듀엣 영상(duo-practice.ts). 그림은 화면 작업 전까지 빌려 씀.
  {id:'duo',cat:1,name:'둘이 연습',art:'activity-cards/T07.webp',whole:DUO_PRACTICE_TEXT.lock.fixed,lock:s=>duoLock(s),
    build:({s,R,duo})=>{const plan=duo??recommendDuo(s,R);return plan&&duoJob(s,plan)}},
  {id:'duovideo',cat:2,name:'둘의 듀엣 영상',art:'activity-cards/C01.webp',whole:DUO_PRACTICE_TEXT.lock.fixed,show:s=>videoPairs(s).length>0,
    lock:s=>videoPairs(s).length?'':DUO_PRACTICE_TEXT.lock.video,build:({s})=>videoJob(s)},
  {id:'letter',cat:2,name:'자체 콘텐츠',art:'activity-cards/C01.webp',build:({s})=>each(s,id=>({task:'pr_fan',approach:'letter',members:[id]}))},
  {id:'camera',cat:2,name:'숏폼 촬영',art:'activity-cards/C02.webp',build:({s})=>each(s,id=>({task:'train_variety',approach:'camera',members:[id],shortform:true as const}))},
  // DEC-178: 제안으로 여는 카드(화보 · 방송국 동행 · 광고 촬영)는 build가 null — 들어온 제안을 assignBlock이 블록 첫 칸에 넣는다.
  {id:'photo',cat:2,name:'화보 촬영',art:'activity-cards/C03.webp',show:fromDay('offer'),lock:offerLock('photo'),build:()=>null},
  // PR #238 공백기 멤버 프로듀싱: 작업 중인 곡이 있는 공백기에만 보임. 곡 주인(+ 짝)은 작업실, 나머지는 정해 둔 연습(집중 레슨 모양). 한 주 두 번까지.
  {id:'studio',cat:2,name:MW_TEXT.card.name,art:'activity-cards/S03.webp',show:workCardShown,lock:(s,_R,day)=>workCardLock(s,day),
    build:({s,focus})=>workJob(s,id=>({task:'train_solo',approach:soloApproach(focus[id]!),members:[id]}))},
  {id:'fanlive',cat:2,name:'라이브 방송',art:'activity-cards/C04.webp',show:fromDay('fanlive'),
    build:({s})=>each(s,id=>({task:'pr_fan',approach:'live',members:[id]}))},
  // 버스킹은 연결할 업무가 없어 목록에서 뺀다(DEC-178). 그림 · id는 남겨 둔다.
  {id:'busking',cat:3,name:'버스킹',art:'activity-cards/A09.webp',show:()=>false,lock:(_s,R)=>R.weekBlocks.text.external,build:()=>null},
  {id:'escort',cat:3,name:'방송국 동행',art:'activity-cards/A10.webp',show:fromDay('offer'),lock:offerLock('escort'),build:()=>null},
  {id:'adshoot',cat:3,name:'광고 촬영',art:'activity-cards/C10.webp',show:(s,R)=>debutedNow(s)&&tierAtLeast(s,R,'mid'),lock:offerLock('adshoot'),build:()=>null},
  {id:'open',cat:3,name:'공개 연습',art:'activity-cards/C11.webp',show:fromDay('open'),
    lock:(s,R)=>s.day>=R.weekBlocks.fromDay.open?'':R.weekBlocks.text.closed,build:({s})=>four(s,'train_open','open')},
  // DEC-340 챙기기 위 줄 「한 사람 곁에」
  {id:'talk',cat:4,care:1,name:'면담',art:'activity-cards/H01.webp',show:careShow('talk'),lock:programLock('care_talk'),build:careAct('talk')},
  {id:'clinic',cat:4,care:1,name:'병원 동행',art:'activity-cards/H06.webp',show:careShow('clinic'),lock:programLock('care_clinic'),build:careAct('clinic')},
  {id:'meal',cat:4,care:2,name:'식사 자리',art:'activity-cards/H02.webp',show:careShow('meal'),lock:programLock('rel_meal'),build:careAct('meal')},
  {id:'leave',cat:4,care:1,name:'짧은 휴가',art:'activity-cards/H08.webp',show:careShow('leave'),lock:programLock('care_leave'),build:careAct('leave')},
  {id:'mediate',cat:4,care:2,name:'갈등 중재',art:'activity-cards/H07.webp',show:careShow('mediate'),build:careAct('mediate')},
  {id:'dorm',cat:4,name:'숙소 휴식',art:'activity-cards/H04.webp',build:()=>rest()},
  {id:'free',cat:4,name:'자유 시간',art:'activity-cards/H05.webp',build:({s})=>each(s,id=>({task:'sched_rest',approach:'half',members:[id]}))},
  {id:'dinner',cat:4,name:'단체 회식',art:'activity-cards/H03.webp',lock:programLock('care_dinner'),build:()=>all('care_dinner','team')},
  {id:'trip',cat:4,name:'근교 여행',art:'activity-cards/H10.webp',lock:(s,R)=>s.company.balance-tripCost()<R.support.minBalance?R.weekBlocks.text.money:'',build:()=>all(TRIP,'out')},
];
export const actOf=(id:string)=>ACTS.find(a=>a.id===id);

/** 칸의 일에서 어떤 블록 활동인지 거꾸로 찾는다(화면 표시용). 못 찾으면 ''. */
export function actFor(s:GameState,R:Rules,j?:Job):string{
  if(!j||j.company)return '';
  const care=careId(j.task);
  if(care)return care;
  if(j.card){
    const id=Object.entries(R.weekBlocks.offers.acts).find(([,t])=>t===j.task)?.[0];
    return id??'';
  }
  const focus=practiceFocus(s,R);
  const jobs=bundle(j);
  if(duoActOf(j))return duoActOf(j);
  if(j.task==='lesson_ext')return 'lesson';
  if(jobs.every(x=>x.task==='train_solo')){
    if(jobs.every(x=>x.approach==='weak'))return 'mock';
    if(jobs.every(x=>x.approach===focus[x.members[0]!]))return 'practice';
    if(jobs.every(x=>x.approach===strongest(s,x.members[0]!)))return 'specialty';
    return 'practice';
  }
  for(const a of ACTS){
    if(a.id==='duovideo')continue; // 짝 표시가 있는 영상은 위에서 찾음. 자체 콘텐츠를 듀엣 영상으로 부르지 않게
    const b=a.build({s,R,day:0,half:'am',focus,nth:0});
    if(b&&b.task===j.task&&b.approach===j.approach)return a.id;
  }
  return '';
}

// ── 효과 표시: 실제 업무 정의에서 읽는다 ─────────────────────
const growName=(k:string)=>k in SKILL_LABEL?SKILL_LABEL[k as SkillId]:k==='weakest'?'약한 능력':'실력';
export function effectOf(s:GameState,R:Rules,j:Job|null){
  if(!j)return {gain:'',cost:''};
  const gains:string[]=[];let stamina=0,money=0;
  for(const x of bundle(j)){
    const t=taskDef(x.task);if(!t)continue;
    const a=approachOf(t,x.approach);
    const eff={...t.success,...(a?.always??{})} as Record<string,number>;
    if(a?.grow&&eff['m.grow'])gains.push(growName(a.grow)+' 성장');
    for(const [k0,v] of Object.entries(eff)){
      const k=preDebutKey(s,k0);if(k===null)continue; // pre.: 데뷔 전에만 듣는 효과(DEC-180)
      if(/group\.popularity$/.test(k)&&v>0){gains.unshift('인기');continue} // 데뷔 평가 기준이라 칩 맨 앞(「외 N」에 숨지 않게, 2026-12-18 플레이 검수)
      const grow=/grow@(\w+)/.exec(k);
      if(grow&&v>0)gains.push(growName(grow[1]!)+' 성장');
      if(/(combi)$/.test(k)&&v>0)gains.push('팀워크');
      if(/group\.fandom$/.test(k)&&v>0)gains.push('팬덤');
      if(/chemi$/.test(k)&&v>0)gains.push('호감도');
      if(/mental$/.test(k)&&v>0)gains.push('멘탈 회복');
    }
    const st=eff['m.stamina']??eff['all.stamina']??0;
    stamina=x===j?st:stamina;
    money+=jobCost(s,x,R);
  }
  const uniq=[...new Set(gains)];
  const gain=uniq.slice(0,2).join(' · ')+(uniq.length>2?' 외 '+(uniq.length-2):'');
  const cost=[stamina?'체력 '+(stamina>0?'+':'−')+Math.abs(Math.round(stamina)):'',money>0?won(money):''].filter(Boolean).join(' · ');
  return {gain,cost};
}

// ── 블록 배정 ────────────────────────────────────────────
/** 블록의 칸 키(week-ac board 키: 오전 = 요일, 오후 = 요일 + 5)와 남은 날. 지난 날 · 고정 칸은 그대로 둔다. */
export const WEEKDAYS=BLOCKS;
type Parts=readonly {label:string;days:readonly number[]}[];
export function blockCells(s:GameState,w:StudioState,R:Rules,b:number,parts:Parts=BLOCKS){
  const days=(parts[b]?.days??[]) as readonly number[];
  return board(s,w,R).filter(c=>days.includes(c.day)&&(c.half!=='eve'||!!c.job));
}
/** empty = 남은 날 중 고정이 아닌데 일이 비어 있는 칸 수. 활동 이름이 보여도 empty가 있으면 확정이 막힌다(blockGaps). */
export interface BlockView{index:number;label:string;act:string;job?:Job;fixed:boolean;past:boolean;mixed:boolean;empty:number}
export function blockView(s:GameState,w:StudioState,R:Rules,b:number,parts:Parts=BLOCKS):BlockView{
  const cells=blockCells(s,w,R,b,parts);
  const open=cells.filter(c=>!c.past);
  const empty=open.filter(c=>!c.job&&!c.fixed).length;
  const acts=[...new Set(open.map(c=>actFor(s,R,c.job)))];
  // 휴가는 그 멤버의 하루 전체라 한 가지 일로 보인다. 목록에 없는 일(보고서 등)도 다른 일로 셈.
  const leave=open.find(c=>c.job?.task===CARE.leave.task);
  if(leave)return {index:b,label:parts[b]!.label,act:'leave',job:leave.job,fixed:open.every(c=>c.fixed),past:false,mixed:false,empty};
  const kinds=new Set(open.flatMap(c=>c.job?[actFor(s,R,c.job)||'task:'+c.job.task]:[]));
  // DEC-178: 제안 한 칸 + 나머지 각자 연습 블록은 그 제안 활동 하나로 보인다.
  const offer=open.find(c=>c.job?.card&&blockOfferTask(R,c.job.task));
  if(offer)return {index:b,label:parts[b]!.label,act:actFor(s,R,offer.job),job:offer.job,fixed:false,past:false,mixed:false,empty};
  const first=open.find(c=>c.job)??cells.find(c=>c.job);
  return {index:b,label:parts[b]!.label,act:acts.length===1?acts[0]!:acts.find(Boolean)??'',job:first?.job,
    fixed:open.length>0&&open.every(c=>c.fixed),past:!open.length,mixed:kinds.size>1,empty};
}
/** 오전 · 오후 한 칸씩(나뉜 날의 요일 카드 · 고르기 화면의 「오전 · 오후」 단추) */
export function halfViews(s:GameState,w:StudioState,R:Rules,b:number,parts:Parts=BLOCKS){
  return (['am','pm'] as const).map(half=>{
    const c=blockCells(s,w,R,b,parts).find(x=>x.half===half);
    const act=actFor(s,R,c?.job);
    return {half,act,job:c?.job,fixed:!!c?.fixed,past:!!c?.past,name:actOf(act)?.name??(c?.job?scheduleName(c.job):'')};
  });
}
type Half='am'|'pm'|'eve';
/** half = 한 칸만(없으면 하루). who = 챙길 멤버 · 레슨 받을 멤버 */
export interface PickOpts{half?:Half;who?:string[]}
const swap=(h:Half):Half=>h==='am'?'pm':'am';
/** 챙기기와 휴가는 하루에 한 칸, 둘이 연습은 하루 전체라 반만 남길 수 없다. 이때 다른 칸은 각자 연습으로 바뀐다. */
export function otherHalfRedo(act:Pick<BlockAct,'id'|'care'>,own:Job|undefined,other:Job|undefined):boolean{
  const off=(j?:Job)=>j?.task===CARE.leave.task;
  return !other||act.id==='leave'||off(own)||off(other)||!!act.care&&isCare(other.task)||!!duoActOf(other);
}
/** 고정이 아닌 칸을 비운 편집본. 휴가가 있던 날은 두 칸이 이어져 있어 함께 비운다. */
function openCells(w:StudioState,R:Rules,cells:ReturnType<typeof blockCells>):StudioState{
  let next=w;
  for(const c of cells){
    if(c.fixed||!c.job)continue;
    const i=timetable(dayJobs(next,c.day),R).find(r=>r.half===c.half)?.index??-1;
    if(i>=0)next=replaceJob(next,c.day,c.half,i,null,R);
  }
  return next;
}
/** 오전이나 오후 한 칸에만 넣는다. 비어 있거나 함께 있을 수 없는 다른 칸은 저장된 종목으로 각자 연습. */
function assignHalf(s:GameState,w:StudioState,R:Rules,cells:ReturnType<typeof blockCells>,act:BlockAct,half:Half,ctx:Omit<Ctx,'day'|'half'>):{next:StudioState;error:string;skipped:string[]}{
  const T=R.weekBlocks.text,own=cells.find(c=>c.half===half),other=cells.find(c=>c.half===swap(half)&&c.day===own?.day),skipped:string[]=[];
  if(!own)return {next:w,error:T.past,skipped};
  if(own.fixed)return {next:w,error:T.fixed,skipped:[own.label+' 고정']};
  const job=act.build({...ctx,day:own.day,half:'am'});
  if(!job)return {next:w,error:act.lock?.(s,R,own.day)||T.closed,skipped};
  const redo=!!other&&!other.fixed&&otherHalfRedo(act,own.job,other.job);
  if(other?.fixed)skipped.push(other.label+' 고정');
  const put=(from:StudioState,key:number,j:Job)=>{
    const r=arrange(s,from,R,[key],j);
    return r.error&&r.skipped.some(x=>x.endsWith('동일'))?{...r,error:''}:r;
  };
  const first=put(openCells(w,R,redo?[own,other]:[own]),own.key,job);
  if(first.error)return {next:w,error:first.error,skipped};
  if(!redo)return {next:first.next,error:'',skipped};
  const off=act.id==='leave'?job.members[0]:undefined;
  const [main,...rest]=s.members.filter(m=>m.id!==off).map(m=>soloOf(ctx.focus)(m.id));
  if(!main)return {next:first.next,error:'',skipped};
  const second=put(first.next,other!.key,{...main,...(rest.length?{alongside:rest}:{})});
  return second.error?{next:w,error:second.error,skipped}:{next:second.next,error:'',skipped};
}
/** 「비우기」: 하루(또는 한 칸)를 빈칸으로 되돌린다. 고정 칸은 그대로 둔다. */
export function clearBlock(s:GameState,w:StudioState,R:Rules,b:number,half?:Half):{next:StudioState;error:string}{
  const cells=blockCells(s,w,R,b).filter(c=>!c.past),leave=cells.some(c=>c.job?.task===CARE.leave.task);
  const next=openCells(w,R,half&&!leave?cells.filter(c=>c.half===half):cells);
  const error=editCost(s,w,next,R).error;
  return error?{next:w,error}:{next,error:''};
}
/**
 * 블록에 활동을 넣는다(저장 전 편집본). 블록 안의 남은 날 오전 · 오후를 같은 활동으로 채우고, 고정 칸(약속 · 방송 · 사건)은 건너뛴다.
 * 비용 · 마감 · 잔고 검사는 기존 arrange(주간표 편집)와 같다. 바뀐 칸이 없으면 그대로 돌려준다.
 */
export function assignBlock(s:GameState,w:StudioState,R:Rules,b:number,id:string,parts:Parts=BLOCKS,duo?:DuoPlan,pick?:Record<string,Focus>,opts:PickOpts={}):{next:StudioState;error:string;skipped:string[]}{
  const act=actOf(id);
  if(!act)return {next:w,error:'알 수 없는 활동이에요.',skipped:[]};
  const cells=blockCells(s,w,R,b,parts).filter(c=>!c.past);
  if(!cells.length)return {next:w,error:R.weekBlocks.text.past,skipped:[]};
  const lockText=id==='studio'
    ? workCardLock(s,cells[0]!.day,BLOCKS.flatMap((part,i)=>part.days.some(day=>
        day>=s.day%7 && dayJobs(w,day).some(job=>job.task===WORK_TASK))?[i]:[]))
    : (act.whole&&cells.some(c=>c.fixed)?act.whole:act.lock?.(s,R,cells[0]!.day)??'');
  if(lockText)return {next:w,error:lockText,skipped:[]};
  const focus=pick??practiceFocus(s,R);
  if(R.weekBlocks.offers.acts[id])return assignOffer(s,w,R,cells,R.weekBlocks.offers.acts[id]!,focus);
  duo??=id==='duo'?recommendDuo(s,R)??undefined:undefined;
  const half=opts.half??(act.care?'pm':undefined);
  if(half&&act.whole)return {next:w,error:DUO_PRACTICE_TEXT.lock.half,skipped:[]};
  if(half)return assignHalf(s,w,R,cells,act,half,{s,R,focus,nth:b,...(duo?{duo}:{}),...(opts.who?{who:opts.who}:{})});
  // 집중 레슨은 요일마다 다음 멤버(약한 순)
  // 휴가가 있던 날은 먼저 비운다(한 칸씩 바꾸면 쉬는 멤버가 다른 칸에 겹침)
  let next=cells.some(c=>c.job?.task===CARE.leave.task)?openCells(w,R,cells):w;const skipped:string[]=[];let nth=b,changed=0;
  const days=[...new Set(cells.map(c=>c.day))];
  for(const day of days){
    for(const half of ['am','pm'] as const){
      const cell=cells.find(c=>c.day===day&&c.half===half);
      if(!cell)continue;
      if(cell.fixed){
        const card=cell.job;
        if(day===s.day%7&&w.week>0&&card?.card&&card.task==='field_escort'&&s.post?.cases[card.card]?.status==='booked'
          &&!w.pinned?.includes(day+'-'+half)&&!card.alongside?.length){
          const team=act.build({s,R,day,half,focus,nth,duo,who:opts.who});
          if(team&&['train_team4','train_solo'].includes(team.task)){
            const alongside=bundle(team).map(j=>({...side(j),members:j.members.filter(id=>!card.members.includes(id))})).filter(j=>j.members.length);
            const candidate={...next,jobs:next.jobs.map(j=>j.card===card.card?{...j,alongside}:j)};
            if(alongside.length&&!issue(s,candidate,R)){next=candidate;changed++;continue}
          }
        }
        skipped.push(cell.label+' 고정');continue
      }
      const job=act.build({s,R,day,half,focus,nth,duo,who:opts.who});
      if(!job)return {next:w,error:act.lock?.(s,R,day)||R.weekBlocks.text.closed,skipped};
      const r=arrange(s,next,R,[cell.key],job);
      if(r.error){
        if(r.skipped.some(x=>x.endsWith('동일')))continue;
        return {next:w,error:r.error,skipped};
      }
      next=r.next;changed++;
    }
    nth++;
  }
  if(!changed&&!cells.some(c=>!c.fixed))return {next:w,error:R.weekBlocks.text.fixed,skipped};
  return {next,error:'',skipped};
}
/**
 * DEC-178 제안 블록: 들어온 제안(시한이 가장 가까운 것부터)을 블록에서 쓸 수 있는 첫 칸에 넣고, 나머지 칸은 각자 연습.
 * 같은 제안이 이번 주 다른 날에 이미 들어 있으면 그 제안은 건너뛴다.
 */
function assignOffer(s:GameState,w:StudioState,R:Rules,cells:ReturnType<typeof blockCells>,task:string,focus:Record<string,Focus>):{next:StudioState;error:string;skipped:string[]}{
  const skipped:string[]=[];
  const keys=new Set(cells.map(c=>c.key));
  const elsewhere=new Set(board(s,w,R).filter(c=>!keys.has(c.key)&&c.job?.card).map(c=>c.job!.card!));
  const offers=proposals(s,R).filter(o=>o.job.task===task).sort((a,b)=>a.days-b.days);
  if(!offers.length)return {next:w,error:R.weekBlocks.text.offer,skipped};
  if(cells.some(c=>c.job?.task===CARE.leave.task))w=openCells(w,R,cells);
  const usable=offers.filter(o=>!elsewhere.has(o.job.card!));
  if(!usable.length)return {next:w,error:R.weekBlocks.text.offerUsed,skipped};
  const base=s.day-s.day%7,free=cells.filter(c=>!c.fixed);
  for(const c of cells)if(c.fixed)skipped.push(c.label+' 고정');
  if(!free.length)return {next:w,error:R.weekBlocks.text.fixed,skipped};
  let last='';
  for(const o of usable){
    const slot=free.find(c=>base+c.day<=s.day+o.days);
    if(!slot){last=R.weekBlocks.text.offer;continue}
    let next=w;
    // 먼저 나머지 칸을 각자 연습으로 채우고(이전 활동을 비움), 마지막에 제안을 넣는다.
    let error='';
    for(const c of free){
      if(c===slot)continue;
      const r=arrange(s,next,R,[c.key],each(s,id=>({task:'train_solo',approach:soloApproach(focus[id]!),members:[id]}))!);
      if(r.error){if(r.skipped.some(x=>x.endsWith('동일')))continue;error=r.error;break}
      next=r.next;
    }
    if(error){last=error;continue}
    const r=arrange(s,next,R,[slot.key],o.job);
    if(r.error&&!r.skipped.some(x=>x.endsWith('동일'))){last=r.error;continue}
    return {next:r.error?next:r.next,error:'',skipped};
  }
  return {next:w,error:last||R.weekBlocks.text.offer,skipped};
}
/** 활동별로 지금 이 블록에 넣을 수 있는지와 실제 효과(편성만 해 보고 저장 · 시간 · 보상은 없음). */
export function blockOptions(s:GameState,w:StudioState,R:Rules,b:number,parts:Parts=BLOCKS,opts:PickOpts={}){
  const focus=practiceFocus(s,R);
  const cells=blockCells(s,w,R,b,parts).filter(c=>!c.past);
  const day=cells[0]?.day??parts[b]!.days[0]!;
  return ACTS.filter(a=>!a.show||a.show(s,R)).map(a=>{
    const r=assignBlock(s,w,R,b,a.id,parts,undefined,undefined,opts);
    const task=R.weekBlocks.offers.acts[a.id];
    const job=a.build({s,R,day,half:'am',focus,nth:b,...(opts.who?{who:opts.who}:{})})??(task?proposals(s,R).find(o=>o.job.task===task)?.job??null:null);
    const days=new Set(cells.filter(c=>!c.fixed).map(c=>c.day)).size;
    const e=effectOf(s,R,job);
    return {act:a,error:r.error,job,...e,days};
  });
}
/** 첫 주가 끝난 뒤 새 주 · 아무도 안 고친 블록의 기본 활동: 월·화 연습, 수·목 합동 연습, 금 연습(가안 rules weekBlocks.defaults). */
export function defaultActs(R:Rules):string[]{return R.weekBlocks.defaults}

/** 평일 블록 칸이 모두 일로 찼는지(빈 블록 없이 확정할 수 있는지). 지난 날은 셈하지 않는다. */
export function blocksFilled(s:GameState,w:StudioState,R:Rules){
  return BLOCKS.every((_,b)=>blockCells(s,w,R,b).filter(c=>!c.past).every(c=>!!c.job||c.fixed));
}
/**
 * 평일 확정을 막는 빈칸(2026-12-18 무트: 「평일 일정 확정 안되는 이유?」). 첫 주처럼 월요일 오전만 미리 차 있으면
 * 월 · 화 카드에 활동 이름이 보여도 나머지 칸이 비어 확정이 꺼진다. 막힌 블록과 이유 한 줄을 돌려준다. 다 찼으면 빈 문자열.
 */
export function blockGaps(s:GameState,w:StudioState,R:Rules,parts:Parts=BLOCKS){
  const gaps=parts.map((_,b)=>blockView(s,w,R,b,parts)).filter(v=>v.empty>0);
  const reason=gaps.length?R.weekBlocks.text.gap.replace('{blocks}',gaps.map(v=>v.label+' '+v.empty+'칸').join(', ')):'';
  return {gaps,reason};
}
/** 블록의 날마다 참여자 수(예상 = 실제 실행 때 다시 확정). 화면의 얼굴 줄에 쓴다. */
export function blockPeople(s:GameState,j?:Job){return j?[...new Set(bundle(j).flatMap(x=>participants(s,x)))]:[]}
export {dayJobs};
