// 월요일 목표 카드(DEC-338 「주간 운영 개편」): 이번 주에 정말 할 수 있는 목표를 최대 세 장 고르고, 목표마다 월~금 추천 일정을 만든다.
// 후보 · 해금 · 달성 판정은 mission-flow.ts · weekly-missions.ts, 넣을 수 있는 활동은 week-blocks.ts가 그대로 정한다. 글은 data/week-themes.json.
// 난수 · 화면을 쓰지 않고, 미리보기는 복사본만 만진다.
import type {GameState} from './model';
import {pairKey} from './model';
import type {Rules,Fixture} from './config';
import {draft,proposals,issue,external,type Job,type StudioState} from './studio';
import {chooseMission,goalIds,missionById,missionPending,missionPool} from './mission-flow';
import {missions,reached} from './weekly-missions';
import {ACTS,assignBlock,actFor,actOf,blockView,halfViews,practiceFocus,BLOCKS,FOCUS_LABEL,FOCUS_SKILL,type Focus,type PickOpts} from './week-blocks';
import {dayStart} from './week-recommend';
import {planWith,videoPairs,duoSplits,syncOf,type DuoPlan} from './duo-practice';
import {bundle,dayJobs,replaceJob,timetable,type Half} from './week-grid';
import {withLead} from './week-lead';
import {programsFor,lessonsUsed} from './hand';
import {taskDef} from './tasks';
import {board,scheduleName} from './week-ac';
import {confirmWeek} from './week-plan';
import {evalClock,todayGoal} from './today';
import {choosePractice} from './member-practice';
import {choosePair} from './pair-practice';
import {previewWeek} from './week-preview';
import {render} from '../text/josa';
import DATA from '../../data/week-themes.json';
import GOALS_TEXT from '../../data/week-goals-ui.json';

export const THEME_TEXT=DATA.ui;
type Rec=Pick<Fixture,'dailyRecovery'>;
export type Why='eval'|'pop'|'ask'|'pair'|'sync'|'offer'|'tired'|'follow'|'again'|'plain';
/** 저장되는 카드 한 장. vars = 그 까닭을 고른 순간의 이름 · 날짜(다시 열어도 같은 글) */
export interface ThemeCard{id:string;/** 고른 순간의 제목 */title?:string;why:Why;vars?:Record<string,string>;/** 부탁한 멤버 · 짝의 연습 */ask?:{who:string;focus:Focus;with?:string}}
/** 지난 주들의 결과(week-result.ts가 금요일에 한 번 적음) */
export interface GoalLog{week:number;day:number;id:string;title:string;state:'done'|'part'|'none';line:string}
interface Goal{line:string;/** 이름을 따로 쓰는 목표(나머지는 weekly-missions.json) */name?:string;done:string;/** 지나온 길에 붙는 활동 그림 */art:string;/** 포스터의 장소 · 사람. 'job' = 그 일정의 멤버 */bg:string;who:string[]|'job';route:string[][];/** 첫 길로 달성할 수 없는 주(고정 일정 · 지친 멤버)의 다른 길 */alt?:string[][]}
const GOALS=DATA.goals as Record<string,Goal>;
export const goalOf=(id?:string):Goal|undefined=>id?GOALS[id]:undefined;
const FOLLOW=DATA.follow as Record<string,string>;
const SKILL_GOALS=['vocal','dance','rap'] as const;

const debuted=(s:GameState)=>s.company.debutDay!=null&&s.day>=s.company.debutDay;
const given=(s:GameState,id:string)=>s.members.find(m=>m.id===id)?.name.slice(1)??'';
const weekOf=(day:number)=>Math.floor(day/7);
/** 요일 카드의 장소와 사람 수(0 = 그림 한 장, 'job' = 그 일정의 멤버) */
export const sceneOf=(act:string)=>((DATA.scene as unknown as Record<string,[string,number|'job']>)[act]??(DATA.scene as unknown as Record<string,[string,number|'job']>)._)!;
/** 카드의 이름 · 조건 한 줄. 이름은 data/weekly-missions.json 한 곳(「단체 휴가」만 따로) */
export const themeTitle=(id:string):string=>goalOf(id)?.name??missionById(id)?.name??'';
export const themeLine=(id:string):string=>goalOf(id)?.name?goalOf(id)!.done:missionById(id)?.condition??'';
export const currentCard=(w?:StudioState|null)=>w?.mission?.cards?.find(c=>c.id===w.mission!.selected);
/** 이번 주에 고른 카드 모두(둘까지). 첫째가 대표 */
export const currentCards=(w?:StudioState|null):ThemeCard[]=>goalIds(w?.mission).flatMap(id=>w!.mission!.cards?.find(c=>c.id===id)??[]);
/** 지금 이 목표를 내세우는 까닭. 따로 없으면 '' */
export const whyText=(c:ThemeCard)=>c.why==='plain'?'':render((DATA.reason as Record<string,string>)[c.why]!,c.vars??{})??'';

// ── 추천 일정 ─────────────────────────────────────────────
/** 그 종목이 가장 약한 사람부터 n명 */
const weakest=(s:GameState,f:Focus,n:number)=>[...s.members].sort((a,b)=>a.skills[FOCUS_SKILL[f]]-b.skills[FOCUS_SKILL[f]]||a.id.localeCompare(b.id)).slice(0,n).map(m=>m.id);
interface Built{next:StudioState;error:string}
/** 목표가 요구하는 업무를 그날 첫 빈칸에 넣고 나머지 반나절은 각자 연습 */
function placeTask(s:GameState,w:StudioState,R:Rules,b:number,id:string):Built{
  const m=missionById(id),no={next:w,error:'closed'};
  if(!m?.task)return no;
  const card=proposals(s,R).find(o=>o.job.task===m.task&&s.day+o.days>=w.week*7+b)?.job;
  const p=programsFor(s,R).find(x=>x.task===m.task&&x.ok);
  const job:Job|undefined=card??(p&&{task:m.task,approach:m.approach??p.approach,members:s.members.slice(0,p.arity).map(x=>x.id)});
  if(!job)return no;
  const solo=assignBlock(s,w,R,b,'practice');
  if(solo.error)return no;
  const base=solo.next,own={...job,approach:m.approach??job.approach};
  for(const c of board(s,base,R).filter(c=>c.day===b&&!c.past&&!c.fixed)){
    const next=replaceJob(base,b,c.half,c.index,own,R),day=w.week*7+b;
    const at={...s,day,minute:day===s.day?s.minute:R.dayStartMinute,hand:s.hand&&{...s.hand,day}} as GameState;
    if(!issue(at,{...next,day,jobs:dayJobs(next,b)},R))return {next,error:''};
  }
  return no;
}
/** 후보 글자(「활동:종목@순서!」)에서 활동 id만 */
export const tokenAct=(t:string)=>t.replace(/[:@!].*$/,'');
/** 「활동:종목@순서」 하나를 그날에 넣어 봄 */
export function placeToken(s:GameState,w:StudioState,R:Rules,b:number,token:string,opts:{id?:string;at?:GameState;focus?:Record<string,Focus>;duo?:DuoPlan;who?:string[];half?:Half;ask?:ThemeCard['ask']}={}):Built{
  const [,act='',f,n]=token.match(/^([a-z*]+)(?::([a-z]+))?(?:@(\d))?!?$/)??[],at=opts.at??s;
  if(act==='*')return placeTask(s,w,R,b,opts.id??'');
  const focus={...(opts.focus??practiceFocus(at,R))};
  if(f)for(const who of weakest(at,f as Focus,2))focus[who]=f as Focus;
  if(opts.ask&&!opts.ask.with)focus[opts.ask.who]=opts.ask.focus;
  let duo=opts.duo;
  if(act==='duo'&&opts.ask)duo=planWith(at,R,opts.ask.who,opts.ask.focus,opts.ask.with)??duo;
  const who=opts.who??(act==='lesson'&&f?weakest(at,f as Focus,1):n!==undefined?[[...s.members].sort((a,b)=>a.state.stamina-b.state.stamina)[+n]?.id??''].filter(Boolean):undefined);
  return assignBlock(s,w,R,b,act,undefined,duo,focus,{...(who?.length?{who}:{}),...(opts.half?{half:opts.half}:{})});
}
/** 이 주간표를 그대로 마치면 목표가 달성되는가. 판정은 실제와 같은 reached에 맡긴다. */
export const planReaches=(id:string,w:StudioState,R:Rules)=>planPeak(id,w,R)>=0;
/** 이대로 마치면 목표가 이루어지는 날(월 = 0). 닿지 않으면 -1 */
export function planPeak(id:string,w:StudioState,R:Rules):number{
  const m=missionById(id);
  if(!m)return -1;
  w={...w,mission:{...w.mission!,cards:w.mission?.cards??[]}}; // 월요일 카드의 조건으로 본다
  if(reached(m,w))return Math.max(0,...w.receipts.map(r=>r.day%7));
  const receipts=[...w.receipts];
  for(let d=0;d<5;d++){
    const day=w.week*7+d;
    if(receipts.some(r=>r.day===day))continue;
    for(const {job,half} of timetable(dayJobs(w,d),R))for(const j of bundle(job))
      receipts.push({parallel:{},minutes:0,id:'plan',day,title:'',approach:j.approach,grade:'success',task:j.task,members:j.members,
        note:id==='group-video'&&(d===2||d===4&&half==='pm')&&j.task==='practice_group'?'네 명 합동 촬영 완료':'',...(j.duoSync?{duo:{with:j.duoSync.with,...(j.duoSync.video?{video:true as const}:{})}}:{})});
    if(reached(m,{...w,receipts}))return d;
  }
  return -1;
}
export interface GoalPlan{next:StudioState;/** 이대로 마치면 달성되는가 */ok:boolean;/** 목표가 이루어지는 날 */peak:number;/** halves = 오전 · 오후가 다를 때 그 이름들 */days:{act:string;name:string;fixed:boolean;past:boolean;halves?:string[]}[]}
export const planDays=(s:GameState,w:StudioState,R:Rules):GoalPlan['days']=>BLOCKS.map((_,b)=>{
  const v=blockView(s,w,R,b);
  // 반나절만 다른 날은 그날을 대표하는 일(각자 연습이 아닌 쪽)의 이름
  const rows=v.mixed?halfViews(s,w,R,b).filter(h=>h.name):[],main=rows.find(h=>h.act!=='practice');
  return {act:main?.act||v.act,name:main?.name||actOf(v.act)?.name||(v.job?scheduleName(v.job):''),fixed:v.fixed,past:v.past,...(rows.length>1?{halves:rows.map(h=>h.name)}:{})};
});
/** 이 목표로 시작했을 때의 월~금. 고정된 칸은 그대로 두고, 체력이 낮은 날은 쉰다. 저장을 바꾸지 않는다. */
export function goalPlan(s:GameState,w:StudioState,R:Rules,F:Rec,c:Pick<ThemeCard,'id'|'ask'>):GoalPlan{
  const first=w.week===0?(DATA.first.route as Record<string,string[][]>)[c.id]:undefined;
  const g=goalOf(c.id),plan=routePlan(s,w,R,F,c,first??g?.route);
  return plan.ok||!g?.alt?plan:routePlan(s,w,R,F,c,g.alt);
}
function routePlan(s:GameState,w:StudioState,R:Rules,F:Rec,c:Pick<ThemeCard,'id'|'ask'>,g?:string[][]):GoalPlan{
  let next=structuredClone(w),asked=!c.ask,filmed=false;
  if(g)BLOCKS.forEach((_,b)=>{
    const v=blockView(s,next,R,b);
    if(v.past||v.fixed)return;
    const {at,focus,duo}=dayStart(s,next,R,F,b);
    const low=at.members.some(m=>m.state.stamina<R.studio.lowStamina);
    // 목표에 필요한 날만 바꾸고, 나머지(rec)는 지금 추천(week-recommend) 그대로. 레슨은 잔고가 낮아지지 않을 때만
    const own=(g[b]??[]).filter(x=>!x.startsWith('lesson')||s.company.balance-lessonSpend(next,R)-R.support.lesson.cost>=LOW(R)),free=own[0]==='rec';
    const day=[R.weekDaily.recommend[b]??'practice'],want=free?day:own,spare=free?[]:day;
    // 듀엣 영상이 열려 있으면 자체 콘텐츠 자리에
    const list=low&&!want.some(x=>/^(dorm|talk|meal|mediate|\*)|!$/.test(x))?['dorm','practice']
      :[...(!filmed&&videoPairs(at).length&&free?['duovideo']:[]),...want,...spare,'practice','dorm'];
    for(const token of list){
      const ask=!asked&&(c.ask!.with?token==='duo':token.startsWith('practice'))?c.ask:undefined;
      const r=placeToken(s,next,R,b,token,{id:c.id,at,focus,duo,ask});
      if(r.error)continue;
      next=r.next;if(ask)asked=true;if(token==='duovideo')filmed=true;
      break;
    }
  });
  const peak=planPeak(c.id,next,R);
  return {next,ok:!!g&&asked&&peak>=0,peak,days:planDays(s,next,R)};
}
// ── 목표 두 개를 한 주에 ─────────────────────────────────────
export const GOAL_MAX=2;
/** 고른 순서와 상관없이 늘 같은 차례. 넷이 찍는 날은 대표 목표로 판정하므로(studio.recordStudio) 「합동 영상」이 앞 */
export const orderGoals=(cards:readonly ThemeCard[],ids:readonly string[]):ThemeCard[]=>
  cards.filter(c=>ids.includes(c.id)).sort((a,b)=>Number(b.id==='group-video')-Number(a.id==='group-video'));
/** 그날의 오전 · 오후를 다른 주간표에서 그대로 가져온다 */
function takeDay(w:StudioState,from:StudioState,d:number):StudioState{
  const next=structuredClone(w);
  if(w.day===w.week*7+d){next.jobs=structuredClone(from.jobs);return next}
  delete next.calendar[d];if(next.afternoons)delete next.afternoons[d];
  if(from.calendar[d])next.calendar[d]=structuredClone(from.calendar[d]!);
  if(from.afternoons?.[d])(next.afternoons??={})[d]=structuredClone(from.afternoons[d]!);
  return next;
}
/** 섞은 주가 실제로 넣을 수 있는 주인가: 옮긴 날의 편성 검사 · 한 주 레슨 수와 돈 · 같은 제안을 두 번 쓰지 않기 */
function sound(s:GameState,w:StudioState,R:Rules,moved:readonly number[]):boolean{
  const all=[0,1,2,3,4].flatMap(d=>dayJobs(w,d)),offers=all.flatMap(j=>j.card??[]),lessons=all.filter(j=>j.task==='lesson_ext').length;
  if(new Set(offers).size<offers.length||lessons>lessonsLeft(s,R)||lessons&&s.company.balance-lessonSpend(w,R)<LOW(R))return false;
  return moved.every(d=>{
    const day=w.week*7+d,at={...s,day,minute:day===s.day?s.minute:R.dayStartMinute,hand:s.hand&&{...s.hand,day}} as GameState;
    return !issue(at,{...w,day,jobs:dayJobs(w,d)},R);
  });
}
/** 멤버의 부탁으로 온 목표는 그 부탁한 연습까지 들어 있어야 한다 */
const asked=(w:StudioState,c:ThemeCard)=>!c.ask||[0,1,2,3,4].some(d=>dayJobs(w,d).flatMap(bundle).some(j=>focusOf(j.approach)===c.ask!.focus&&
  (c.ask!.with?!!j.duoSync&&[...j.members,j.duoSync.with].includes(c.ask!.who)&&[...j.members,j.duoSync.with].includes(c.ask!.with):j.task==='train_solo'&&j.members.includes(c.ask!.who))));
export interface GoalsPlan extends GoalPlan{/** 목표마다 이루어지는 날(list 차례) */peaks:number[]}
/** 고른 목표를 모두 이루는 월~금. 하나면 goalPlan 그대로, 둘이면 두 추천을 요일마다 섞어 지치지 않고 실력이 가장 오르는 쪽. 함께 넣을 수 없으면 ok=false */
export function goalsPlan(s:GameState,w:StudioState,R:Rules,F:Rec,list:readonly ThemeCard[]):GoalsPlan{
  const [a,b]=list as [ThemeCard,ThemeCard?],one=goalPlan(s,w,R,F,a);
  if(!b)return {...one,peaks:[one.peak]};
  const routes=(c:ThemeCard):GoalPlan[]=>[goalPlan(s,w,R,F,c),...(goalOf(c.id)?.alt&&w.week?[routePlan(s,w,R,F,c,goalOf(c.id)!.alt)]:[])].filter(p=>p.ok);
  // 제안이 들어와야 하는 목표(2주차 「외부 일정」)는 월요일에 날을 정하지 못한다. 하나만 고를 때처럼 막지 않고 나머지 목표의 일정으로 채운다
  const other=goalPlan(s,w,R,F,b);
  if(!one.ok||!other.ok){const p=one.ok||!other.ok?one:other,peaks=[a,b].map(c=>planPeak(c.id,p.next,R));return {...p,ok:true,peak:Math.max(...peaks),peaks}}
  let best:{next:StudioState;peaks:number[];tired:boolean;score:number}|undefined;
  const A=routes(a),B=routes(b);
  for(const p of A)for(const q of B){
    if(best)break; // 기본 추천끼리 되면 다른 길은 보지 않는다
    const free=[0,1,2,3,4].filter(d=>!p.days[d]!.fixed&&!p.days[d]!.past&&JSON.stringify(dayJobs(p.next,d))!==JSON.stringify(dayJobs(q.next,d)));
    for(let mask=0;mask<1<<free.length;mask++){
      const moved=free.filter((_,i)=>mask>>i&1),next=moved.reduce((x,d)=>takeDay(x,q.next,d),p.next),peaks=[planPeak(a.id,next,R),planPeak(b.id,next,R)];
      if(peaks.some(x=>x<0)||!asked(next,a)||!asked(next,b)||!sound(s,next,R,moved))continue;
      const v=previewWeek(s,next,R,F),tired=v.blocks.some(x=>x?.after.members.some(m=>m.stamina<R.studio.lowStamina)),score=v.after.average;
      if(!best||Number(tired)<Number(best.tired)||tired===best.tired&&score>best.score)best={next,peaks,tired,score};
    }
  }
  return best?{next:best.next,ok:true,peak:Math.max(...best.peaks),peaks:best.peaks,days:planDays(s,best.next,R)}:{...one,ok:false,peaks:[one.peak,-1]};
}
/** 월요일에 요일 하나를 다른 활동으로 바꾼 것(하루 전체). 확정할 때 같은 순서로 다시 넣는다 */
export interface DayEdit{b:number;id:string;duo?:DuoPlan;focus?:Record<string,Focus>;opts?:PickOpts}
const put=(s:GameState,w:StudioState,R:Rules,F:Rec,e:DayEdit,day=dayStart(s,w,R,F,e.b))=>{
  return assignBlock(s,w,R,e.b,e.id,undefined,e.duo??day.duo,e.focus??day.focus,e.opts??{});
};
/** 바꾼 요일을 넣은 복사본. 지금 넣을 수 없는 것은 건너뛴다 */
export const editWeek=(s:GameState,w:StudioState,R:Rules,F:Rec,edits:readonly DayEdit[]):StudioState=>edits.reduce((x,e)=>{const r=put(s,x,R,F,e);return r.error?x:r.next},w);
/** day = 그날 아침 상태. 같은 날의 후보를 여럿 견줄 때 한 번만 셈해 넘긴다 */
export const tryDay=(s:GameState,w:StudioState,R:Rules,F:Rec,e:DayEdit,day?:ReturnType<typeof dayStart>):string=>put(s,w,R,F,e,day).error;
export interface DayOption{kind:'rec'|'other'|'ease';id:string;name:string;on:boolean}
/** 그 요일에 넣을 수 있는 활동 모두: 추천이 맨 앞(제안으로만 열리는 일과 한 사람 챙기기는 「전체 활동」). plan = 추천 그대로, w = 지금 바꾼 모양 */
export function dayOptions(s:GameState,plan:GoalPlan,w:StudioState,R:Rules,F:Rec,b:number):DayOption[]{
  const rec=plan.days[b],now=planDays(s,w,R)[b];
  if(!rec||!now||now.fixed||now.past)return [];
  const start=dayStart(s,w,R,F,b);
  const fits=(x:string)=>{const a=actOf(x);return !!a&&!a.care&&(!a.show||a.show(s,R))&&!R.weekBlocks.offers.acts[x]&&!tryDay(s,w,R,F,{b,id:x},start)};
  const out:DayOption[]=[{kind:'rec',id:rec.act,name:rec.name,on:now.act===rec.act}];
  const add=(kind:DayOption['kind'],ids:readonly string[])=>{const x=ids.find(x=>x&&!out.some(o=>o.id===x)&&(x===now.act||fits(x)));if(x)out.push({kind,id:x,name:x===now.act?now.name:actOf(x)!.name,on:x===now.act})};
  // 종류를 번갈아: 혼자 · 넷이 · 콘텐츠 · 쉬기 하나씩, 그다음 자유 시간, 그다음 나머지. 고른 뒤에도 순서가 그대로다(DEC-394)
  const rows=[...new Set(ACTS.map(a=>a.cat))].map(c=>ACTS.map(a=>a.id).filter(x=>actOf(x)!.cat===c&&x!==rec.act&&(x===now.act||fits(x))));
  const row=(i:number)=>{for(const r of rows)if(r[i])add(['free','dorm'].includes(r[i]!)?'ease':'other',[r[i]!])};
  row(0);add('ease',['free']);
  for(let i=1;rows.some(r=>i<r.length);i++)row(i);
  add('other',[now.act]); // 「전체 활동」에서 고른 것도 늘 보인다
  return out;
}
const LOW=(R:Rules)=>R.hand.view?.lowBalance??1_000_000;
/** 이번 주 예정 레슨비(월요일에는 보여 주기만 하고 받지 않는다) */
export const lessonSpend=(w:StudioState,R:Rules)=>[0,1,2,3,4].reduce((n,d)=>n+dayJobs(w,d).filter(j=>j.task==='lesson_ext').length,0)*R.support.lesson.cost;
export const lessonsLeft=(s:GameState,R:Rules)=>Math.max(0,R.support.lesson.perWeek-lessonsUsed(s,R));

// ── 카드 고르기 ────────────────────────────────────────────
const dayName=(day:number)=>'월화수목금토일'[day%7]+'요일';
/** 앞에서부터 내세울 까닭이 있는 후보. 모두 이미 화면에 보이는 사실만 쓴다. */
function reasons(s:GameState,w:StudioState,R:Rules,feasible:ReadonlySet<string>):ThemeCard[]{
  // 지난주 목표가 둘이면 못 이룬 쪽을 먼저 잇는다
  const out:ThemeCard[]=[],week=(s.goalLog??[]).filter(g=>g.week===w.week-1),prev=week.find(g=>g.state!=='done')??week.at(-1);
  // ① 다가오는 평가
  const goal=todayGoal(s,R),clock=evalClock(s,R,goal);
  const lackPop=goal.pop!=null&&goal.popTarget!=null&&goal.pop<goal.popTarget;
  if(goal.target!=null&&!goal.done&&clock.skillLeft<=14&&goal.avg!=null&&goal.avg<goal.target){
    const avg=(f:Focus)=>s.members.reduce((n,m)=>n+m.skills[FOCUS_SKILL[f]],0);
    const f=[...SKILL_GOALS].sort((a,b)=>avg(a)-avg(b))[0]!;
    out.push({id:f,why:'eval',vars:{평가:clock.skillDebut?'데뷔 평가':'월말 평가',n:String(clock.skillLeft),종목:FOCUS_LABEL[f]}});
  }
  if(lackPop&&!goal.done&&clock.popLeft<=28)for(const id of ['camera','fan-talk'])out.push({id,why:'pop',vars:{평가:'데뷔 평가',n:String(clock.popLeft)}});
  const tired=[...s.members].sort((a,b)=>a.state.stamina-b.state.stamina)[0];
  if(tired&&tired.state.stamina<R.studio.tiredStamina)out.push({id:'rest',why:'tired',vars:{이름:given(s,tired.id)}});
  // ② 멤버의 부탁 · 다툼 · 지난주에 이은 다음 걸음
  const mp=s.memberPractice,pair=mp?.pairs?.offer,ask=mp?.offer;
  if(pair&&pair.week===w.week&&pair.done===undefined){
    const [a,b]=pair.key.split('|') as [string,string];
    out.push({id:'joint',why:'pair',vars:{이름A:given(s,a),이름B:given(s,b),종목:FOCUS_LABEL[pair.focus]},ask:{who:a,with:b,focus:pair.focus}});
  }
  if(ask&&ask.week===w.week&&ask.done===undefined&&(SKILL_GOALS as readonly string[]).includes(ask.focus))
    out.push({id:ask.focus,why:'ask',vars:{이름:given(s,ask.who),종목:FOCUS_LABEL[ask.focus]},ask:{who:ask.who,focus:ask.focus}});
  if(feasible.has('mediate'))out.push({id:'mediate',why:'plain'});
  if(prev&&prev.state!=='done')out.push({id:prev.id,why:'again'});
  if(prev?.state==='done'&&FOLLOW[prev.id])out.push({id:FOLLOW[prev.id]!,why:FOLLOW[prev.id]==='practice'?'follow':'plain',vars:{이름:prev.title}});
  // ③ 이번 주가 지나면 없어지는 제안(늘 할 수 있는 연습 · 챙기기는 제외)
  for(const o of proposals(s,R).filter(o=>!/^(care|train|practice)/.test(o.job.task)).sort((a,b)=>a.days-b.days)){
    const m=missions.find(x=>x.task===o.job.task)??(external(o.job.task)?missionById('field'):undefined);
    if(m&&weekOf(s.day+o.days)===w.week)out.push({id:m.id,why:'offer',vars:{업무:taskDef(o.job.task)?.name??'',날:dayName(s.day+o.days)}});
  }
  const near=duoSplits(s).flat().find(([a,b])=>syncOf(s,R,a,b)===R.duoPractice.max-1&&!s.duoSync?.[pairKey(a,b)]?.opened);
  if(near)out.push({id:'joint',why:'sync',vars:{이름A:given(s,near[0]),이름B:given(s,near[1])}});
  return out;
}
export const CARD_MAX=3;
/**
 * 월요일에 한 번 고르고 저장한다(다시 열어도 같은 카드). 2주차는 이야기가 붙은 네 목표 그대로: 세 장과 「다른 이야기 1개」.
 * 첫 주도 같은 네 목표, 요일 추천만 첫 주용(DEC-393). 추천 일정이 실제로 달성에 닿지 않는 목표는 내지 않는다.
 */
export function prepareThemes(s:GameState,R:Rules,F:Rec):void{
  const m=s.studio?.mission;
  if(!s.studio||!m||m.cards||m.selected||s.studio.week<1&&!s.firstWeek08?.free||s.studio.week!==weekOf(s.day)||s.studio.plan||s.day%7!==0)return;
  const w=draft(s,R),{feasible}=missionPool(s,w,R),fine=(c:ThemeCard)=>feasible.has(c.id)&&goalPlan(s,w,R,F,c).ok;
  const cards:ThemeCard[]=[],lines=new Set<string>();
  const add=(c:ThemeCard,fresh=false)=>{
    if(cards.some(x=>x.id===c.id)||fresh&&lines.has(goalOf(c.id)?.line??'')||!goalOf(c.id)||!fine(c))return;
    cards.push(c);lines.add(goalOf(c.id)!.line);
  };
  if(w.week===0){
    for(const id of DATA.first.cards)if(goalPlan(s,w,R,F,{id}).ok)cards.push({id,why:'plain'});
  }else if(w.week===1){
    // 「단체 휴가」만 돈이 들어, 낼 수 없으면 내지 않는다
    for(const id of m.slate.ids)if(!m.blocked.includes(id)&&(id!=='rest'||fine({id,why:'plain'})))cards.push({id,why:'plain'});
  }else{
    const why=reasons(s,w,R,feasible);
    // 까닭이 있는 것끼리도 계열이 겹치지 않게 먼저 고르고, 남는 자리는 이번 주 후보(추첨) → 나머지 순서
    for(const c of why)if(cards.length<CARD_MAX)add(c,true);
    const open=m.slate.ids.filter(id=>!m.blocked.includes(id)),rest=[...open,...R.weekDaily.goalPick,...missions.map(x=>x.id)];
    const last=s.goalLog?.at(-1)?.week,before=(s.goalLog??[]).filter(g=>g.week===last).map(g=>g.id);
    for(const id of rest)if(cards.length<CARD_MAX&&!before.includes(id))add({id,why:'plain'},true);
    for(const c of why)if(cards.length<CARD_MAX)add(c);
    for(const id of rest)if(cards.length<CARD_MAX)add({id,why:'plain'});
  }
  s.studio.mission={...m,cards:cards.map(c=>({...c,title:themeTitle(c.id)}))};
}
/** 카드 화면을 띄울 월요일 아침인가. 이미 고른 주(옛 저장 포함)에는 다시 묻지 않는다. */
export const themesOpen=(s:GameState,w:StudioState)=>!!w.mission?.cards?.length&&(!w.mission.selected||!!w.mission.editing)&&!w.plan&&!w.receipts.length&&
  s.day%7===0&&s.phase==='morning'&&!w.mission.intro;
/** 목표를 정하고 추천 일정을 채운다. go면 이어서 한 주를 확정한다(이야기가 붙은 목표는 이야기를 본 뒤 goTheme). */
export function startTheme(s:GameState,R:Rules,F:Rec,ids:string|readonly string[],go:boolean,lead?:string,edits:readonly DayEdit[]=[]):string{
  const w=draft(s,R),want=typeof ids==='string'?[ids]:ids,list=orderGoals(w.mission?.cards??[],want),[c,also]=list;
  if(!c||list.length!==new Set(want).size||!themesOpen(s,w))return '일정이 바뀌었어요. 다시 확인해 주세요.';
  const plan=goalsPlan(s,w,R,F,list);
  if(list.length>GOAL_MAX||also&&(!plan.ok||w.mission!.blocked.includes(also.id)))return GOALS_TEXT.clash;
  const next=editWeek(s,plan.next,R,F,edits);
  s.studio=w;
  if(!chooseMission(s,c.id,R))return THEME_TEXT.none;
  if(also){s.studio!.mission!.also=also.id;if(also.id==='song')s.studio!.groupOnly=w.mission!.groupOnly}
  const x=draft(s,R);
  x.jobs=next.jobs;x.calendar=next.calendar;x.afternoons=next.afternoons;
  s.studio=withLead(s,x,lead);
  if(list.some(c=>c.ask?.with))choosePair(s,x);
  if(list.some(c=>c.ask&&!c.ask.with))BLOCKS.some((_,b)=>{choosePractice(s,x,b);return !!s.memberPractice?.offer?.choice});
  if(go)x.mission!.go=true;
  return '';
}
/** 이야기까지 본 뒤 확정. 이미 확정했거나 시작 버튼을 누르지 않았으면 아무 일도 없다. */
export function goTheme(s:GameState,R:Rules):boolean{
  const w=s.studio;
  if(!w?.mission?.go||missionPending(w)||w.plan)return false;
  delete w.mission.go;
  return confirmWeek(s,draft(s,R),R,{daily:true});
}
export const actName=(s:GameState,R:Rules,j?:Job)=>j?actOf(actFor(s,R,j))?.name??scheduleName(j):'';
export const focusOf=(approach:string)=>({vocal:'vocal',dance:'dance',rap:'rap',charm:'charm',allure:'charm'} as Record<string,Focus>)[approach];
