// 주간 일정 두 화면(DEC-196, 2026-12-22 사용자 확정): 일주일 보기 · 활동 고르기. 개인 연습 설정 · 주말 고르기.
// 규칙은 core/week-blocks.ts(블록 → 실제 날짜 칸), 예상은 core/week-preview.ts(성공 가정, 저장 안 바꿈). 화면은 고른 것을 보여 주고 저장만 부른다.
import {createContext} from 'preact';
import type {ComponentChildren} from 'preact';
import {useContext,useState} from 'preact/hooks';
import {R,F} from '../game';
import type {GameState} from '../core/model';
import type {StudioState} from '../core/studio';
import {participants} from '../core/studio';
import {actArt,BLOCKS,FOCI,FOCUS_LABEL,FOCUS_SKILL,actOf,blockOptions,blockView,defaultFocus,practiceFocus,assignBlock,type Focus} from '../core/week-blocks';
import {bundle,dayJobs,jobName} from '../core/week-grid';
import {assignmentAt} from '../core/personal-settlement';
import {previewWeek,evalAverage} from '../core/week-preview';
import {forecast} from '../core/week-forecast';
import {todayGoal,memberChips} from '../core/today';
import {points} from '../core/points';
import {incidentDef,nowAbs} from '../core/incidents';
import {won} from '../core/ledger';
import memberColors from '../../data/member-colors.json';
import type {WeekendModel} from './WeekendPlanFor';
import {useBack} from './navigation';
import {portraitUrl} from './Face';
import {artOf} from './StudioWeek';
import {WeekPick} from './WeekPick';
import {headline,num} from './week-delta';
import './week-blocks.css';

/** POST에서 확정한 제안 한 칸을 그 메일로 여는 길(App.tsx가 넣음) */
export const WeekPost=createContext<((id:string)=>void)|undefined>(undefined);

// base './'라 변수 속 url()이 CSS 파일 기준으로 풀리지 않도록 문서 기준 절대 주소로 바꾼다.
const abs=(u:string)=>typeof document==='undefined'?u:new URL(u,document.baseURI).href;
export const art=(p:string)=>'url("'+abs(portraitUrl(p))+'")';
// 주말 그림은 2×2 묶음(weekend/places · people): 칸 위치가 있으면 그 칸만 보인다.
export const bg=(p:string,pos?:string)=>({'--wb-art':art(p),...(pos?{'--wb-pos':pos,'--wb-size':'200% 200%'}:{})});
export const face=(id:string)=>portraitUrl('roster/pixel/portrait/'+id+'.webp');
export const colorOf=(id:string)=>(memberColors.colors as Record<string,string>)[id]??memberColors.neutral;
export const roomBg=()=>({'--wkd-room':art('scene/portrait/practice-room.webp')});

export interface WeekBlocksProps{
  run?:(f:(x:GameState)=>void)=>void;
  s:GameState;w:StudioState;put:(next:StudioState)=>void;
  saveFocus:(f:Record<string,Focus>)=>string;
  /** 첫 클릭은 확정만, 다음 클릭은 오늘 일정만 시작한다. */
  sealed?:boolean;changeLock?:()=>void;
  confirm:()=>void;confirmLabel:string;blocked:string;
  /** 칸 단위 기존 편집기(방송 준비 · 제안 카드 · 고정 칸) */
  detail:()=>void;
  /** 토 · 일 두 칸(같은 화면에서 평일 블록과 함께 짠다, 2026-12-18) */
  weekend?:WeekendModel;notice?:ComponentChildren;
}

const closeMenu=(e:Event)=>{const d=(e.currentTarget as HTMLElement).closest('details');if(d)d.open=false};

export function WeekBlocks(p:WeekBlocksProps){
  const {s,w,put}=p;
  const openPost=useContext(WeekPost);
  const [placed,setPlaced]=useState(-1);
  const incidents=s.incidents.filter(i=>i.status==='open'&&i.deadline>nowAbs(s));
  const [block,openBlock]=useState(-1);
  const [weekendDay,openWeekend]=useState<number|null>(null);
  const [focusEdit,editFocus]=useState(false);
  const [error,setError]=useState('');
  const [help,setHelp]=useState(false);
  useBack('today',focusEdit?()=>editFocus(false):block>=0?()=>openBlock(-1):weekendDay!==null?()=>openWeekend(null):undefined,3);
  const focus=practiceFocus(s,R);
  if(focusEdit)return <FocusEditor s={s} initial={focus} back={()=>editFocus(false)} save={f=>{const e=p.saveFocus(f);if(!e)editFocus(false);return e}}/>;
  if(block>=0)return <WeekPick s={s} w={w} b={block} focus={focus} back={()=>openBlock(-1)} openFocus={()=>editFocus(true)}
    assign={id=>{const r=assignBlock(s,w,R,block,id);if(r.error)return r.error;setError('');setPlaced(block);put(r.next);openBlock(-1);return ''}}/>;
  const we=p.weekend,slot=we?.slots.find(x=>x.day===weekendDay);
  if(we&&slot)return <WeekendPicker slot={slot} options={we.options(slot.day)} plan={id=>we.plan(slot.day,id)} back={()=>openWeekend(null)}/>;

  const views=BLOCKS.map((_,b)=>blockView(s,w,R,b));
  const open=(v:typeof views[number])=>!v.past&&!v.fixed;
  const next=p.sealed?-1:views.findIndex(v=>open(v)&&v.empty>0);
  const fillable=views.filter(v=>v.empty>0&&!!v.act&&!!actOf(v.act)?.build({s,R,day:BLOCKS[v.index]!.days[0],half:'am',focus,nth:0}));
  const fill=()=>{
    let n=w;
    for(const v of fillable){const r=assignBlock(s,n,R,v.index,v.act);if(r.error){setError(v.label+' · '+r.error);return}n=r.next}
    setError('');setPlaced(-2);put(n);
  };
  const preview=previewWeek(s,w,R,F);
  const goal=todayGoal(s,R);
  const debutDef=R.opening.checkpoints.find(c=>c.debut);
  const showSkill=goal.target!=null&&!goal.done;
  const skillNow=points(evalAverage(s,R),R),skillAfter=points(preview.after.average,R),skillTarget=goal.target!=null?points(goal.target,R):0;
  const popTarget=goal.popTarget,popNow=s.group.popularity,popAfter=preview.after.popularity;
  const marks=popTarget?R.weekBlocks.milestones.filter(m=>m.at<popTarget):[];
  const upcoming=popTarget?marks.find(m=>popNow<m.at&&!s.hand?.milestones?.includes(m.at)):undefined;
  const offerName=(task:string)=>actOf(Object.entries(R.weekBlocks.offers.acts).find(([,t])=>t===task)?.[0]??'')?.name??'';
  const pct=(v:number,t:number)=>Math.max(0,Math.min(100,v/t*100))+'%';
  const money=forecast(s,w,R);
  const chips=memberChips(s,R);
  // DEC-197: 하루씩 확정한 이번 주는 읽기 전용. 확정 때 비워 둔 금요일만 넣을 수 있다.
  const locked=!!w.plan?.daily&&w.week===Math.floor(s.day/7)&&s.day%7<5;
  const spare=(b:number)=>locked&&(BLOCKS[b]!.days as readonly number[]).join()==='4'&&s.day%7<4&&blockView(s,w,R,b).empty>0;
  const alert=locked?'':error||p.blocked;

  return <div class="wkd wb wb-overview" style={roomBg()}>
    <header class="wkd-head">
      <h2>{w.week+1}주차 일정{locked?' · 확정':''}</h2>
      {alert?<p class="wkd-note wb-error" role="alert">{alert}</p>:p.notice&&<p class="wkd-note wb-notice">{p.notice}</p>}
      <span class="wkd-space"/>
      {incidents.length>0&&<>
        <button class="wb-event" onClick={e=>(e.currentTarget.nextElementSibling as HTMLDialogElement).showModal()}>⚡ 돌발 {incidents.length}</button>
        <dialog class="wb-events" aria-label="진행 중인 돌발 이벤트">
          <form method="dialog"><b>진행 중인 돌발 이벤트</b><button autoFocus>닫기</button></form>
          {incidents.map(i=><article key={i.uid}>
            <strong>{incidentDef(i.id)?.title??'돌발 이벤트'}</strong>
            <p>{s.members.filter(m=>i.members.includes(m.id)).map(m=>m.name).join(' · ')||'팀 전체'}　·　{Math.ceil(i.deadline-nowAbs(s))}분 남음</p>
          </article>)}
        </dialog>
      </>}
      <span class="wkd-money fl-time">₩{Math.round(s.company.balance).toLocaleString('ko-KR')}</span>
      {!locked&&<details class="wkd-menu">
        <summary aria-label="일정 메뉴">{p.sealed?'🔒':'☰'}</summary>
        <div>
          {p.changeLock&&<button class="wb-ghost" onClick={e=>{closeMenu(e);p.changeLock?.()}}>{p.sealed?'편성 수정':'수정 마치기'}</button>}
          {!p.sealed&&<><button class="wb-ghost" onClick={e=>{closeMenu(e);editFocus(true)}}>개인 연습 설정</button>
          {fillable.length>0&&<button class="wb-ghost wb-fill" onClick={e=>{closeMenu(e);fill()}}>빈칸 채우기</button>}
          <button class="wb-link" onClick={e=>{closeMenu(e);p.detail()}}>칸별 편집</button></>}
          <p class="wkd-spend">예정 지출 <b>{won(money.cost)}</b><br/>남는 돈 <b>{won(money.balance)}</b></p>
          {p.notice&&<p class="wkd-spend">주간 목표 · {p.notice}</p>}
        </div>
      </details>}
    </header>

    <div class="wkd-goals" role="group" aria-label="이번 주 목표">
      {showSkill&&<div class="wkd-goal is-skill">
        <p><b>실력</b><small>{goal.popLater||!debutDef||R.opening.checkpoints[s.opening?.step??0]?.debut!==true?'월말 평가':'데뷔 평가'} {Math.max(0,goal.left)}일 남음</small></p>
        <button class="wkd-value" aria-label={'실력 '+num(skillNow)+' 기준 '+num(skillTarget)+', 이번 주 뒤 '+num(skillAfter)} onClick={()=>setHelp(!help)}><b>{num(skillNow)}</b> / {num(skillTarget)}</button>
        <div class="wkd-bar" aria-hidden="true"><i class="after" style={{width:pct(skillAfter,skillTarget)}}/><i style={{width:pct(skillNow,skillTarget)}}/></div>
      </div>}
      {popTarget!=null&&<div class="wkd-goal is-pop">
        <p><b>인기</b><small>데뷔 평가 {Math.max(0,(goal.popLater&&debutDef?debutDef.day-s.day:goal.left))}일 남음{upcoming?' · '+offerName(upcoming.task)+' 제안까지 '+(Math.ceil((upcoming.at-popNow)*10)/10).toFixed(1):''}</small></p>
        <button class="wkd-value" aria-label={'인기 '+popNow.toFixed(1)+' 기준 '+popTarget+', 이번 주 뒤 '+popAfter.toFixed(1)} onClick={()=>setHelp(!help)}><b>{popNow.toFixed(1)}</b> / {popTarget}</button>
        <div class="wkd-bar" aria-hidden="true"><i class="after" style={{width:pct(popAfter,popTarget||1)}}/><i style={{width:pct(popNow,popTarget||1)}}/>
          {marks.map(m=><em key={m.at} style={{left:pct(m.at,popTarget)}}><span>{m.at}</span></em>)}</div>
      </div>}
      {!showSkill&&popTarget==null&&<div class="wkd-goal is-skill"><p><b>실력</b><small>본업 평균</small></p><button class="wkd-value" onClick={()=>setHelp(!help)}><b>{num(skillNow)}</b>{skillAfter!==skillNow?' → '+num(skillAfter):''}</button></div>}
      {help&&<p class="wkd-help" role="status">이번 주에 넣은 일정을 평소대로(성공) 마쳤을 때의 값이에요. 밝은 부분이 늘어날 몫이고, 대성공 · 실패면 달라져요.</p>}
    </div>

    <div class="wkd-week" role="group" aria-label="요일">
      {views.map((v,b)=>{
        const days=BLOCKS[b]!.days as readonly number[];
        const jobs=days.flatMap(day=>{const date=w.week*7+day;return date<s.day?w.actual?.[day]??[]:dayJobs(w,day)});
        const act=actOf(v.act);
        const image=act?actArt(act,s,R,jobs):v.job&&artOf(v.job);
        const names=[...new Set(jobs.map(j=>actOf(v.act)?.name??jobName(j)))];
        const title=v.past?(names[0]??'종료'):v.mixed?'여러 일정':act?.name??(v.job?jobName(v.job):v.fixed?'고정 일정':'');
        const delta=preview.blocks[b];
        const head=delta&&act&&!v.mixed?headline(delta,act.cat):delta&&v.job?headline(delta,0):null;
        const mails=jobs.filter(j=>j.card&&s.post?.cases[j.card]?.status==='booked');
        const extras=days.flatMap(day=>assignmentAt(s,w.week*7+day)??[]);
        const empty=!v.job&&!v.past&&!v.fixed;
        const who=s.members.filter(m=>jobs.some(j=>bundle(j).some(x=>participants(s,x).includes(m.id))));
        return <div key={b} class="wkd-slot">
          <Card class={'wkd-card wb-card week-art'+(empty?' is-empty':'')+(!locked&&b===next?' is-next':'')} data-day={days[0]} data-block={b} disabled={p.sealed&&!locked||v.past}
            aria-label={BLOCKS[b]!.label+' '+(title||(locked?'여유':'비어 있음'))+(head?' '+head.label+' '+head.value:'')+(who.length?' · '+who.map(m=>m.name).join(' '):'')}
            style={image?{'--wkd-art':art(image)}:undefined} open={!locked||spare(b)?()=>v.fixed&&!locked?p.detail():openBlock(b):undefined}>
            <span class="wkd-top"><b class="wkd-day">{BLOCKS[b]!.label}{v.past?' · 완료':''}</b>
              {!locked&&!v.past&&!empty&&v.empty>0&&<small class="wb-gap">빈칸 {v.empty}칸</small>}</span>
            {empty&&(!locked||spare(b))&&<span class="wkd-plus" aria-hidden="true">＋</span>}
            <span class="wkd-foot">
              {empty?locked?<strong>여유</strong>:b===next&&<strong class="wkd-pickme">고르기</strong>:<strong>{title}</strong>}
              {head&&!empty&&<small data-gain={placed===b||placed===-2?'yes':undefined}><span>{head.label} <b class={'tone-'+head.tone}>{head.value}</b></span></small>}
              {extras.map(x=><small key={x.name+x.title}>{x.name} · {x.title}</small>)}
            </span>
          </Card>
          {mails.map(j=><button class="mw-post" key={j.card} disabled={!openPost} onClick={()=>openPost?.(j.card!)}>
            POST · {s.members.filter(m=>participants(s,j).includes(m.id)).map(m=>m.name.slice(1)).join(' · ')} {jobName(j)} ›
          </button>)}
        </div>;
      })}
      {we&&(we.closed?<p class="wb-closed wkd-closed">{we.closed}</p>:we.slots.map(x=><div key={x.day} class="wkd-slot">
        <button class={'wkd-card wb-card wb-wcard'+(x.item?'':' is-empty')} disabled={x.done} style={x.item?bg(x.item.art,x.item.pos):undefined}
          aria-label={x.label+' '+(x.item?.name??'비워 두기')} onClick={()=>{setError('');openWeekend(x.day)}}>
          <span class="wkd-top"><b class="wkd-day">{x.label.slice(0,1)}{x.done?' · 완료':''}</b></span>
          {!x.item&&<span class="wkd-plus" aria-hidden="true">＋</span>}
          <span class="wkd-foot">
            {x.item&&<strong>{x.item.name}</strong>}
            {x.meeting&&<small>약속</small>}
            {x.later?<small>{x.later}</small>:x.item?.gain&&<small><b class="tone-mint">{x.item.gain}</b></small>}
          </span>
        </button>
      </div>))}
    </div>
    {we?.note&&<p class="wkd-weekend-note wb-weekend-note">{we.note}</p>}

    <footer class="wkd-foot-row">
      <ul class="wkd-members wb-focus" aria-label="멤버 체력">{chips.map(c=><li key={c.id} style={{'--c':colorOf(c.id)}}>
        <img alt="" src={face(c.id)}/><span><b>{c.name.slice(1)}</b><small>체력 {c.bands.stamina}</small></span></li>)}</ul>
      {locked?s.phase==='morning'&&<button class="wb-cta wkd-go" data-state="start" onClick={p.confirm}>{p.confirmLabel}</button>:(next>=0&&!p.blocked
        ?<button class="wb-cta wkd-go" data-state="pick" onClick={()=>openBlock(next)}>{BLOCKS[next]!.label}요일 고르기　→</button>
        :<button class="wb-cta wkd-go" data-state="start" disabled={!!p.blocked||next>=0} title={p.blocked} onClick={p.confirm}>{p.confirmLabel}</button>)}
    </footer>
  </div>;
}

/** 고를 수 있으면 버튼, 확정표(읽기 전용)면 같은 모양의 그림 */
function Card({open,disabled,children,...rest}:{open?:()=>void;disabled?:boolean;children:ComponentChildren;class:string;'aria-label':string;style?:Record<string,string>;'data-day'?:number;'data-block':number}){
  return open?<button {...rest} disabled={disabled} onClick={open}>{children}</button>:<div {...rest} role="group">{children}</div>;
}

function FocusEditor({s,initial,back,save}:{s:GameState;initial:Record<string,Focus>;back:()=>void;save:(f:Record<string,Focus>)=>string}){
  const [draft,set]=useState(initial);
  const [error,setError]=useState('');
  const low=s.members.map(m=>({m,f:draft[m.id]!})).sort((a,b)=>a.m.skills[FOCUS_SKILL[a.f]]-b.m.skills[FOCUS_SKILL[b.f]])[0];
  return <div class="wkd wkd-sub wb wb-focus-edit" style={roomBg()}>
    <header class="wkd-head"><button class="wb-back" aria-label="뒤로" onClick={back}>‹</button><h2>개인 연습 설정</h2><span class="wkd-space"/>
      <button class="wb-ghost" onClick={()=>set(Object.fromEntries(s.members.map(m=>[m.id,defaultFocus(s,R,m.id)])))}>↺ 기본 설정</button>
      <button class="wb-cta" onClick={()=>setError(save(draft))}>설정 저장　✓</button></header>
    <p class="wb-notice">‘연습’과 ‘집중 레슨’에 적용돼요. 바꿀 때까지 다음 주에도 그대로예요.{low?` 지금 고른 종목 가운데 ${low.m.name.slice(1)}의 ${FOCUS_LABEL[low.f]}가 가장 낮아요.`:''}</p>
    <div class="wb-cols">{s.members.map(m=><section key={m.id} class="wb-col">
      <div class="wb-face" style={{'--wb-art':art('roster/pixel/portrait/'+m.id+'.webp')}}><b>{m.name}</b><small>{FOCUS_LABEL[draft[m.id]!]} 연습</small></div>
      {FOCI.map(f=>{const v=points(m.skills[FOCUS_SKILL[f]],R);return <button key={f} role="radio" aria-checked={draft[m.id]===f} onClick={()=>set({...draft,[m.id]:f})}>
        <i aria-hidden="true">{draft[m.id]===f?'✓':''}</i><b>{FOCUS_LABEL[f]}</b><span class="wb-bar"><span style={{width:Math.min(100,v/100)+'%'}}/></span><span class="fl-time">{v}</span></button>})}
    </section>)}</div>
    {error&&<p class="wb-error" role="alert">{error}</p>}
  </div>;
}

// ── 주말: 토 · 일 카드 두 장. 하루에 하나, 비워 둘 수 있다. 금요일에 잡은 약속은 비우기로 지우지 않는다. ──
export interface WeekendSlot{day:number;label:string;item?:{name:string;tab:number;art:string;gain:string;pos?:string};meeting:boolean;done:boolean;
  /** 첫 주말 오후 두 시처럼 그날 따로 잡힌 약속(카드에 한 줄로) */
  later?:string}
export interface WeekendPick{id:string;tab:number;name:string;hint:string;gain:string;art:string;pos?:string}
function WeekendPicker({slot,options:list,plan,back}:{slot:WeekendSlot;options:WeekendPick[];plan:(id:string|null)=>string;back:()=>void}){
  const [tab,setTab]=useState(slot.item?.tab??0);
  const [chosen,choose]=useState('');
  const [error,setError]=useState('');
  const pick=list.find(o=>o.id===chosen)??list.find(o=>o.name===slot.item?.name&&o.tab===tab)??list.find(o=>o.tab===tab);
  const go=(id:string|null)=>{const e=plan(id);setError(e);if(!e)back()};
  const rows=list.filter(o=>o.tab===tab);
  return <div class="wkd wkd-pick wb wb-pick" style={roomBg()}>
    <header class="wkd-head"><button class="wb-back" aria-label="주간 일정" onClick={back}>‹</button><h2>{slot.label}</h2><span class="wkd-space"/>
      <div class="wkd-tabs wb-tabs" role="tablist">{WEEKEND_TABS.map((t,i)=><button role="tab" aria-selected={tab===i} onClick={()=>{setTab(i);choose(list.find(o=>o.tab===i)?.id??'')}}>{t}</button>)}</div></header>
    <div class="wkd-body">
      <div class={'wkd-grid wb-list-rows'+(rows.length>4?' is-scroll':'')}>{rows.map(o=><button key={o.id} class="wkd-opt wb-row" aria-pressed={pick?.id===o.id} style={bg(o.art,o.pos)} onClick={()=>{setError('');choose(o.id)}}>
        <b>{o.name}</b>{o.gain&&<em>{o.gain}</em>}{pick?.id===o.id&&<i aria-hidden="true">✓</i>}</button>)}
        {!rows.length&&<p class="wb-notice">{tab===3?'지금 확인할 수 있는 자료를 모두 수첩에 기록했어요.':tab===2?'약속은 금요일 LINK로 온 제안을 수락하면 토요일에 잡혀요.':'지금 고를 수 있는 일정이 없어요.'}</p>}</div>
      <div class="wkd-side wb-art" key={pick?.id??'none'}>
        <h3>{pick?.name??'비워 두기'}</h3>
        <p>{pick?.hint??'이날은 쉬어도 돼요.'}</p>
        {pick?.gain&&<p class="wkd-gain">{pick.gain}</p>}
        <span class="wkd-space"/>
        {error&&<p class="wb-error" role="alert">{error}</p>}
        <div class="wkd-actions wb-bottom"><button class="wb-ghost" onClick={()=>go(null)}>비워 두기</button>
          <button class="wb-cta" disabled={!pick} onClick={()=>pick&&go(pick.id)}>{slot.label}에 넣기</button></div>
      </div>
    </div>
  </div>;
}
export const WEEKEND_TABS=['외출','자기계발','약속','조사'] as const;
