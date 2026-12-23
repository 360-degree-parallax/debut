import {takeWeekPick,WEEK_PICK_EVENT} from './shell-nav';
// 주간 일정 두 화면(DEC-196, 2026-12-22 사용자 확정): 일주일 보기 · 활동 고르기. 개인 연습 설정 · 주말 고르기.
// 규칙은 core/week-blocks.ts(블록 → 실제 날짜 칸), 예상은 core/week-preview.ts(성공 가정, 저장 안 바꿈). 화면은 고른 것을 보여 주고 저장만 부른다.
import {createContext} from 'preact';
import type {ComponentChildren} from 'preact';
import {useEffect,useContext,useState} from 'preact/hooks';
import {R,F} from '../game';
import type {GameState} from '../core/model';
import {pairKey} from '../core/model';
import type {StudioState} from '../core/studio';
import {participants} from '../core/studio';
import {actArt,BLOCKS,actOf,blockView,assignBlock,type Focus} from '../core/week-blocks';
import {burstToday,duoSplits,syncOf,videoPairs} from '../core/duo-practice';
import {recommendWeek} from '../core/week-recommend';
import {previewBefore} from '../core/week-preview';
import {Back,Stage,UI,given,say,type Tag} from './week-lights';
import DUO from '../../data/duo-practice.json';
import type {Job} from '../core/studio';
import {draft,dilemma,firstJoint} from '../core/studio';
import {missionName} from '../core/mission-flow';
import {bundle,dayJobs,jobName} from '../core/week-grid';
import {assignmentAt} from '../core/personal-settlement';
import {previewWeek,evalAverage} from '../core/week-preview';
import {forecast} from '../core/week-forecast';
import {todayGoal,memberChips,evalClock} from '../core/today';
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
import './week-duo.css';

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

/** 둘이 연습 카드의 위아래 두 짝 그림 */
const duoCards=(job:Job)=>{
  const keys=[...new Set(bundle(job).flatMap(j=>j.duoSync?[pairKey(j.members[0]!,j.duoSync.with)]:[]))];
  return keys.map(k=>(DUO.art as Record<string,string>)[k]??'T07');
};
const pctN=(v:number,t:number)=>t?Math.max(0,Math.min(100,v/t*100)):0;

const closeMenu=(e:Event)=>{const d=(e.currentTarget as HTMLElement).closest('details');if(d)d.open=false};

export function WeekBlocks(p:WeekBlocksProps){
  const {s,w,put}=p;
  const openPost=useContext(WeekPost);
  const [placed,setPlaced]=useState(-1);
  const incidents=s.incidents.filter(i=>i.status==='open'&&i.deadline>nowAbs(s));
  const [block,openBlock]=useState(-1);
  // 다른 화면(팀 기록 · 회의실)이 「이 날, 이 활동」을 골라 둔 채로 열 때
  const [want,setWant]=useState<string>();
  useEffect(()=>{
    const take=()=>{
      const k=takeWeekPick();
      if(!k)return;
      const open=BLOCKS.map((_,b)=>({b,v:blockView(s,w,R,b)})).filter(x=>!x.v.past&&!x.v.fixed);
      const to=typeof k==='object'?open.find(x=>x.b===k.day):open.find(x=>x.v.empty>0)??open[0];
      if(!to)return;
      setWant(typeof k==='object'?k.act:k==='pop'?'letter':'joint');openBlock(to.b);
    };
    window.addEventListener(WEEK_PICK_EVENT,take);take();
    return ()=>window.removeEventListener(WEEK_PICK_EVENT,take);
  },[s,w]);
  const [weekendDay,openWeekend]=useState<number|null>(null);
  const [error,setError]=useState('');
  const [help,setHelp]=useState(false);
  useBack('today',block>=0?()=>openBlock(-1):weekendDay!==null?()=>openWeekend(null):undefined,3);
  if(block>=0)return <WeekPick s={s} w={w} b={block} want={want} back={()=>{setWant(undefined);openBlock(-1)}}
    assign={(id,duo,focus)=>{const r=assignBlock(s,w,R,block,id,undefined,duo,focus);if(r.error)return r.error;setError('');setWant(undefined);setPlaced(block);put(r.next);openBlock(-1);return ''}}/>;
  const we=p.weekend,slot=we?.slots.find(x=>x.day===weekendDay);
  if(we&&slot)return <WeekendPicker slot={slot} options={we.options(slot.day)} plan={id=>we.plan(slot.day,id)} back={()=>openWeekend(null)}/>;

  const views=BLOCKS.map((_,b)=>blockView(s,w,R,b));
  const open=(v:typeof views[number])=>!v.past&&!v.fixed;
  const next=p.sealed?-1:views.findIndex(v=>open(v)&&v.empty>0);
  const fillable=views.some(v=>open(v)&&v.empty>0);
  const fill=()=>{const r=recommendWeek(s,w,R,F);setError(r.error);if(r.filled){setPlaced(-2);put(r.next)}};
  const preview=previewWeek(s,w,R,F);
  const goal=todayGoal(s,R);
  const clock=evalClock(s,R,goal);
  const showSkill=goal.target!=null&&!goal.done;
  const skillNow=points(evalAverage(s,R),R),skillAfter=points(preview.after.average,R),skillTarget=goal.target!=null?points(goal.target,R):0;
  const popTarget=goal.popTarget,popNow=s.group.popularity,popAfter=preview.after.popularity;
  const marks=popTarget?R.weekBlocks.milestones.filter(m=>m.at<popTarget):[];
  const upcoming=popTarget?marks.find(m=>popNow<m.at&&!s.hand?.milestones?.includes(m.at)):undefined;
  const offerName=(task:string)=>actOf(Object.entries(R.weekBlocks.offers.acts).find(([,t])=>t===task)?.[0]??'')?.name??'';
  const money=forecast(s,w,R);
  const chips=memberChips(s,R);
  // DEC-197: 하루씩 확정한 이번 주는 읽기 전용. 확정 때 비워 둔 금요일만 넣을 수 있다.
  const locked=!!w.plan?.daily&&w.week===Math.floor(s.day/7)&&s.day%7<5;
  const spare=(b:number)=>locked&&(BLOCKS[b]!.days as readonly number[]).join()==='4'&&s.day%7<4&&blockView(s,w,R,b).empty>0;
  const alert=locked?'':error||p.blocked;

  const nextPick=next>=0&&!p.blocked;
  // 고르기 전에 알 것: 오늘 가장 앞의 빈 날에 호흡이 가득 차는 짝
  const look=next>=0?next:0,pairsNow=duoSplits(s).flat();
  const at=next>=0?previewBefore(s,w,R,F,BLOCKS[look]!.days[0]):s;
  const near=next>=0?pairsNow.filter(([a,c])=>burstToday(at,R,a,c)).sort((a,b)=>syncOf(at,R,...b)-syncOf(at,R,...a))[0]:undefined;
  const video=videoPairs(at)[0];
  const note=near?UI.duetNote.map(t=>say(t,{A:given(s,near[0]),B:given(s,near[1])})):video?UI.videoNote.map(t=>say(t,{A:given(s,video[0]!),B:given(s,video[1]!)})):[];
  const tags=Object.fromEntries(s.members.map(m=>{
    const low=m.state.stamina<R.studio.lowStamina,duet=pairsNow.some(x=>x.includes(m.id)&&burstToday(at,R,...x));
    const band=chips.find(c=>c.id===m.id)?.bands.stamina;
    return [m.id,{sub:low?UI.cond.low:duet?UI.cond.duet:video?.includes(m.id)?UI.cond.video:band==='높음'?UI.cond.ok:UI.cond.mid,tone:low?'low':duet?'on':undefined} as Tag];
  }));
  const missionOpen=!locked&&!p.sealed&&!w.plan&&!w.receipts.length&&!!w.mission?.slate.ids.some(i=>!w.mission!.blocked.includes(i));
  const goalName=w.mission?.selected?missionName(w):'';
  const editMission=()=>p.run?.(x=>{if(x.studio?.mission)x.studio.mission.editing=true;else{x.studio=draft(x,R);x.studio.mission!.editing=true}});
  const goalBar=(cls:string,name:string,value:string,target:string,now:number,after:number,label:string)=><button class={'wkv-goal '+cls} aria-label={label} onClick={()=>setHelp(!help)}>
    <span>{name} <b>{value}</b>{target&&<s> / {target}</s>}</span><i aria-hidden="true"><i class="after" style={{width:after+'%'}}/><i style={{width:now+'%'}}/></i></button>;

  return <div class="wkd wb wb-overview wkv" style={roomBg()}>
    <Stage s={s} tags={tags}/>
    <header class="wkd-head">
      <h2>{say(UI.title,{w:w.week+1})}{locked?' · 확정':''}</h2>
      {alert?<p class="wkd-note wb-error" role="alert">{alert}</p>:w.left?.length?<p class="wkd-note" role="status">{w.left.join(' ')}</p>:null}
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
      <div class="wkv-goals" role="group" aria-label="이번 주 목표">
        {showSkill&&goalBar('is-skill','실력',num(skillNow),num(skillTarget),pctN(skillNow,skillTarget),pctN(skillAfter,skillTarget),(clock.skillDebut?'데뷔 평가 ':'월말 평가 ')+clock.skillLeft+'일 남음, 실력 '+num(skillNow)+' 기준 '+num(skillTarget)+', 이번 주 뒤 '+num(skillAfter))}
        {popTarget!=null&&goalBar('is-pop','인기',popNow.toFixed(1),String(popTarget),pctN(popNow,popTarget||1),pctN(popAfter,popTarget||1),'데뷔 평가 '+clock.popLeft+'일 남음, 인기 '+popNow.toFixed(1)+' 기준 '+popTarget+', 이번 주 뒤 '+popAfter.toFixed(1))}
        {!showSkill&&popTarget==null&&goalBar('is-skill','실력',num(skillNow),'',0,0,'실력 '+num(skillNow)+', 이번 주 뒤 '+num(skillAfter))}
      </div>
      {!locked&&<details class="wkd-menu">
        <summary aria-label="일정 메뉴">{p.sealed?'🔒':'☰'}</summary>
        <div>
          {p.changeLock&&<button class="wb-ghost" onClick={e=>{closeMenu(e);p.changeLock?.()}}>{p.sealed?'편성 수정':'수정 마치기'}</button>}
          {!p.sealed&&<>{fillable&&<button class="wb-ghost wb-fill" onClick={e=>{closeMenu(e);fill()}}>{UI.recommend}</button>}
          {missionOpen&&p.run&&<button class="wb-ghost" onClick={e=>{closeMenu(e);editMission()}}>{UI.mission}</button>}
          <button class="wb-link" onClick={e=>{closeMenu(e);p.detail()}}>칸별 편집</button></>}
          <p class="wkd-spend">보유 <b class="wkd-money">{won(Math.round(s.company.balance))}</b><br/>예정 지출 <b>{won(money.cost)}</b> · 남는 돈 <b>{won(money.balance)}</b></p>
          <p class="wkd-spend">{clock.skillDebut?'데뷔 평가':'월말 평가'} {clock.skillLeft}일 남음{upcoming?<><br/>{offerName(upcoming.task)} 제안까지 인기 {(Math.ceil((upcoming.at-popNow)*10)/10).toFixed(1)}</>:null}</p>
          {p.notice&&<p class="wkd-spend">주간 목표 · {p.notice}</p>}
        </div>
      </details>}
      {help&&<p class="wkd-help" role="status">이번 주에 넣은 일정을 평소대로(성공) 마쳤을 때의 값이에요. 밝은 부분이 늘어날 몫이고, 대성공 · 실패면 달라져요.</p>}
    </header>

    <div class={'wkv-bottom'+(we?' has-weekend':'')}>
    <div class="wkd-week" role="group" aria-label="요일">
      {views.map((v,b)=>{
        const days=BLOCKS[b]!.days as readonly number[];
        const jobs=days.flatMap(day=>{const date=w.week*7+day;return date<s.day?w.actual?.[day]??[]:dayJobs(w,day)});
        const act=actOf(v.act);
        const duo=v.act==='duo'&&!v.mixed&&v.job?duoCards(v.job):[];
        const image=duo.length?undefined:act?actArt(act,s,R,jobs):v.job&&artOf(v.job);
        const names=[...new Set(jobs.map(j=>actOf(v.act)?.name??jobName(j)))];
        // 업무 없이 잠긴 날은 무슨 날인지 이름 · 그림을 보여 줌(녹화 시간 변경 · 첫 합동 연습)
        const at={...s,day:w.week*7+days[0]!};
        const fix=!v.job&&v.fixed&&!v.past?dilemma(at,w,R)?{name:UI.fixed.record,art:'activity-cards/C13.webp'}:firstJoint(at,R)?{name:UI.fixed.joint,art:'activity-cards/T07.webp'}:undefined:undefined;
        const title=v.past?(names[0]??'종료'):v.mixed?'여러 일정':act?.name??(v.job?jobName(v.job):fix?.name??(v.fixed?'고정 일정':''));
        const delta=preview.blocks[b];
        const head=delta&&act&&!v.mixed?headline(delta,act.cat):delta&&v.job?headline(delta,0):null;
        const mails=jobs.filter(j=>j.card&&s.post?.cases[j.card]?.status==='booked');
        const extras=days.flatMap(day=>assignmentAt(s,w.week*7+day)??[]);
        const empty=!v.job&&!v.past&&!v.fixed;
        const who=s.members.filter(m=>jobs.some(j=>bundle(j).some(x=>participants(s,x).includes(m.id))));
        return <div key={b} class="wkd-slot">
          <Card class={'wkd-card wb-card week-art'+(duo.length?' is-duo':'')+(empty?' is-empty':'')+(!locked&&b===next?' is-next':'')} data-day={days[0]} data-block={b} disabled={p.sealed&&!locked||v.past}
            aria-label={BLOCKS[b]!.label+' '+(title||(locked?'여유':'비어 있음'))+(head?' '+head.label+' '+head.value:'')+(who.length?' · '+who.map(m=>m.name).join(' '):'')}
            style={image||fix?{'--wkd-art':art(image||fix!.art)}:undefined} open={!locked||spare(b)?()=>v.fixed&&!locked?p.detail():openBlock(b):undefined}>
            {duo.length>0&&<span class="wkv-duo" aria-hidden="true">{duo.map(x=><i key={x} style={{backgroundImage:art('activity-cards/'+x+'.webp')}}/>)}</span>}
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
      <div class="wkv-side">
        <p>{we?.note?<span class="wb-weekend-note">{we.note}</span>:note.map(t=><span key={t}>{t}</span>)}</p>
        {goalName&&!we?.note&&(missionOpen&&p.run
          ?<button class={'wkv-mission'+(note.length?' is-after':'')} onClick={editMission}><small>{UI.mission}</small><b>{goalName} ›</b></button>
          :<p class={'wkv-mission'+(note.length?' is-after':'')}><small>{UI.mission}</small><b>{goalName}</b></p>)}
        {locked?s.phase==='morning'&&<button class="wb-cta wkd-go" data-state="start" onClick={p.confirm}>{p.confirmLabel}</button>:(nextPick
          ?<button class="wb-cta wkd-go" data-state="pick" onClick={()=>openBlock(next)}>{say(UI.pickDay,{날:BLOCKS[next]!.label})}</button>
          :<button class="wb-cta wkd-go" data-state="start" disabled={!!p.blocked||next>=0} title={p.blocked} onClick={p.confirm}>{p.confirmLabel}</button>)}
      </div>
    </div>
  </div>;
}

/** 고를 수 있으면 버튼, 확정표(읽기 전용)면 같은 모양의 그림 */
function Card({open,disabled,children,...rest}:{open?:()=>void;disabled?:boolean;children:ComponentChildren;class:string;'aria-label':string;style?:Record<string,string>;'data-day'?:number;'data-block':number}){
  return open?<button {...rest} disabled={disabled} onClick={open}>{children}</button>:<div {...rest} role="group">{children}</div>;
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
    <header class="wkd-head"><button class="wb-back" aria-label="주간 일정" onClick={back}><Back/></button><h2>{slot.label}</h2><span class="wkd-space"/>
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
