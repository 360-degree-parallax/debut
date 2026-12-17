// 주간 일정 A+B(2026-12-17 사용자 채택, 09-handoff/weekly-ab.md).
// 화면의 평일 3블록(월·화 / 수·목 / 금) 선택을 실제 날짜의 오전·오후 일정(calendar · afternoons · 오늘 jobs)으로
// 바꾸는 곳은 여기 한 군데다. 실행 · 판정 · 비용 · 보상은 기존 일 단위 엔진(studio · day · week-plan)을 그대로 쓴다.
// 화면 · 브라우저 API를 쓰지 않는다.
import type {GameState,SkillId} from './model';
import type {Rules} from './config';
import {SKILL_LABEL} from './labels';
import {won} from './ledger';
import {taskDef,approachOf,approachOpen,approachLock} from './tasks';
import {programsFor} from './hand';
import {project} from './plan-tools';
import {arrange,board} from './week-ac';
import {bundle,dayJobs} from './week-grid';
import {jobCost,participants,proposals,rest,routine,type Job,type StudioState} from './studio';

export type Focus='vocal'|'dance'|'rap'|'charm';
export const FOCI:Focus[]=['vocal','dance','rap','charm'];
export const FOCUS_LABEL:Record<Focus,string>={vocal:'보컬',dance:'댄스',rap:'랩',charm:'매력'};
/** 매력 연습은 매혹(allure) 축을 키운다. 개인 연습 · 외부 레슨의 방식 id */
export const FOCUS_SKILL:Record<Focus,SkillId>={vocal:'vocal',dance:'dance',rap:'rap',charm:'allure'};
const soloApproach=(f:Focus)=>f;
const lessonApproach=(f:Focus)=>f==='charm'?'allure':f;

export const BLOCKS=[{id:'mt',days:[0,1],label:'월 · 화'},{id:'wt',days:[2,3],label:'수 · 목'},{id:'fr',days:[4],label:'금'}] as const;
export const blockOf=(day:number)=>day<2?0:day<4?1:day===4?2:-1;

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
/** 저장된 종목(바꿀 때까지 유지). 저장이 없거나 잘못된 값이면 기본값. */
export function practiceFocus(s:GameState,R:Rules):Record<string,Focus>{
  return Object.fromEntries(s.members.map(m=>{
    const f=s.practiceFocus?.[m.id];
    return [m.id,f&&FOCI.includes(f)?f:defaultFocus(s,R,m.id)];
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
export const BLOCK_CATS=['연습','단체 훈련','콘텐츠','외부 활동','휴식'] as const;
type Ctx={s:GameState;R:Rules;day:number;half:'am'|'pm';focus:Record<string,Focus>;nth:number};
export interface BlockAct{
  id:string;cat:number;name:string;art:string;
  /** 이 칸에 들어갈 일. null이면 이 활동은 지금 고를 수 없음(lock이 이유) */
  build:(c:Ctx)=>Job|null;
  lock?:(s:GameState,R:Rules,day:number)=>string;
}
const each=(s:GameState,f:(id:string)=>Job):Job|null=>{
  const [main,...rest]=s.members.map(m=>f(m.id));
  return main?{...main,...(rest.length?{alongside:rest.map(({task,approach,members})=>({task,approach,members}))}:{})}:null;
};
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
/** 시안 순서(왼쪽부터). 기존 판정에 없는 효과는 문구로 약속하지 않는다 — 연결할 일이 없는 카드는 이유와 함께 잠근다. */
export const ACTS:BlockAct[]=[
  {id:'practice',cat:0,name:'연습',art:'activity-cards/T01.webp',
    build:({s,focus})=>each(s,id=>({task:'train_solo',approach:soloApproach(focus[id]!),members:[id]}))},
  {id:'lesson',cat:0,name:'집중 레슨',art:'activity-cards/T02.webp',lock:programLock('lesson_ext'),
    // 레슨은 팀 전체 주 perWeek번까지(rules support.lesson). 블록의 날마다 오전에 한 명씩, 나머지는 같은 종목 연습.
    build:({s,focus,half,nth})=>{
      const order=[...s.members].sort((a,b)=>a.skills[FOCUS_SKILL[focus[a.id]!]]-b.skills[FOCUS_SKILL[focus[b.id]!]]||a.id.localeCompare(b.id));
      const who=half==='am'?order[nth%order.length]?.id:undefined;
      const solo=(id:string):Job=>({task:'train_solo',approach:soloApproach(focus[id]!),members:[id]});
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
  {id:'letter',cat:2,name:'자체 콘텐츠',art:'activity-cards/C01.webp',build:({s})=>each(s,id=>({task:'pr_fan',approach:'letter',members:[id]}))},
  {id:'camera',cat:2,name:'숏폼 촬영',art:'activity-cards/C02.webp',build:({s})=>each(s,id=>({task:'train_variety',approach:'camera',members:[id]}))},
  {id:'photo',cat:2,name:'화보 촬영',art:'activity-cards/C03.webp',lock:(_s,R)=>R.weekBlocks.text.card,build:()=>null},
  {id:'fanlive',cat:2,name:'라이브 방송',art:'activity-cards/C04.webp',lock:(_s,R)=>R.weekBlocks.text.card,build:()=>null},
  {id:'busking',cat:3,name:'버스킹',art:'activity-cards/E01.webp',lock:(_s,R)=>R.weekBlocks.text.external,build:()=>null},
  {id:'audition',cat:3,name:'외부 오디션',art:'activity-cards/E02.webp',lock:(_s,R)=>R.weekBlocks.text.external,build:()=>null},
  {id:'model',cat:3,name:'모델 지원',art:'activity-cards/E03.webp',lock:(_s,R)=>R.weekBlocks.text.external,build:()=>null},
  {id:'open',cat:3,name:'공개 연습',art:'activity-cards/E04.webp',lock:(_s,R)=>R.weekBlocks.text.external,build:()=>null},
  {id:'dorm',cat:4,name:'숙소 휴식',art:'activity-cards/H04.webp',build:()=>rest()},
  {id:'free',cat:4,name:'자유 시간',art:'activity-cards/H05.webp',build:({s})=>each(s,id=>({task:'sched_rest',approach:'half',members:[id]}))},
  {id:'dinner',cat:4,name:'단체 회식',art:'activity-cards/H03.webp',lock:programLock('care_dinner'),build:()=>all('care_dinner','team')},
  {id:'trip',cat:4,name:'근교 여행',art:'activity-cards/H02.webp',build:()=>all('rest_out','out')},
];
export const actOf=(id:string)=>ACTS.find(a=>a.id===id);

/** 칸의 일에서 어떤 블록 활동인지 거꾸로 찾는다(화면 표시용). 못 찾으면 ''. */
export function actFor(s:GameState,R:Rules,j?:Job):string{
  if(!j)return '';
  const focus=practiceFocus(s,R);
  const jobs=bundle(j);
  if(j.task==='lesson_ext')return 'lesson';
  if(jobs.every(x=>x.task==='train_solo')){
    if(jobs.every(x=>x.approach==='weak'))return 'mock';
    if(jobs.every(x=>x.approach===focus[x.members[0]!]))return 'practice';
    if(jobs.every(x=>x.approach===strongest(s,x.members[0]!)))return 'specialty';
    return 'practice';
  }
  for(const a of ACTS){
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
    for(const [k,v] of Object.entries(eff)){
      const grow=/grow@(\w+)/.exec(k);
      if(grow&&v>0)gains.push(growName(grow[1]!)+' 성장');
      if(/(combi)$/.test(k)&&v>0)gains.push('팀워크');
      if(/group\.fandom$/.test(k)&&v>0)gains.push('팬덤');
      if(/group\.popularity$/.test(k)&&v>0)gains.push('인지도');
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
export function blockCells(s:GameState,w:StudioState,R:Rules,b:number){
  const days=(BLOCKS[b]?.days??[]) as readonly number[];
  return board(s,w,R).filter(c=>days.includes(c.day));
}
export interface BlockView{index:number;label:string;act:string;job?:Job;fixed:boolean;past:boolean;mixed:boolean}
export function blockView(s:GameState,w:StudioState,R:Rules,b:number):BlockView{
  const cells=blockCells(s,w,R,b);
  const open=cells.filter(c=>!c.past);
  const acts=[...new Set(open.map(c=>actFor(s,R,c.job)))];
  const first=open.find(c=>c.job)??cells.find(c=>c.job);
  return {index:b,label:BLOCKS[b]!.label,act:acts.length===1?acts[0]!:acts.find(Boolean)??'',job:first?.job,
    fixed:open.length>0&&open.every(c=>c.fixed),past:!open.length,mixed:acts.filter(Boolean).length>1};
}
/**
 * 블록에 활동을 넣는다(저장 전 편집본). 블록 안의 남은 날 오전 · 오후를 같은 활동으로 채우고, 고정 칸(약속 · 방송 · 사건)은 건너뛴다.
 * 비용 · 마감 · 잔고 검사는 기존 arrange(주간표 편집)와 같다. 바뀐 칸이 없으면 그대로 돌려준다.
 */
export function assignBlock(s:GameState,w:StudioState,R:Rules,b:number,id:string):{next:StudioState;error:string;skipped:string[]}{
  const act=actOf(id);
  if(!act)return {next:w,error:'알 수 없는 활동이에요.',skipped:[]};
  const cells=blockCells(s,w,R,b).filter(c=>!c.past);
  if(!cells.length)return {next:w,error:R.weekBlocks.text.past,skipped:[]};
  const lockText=act.lock?.(s,R,cells[0]!.day)??'';
  if(lockText)return {next:w,error:lockText,skipped:[]};
  const focus=practiceFocus(s,R);
  let next=w;const skipped:string[]=[];let nth=0,changed=0;
  const days=[...new Set(cells.map(c=>c.day))];
  for(const day of days){
    for(const half of ['am','pm'] as const){
      const cell=cells.find(c=>c.day===day&&c.half===half);
      if(!cell)continue;
      if(cell.fixed){skipped.push(cell.label+' 고정');continue}
      const job=act.build({s,R,day,half,focus,nth});
      if(!job)return {next:w,error:act.lock?.(s,R,day)||R.weekBlocks.text.closed,skipped};
      const r=arrange(s,next,R,[cell.key],'all',job,false);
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
/** 활동별로 지금 이 블록에 넣을 수 있는지와 실제 효과(편성만 해 보고 저장 · 시간 · 보상은 없음). */
export function blockOptions(s:GameState,w:StudioState,R:Rules,b:number){
  const focus=practiceFocus(s,R);
  const cells=blockCells(s,w,R,b).filter(c=>!c.past);
  const day=cells[0]?.day??BLOCKS[b]!.days[0];
  return ACTS.map(a=>{
    const r=assignBlock(s,w,R,b,a.id);
    const job=a.build({s,R,day,half:'am',focus,nth:0});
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
/** 블록의 날마다 참여자 수(예상 = 실제 실행 때 다시 확정). 화면의 얼굴 줄에 쓴다. */
export function blockPeople(s:GameState,j?:Job){return j?[...new Set(bundle(j).flatMap(x=>participants(s,x)))]:[]}
export {dayJobs};
