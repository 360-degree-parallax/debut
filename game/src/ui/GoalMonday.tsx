// 월요일 두 화면(2026-12-29 사용자 확정 시안 1안): ① 목표를 둘까지 고르고 아래 한 줄에서 월~금을 본다 → ② 집중할 멤버를 화면 가득 고른다.
// 요일을 누르면 그날 할 일을 바꾼다(WeekdaySwap). 능력치 숫자와 집중할 멤버는 여기서만 정하고, 그날의 오전 · 오후는 아침 화면에서 고른다. 규칙은 core/week-theme.ts, 자리는 goal-monday-layout.ts. 가로 전용.
import {crowdPoints} from '../core/crowd';
import type {ComponentChildren} from 'preact';
import {useEffect,useMemo,useRef,useState} from 'preact/hooks';
import {act,F,R} from '../game';
import type {GameState} from '../core/model';
import {draft,type Job,type StudioState} from '../core/studio';
import {THEME_TEXT as T,GOAL_MAX,dayOptions,editWeek,goTheme,goalOf,goalPlan,goalsPlan,orderGoals,planDays,planPeak,sceneOf,startTheme,themeLine,themeTitle,tryDay,whyText,type DayEdit,type ThemeCard} from '../core/week-theme';
import W from '../../data/week-swap-ui.json';
import G from '../../data/week-goals-ui.json';
import LEAD_ART from '../../data/week-lead-art.json';
import {soloHalf,withLead} from '../core/week-lead';
import {previewDay,previewWeek} from '../core/week-preview';
import {bundle,dayJobs} from '../core/week-grid';
import {goalIds,missionById} from '../core/mission-flow';
import {BLOCKS,actOf} from '../core/week-blocks';
import {evalClock,todayGoal} from '../core/today';
import {profileOf} from '../core/profile';
import {SKILLS} from '../core/model';
import {SKILL_LABEL} from '../core/labels';
import {readiness,readinessAfter,teamSkills,weakest} from '../core/readiness';
import {ReadyRing,evalName} from './ReadyRing';
import {lowestStamina,dayFacts,popGain,fandomGain,memberGains,weekFacts,signed,num,type Delta,type Fact} from './week-delta';
import {tryStartDay} from './edition-store';
import {MenuButton} from './SunHome';
import {WeekPick} from './WeekPick';
import {colorOf} from './WeekBlocks';
import {placeArt} from './DayArc';
import {bustsOf} from './day-arc-art';
import {MemberScreen,faceFile,standing,type Standing} from './member-art';
import {cssUrl,portraitUrl} from './Face';
import {say} from './week-lights';
import {useBack} from './navigation';
import {useShellRequest} from './shell-nav';
import {MorningWeek} from './MorningWeek';
import {dayArt,dayKin,dayPair,dayPart,scenePos,SCENE_W,SCENE_H} from './scene-focus';
import {useBox} from './use-box';
import {SIDE,byHeight,fadeMask,pickOf,seats,stageOf,type Poster,type Rect,type Seat,type Stage} from './goal-monday-layout';
import {WeekdaySwap,type Choice} from './WeekdaySwap';
import './goal-monday.css';

type Run=(f:(x:GameState)=>void)=>void;
/** 확정까지 한 번에. 이야기가 붙은 목표는 이야기를 보고 난 뒤 이어서 부른다. */
export function runTheme(run:Run){
  run(x=>{if(goTheme(x,R))act.week.run(x,d=>tryStartDay(d),{morning:true})});
}
/** 확정하기 전에 다른 화면에 다녀오거나 새로고침해도 고르던 자리를 지킨다. 게임 저장이 아니라 이 기기에만 둔다. edits = 고른 목표마다 바꾼 요일 */
interface Kept{key:string;/** 고른 목표(누른 차례) */on:string[];page:'cards'|'lead';lead?:string;edits:Record<string,DayEdit[]>}
const KEPT='debut-week-pick';
let kept:Kept|null=null;
const keep=(x:Kept|null)=>{kept=x;try{if(x)localStorage.setItem(KEPT,JSON.stringify(x));else localStorage.removeItem(KEPT)}catch{/* 저장이 막힌 환경: 이번 화면에서만 지킴 */}};
const recall=(key:string,cards:ThemeCard[]):Kept|undefined=>{
  if(kept?.key===key)return kept;
  try{
    const x=JSON.parse(localStorage.getItem(KEPT)??'null') as Kept|null;
    if(x?.key===key&&Array.isArray(x.on)&&x.on.length>0&&x.on.length<=GOAL_MAX&&x.on.every(id=>cards.some(c=>c.id===id))&&['cards','lead'].includes(x.page)&&Object.values(x.edits).every(Array.isArray))return x;
  }catch{/* 읽지 못하면 처음부터 */}
};

const NO_EDITS:DayEdit[]=[];
const room=(id:string)=>cssUrl(`scene/portrait/${id}.webp`);
/** 녹음실 그림은 가운데에 마이크가 서 있다. 사람은 그 왼쪽에 선다 */
const booth=(id:string)=>goalOf(id)!.bg==='recording-booth';
const Next=()=><svg viewBox="0 0 8 13" width="8" height="13" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 6.5l-5 5"/></svg>;
const Facts=({list,cls=''}:{list:Fact[];cls?:string})=>list.length?<p class={'gw-nums '+cls}>{list.map(f=><span key={f.key} data-fact={f.key} class={f.down?'dn':undefined}>{f.label} <b>{f.value}</b></span>)}</p>:null;

/** 사람들. 그림은 자르거나 덧칠하지 않고 자리만 정한다 */
function People({ids,at}:{ids:readonly string[];at:(n:number)=>Seat[]}){
  const list=(bustsOf([...ids])??[]).map(b=>standing(b,'home')).filter((x):x is Standing=>!!x),spots=byHeight(at(list.length),list.map(p=>profileOf(p.id)?.height));
  return <>{list.map((p,i)=>{
    const m=spots[i];
    if(!m)return null;
    const k=m.f/(p.g.chin-p.g.top);
    return <img key={p.id} alt="" draggable={false} src={portraitUrl(p.src)} style={{height:p.g.h*k+'px',left:m.x-p.g.cx*k+'px',top:m.y-p.g.top*k+'px',zIndex:m.z}}/>;
  })}</>;
}
/** 왼쪽 포스터: 방 · 사람 · 어두운 막이 저마다 조금씩 다른 자리에서 배경으로 스며든다 */
function PosterArt({p,bg,big,at,children}:{p:Poster;bg:string;big:boolean;/** 배경 그림의 자리(소품이 머리 뒤에 오지 않게) */at?:string;children:ComponentChildren}){
  const mask=(a:number,b:number)=>{const m=fadeMask(a,b);return {WebkitMaskImage:m,maskImage:m}},w=p.w+p.fade+60+'px',[a,b,c,d]=p.veil;
  return <div class="gw-poster" aria-hidden="true">
    <div style={mask(p.w-p.fade*.6,p.w+p.fade)}><i style={{width:w,backgroundImage:bg,backgroundPosition:at}}/></div>
    <div style={mask(p.w-(big?0:26),p.w+p.fade*(big?.5:.42))}>{children}</div>
    <div style={mask(p.w-p.fade*.45,p.w+p.fade*.9)}><i style={{width:w,background:`linear-gradient(#120c24b8,#120c2400 ${a}px,#120c2400 ${b}px,#120c24${big?'c4':'d0'} ${c}px,#120c24f5 ${d}px)`}}/></div>
  </div>;
}

export function GoalMonday({s,run}:{s:GameState;run:Run}){
  const w=draft(s,R),m=w.mission!,cards=m.cards!,key=s.day+':'+s.rng+':'+cards.map(c=>c.id).join();
  const first=useMemo(()=>recall(key,cards),[key]);
  const [on,setOn]=useState(()=>{const now=goalIds(m).filter(id=>cards.some(c=>c.id===id));return first?.on??(now.length?now:[cards[0]!.id])});
  const [page,setPage]=useState<Kept['page']>(first?.page??'cards');
  const [lead,setLead]=useState(first?first.lead:w.lead),[changes,setChanges]=useState<Kept['edits']>(first?.edits??{});
  const [error,setError]=useState(''),once=useRef(false),{ref,box}=useBox<HTMLDivElement>();
  const picked=orderGoals(cards,on),pair=picked.map(c=>c.id).join('+'),card=picked[0]!;
  const edits=changes[pair]??NO_EDITS,setEdits=(e:DayEdit[])=>setChanges({...changes,[pair]:e});
  useEffect(()=>keep({key,on,page,lead,edits:changes}),[key,on,page,lead,changes]);
  const plans=useMemo(()=>new Map(cards.map(c=>[c.id,goalPlan(s,w,R,F,c)])),[key]);
  const plan=useMemo(()=>goalsPlan(s,w,R,F,picked),[key,pair]),next=useMemo(()=>editWeek(s,plan.next,R,F,edits),[plan,edits]);
  // 개인 연습이 없는 주에는 집중할 사람도 없다
  const canLead=[0,1,2,3,4].some(d=>dayJobs(next,d).some(j=>soloHalf(s,j))),who=canLead?lead:undefined;
  const look=(x:StudioState):Look=>{const p=previewWeek(s,x,R,F);return {p,d:{before:p.now,after:p.after}}};
  const now=useMemo(()=>look(withLead(s,next,who)),[next,who]);
  const others=useMemo(()=>new Map(cards.map(c=>{const {d}=look(plans.get(c.id)!.next);return [c.id,weekFacts(d,goalOf(c.id)!,c.id)]})),[plans]);
  const peaks=useMemo(()=>picked.map(c=>planPeak(c.id,next,R)),[next,pair]);
  const toggle=(id:string)=>{
    const has=on.includes(id),want=has?on.filter(x=>x!==id):[...on,id];
    const bad=!want.length?G.keepOne:want.length>GOAL_MAX?say(G.limit,{n:GOAL_MAX}):!has&&!goalsPlan(s,w,R,F,orderGoals(cards,want)).ok?G.clash:'';
    setError(bad);
    if(!bad)setOn(want);
  };
  const back=page==='lead'?()=>{setPage('cards');setError('')}:undefined;
  useBack('today',back,2);
  const [week,setWeek]=useState(false); // 전체 메뉴 「주간표」
  useShellRequest(['weekly'],()=>setWeek(true));
  useBack('today',week?()=>setWeek(false):undefined,3);
  const start=()=>{
    if(once.current)return;
    once.current=true;let e='';
    const go=!m.editing;
    run(x=>{e=startTheme(x,R,F,picked.map(c=>c.id),go,who,edits)});
    if(e){once.current=false;setError(e);return}
    keep(null);
    if(go)runTheme(run);
  };
  const L=box&&stageOf(box.w,box.h);
  const props={s,L:L!,picked,peaks,plan,next,now,error};
  if(week)return <MorningWeek s={s} run={run} back={()=>setWeek(false)}/>;
  const end=<button type="button" class="gw-go is-main" data-start onClick={start}>{m.editing?T.change:T.confirm}</button>;
  return <MemberScreen.Provider value="home"><div ref={ref} class="gw" data-goals={cards.length} data-page={page}>
    {L&&<div class={'gw-stage'+(L.narrow?' is-narrow':'')} style={{width:L.w+'px',height:L.h+'px',transform:L.k===1?undefined:`scale(${L.k})`}}>
      {page==='lead'&&canLead?<LeadPick s={s} L={L} next={next} who={who} setLead={setLead} back={back!} error={error} end={end}/>
        :<Cards {...props} cards={cards} plans={plans} others={others} who={who} edits={edits} setEdits={setEdits} toggle={toggle} clear={()=>setError('')}
          end={canLead?<button type="button" class="gw-go is-main" data-pick-go onClick={()=>{setPage('lead');setError('')}}>{G.next}<Next/></button>:end}
          cancel={m.editing?()=>run(x=>{if(x.studio?.mission)x.studio.mission.editing=false}):undefined}/>}
    </div>}
  </div></MemberScreen.Provider>;
}

type Look={p:ReturnType<typeof previewWeek>;d:{before:ReturnType<typeof previewWeek>['now'];after:ReturnType<typeof previewWeek>['after']}};
type Plan=ReturnType<typeof goalPlan>;type Both={main:Fact[];more:Fact[]};
interface Shared{s:GameState;L:Stage;/** 고른 목표(첫째가 대표) · 목표마다 이루어지는 날 */picked:ThemeCard[];peaks:number[];plan:Plan;next:StudioState;now:Look;error:string}
/** 포스터의 사람: 목표마다 정해 둔 사람, 'job' = 그 목표를 이루는 날의 멤버. 멤버의 부탁이면 부탁한 사람 */
function castOf(s:GameState,c:ThemeCard,next:StudioState,peak:number):string[]{
  if(c.ask)return [c.ask.who,...(c.ask.with?[c.ask.with]:[])];
  const g=goalOf(c.id)!,all=s.members.map(m=>m.id);
  if(g.who!=='job')return g.who.filter(id=>all.includes(id));
  return jobCast(dayJobs(next,Math.max(0,peak)),all);
}
const jobCast=(jobs:Job[],all:string[])=>{
  // 각자 연습이 아닌 쪽의 사람들
  const main=jobs.flatMap(bundle).filter(j=>j.task!=='train_solo'&&j.members.length)[0],ids=main?[...new Set([...main.members,...(main.duoSync?[main.duoSync.with]:[])])]:[];
  return ids.length?ids.filter(id=>all.includes(id)):all;
};

/** 멤버 평균 보컬 · 댄스 · 래핑의 앞뒤(반 단계 등급 · 점수) */
function skillChange(d:Delta){
  const from=teamSkills(d.before.members,R),to=teamSkills(d.after.members,R);
  return from.map((a,i)=>({key:a.skill as string,label:SKILL_LABEL[a.skill],from:a.step,to:to[i]!.step,by:to[i]!.score-a.score}));
}
function fatigue(s:GameState,p:Look['p']){
  const low=lowestStamina(p.blocks);
  const member=low&&s.members.find(m=>m.id===low.id);
  return low&&member?say(T.fatigue,{날:BLOCKS[low.day]!.label,이름:member.name,n:low.value}):undefined;
}

const mean=(d:Delta,k:'stamina'|'mental')=>[d.before,d.after].map(x=>Math.round(x.members.reduce((n,m)=>n+m[k],0)/Math.max(1,x.members.length))) as [number,number];
/** 평가 준비: 원(지금 · 예상) 옆에 능력 셋과 컨디션 둘, 그 아래 인기 · 돈 · 팬덤. 평가가 없으면 원 없이 */
function Prep({s,d}:{s:GameState;d:Delta}){
  const v=readiness(s,R),next=v&&readinessAfter(s,R,d.after),low=weakest(teamSkills(s.members,R));
  let name=v&&say(T.prep,{평가:evalName(v.kind)});
  if(next?.kind==='month'){
    name=next.margin===0?(next.pass?T.atTarget:T.justShort)
      :say(next.pass?T.above:T.below,{n:Math.abs(next.margin)});
  }
  const state=(['stamina','mental'] as const).map(k=>({k,label:k==='stamina'?'체력':'멘탈',v:mean(d,k)}));
  return <div class="gw-prep">
    {v&&next&&<ReadyRing now={v.percent} next={next.percent} size={82} width={7} font={18} text={say(T.about,{n:next.percent})} sub={say(T.nowAt,{n:v.percent})}
      label={[name,say(T.nowAt,{n:v.percent}),say(T.about,{n:next.percent})].join(', ')}/>}
    <div>{name&&<p class="gw-prep-name">{name}</p>}
      <ul>{skillChange(d).map(x=><li key={x.key} data-skill={x.key} class={x.key===low?'is-low':undefined}>
        <span>{x.key===low?say(T.short,{능력:x.label}):x.label}</span>
        <b>{x.from.label!==x.to.label&&<><s>{x.from.label}</s> → </>}<em>{x.to.label}</em></b></li>)}
        {state.map(({k,label,v:[a,b]})=><li key={k} data-fact={k} class={b<a?'dn':undefined}><span>{label}</span><b>{a!==b&&<><s>{a}</s> → </>}<em>{b}</em></b></li>)}</ul>
      <Stats s={s} d={d}/></div>
  </div>;
}
/** 인기 · 드는 돈 · 팬덤 · 여론. 자리가 모자라면 뒤에서부터 빠진다 */
function Stats({s,d}:{s:GameState;d:Delta}){
  const target=readiness(s,R)?todayGoal(s,R).popTarget:null;
  const from=crowdPoints(d.before.popularity,'popularity',R),to=crowdPoints(d.after.popularity,'popularity',R),fans=fandomGain(d),f=weekFacts(d,{line:'팬덤'},'');
  const rest=[...f.main,...f.more],money=rest.find(x=>x.key==='money'),opinion=rest.find(x=>x.key==='opinion');
  const one=(x:Fact)=><span key={x.key} data-fact={x.key} class={x.down?'dn':undefined}>{x.label} <b>{x.value}</b></span>;
  return <p class="gw-nums is-stats">
    {(popGain(d)!==0||target!=null)&&<span data-fact="popularity" class={popGain(d)<0?'dn':'is-crowd'}>인기 {num(from)}{from!==to&&<> → <b>{say(T.popTo,{n:num(to)})}</b></>}{target!=null&&' / '+say(T.debutLine,{n:num(crowdPoints(target,'popularity',R))})}</span>}
    {money&&one(money)}{fans!==0&&<span data-fact="fandom" class={fans<0?'dn':'is-crowd'}>팬덤 <b>{signed(fans)}</b></span>}{opinion&&one(opinion)}</p>;
}
/** 분류마다 색: 고른 목표의 바탕과, 요일 줄에서 그 목표를 이루는 날의 점 */
const TONES:Record<string,[string,string]>={'콘텐츠':['#ff9fcf','#7a1f56'],'데뷔 준비':['#9db8ff','#27408f'],'대외 활동':['#ffc98a','#74441a'],'멤버 관리':['#8fe6c0','#14614c'],'실력 육성':['#c3a8ff','#4d2a9e'],'팬덤':['#ffa8a8','#7a2440'],'회사 운영':['#e6d38a','#5c4a18']};
const toneOf=(id:string)=>TONES[missionById(id)?.category??'']??TONES['실력 육성']!;
/** 목표를 언제 이루는지 한 줄. 하나면 그 목표를 고른 까닭 · 조건 */
function lineOf(picked:ThemeCard[],peaks:number[]):string{
  const [a,b]=picked,miss=peaks.findIndex(p=>p<0);
  if(!b)return peaks[0]!<0?goalOf(a!.id)!.done:whyText(a!)||themeLine(a!.id);
  if(miss>=0)return themeTitle(picked[miss]!.id)+': '+goalOf(picked[miss]!.id)!.done;
  const day=(i:number)=>BLOCKS[peaks[i]!]!.label;
  return peaks[0]===peaks[1]?say(G.onePeak,{날:day(0)}):picked.map((c,i)=>themeTitle(c.id)+' '+say(T.swapDay,{날:day(i)})).join(', ');
}

interface CardsProps extends Shared{cards:ThemeCard[];plans:Map<string,Plan>;others:Map<string,Both>;who?:string;edits:DayEdit[];setEdits:(e:DayEdit[])=>void;toggle:(id:string)=>void;clear:()=>void;/** 오른쪽 아래 단추 */end:ComponentChildren;cancel?:()=>void}
function Cards({s,L,picked,peaks,plan,next,now,error,cards,plans,others,who,edits,setEdits,toggle,clear,end,cancel}:CardsProps){
  /** 바꾸는 요일과, 열 때의 모양(「취소」면 이리로) */
  const [open,setOpen]=useState<Open|null>(null);
  const days=useMemo(()=>planDays(s,next,R),[next]),card=picked[0]!,film=card.id==='group-video'?peaks[0]!:-1;
  const nameOf=(b:number)=>b===film?themeTitle('group-video'):days[b]!.name||T.blank;
  const show=(b:number)=>{clear();setOpen({b,saved:edits,next})};
  if(open)return <Swap {...{s,L,picked,peaks,plan,next,now,error,who,edits,setEdits,open,setOpen,days,film,nameOf,show}}/>;
  const view=todayGoal(s,R),clock=evalClock(s,R,view),{poster,text,tiles,strip}=L.pick,at=tiles(cards.length);
  const cast=castOf(s,card,plan.next,Math.max(0,peaks[0]!)),space=text-60,line=lineOf(picked,peaks);
  const f=cast.length>2?Math.min(space*.64,poster.w*.175):cast.length===2?Math.min(space*.75,poster.w*.23):Math.min(space*.9,poster.w*.3),top=56+Math.max(0,space-f*1.4)*.3;
  return <>
    <PosterArt key={card.id} p={poster} bg={room(goalOf(card.id)!.bg)} big><People ids={cast} at={n=>seats(n,poster.w*(n===2&&booth(card.id)?.36:.5)-14,poster.w*.9,top,f)}/></PosterArt>
    <header class="gw-head"><em>{say(T.week,{n:s.studio!.week+1})}</em><h2>{T.title}</h2>
      {!view.done&&view.target!=null&&<p>{say(T.clock,{평가:clock.skillDebut?'데뷔 평가':'월말 평가',n:clock.skillLeft})}</p>}<MenuButton s={s}/></header>
    <div class="gw-text" data-on={picked.map(c=>c.id).join()} style={{left:SIDE+'px',width:at[0]!.x-SIDE-12+'px',bottom:L.h-strip.y+8+'px'}}>
      <b aria-live="polite">{picked.map(c=>themeTitle(c.id)).join(' · ')}</b>
      {error?<span class="is-missed" role="alert">{error}</span>:<span class={peaks.some(p=>p<0)?'is-missed':undefined} data-missed={peaks.some(p=>p<0)?'':undefined}>{fatigue(s,now.p)??line}</span>}
      <Prep s={s} d={now.d}/>
    </div>
    <div role="group" aria-label={T.title}>{cards.map((c,i)=><Tile key={c.id} s={s} c={c} b={at[i]!} on={picked.includes(c)} plan={plans.get(c.id)!} facts={others.get(c.id)!} tap={()=>toggle(c.id)}/>)}</div>
    <ol class="gw-days gw-strip" aria-label={T.days} style={{left:strip.x+'px',top:strip.y+'px',width:strip.w+'px',height:strip.h+'px'}}>{days.map((d,b)=>{
      const name=nameOf(b),here=picked.filter((_,i)=>peaks[i]===b),day=say(T.swapDay,{날:BLOCKS[b]!.label}),facts=now.p.blocks[b]?dayFacts(now.p.blocks[b]!):[];
      const body=<><b>{BLOCKS[b]!.label}</b><span class={name.length>6?'is-long':undefined}>{name}</span>{here.length>0&&<i aria-hidden="true">{here.map(c=><u key={c.id} style={{background:toneOf(c.id)[0]}}/>)}</i>}</>;
      return <li key={b} data-day={b} data-act={d.act} data-peak={here.length?here.map(c=>c.id).join():undefined}>
        {d.fixed||d.past||!d.name?<div class="gw-cell" data-fixed="">{body}</div>:<button type="button" class="gw-cell" aria-label={[day,name,...here.map(c=>themeTitle(c.id)),...facts.map(f=>f.label+' '+f.value),T.swap].join(' ')} onClick={()=>show(b)}>{body}</button>}</li>})}</ol>
    <div class="gw-foot">{cancel&&<button type="button" class="gw-go is-back" onClick={cancel}>{T.back}</button>}{end}</div>
  </>;
}
const Check=({on}:{on:boolean})=><i class={'gw-check'+(on?' is-on':'')} aria-hidden="true"><svg viewBox="0 0 12 12" width="12" height="12"><path d="M2.5 6.3 5 8.7 9.6 3.6"/></svg></i>;
/** 목표 하나. 누르면 켜고 끈다 */
function Tile({s,c,b,on,plan,facts,tap}:{s:GameState;c:ThemeCard;b:Rect;on:boolean;plan:Plan;facts:Both;tap:()=>void}){
  const who=castOf(s,c,plan.next,plan.peak),name=themeTitle(c.id),cat=missionById(c.id)?.category??'',[tone,dark]=toneOf(c.id),money=facts.main.find(x=>x.key==='money');
  const fact=[...facts.main,...facts.more].find(x=>x.key!=='money'),pic=b.w*.4,h=b.h;
  const at=(n:number):Seat[]=>n>2?seats(n,pic*.5,pic*.98,h*.2,Math.min(h*.42,pic*.25)):n===2?[{x:pic*.28,y:h*.14,f:Math.min(h*.56,pic*.4),z:1},{x:pic*.68,y:h*.14,f:Math.min(h*.56,pic*.4),z:1}]:[{x:pic*.46,y:h*.12,f:Math.min(h*.74,pic*.6),z:1}];
  return <button type="button" class="gw-tile" aria-pressed={on} data-goal={c.id} aria-label={[cat,name,...[fact,money].flatMap(x=>x?[x.label+' '+x.value]:[])].join(' ')}
    style={{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:h+'px','--tone':tone,'--dark':on?dark:'#1b1040'}} onClick={tap}>
    <span class="gw-photo"><i style={{backgroundImage:room(goalOf(c.id)!.bg)}}/><People ids={who} at={at}/><u/></span>
    <span class="gw-lb" style={{left:pic+4+'px'}}><b>{name}{money&&<small data-fact="money" class={money.down?'dn':undefined}>{money.value}</small>}</b>
      {fact&&<span data-fact={fact.key} class={fact.down?'dn':undefined}>{fact.label} <em>{fact.value}</em></span>}</span><Check on={on}/></button>;
}

interface Open{b:number;saved:DayEdit[];next:StudioState}
interface SwapProps extends Shared{who?:string;edits:DayEdit[];setEdits:(e:DayEdit[])=>void;open:Open;setOpen:(o:Open|null)=>void;days:ReturnType<typeof planDays>;/** 「합동 영상」을 찍는 날 */film:number;nameOf:(b:number)=>string;show:(b:number)=>void}
/** 요일 바꾸기: 왼쪽은 고른 목표와 한 주 결과, 나머지는 그날 넣을 수 있는 활동(WeekdaySwap) */
function Swap({s,L,picked,peaks,plan,next,now,error,who,edits,setEdits,open,setOpen,days,film,nameOf,show}:SwapProps){
  const [all,setAll]=useState(false),[why,setWhy]=useState(''),day=open.b,card=picked[0]!;
  const goal=goalOf(card.id)!,{poster,x}=L.week,cast=castOf(s,card,plan.next,plan.peak),missed=peaks.some(p=>p<0);
  const edited=(e:DayEdit)=>[...edits.filter(o=>o.b!==e.b),...(plan.days[e.b]!.act===e.id&&!e.duo&&!e.focus&&!e.opts?[]:[e])];
  const put=(e:DayEdit)=>{
    const bad=tryDay(s,next,R,F,e);
    if(!bad){setEdits(edited(e));setWhy('')}else setWhy(bad);
    return bad;
  };
  const close=()=>setOpen(null),cancel=()=>{setEdits(open.saved);close()};
  useEffect(()=>setWhy(''),[day]);
  useBack('today',all?()=>setAll(false):cancel,3);
  // 그날 넣을 수 있는 활동을 모두. 값은 열 때 한 번만 셈한다(고르는 동안 순서 · 값이 흔들리지 않게)
  const list=useMemo(():Choice[]=>{const others=editWeek(s,plan.next,R,F,open.saved.filter(e=>e.b!==open.b));return dayOptions(s,plan,open.next,R,F,open.b).map(o=>{
    const b=open.b,w=withLead(s,o.on?open.next:editWeek(s,others,R,F,[{b,id:o.id}]),who),d=planDays(s,w,R)[b]!,block=previewDay(s,w,R,F,b),shoot=card.id==='group-video'&&planPeak(card.id,w,R)===b;
    return {id:o.id,name:shoot?themeTitle('group-video'):o.name,cat:actOf(o.id)?.cat??2,facts:block?dayFacts(block):[],photo:(width,label)=><DayPhoto s={s} next={w} d={d} b={b} w={width} label={label} film={shoot} lead={who} cast={castOf(s,card,plan.next,plan.peak)} veil={false}/>};
  })},[open]);
  const pick=(id:string)=>{if(id===days[day]!.act)return;if(id===planDays(s,open.next,R)[day]!.act){setEdits(open.saved);setWhy('')}else put({b:day,id})};
  if(all)return <div class="gw-all"><WeekPick s={s} w={next} b={day} whole back={()=>setAll(false)} clear={()=>''}
    assign={(id,duo,focus,opts)=>{const e=put({b:day,id,...(duo?{duo}:{}),...(focus?{focus}:{}),...(opts&&Object.keys(opts).length?{opts}:{})});if(!e){setAll(false);close()}return e}}/></div>;
  // 능력과 상태 다섯 + 돈. 호감도는 그날 카드에 보인다
  const facts=weekFacts(now.d,goal,card.id),money=facts.main.filter(f=>f.key==='money'),top=[...facts.main,...facts.more].filter(f=>f.key!=='money'&&f.key!=='chemi').slice(0,money.length?5:6);
  const order=[...SKILLS,'stamina','mental','motivation'] as readonly string[],rank=(f:Fact)=>{const i=order.indexOf(f.key);return i<0?order.length:i};
  const skill=top.filter(f=>(SKILLS as readonly string[]).includes(f.key)).sort((a,b)=>rank(a)-rank(b)),state=top.filter(f=>!skill.includes(f)).sort((a,b)=>rank(a)-rank(b));
  (skill.length&&skill.length<state.length?skill:state).push(...money);
  const f=Math.min(94,poster.w*.45),two=picked.length>1;
  return <>
    <PosterArt p={poster} bg={room(goal.bg)} big={false} at={booth(card.id)?'8% 30%':undefined}><People ids={cast.length>1?[cast.at(-1)!,cast.at(-2)!]:cast} at={n=>n>1?[{x:poster.w*.7,y:46,f:f*.81,z:1},{x:poster.w*.3,y:46,f:f*.81,z:1}]:[{x:poster.w*.5,y:50,f,z:1}]}/></PosterArt>
    <header class="gw-head is-week"><button type="button" class="gw-back" aria-label={T.title} onClick={cancel}><Back/></button><h2 class="gw-hide">{T.days}</h2><MenuButton s={s}/></header>
    <div class={'gw-text is-week'+(two?' is-two':'')} style={{left:SIDE+'px',width:x-SIDE-18+'px'}}>{!two&&<small aria-live="polite">{fatigue(s,now.p)??missionById(card.id)?.category}</small>}
      <b>{picked.map((c,i)=><>{i>0&&<br/>}{themeTitle(c.id)}</>)}</b><span class={missed?'is-missed':undefined} data-missed={missed?'':undefined}>{lineOf(picked,peaks)}</span><Facts list={skill} cls="is-sum"/><Facts list={state} cls="is-sum"/></div>
    <WeekdaySwap key={day} at={pickOf(L)} day={day} list={list} now={days[day]!.act} error={why||error} pick={pick} cancel={cancel} done={close} all={()=>{setWhy('');setAll(true)}}
      days={days.map((d,b)=>({name:nameOf(b),act:d.act,peak:peaks.includes(b)||b===film,tap:d.fixed||d.past||!d.name?undefined:()=>b===day?close():show(b)}))}
      bar={items=>items.length?<Bar w={pickOf(L).bar} label={W.raise} items={items.map(i=>({...i,data:{'data-up':i.id}}))}/>:<span/>}/>
  </>;
}
const Back=()=><svg viewBox="0 0 11 18" width="11" height="18" fill="none" aria-hidden="true"><path d="M9 2 2 9l7 7"/></svg>;

/** 집중하는 일러스트(3:2). 칸을 채우고, 얼굴이 가운데에 오게 옆을 자른다 */
function leadArt(id:string,w:number,h:number){
  const a=(LEAD_ART as unknown as Record<string,{src:string;x:number}|undefined>)[id];
  if(!a)return null;
  const W=Math.max(w,h*1216/832),left=Math.max(w-W,Math.min(0,w*.52-W*a.x));
  return <i class="gw-lead-art" style={{backgroundImage:cssUrl(a.src),backgroundSize:W+'px auto',backgroundPosition:left+'px 0'}}/>;
}
/** 집중하면 달라지는 능력 하나: 고르게 할 때와 집중할 때. 이번 주 개인 연습이 없으면 없다 */
interface LeadGain{key:string;label:string;from:number;to:number}
function leadGain(s:GameState,next:StudioState,id:string):LeadGain|undefined{
  const gains=(who?:string)=>{const p=previewWeek(s,withLead(s,next,who),R,F);return memberGains({before:p.now,after:p.after},id)},even=gains();
  return gains(id).map(g=>({key:g.key,label:g.label,from:even.find(e=>e.key===g.key)?.by??0,to:g.by})).filter(g=>g.to>g.from).sort((a,b)=>(b.to-b.from)-(a.to-a.from)||b.to-a.to)[0];
}
const SLANT=34;
/** ② 집중할 멤버(2026-12-29 사용자 확정 시안 「네 컷」): 비스듬히 나눈 칸이 화면을 끝까지 채우고, 고른 칸이 넓어진다. 다시 누르거나 「넷이 고르게」면 고르게 */
function LeadPick({s,L,next,who,setLead,back,error,end}:{s:GameState;L:Stage;next:StudioState;who?:string;setLead:(id?:string)=>void;back:()=>void;error:string;end:ComponentChildren}){
  const rows=useMemo(()=>s.members.map(m=>({id:m.id,name:m.name,gain:leadGain(s,next,m.id)})),[next]);
  const n=rows.length,at=rows.findIndex(m=>m.id===who),big=at<0?L.w/n:L.w*.4,small=at<0?big:(L.w-big)/Math.max(1,n-1);
  const x=(i:number)=>i*small+(at>=0&&i>at?big-small:0);
  return <>
    <div role="group" aria-label={G.leadTitle}>{rows.map((m,i)=>{
      const on=i===at,a=i?SLANT:0,b=i<n-1?SLANT:0,w=on?big:small,W=w+(a+b)/2;
      return <button key={m.id} type="button" class={'gw-lead'+(at>=0&&!on?' is-off':'')} data-lead={m.id} aria-pressed={on} disabled={!m.gain&&!on}
        style={{left:x(i)-a/2+'px',width:W+'px',clipPath:`polygon(${a}px 0,100% 0,calc(100% - ${b}px) 100%,0 100%)`,'--c':colorOf(m.id)}} onClick={()=>setLead(on?undefined:m.id)}>
        {leadArt(m.id,W,L.h)??<span class="gw-lead-art"><People ids={[m.id]} at={()=>[{x:W*.5,y:L.h*.1,f:Math.min(W*.44,L.h*.3),z:1}]}/></span>}<u/>
        <span class="gw-lead-text" style={{left:a/2+(i?16:24)+'px'}}><b>{m.name}</b>
          {m.gain?<span data-fact={m.gain.key}>{m.gain.label}{on&&<><s>{signed(m.gain.from)}</s> → </>}<em>{signed(m.gain.to)}</em></span>:<span>{G.leadNone}</span>}</span>
        {on&&<Check on/>}</button>})}</div>
    <svg class="gw-lead-line" aria-hidden="true" width={L.w} height={L.h}>{rows.slice(1).map((m,k)=>{const l=x(k+1);return <path key={m.id} d={`M${l+SLANT/2} 0L${l-SLANT/2} ${L.h}`}/>})}</svg>
    <header class="gw-head is-lead"><button type="button" class="gw-back" aria-label={T.title} onClick={back}><Back/></button><h2>{G.leadTitle}</h2><MenuButton s={s}/></header>
    <button type="button" class="gw-even" data-lead-even aria-pressed={at<0} onClick={()=>setLead(undefined)}><Check on={at<0}/>{G.leadEven}</button>
    <div class="gw-foot"><div class="gw-end">{error&&<p role="alert">{error}</p>}{end}</div></div>
  </>;
}

interface Pic{/** 글 뒤의 어두운 막(활동 카드는 따로 깐다) */veil?:boolean;s:GameState;next:StudioState;d:ReturnType<typeof planDays>[number];b:number;label:number;film:boolean;lead?:string;cast:string[]}
/** 그날 카드에 넣을 그림: 전용 그림 한 장이거나, 배경 + 사람들 */
function pictureOf({s,next,d,b,label,film,lead,cast,w}:Pic&{w:number}){
  const jobs=dayJobs(next,b),all=s.members.map(m=>m.id),known=sceneOf(d.act),[bg,n]=known,room0=n===0;
  const turn=['T02','T20','T03','T20','T01'].filter(id=>all.includes(id)),spin=turn.map((_,i)=>turn[(b+i)%turn.length]!);
  // 누가 나와도 되는 날은 차례를 지키되 그림이 있는 멤버가 먼저
  const one=lead&&jobs.some(j=>soloHalf(s,j))?lead:spin.find(id=>dayArt(d.act,[id]))??spin[0]??all[0]!;
  const cast0=room0?[]:film?cast:n===1?[one]:n===4?['T20','T01','T02','T03'].filter(id=>all.includes(id)):jobCast(jobs,all);
  // 이 일정의 이 멤버를 그린 그림이 있으면 그 한 장으로(DEC-419), 없으면 비슷한 활동의 그림(DEC-444)
  const turnNo=Math.floor(s.day/7)+b,art=d.fixed||film?undefined:(n===1&&!lead?dayPair(d.act,all,turnNo):undefined)??dayArt(d.act,cast0)??(room0||cast0.length===4?dayPart(d.act,all,turnNo):undefined)??dayKin(d.act,cast0,all,turnNo),photo=room0||!!art,who=art?[]:cast0,tall=Math.max(label+10,w*SCENE_H/SCENE_W);
  const main=jobs.find(j=>j.company||j.card),image=d.fixed&&main?placeArt(main.task,main.approach).img:art?cssUrl(art):photo?cssUrl(`activity-cards/${bg}.webp`):room(bg);
  return {art,photo:photo&&!d.fixed,who,image,tall};
}
function DayPhoto(x:Pic&{w:number}){
  const {w,label}=x,{art,photo,who,image,tall}=pictureOf(x);
  const grow=Math.min(1.45,label/78),at=(k:number)=>k>2?seats(k,w/2,w*.93,10+(grow-1)*20,Math.min(w*.25*grow,w*.3)):k===2?seats(2,w/2,w*1.02,10+(grow-1)*14,w*.36*Math.min(grow,1.2)):[{x:w/2,y:10+(grow-1)*12,f:w*.44*Math.min(grow,1.35),z:1}];
  return <span class={'gw-photo'+(photo?' is-photo':'')}><i style={{backgroundImage:image,...(art?{backgroundSize:`auto ${tall}px`,backgroundPosition:scenePos(art,w/tall)}:photo?{backgroundSize:`auto ${Math.max(label+10,w*.67)}px`}:{})}}/><People ids={who} at={at}/>{x.veil!==false&&<u style={{background:photo?`linear-gradient(#120c2400 ${label-20}px,#120c24d9 ${label+2}px,#120c24 ${label+12}px)`:`linear-gradient(#1b104022 ${label-37}px,#120c24b8 ${label-3}px,#120c24eb ${label+28}px,#120c24)`}}/>}</span>;
}
interface Item{id:string;name:string;on:boolean;data:Record<string,string>;tap:()=>void}
/** 한 줄을 나눠 갖는 막대(요일 바꾸기의 「올릴 것」). 골라도 칸 크기는 그대로다 */
function Bar({w,label,items}:{w:number;label:string;items:Item[]}){
  const n=items.length,sl=9,any=items.some(i=>i.on),cell=w/n;
  const button=(it:Item,left:number,cut:boolean,last:boolean)=>{const l=cut?sl/2:0,r=last?0:sl/2;
    return <button key={it.id} type="button" aria-pressed={it.on} class={any&&!it.on?'is-off':undefined} {...it.data} style={{left:left-l+'px',width:cell+l+r+'px',clipPath:`polygon(${cut?sl:0}px 0,100% 0,calc(100% - ${last?0:sl}px) 100%,0 100%)`}} onClick={it.tap}><span>{it.name}</span></button>};
  return <div class="gw-bar"><div role="group" aria-label={label} style={{width:w+'px'}}>{items.map((it,k)=>button(it,k*cell,k>0,k===n-1))}
    <svg aria-hidden="true" width={w} height="44">{items.slice(1).map((_,k)=>{const x=(k+1)*cell;return <path key={k} d={`M${x+4} 0L${x-4} 44`}/>})}</svg></div></div>;
}
