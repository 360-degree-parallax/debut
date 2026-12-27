// 월요일 두 화면(DEC-338, 2026-12-25 사용자 확정 시안 「포스터」): ① 카드 고르기 → ② 주간 일정(월~금 하루에 하나).
// 능력치 숫자와 「집중해서 키울 멤버」는 여기서만 정하고, 그날의 오전 · 오후는 아침 화면에서 고른다. 규칙은 core/week-theme.ts, 자리는 goal-monday-layout.ts. 가로 전용.
import {crowdPoints} from '../core/crowd';
import type {ComponentChildren} from 'preact';
import {useEffect,useMemo,useRef,useState} from 'preact/hooks';
import {act,F,R} from '../game';
import type {GameState} from '../core/model';
import {draft,type Job,type StudioState} from '../core/studio';
import {THEME_TEXT as T,dayOptions,editWeek,goTheme,goalOf,goalPlan,planDays,planPeak,sceneOf,startTheme,themeLine,themeTitle,tryDay,whyText,type DayEdit,type ThemeCard} from '../core/week-theme';
import {soloHalf,withLead} from '../core/week-lead';
import {previewWeek} from '../core/week-preview';
import {bundle,dayJobs} from '../core/week-grid';
import {missionById} from '../core/mission-flow';
import {BLOCKS} from '../core/week-blocks';
import {evalClock,todayGoal} from '../core/today';
import {profileOf} from '../core/profile';
import {CORE_SKILLS,SKILLS} from '../core/model';
import {SKILL_LABEL} from '../core/labels';
import {readiness,readinessAfter,teamSkills,weakest} from '../core/readiness';
import {ReadyRing,evalName} from './ReadyRing';
import {lowestStamina,dayFacts,popGain,fandomGain,weekFacts,signed,num,type Delta,type Fact} from './week-delta';
import {tryStartDay} from './edition-store';
import {MenuButton} from './SunHome';
import {WeekPick} from './WeekPick';
import {placeArt} from './DayArc';
import {bustsOf} from './day-arc-art';
import {MemberScreen,faceFile,standing,type Standing} from './member-art';
import {cssUrl,portraitUrl} from './Face';
import {say} from './week-lights';
import {useBack} from './navigation';
import {useShellRequest} from './shell-nav';
import {MorningWeek} from './MorningWeek';
import {dayArt,dayPair,dayPart,scenePos,SCENE_W,SCENE_H} from './scene-focus';
import {useBox} from './use-box';
import {SIDE,byHeight,fadeMask,seats,stageOf,type Poster,type Rect,type Seat,type Stage} from './goal-monday-layout';
import './goal-monday.css';

type Run=(f:(x:GameState)=>void)=>void;
/** 확정까지 한 번에. 이야기가 붙은 목표는 이야기를 보고 난 뒤 이어서 부른다. */
export function runTheme(run:Run){
  run(x=>{if(goTheme(x,R))act.week.run(x,d=>tryStartDay(d),{morning:true})});
}
/** 확정하기 전에 다른 화면에 다녀오거나 새로고침해도 고르던 자리를 지킨다. 게임 저장이 아니라 이 기기에만 둔다. edits = 카드마다 바꾼 요일 */
interface Kept{key:string;order:string[];page:'cards'|'week';lead?:string;edits:Record<string,DayEdit[]>}
const KEPT='debut-week-pick';
let kept:Kept|null=null;
const keep=(x:Kept|null)=>{kept=x;try{if(x)localStorage.setItem(KEPT,JSON.stringify(x));else localStorage.removeItem(KEPT)}catch{/* 저장이 막힌 환경: 이번 화면에서만 지킴 */}};
const recall=(key:string,cards:ThemeCard[]):Kept|undefined=>{
  if(kept?.key===key)return kept;
  try{
    const x=JSON.parse(localStorage.getItem(KEPT)??'null') as Kept|null;
    if(x?.key===key&&x.order.length===cards.length&&cards.every(c=>x.order.includes(c.id))&&Object.values(x.edits).every(Array.isArray))return x;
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
  const [order,setOrder]=useState(()=>first?.order??[...cards].sort((a,b)=>Number(b.id===m.selected)-Number(a.id===m.selected)).map(c=>c.id));
  const [page,setPage]=useState<Kept['page']>(first?.page??'cards');
  const [lead,setLead]=useState(first?first.lead:w.lead),[changes,setChanges]=useState<Kept['edits']>(first?.edits??{});
  const [error,setError]=useState(''),once=useRef(false),{ref,box}=useBox<HTMLDivElement>();
  const card=cards.find(c=>c.id===order[0])!,goal=goalOf(card.id)!;
  const edits=changes[card.id]??NO_EDITS,setEdits=(e:DayEdit[])=>setChanges({...changes,[card.id]:e});
  useEffect(()=>keep({key,order,page,lead,edits:changes}),[key,order,page,lead,changes]);
  const plans=useMemo(()=>new Map(cards.map(c=>[c.id,goalPlan(s,w,R,F,c)])),[key]);
  const plan=plans.get(card.id)!,next=useMemo(()=>editWeek(s,plan.next,R,F,edits),[plan,edits]);
  // 개인 연습이 없는 주에는 집중할 사람도 없다
  const canLead=[0,1,2,3,4].some(d=>dayJobs(next,d).some(j=>soloHalf(s,j))),who=canLead?lead:undefined;
  const look=(x:StudioState)=>{const p=previewWeek(s,x,R,F);return {p,d:{before:p.now,after:p.after}}};
  const now=useMemo(()=>look(withLead(s,next,who)),[next,who]);
  const others=useMemo(()=>new Map(cards.map(c=>{const x=plans.get(c.id)!.next;const {d}=look(x);return [c.id,{d,...weekFacts(d,goalOf(c.id)!,c.id)}]})),[plans]);
  const facts=weekFacts(now.d,goal,card.id);
  const swap=(id:string)=>{setOrder(order.map((x,i)=>i===0?id:x===id?order[0]!:x));setError('')};
  const back=page==='week'?()=>{setPage('cards');setError('')}:undefined;
  useBack('today',back,2);
  const [week,setWeek]=useState(false); // 전체 메뉴 「주간표」
  useShellRequest(['weekly'],()=>setWeek(true));
  useBack('today',week?()=>setWeek(false):undefined,3);
  const start=()=>{
    if(once.current)return;
    once.current=true;let e='';
    const go=!m.editing;
    run(x=>{e=startTheme(x,R,F,card.id,go,who,edits)});
    if(e){once.current=false;setError(e);return}
    keep(null);
    if(go)runTheme(run);
  };
  const L=box&&stageOf(box.w,box.h);
  const props={s,L:L!,card,plan,next,now,facts,error};
  if(week)return <MorningWeek s={s} run={run} back={()=>setWeek(false)}/>;
  return <MemberScreen.Provider value="home"><div ref={ref} class="gw" data-goals={cards.length} data-page={page}>
    {L&&<div class={'gw-stage'+(L.narrow?' is-narrow':'')} style={{width:L.w+'px',height:L.h+'px',transform:L.k===1?undefined:`scale(${L.k})`}}>
      {page==='cards'?<Cards {...props} order={order} cards={cards} others={others} swap={swap} go={()=>{setPage('week');setError('')}} cancel={m.editing?()=>run(x=>{if(x.studio?.mission)x.studio.mission.editing=false}):undefined}/>
        :<Week {...props} who={who} canLead={canLead} edits={edits} setLead={setLead} setEdits={setEdits} back={back!} start={start} editing={!!m.editing}/>}
    </div>}
  </div></MemberScreen.Provider>;
}

type Look={p:ReturnType<typeof previewWeek>;d:{before:ReturnType<typeof previewWeek>['now'];after:ReturnType<typeof previewWeek>['after']}};
interface Shared{s:GameState;L:Stage;card:ThemeCard;plan:ReturnType<typeof goalPlan>;next:StudioState;now:Look;facts:{main:Fact[];more:Fact[]};error:string}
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

type Other={d:Delta;main:Fact[];more:Fact[]};
const isCore=(k:string)=>(CORE_SKILLS as readonly string[]).includes(k);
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

/** 평가 준비: 원(지금 · 예상) 옆에 능력 셋. 평가가 없으면 능력만 */
function Prep({s,d}:{s:GameState;d:Delta}){
  const v=readiness(s,R),next=v&&readinessAfter(s,R,d.after),low=weakest(teamSkills(s.members,R));
  let name=v&&say(T.prep,{평가:evalName(v.kind)});
  if(next?.kind==='month'){
    name=next.margin===0?(next.pass?T.atTarget:T.justShort)
      :say(next.pass?T.above:T.below,{n:Math.abs(next.margin)});
  }
  return <div class="gw-prep">
    {v&&next&&<ReadyRing now={v.percent} next={next.percent} size={82} width={7} font={18} text={say(T.about,{n:next.percent})} sub={say(T.nowAt,{n:v.percent})}
      label={[name,say(T.nowAt,{n:v.percent}),say(T.about,{n:next.percent})].join(', ')}/>}
    <div>{name&&<p class="gw-prep-name">{name}</p>}
      <ul>{skillChange(d).map(x=><li key={x.key} data-skill={x.key} class={x.key===low?'is-low':undefined}>
        <span>{x.key===low?say(T.short,{능력:x.label}):x.label}</span>
        <b>{x.from.label!==x.to.label&&<><s>{x.from.label}</s> → </>}<em>{x.to.label}</em></b>
        <small>{x.by?signed(x.by):' '}</small></li>)}</ul></div>
  </div>;
}
/** 원 아래 한 줄: 체력 · 인기 · 팬덤 · 목표가 노리는 나머지 · 드는 돈 */
function Stats({s,id,d,facts}:{s:GameState;id:string;d:Delta;facts:{main:Fact[];more:Fact[]}}){
  const target=readiness(s,R)?todayGoal(s,R).popTarget:null;
  const from=crowdPoints(d.before.popularity,'popularity',R),to=crowdPoints(d.after.popularity,'popularity',R),fans=fandomGain(d);
  const stamina=[...facts.main,...facts.more].find(f=>f.key==='stamina');
  // 다른 능력(소통 · 예능 …)은 목표가 그것을 노릴 때만. 나머지는 다음 화면에 있다
  const skill=(k:string)=>(SKILLS as readonly string[]).includes(k),core=facts.main.some(f=>isCore(f.key));
  const rest=facts.main.filter(f=>!isCore(f.key)&&!['stamina','popularity','fandom','money'].includes(f.key)&&(!skill(f.key)||f.key===id||!core)),money=facts.main.filter(f=>f.key==='money');
  const one=(f:Fact)=><span key={f.key} data-fact={f.key} class={f.down?'dn':undefined}>{f.label} <b>{f.value}</b></span>;
  return <p class="gw-nums is-stats">{stamina&&one(stamina)}
    {(popGain(d)!==0||target!=null)&&<span data-fact="popularity" class={popGain(d)<0?'dn':'is-crowd'}>인기 {num(from)}{from!==to&&<> → <b>{say(T.popTo,{n:num(to)})}</b></>}{target!=null&&' / '+say(T.debutLine,{n:num(crowdPoints(target,'popularity',R))})}</span>}
    {fans!==0&&<span data-fact="fandom" class={fans<0?'dn':'is-crowd'}>팬덤 <b>{signed(fans)}</b>{fans>0&&' '+T.crowd}</span>}
    {rest.map(one)}{money.map(one)}</p>;
}
/** 작은 카드의 핵심 변화 둘: 목표가 노리는 것부터. 실력은 등급 변화로 */
function keyChanges(d:Delta,facts:{main:Fact[];more:Fact[]}):Fact[]{
  const skills=skillChange(d);
  const list=[...facts.main,...facts.more.filter(x=>x.key==='stamina'),...facts.more.filter(x=>x.key!=='stamina')].filter(x=>x.key!=='money').slice(0,2);
  return list.map(f=>{const k=skills.find(x=>x.key===f.key);
    return k?{...f,value:k.from.label!==k.to.label?k.from.label+' → '+k.to.label:k.to.label+' '+f.value}:f});
}

function Cards({s,L,card,plan,next,now,facts,order,cards,others,swap,go,cancel}:Shared&{order:string[];cards:ThemeCard[];others:Map<string,Other>;swap:(id:string)=>void;go:()=>void;cancel?:()=>void}){
  const view=todayGoal(s,R),clock=evalClock(s,R,view),{poster,text,tiles}=L.pick,rest=order.slice(1),at=tiles(rest.length);
  const who=castOf(s,card,next,plan.peak),space=text-60;
  const f=who.length>2?Math.min(space*.64,poster.w*.175):who.length===2?Math.min(space*.75,poster.w*.23):Math.min(space*.9,poster.w*.3),top=60+Math.max(0,space-f*1.4)*.45;
  return <>
    <PosterArt key={card.id} p={poster} bg={room(goalOf(card.id)!.bg)} big><People ids={who} at={n=>seats(n,poster.w*(n===2&&booth(card.id)?.36:.5)-14,poster.w*.9,top,f)}/></PosterArt>
    <header class="gw-head"><em>{say(T.week,{n:s.studio!.week+1})}</em><h2>{T.title}</h2>
      {!view.done&&view.target!=null&&<p>{say(T.clock,{평가:clock.skillDebut?'데뷔 평가':'월말 평가',n:clock.skillLeft})}</p>}<MenuButton s={s}/></header>
    <div class="gw-text" data-on={card.id} aria-live="polite" style={{left:SIDE+'px',width:L.w-SIDE*2-(at[0]?.w??0)-10+'px'}}>
      <small>{fatigue(s,now.p)??missionById(card.id)?.category}</small><b>{themeTitle(card.id)}</b><span>{whyText(card)||themeLine(card.id)}</span>
      <Prep s={s} d={now.d}/><Stats s={s} id={card.id} d={now.d} facts={facts}/>
    </div>
    <div role="group" aria-label={T.title}>{rest.map((id,i)=><Tile key={i} s={s} c={cards.find(c=>c.id===id)!} b={at[i]!} other={others.get(id)!} small={rest.length>2} choose={()=>swap(id)}/>)}</div>
    <div class="gw-foot">{cancel&&<button type="button" class="gw-go is-back" onClick={cancel}>{T.back}</button>}<button type="button" class="gw-go" data-pick-go onClick={go}>{T.start}<Next/></button></div>
  </>;
}
function Tile({s,c,b,other,small,choose}:{s:GameState;c:ThemeCard;b:Rect;other:Other;small:boolean;choose:()=>void}){
  const plan=useMemo(()=>goalPlan(s,draft(s,R),R,F,c),[s.day,c.id]),who=castOf(s,c,plan.next,plan.peak),cat=missionById(c.id)?.category??'',name=themeTitle(c.id);
  // 드는 돈은 늘 보이게
  const list=keyChanges(other.d,other),money=other.main.find(x=>x.key==='money');
  const v=readiness(s,R),next=v&&readinessAfter(s,R,other.d.after);
  const ready=v&&next?say(T.prep,{평가:evalName(v.kind)})+' '+say(T.about,{n:next.percent}):'';
  const pic=b.w-170,grow=Math.min(1.5,Math.max(.7,b.h/94));
  const at=(n:number):Seat[]=>n>2?seats(n,pic*.5,pic*.96,b.h*.19,Math.min(23*grow,pic*.27)):n===2?[{x:pic*.315,y:b.h*.16,f:Math.min(39*grow,pic*.45),z:1},{x:pic*.75,y:b.h*.16,f:Math.min(39*grow,pic*.45),z:1}]:[{x:pic*.61,y:b.h*.15,f:Math.min(64*grow,pic*.74),z:1}];
  return <button type="button" class={'gw-tile'+(small?' is-small':'')} data-goal={c.id} aria-label={[cat,name,ready,...[...list,...(money?[money]:[])].map(x=>x.label+' '+x.value)].filter(Boolean).join(' ')} style={{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'}} onClick={choose}>
    <span class="gw-photo"><i style={{backgroundImage:room(goalOf(c.id)!.bg)}}/><People ids={who} at={at}/><u/></span>
    <span class="gw-lb"><small>{cat}{money&&<span data-fact="money" class={money.down?'dn':undefined}>{money.label} <em>{money.value}</em></span>}</small><b>{name}</b>
      <span class="gw-key">{v&&next&&<ReadyRing now={v.percent} next={next.percent} size={small?34:40} width={4} text={next.percent+'%'} label={ready}/>}<Pairs list={list}/></span></span></button>;
}
const Pairs=({list}:{list:Fact[]})=><span class="gw-pairs">{list.map(f=><span key={f.key} data-fact={f.key} class={f.down?'dn':undefined}>{f.label} <Span value={f.value}/></span>)}</span>;
/** 「E+ → D」: 앞 값은 흰색, 뒤 값은 민트 */
const Span=({value}:{value:string})=>{const [a,b]=value.split(' → ');return b===undefined?<em>{value}</em>:<><s>{a} → </s><em>{b}</em></>};

function Week({s,L,card,plan,next,now,facts,error,who,canLead,edits,setLead,setEdits,back,start,editing}:Shared&{who?:string;canLead:boolean;edits:DayEdit[];setLead:(id?:string)=>void;setEdits:(e:DayEdit[])=>void;back:()=>void;start:()=>void;editing:boolean}){
  const [day,setDay]=useState<number|null>(null),[all,setAll]=useState(false),[why,setWhy]=useState('');
  const days=useMemo(()=>planDays(s,next,R),[next]),peak=useMemo(()=>planPeak(card.id,next,R),[next]);
  const goal=goalOf(card.id)!,{poster,x,label,bar}=L.week,cast=castOf(s,card,plan.next,plan.peak),missed=peak<0;
  const put=(e:DayEdit)=>{
    const bad=tryDay(s,next,R,F,e);
    if(!bad){setEdits([...edits.filter(o=>o.b!==e.b),...(plan.days[e.b]!.act===e.id&&!e.duo&&!e.focus&&!e.opts?[]:[e])]);setWhy('')}else setWhy(bad);
    return bad;
  };
  useBack('today',all?()=>setAll(false):day!==null?()=>setDay(null):undefined,3);
  const opts=useMemo(()=>day===null?[]:dayOptions(s,plan,next,R,F,day),[plan,next,day]);
  if(all&&day!==null)return <div class="gw-all"><WeekPick s={s} w={next} b={day} whole back={()=>setAll(false)} clear={()=>''}
    assign={(id,duo,focus,opts)=>{const e=put({b:day,id,...(duo?{duo}:{}),...(focus?{focus}:{}),...(opts&&Object.keys(opts).length?{opts}:{})});if(!e)setAll(false);return e}}/></div>;
  // 호감도는 카드 고르기와 그날 카드에 보인다. 윗줄은 능력과 상태 다섯 + 돈
  const top=[...facts.main,...facts.more].filter(f=>f.key!=='money'&&f.key!=='chemi').slice(0,facts.main.some(f=>f.key==='money')?5:6),money=facts.main.filter(f=>f.key==='money');
  const y=L.week.day(0).y,mid=(i:number)=>L.week.day(i).x+17;
  const f=Math.min(94,poster.w*.45);
  return <>
    <PosterArt p={poster} bg={room(goal.bg)} big={false} at={booth(card.id)?'8% 30%':undefined}><People ids={cast.length>1?[cast.at(-1)!,cast.at(-2)!]:cast} at={n=>n>1?[{x:poster.w*.7,y:72,f:f*.81,z:1},{x:poster.w*.3,y:72,f:f*.81,z:1}]:[{x:poster.w*.5,y:72,f,z:1}]}/></PosterArt>
    <header class="gw-head is-week"><button type="button" class="gw-back" aria-label={T.title} onClick={back}><svg viewBox="0 0 11 18" width="11" height="18" fill="none"><path d="M9 2 2 9l7 7"/></svg></button><h2 class="gw-hide">{T.days}</h2>
      <Facts list={[...top,...money]}/><MenuButton s={s}/></header>
    <div class="gw-text is-week" style={{left:SIDE+'px',width:x-SIDE-12+'px'}}><small aria-live="polite">{fatigue(s,now.p)??missionById(card.id)?.category}</small><b>{themeTitle(card.id)}</b><span class={missed?'is-missed':undefined} data-missed={missed?'':undefined}>{missed?goal.done:themeLine(card.id)}</span></div>
    <svg class="gw-line" aria-hidden="true" width={L.w} height={L.h}><defs><linearGradient id="gw-days" gradientUnits="userSpaceOnUse" x1={mid(0)} y1="0" x2={mid(4)} y2="0"><stop stop-color="#ffd9a8"/>{[1,2,3,4].map(i=><stop key={i} offset={i/4} stop-color={i===peak?'#FFC4F0':'#fff'} stop-opacity={i===peak?1:.5}/>)}</linearGradient></defs>
      <path d={`M${mid(0)} ${y-11}H${mid(4)}`} stroke="url(#gw-days)" stroke-width="3" stroke-linecap="round"/></svg>
    <ol class="gw-days" aria-label={T.days}>{days.map((d,b)=>{const r=L.week.day(b);
      return <Day key={b} s={s} next={next} d={d} b={b} r={r} label={label} peak={b===peak} film={b===peak&&card.id==='group-video'} lead={who} cast={cast} facts={now.p.blocks[b]?dayFacts(now.p.blocks[b]!):[]} on={day===b} tap={d.fixed||d.past||!d.name?undefined:()=>{setDay(day===b?null:b);setWhy('')}}/>})}</ol>
    <div class="gw-foot is-week" style={{left:x+'px'}}>
      {day!==null?<Bar key={'day'+day} w={Math.max(bar,L.w-x-155)} title={say(T.swapDay,{날:BLOCKS[day]!.label})+' '+T.swap} note={why||undefined} bad={!!why} label={say(T.swapDay,{날:BLOCKS[day]!.label})+' '+T.swap}
          items={[...opts.map(o=>({id:o.id,name:o.name,on:o.on,data:{'data-day-act':o.id},tap:()=>{if(!o.on)put({b:day,id:o.id})}}))]} tail={{id:'all',name:T.all,on:false,data:{'data-day-all':''},tap:()=>{setWhy('');setAll(true)}}}/>
        :canLead?<Bar w={bar} title={T.lead} note={who?say(T.leadOn,{이름:s.members.find(m=>m.id===who)!.name}):T.even} label={T.lead}
          items={s.members.map(m=>({id:m.id,name:m.name,face:true,on:who===m.id,data:{'data-lead':m.id},tap:()=>setLead(who===m.id?undefined:m.id)}))}/>:<span/>}
      <div class="gw-end">{error&&<p role="alert">{error}</p>}<button type="button" class="gw-go" data-start onClick={start}>{editing?T.change:T.confirm}<Next/></button></div>
    </div>
  </>;
}

/** 요일 하나 = 카드 한 장. 누르면 아래에서 바꾼다. 회사 일정은 누르지 못한다 */
function Day({s,next,d,b,r,label,peak,film,lead,cast,facts,on,tap}:{s:GameState;next:StudioState;d:ReturnType<typeof planDays>[number];b:number;r:Rect;label:number;peak:boolean;film:boolean;lead?:string;cast:string[];facts:Fact[];on:boolean;tap?:()=>void}){
  const jobs=dayJobs(next,b),all=s.members.map(m=>m.id),known=sceneOf(d.act),[bg,n]=known,room0=n===0;
  const turn=['T02','T20','T03','T20','T01'].filter(id=>all.includes(id)),spin=turn.map((_,i)=>turn[(b+i)%turn.length]!);
  // 누가 나와도 되는 날은 차례를 지키되 그림이 있는 멤버가 먼저
  const one=lead&&jobs.some(j=>soloHalf(s,j))?lead:spin.find(id=>dayArt(d.act,[id]))??spin[0]??all[0]!;
  const cast0=room0?[]:film?cast:n===1?[one]:n===4?['T20','T01','T02','T03'].filter(id=>all.includes(id)):jobCast(jobs,all);
  // 이 일정의 이 멤버를 그린 그림이 있으면 그 한 장으로(DEC-419)
  const turnNo=Math.floor(s.day/7)+b,art=d.fixed||film?undefined:(n===1&&!lead?dayPair(d.act,all,turnNo):undefined)??dayArt(d.act,cast0)??(room0||cast0.length===4?dayPart(d.act,all,turnNo):undefined),photo=room0||!!art,who=art?[]:cast0,tall=Math.max(label+10,r.w*SCENE_H/SCENE_W);
  const main=jobs.find(j=>j.company||j.card),image=d.fixed&&main?placeArt(main.task,main.approach).img:art?cssUrl(art):photo?cssUrl(`activity-cards/${bg}.webp`):room(bg);
  const grow=Math.min(1.45,label/78),at=(k:number)=>k>2?seats(k,r.w/2,r.w*.93,10+(grow-1)*20,Math.min(r.w*.25*grow,r.w*.3)):k===2?seats(2,r.w/2,r.w*1.02,10+(grow-1)*14,r.w*.36*Math.min(grow,1.2)):[{x:r.w/2,y:10+(grow-1)*12,f:r.w*.44*Math.min(grow,1.35),z:1}];
  const name=film?themeTitle('group-video'):d.name||T.blank,day=say(T.swapDay,{날:BLOCKS[b]!.label});
  const body=<><span class={'gw-photo'+(photo&&!d.fixed?' is-photo':'')}><i style={{backgroundImage:image,...(art?{backgroundSize:`auto ${tall}px`,backgroundPosition:scenePos(art,r.w/tall)}:photo&&!d.fixed?{backgroundSize:`auto ${Math.max(label+10,r.w*.67)}px`}:{})}}/><People ids={who} at={at}/><u style={{background:photo&&!d.fixed?`linear-gradient(#120c2400 ${label-20}px,#120c24d9 ${label+2}px,#120c24 ${label+12}px)`:`linear-gradient(#1b104022 ${label-37}px,#120c24b8 ${label-3}px,#120c24eb ${label+28}px,#120c24)`}}/></span>
    <span class="gw-lb" style={{top:label+'px'}}><b>{name}</b>{d.fixed&&<small>{T.fixedDay}</small>}<span class="gw-col">{facts.slice(0,name.length>6&&r.w<100?3:4).map(f=><span key={f.key} data-fact={f.key} class={f.down?'dn':undefined}>{f.label} <em>{f.value}</em></span>)}</span></span></>;
  const style={left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'},cls='gw-day'+(peak?' is-peak':'')+(on?' is-on':'');
  return <li data-day={b} data-act={d.act} data-art={art} data-peak={peak?'':undefined}><b class={'gw-when'+(peak?' is-peak':'')+(b?'':' is-first')} style={{left:r.x+17+'px',top:r.y-33+'px'}}>{BLOCKS[b]!.label}<i/></b>
    {tap?<button type="button" class={cls} style={style} aria-pressed={on} aria-label={[day,name,...facts.map(f=>f.label+' '+f.value),T.swap].join(' ')} onClick={tap}>{body}</button>:<div class={cls} style={style} data-fixed="">{body}</div>}</li>;
}

interface Item{id:string;name:string;on:boolean;face?:boolean;data:Record<string,string>;tap:()=>void}
/** 한 줄을 나눠 갖는 막대. 골라도 칸 크기는 그대로다. tail이 있으면 앞의 칸은 옆으로 넘기고 tail은 오른쪽 끝에 남는다 */
function Bar({w,title,note,bad,label,items,tail}:{w:number;title:string;note?:string;bad?:boolean;label:string;items:Item[];tail?:Item}){
  const n=items.length,sl=9,any=items.some(i=>i.on),end=tail?82:0,room=w-end,cell=w/n;
  // 옆으로 넘기는 줄은 이름 길이에 맞춘 칸이라 한눈에 더 많이 보인다
  const size=items.map(i=>tail?Math.max(50,20+12*i.name.replace(/ /g,'').length+3*(i.name.split(' ').length-1)):cell),at=size.map((_,k)=>size.slice(0,k).reduce((a,b)=>a+b,0)),wide=at[n-1]!+size[n-1]!;
  // 칸이 끝에서 잘려 보여 더 있다는 것을 알 수 있다. 열 때는 지금 고른 칸이 보이게
  const list=useRef<HTMLDivElement>(null);
  useEffect(()=>{const i=items.findIndex(i=>i.on);if(tail&&list.current&&i>2)list.current.scrollLeft=at[i-1]!},[]);
  const button=(it:Item,left:number,cut:boolean,last:boolean,wide:number)=>{const l=cut?sl/2:0,r=last?0:sl/2;
    return <button key={it.id} type="button" aria-pressed={it===tail?undefined:it.on} class={(it.face?'has-face':'')+(any&&!it.on&&it!==tail?' is-off':'')} {...it.data} style={{left:left-l+'px',width:wide+l+r+'px',clipPath:`polygon(${cut?sl:0}px 0,100% 0,calc(100% - ${last?0:sl}px) 100%,0 100%)`}} onClick={it.tap}>
      {it.face&&<i aria-hidden="true" style={{backgroundImage:cssUrl(faceFile(it.id,'base','A0'))}}/>}<span>{it.name}</span></button>};
  const cells=<>{items.map((it,k)=>button(it,at[k]!,k>0,k===n-1,size[k]!))}
    <svg aria-hidden="true" width={wide} height="44">{at.slice(1).map(x=><path key={x} d={`M${x+4} 0L${x-4} 44`}/>)}</svg></>;
  return <div class="gw-bar"><p>{title}{note&&<em class={bad?'is-bad':undefined} role={bad?'alert':'status'}>{note}</em>}</p>
    <div role="group" aria-label={label} style={{width:w+'px'}}>{tail?<><div ref={list} class="gw-slide" data-noswipe style={{width:room+'px'}}><div style={{width:wide+'px'}}>{cells}</div></div>{button(tail,room,true,true,end)}</>:cells}</div></div>;
}
