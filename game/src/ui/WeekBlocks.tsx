import {IndividualWeek} from './IndividualWeek';
import {copyOpen} from '../core/plan-compare'
// 주간 일정 두 화면(DEC-196, 2026-12-22 사용자 확정): 일주일 보기 · 활동 고르기. 개인 연습 설정 · 주말 고르기.
// 규칙은 core/week-blocks.ts(블록 → 실제 날짜 칸), 예상은 core/week-preview.ts(성공 가정, 저장 안 바꿈). 화면은 고른 것을 보여 주고 저장만 부른다.
import {crowdPoints} from '../core/crowd';
import {readiness} from '../core/readiness';
import {readyAria, readyShort} from './ReadyRing';
import {createContext} from 'preact';
import type {ComponentChildren} from 'preact';
import {useContext,useState,useEffect} from 'preact/hooks';
import {R,F} from '../game';
import type {GameState} from '../core/model';
import {pairKey} from '../core/model';
import type {StudioState} from '../core/studio';
import {participants} from '../core/studio';
import {actArt,BLOCKS,actOf,blockView,assignBlock,clearBlock,halfViews,type BlockView,type Focus} from '../core/week-blocks';
import {burstToday,duoSplits,syncOf,videoPairs} from '../core/duo-practice';
import {recommendWeek} from '../core/week-recommend';
import {previewBefore} from '../core/week-preview';
import {Back,Stage,UI,given,say,type Tag} from './week-lights';
import {pairPic,weekPic} from './week-art';
import type {Job} from '../core/studio';
import {draft,dilemma,firstJoint} from '../core/studio';
import {missionName} from '../core/mission-flow';
import {bundle,dayJobs,jobName} from '../core/week-grid';
import {assignmentAt} from '../core/personal-settlement';
import {isCare} from '../core/care';
import {PxFace} from './pixel';
import {previewWeek,evalAverage} from '../core/week-preview';
import {withLead} from '../core/week-lead';
import {forecast} from '../core/week-forecast';
import {todayGoal,memberChips,evalClock} from '../core/today';
import {points} from '../core/points';
import {incidentDef,nowAbs} from '../core/incidents';
import {won} from '../core/ledger';
import memberColors from '../../data/member-colors.json';
import {useBack} from './navigation';
import {portraitUrl} from './Face';
import {artOf} from './StudioWeek';
import {WeekPick} from './WeekPick';
import {PracticeLine} from './PracticeLine';
import {choosePractice,type Preset} from '../core/member-practice';
import {choosePair} from '../core/pair-practice';
import {WEEK_PICK_EVENT,takeWeekPick} from './shell-nav';
import {headline,num} from './week-delta';
import './week-blocks.css';
import './week-duo.css';
import './week-px.css';

/** POST에서 확정한 제안 한 칸을 그 메일로 여는 길(App.tsx가 넣음) */
export const WeekPost=createContext<((id:string)=>void)|undefined>(undefined);
/** 평일 아침 전체 메뉴 「주간표」: 보기만 한다(고르기 · 하루 시작 없음) */
export const WeekReadOnly=createContext(false);

// base './'라 변수 속 url()이 CSS 파일 기준으로 풀리지 않도록 문서 기준 절대 주소로 바꾼다.
const abs=(u:string)=>typeof document==='undefined'?u:new URL(u,document.baseURI).href;
export const art=(p:string)=>'url("'+abs(portraitUrl(weekPic(p)))+'")';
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
  /** ☰ 「그 밖의 일정」(후속 제안 · 팬 행사 · 개별 시간 · 엔딩 준비) */
  more?:{label:string;open:()=>void};
  notice?:ComponentChildren;
}

/** 둘이 연습 카드의 위아래 두 짝 그림 */
const duoCards=(job:Job)=>[...new Set(bundle(job).flatMap(j=>j.duoSync?[pairKey(j.members[0]!,j.duoSync.with)]:[]))].map(pairPic);
const pctN=(v:number,t:number)=>t?Math.max(0,Math.min(100,v/t*100)):0;

const closeMenu=(e:Event)=>{const d=(e.currentTarget as HTMLElement).closest('details');if(d)d.open=false};

export function WeekBlocks(p:WeekBlocksProps){
  const {s,w,put}=p;
  const [individual,openIndividual]=useState(false);
  const [saved,storePlan]=useState<typeof w>()
  const openPost=useContext(WeekPost),readOnly=useContext(WeekReadOnly);
  const [placed,setPlaced]=useState(-1);
  const incidents=s.incidents.filter(i=>i.status==='open'&&i.deadline>nowAbs(s));
  const [block,openBlock]=useState(-1);
  const [error,setError]=useState('');
  const [help,setHelp]=useState(false);
  // 다른 화면이 고를 칸을 미리 정해 열 때(DEC-219 열흘 전 = 탭, DEC-225 팀 기록 = 날과 활동)
  const [start,setStart]=useState<number>(),[want,setWant]=useState<string>(),[preset,setPreset]=useState<Preset>();
  useEffect(()=>{
    const take=()=>{
      const k=takeWeekPick();
      if(!k)return;
      const open=BLOCKS.map((_,b)=>({b,v:blockView(s,w,R,b)})).filter(x=>!x.v.past&&!x.v.fixed);
      const to=typeof k==='object'?open.find(x=>x.b===k.day):open.find(x=>x.v.empty>0)??open[0];
      if(!to)return;
      if(typeof k==='object')setWant(k.act);else setStart(k==='pop'?4:2);
      openBlock(to.b);
    };
    addEventListener(WEEK_PICK_EVENT,take);
    take();
    return ()=>removeEventListener(WEEK_PICK_EVENT,take);
  },[s,w]);
  useBack('today',block>=0?()=>openBlock(-1):undefined,3);
  const closeBlock=()=>{setStart(undefined);setWant(undefined);setPreset(undefined);openBlock(-1)};
  /** 요일 카드의 이름 · 그림. 업무 없이 잠긴 날은 무슨 날인지 보여 줌(녹화 시간 변경 · 첫 합동 연습) */
  const lookOf=(v:BlockView,b:number)=>{
    const days=BLOCKS[b]!.days as readonly number[],act=actOf(v.act);
    const jobs=days.flatMap(day=>{const date=w.week*7+day;return date<s.day?w.actual?.[day]??[]:dayJobs(w,day)});
    const at={...s,day:w.week*7+days[0]!};
    const fix=!v.job&&v.fixed&&!v.past?dilemma(at,w,R)?{name:UI.fixed.record,art:'activity-cards/C13.webp'}:firstJoint(at,R)?{name:UI.fixed.joint,art:'activity-cards/T07.webp'}:undefined:undefined;
    const names=[...new Set(jobs.map(j=>act?.name??jobName(j)))];
    return {jobs,act,image:(act?actArt(act,s,R,jobs):v.job&&artOf(v.job))||fix?.art,
      title:v.past?(names[0]??'종료'):act?.name??(v.job?jobName(v.job):fix?.name??(v.fixed?'고정 일정':''))};
  };
  const picked=block>=0?blockView(s,w,R,block):undefined;
  if(block>=0)return <WeekPick s={s} held={picked!.fixed?lookOf(picked!,block):undefined} w={w} b={block} start={start} want={want} preset={preset} back={closeBlock}
    clear={half=>{const r=clearBlock(s,w,R,block,half);if(r.error)return r.error;setError('');setPlaced(-1);put(r.next);closeBlock();return ''}}
    assign={(id,duo,focus,opts)=>{const r=assignBlock(s,w,R,block,id,undefined,duo,focus,opts);if(r.error)return r.error;setError('');setPlaced(block);put(r.next);if(preset)p.run?.(x=>preset.from?choosePair(x,r.next):choosePractice(x,r.next,block));closeBlock();return ''}}/>;
  const views=BLOCKS.map((_,b)=>blockView(s,w,R,b));
  const open=(v:typeof views[number])=>!v.past&&!v.fixed;
  const next=p.sealed?-1:views.findIndex(v=>open(v)&&v.empty>0);
  const fillable=views.some(v=>open(v)&&v.empty>0);
  const comparePlan=(other:typeof w)=>{
    const line=(v:typeof w)=>{
      const end=previewWeek(s,v.lead?withLead(s,v,v.lead):v,R,F).after
      return '본업 '+points(end.average,R)+'점 · 최저 체력 '+Math.floor(Math.min(...end.members.map(m=>m.stamina)))+' · 지출 '+won(forecast(s,v,R).cost)
    }
    if(window.confirm('현재 '+line(w)+'\\n대안 '+line(other)+'\\n대안으로 바꿀까요?')){storePlan(structuredClone(w));put(other)}
  }
  const fill=()=>{const r=recommendWeek(s,w,R,F);setError(r.error);if(r.filled){setPlaced(-2);put(r.next)}};
  const preview=previewWeek(s,w.lead?withLead(s,w,w.lead):w,R,F);
  const goal=todayGoal(s,R),ready=readiness(s,R);
  const clock=evalClock(s,R,goal);
  const showSkill=goal.target!=null&&!goal.done;
  const skillNow=points(evalAverage(s,R),R),skillAfter=points(preview.after.average,R),skillTarget=goal.target!=null?points(goal.target,R):0;
  const cp=(v:number)=>crowdPoints(v,'popularity',R);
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
    const low=m.state.stamina<R.studio.lowStamina,tired=m.state.stamina<R.studio.tiredStamina,duet=pairsNow.some(x=>x.includes(m.id)&&burstToday(at,R,...x));
    const band=chips.find(c=>c.id===m.id)?.bands.stamina;
    return [m.id,{sub:low?UI.cond.low:tired?UI.cond.tired:duet?UI.cond.duet:video?.includes(m.id)?UI.cond.video:band==='높음'?UI.cond.ok:UI.cond.mid,tone:tired?'low':duet?'on':undefined} as Tag];
  }));
  const missionOpen=!locked&&!p.sealed&&!w.plan&&!w.receipts.length&&!!w.mission?.slate.ids.some(i=>!w.mission!.blocked.includes(i));
  const goalName=w.mission?.selected?missionName(w):'';
  const editMission=()=>p.run?.(x=>{if(x.studio?.mission)x.studio.mission.editing=true;else{x.studio=draft(x,R);x.studio.mission!.editing=true}});
  const goalBar=(cls:string,name:string,value:string,target:string,now:number,after:number,label:string)=><button class={'wkv-goal '+cls} aria-label={label} onClick={()=>setHelp(!help)}>
    <span>{name} <b>{value}</b>{target&&<s> / {target}</s>}</span><i aria-hidden="true"><i class="after" style={{width:after+'%'}}/><i style={{width:now+'%'}}/></i></button>;

  return <div class="wkd wb wb-overview wkv" style={roomBg()}>
    <Stage s={s} tags={tags} cells/>
    <header class="wkd-head">
      <h2>{say(UI.title,{w:w.week+1})}{locked?' · 확정':''}</h2>
      {alert?<p class="wkd-note wb-error" role="alert">{alert}</p>:w.left?.length?<p class="wkd-note" role="status">{w.left.join(' ')}</p>:null}
      <span class="wkd-space"/>
      {!locked&&!readOnly&&!p.sealed&&(w.week>0||s.firstWeek08?.free)&&<>
        <button class="wb-event" onClick={()=>openIndividual(true)}>세 칸 · 개별 편성</button>
      </>}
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
        {ready&&<span class="wkv-ready" data-ready={ready.percent} aria-label={readyAria(ready.percent)}>{readyShort(ready.percent)}</span>}
        {popTarget!=null&&goalBar('is-pop','인기',num(cp(popNow)),num(cp(popTarget)),pctN(popNow,popTarget||1),pctN(popAfter,popTarget||1),'데뷔 평가 '+clock.popLeft+'일 남음, 인기 '+num(cp(popNow))+' 기준 '+num(cp(popTarget))+', 이번 주 뒤 '+num(cp(popAfter)))}
        {!showSkill&&popTarget==null&&goalBar('is-skill','실력',num(skillNow),'',0,0,'실력 '+num(skillNow)+', 이번 주 뒤 '+num(skillAfter))}
      </div>
      {!locked&&!readOnly&&<details class="wkd-menu">
        <summary aria-label="일정 메뉴">{p.sealed?'🔒':'☰'}</summary>
        <div>
          {p.changeLock&&<button class="wb-ghost" onClick={e=>{closeMenu(e);p.changeLock?.()}}>{p.sealed?'편성 수정':'수정 마치기'}</button>}
           {!p.sealed&&!w.plan&&<><button class="wb-ghost" onClick={e=>{closeMenu(e);storePlan(structuredClone(w));setError('현재 편성을 비교용으로 보관했어요.')}}>현재안 보관</button>
          {saved&&saved.week===w.week&&<button class="wb-ghost" onClick={e=>{closeMenu(e);comparePlan(saved)}}>보관안 비교</button>}
          {s.teamOps?.numbers.plan===w.week-1&&<button class="wb-ghost" onClick={e=>{closeMenu(e);const r=copyOpen(s,w,R);if(r.count)comparePlan(r.next);else setError('복사할 수 있는 빈칸이 없어요.')}}>지난주 활동 복사</button>}</>}
          {!p.sealed&&<>{fillable&&<button class="wb-ghost wb-fill" onClick={e=>{closeMenu(e);fill()}}>{UI.recommend}</button>}
          {missionOpen&&p.run&&<button class="wb-ghost" onClick={e=>{closeMenu(e);editMission()}}>{UI.mission}</button>}
          {p.more&&<button class="wb-ghost wb-more" onClick={e=>{closeMenu(e);p.more?.open()}}>{p.more.label}</button>}</>}
          <p class="wkd-spend">보유 <b class="wkd-money">{won(Math.round(s.company.balance))}</b><br/>예정 지출 <b>{won(money.cost)}</b> · 남는 돈 <b>{won(money.balance)}</b></p>
          <p class="wkd-spend">{clock.skillDebut?'데뷔 평가':'월말 평가'} {clock.skillLeft}일 남음{upcoming?<><br/>{offerName(upcoming.task)} 제안까지 인기 {num(Math.max(1,cp(upcoming.at)-cp(popNow)))}</>:null}</p>
          {p.notice&&<p class="wkd-spend">주간 목표 · {p.notice}</p>}
        </div>
      </details>}
      {help&&<p class="wkd-help" role="status">이번 주에 넣은 일정을 평소대로(성공) 마쳤을 때의 값이에요. 밝은 부분이 늘어날 몫이고, 대성공 · 실패면 달라져요.</p>}
    </header>
    {individual&&!locked&&!readOnly&&!p.sealed&&<IndividualWeek s={s} w={w} put={put} close={()=>openIndividual(false)}/>}

    {!locked&&!readOnly&&!p.sealed&&p.run&&<PracticeLine s={s} w={w} run={p.run} open={x=>{setPreset(x);openBlock(x.block)}}/>}

    <div class="wkv-bottom">
    <div class="wkd-week" role="group" aria-label="요일">
      {views.map((v,b)=>{
        const days=BLOCKS[b]!.days as readonly number[];
        const {jobs,act,title:one,image:pic}=lookOf(v,b);
        // 오전과 오후가 다른 날은 위아래 두 줄로 나눠 두 가지 일을 모두 적음(DEC-340)
        const split=v.mixed&&!v.past?halfViews(s,w,R,b):undefined;
        const cared=(list:Job[])=>[...new Set(list.filter(j=>isCare(j.task)).flatMap(j=>j.members))];
        const duo=v.act==='duo'&&!v.mixed&&v.job?duoCards(v.job):[];
        const image=duo.length||split?undefined:pic;
        const title=split?split.map(h=>UI.half[h.half]+' '+(h.name||'빈칸')).join(' · '):one;
        const delta=preview.blocks[b];
        const head=v.mixed||act?.care?null:delta&&act?headline(delta,act.cat):delta&&v.job?headline(delta,0):null;
        const mails=jobs.filter(j=>j.card&&s.post?.cases[j.card]?.status==='booked');
        const extras=days.flatMap(day=>assignmentAt(s,w.week*7+day)??[]);
        const empty=!v.job&&!v.past&&!v.fixed;
        const who=s.members.filter(m=>jobs.some(j=>bundle(j).some(x=>participants(s,x).includes(m.id))));
        return <div key={b} class="wkd-slot">
          <Card class={'wkd-card wb-card week-art'+(duo.length?' is-duo':'')+(split?' is-split':'')+(empty?' is-empty':'')+(!locked&&b===next?' is-next':'')} data-day={days[0]} data-block={b} disabled={p.sealed&&!locked||v.past}
            aria-label={BLOCKS[b]!.label+' '+(title||(locked?'여유':'비어 있음'))+(head?' '+head.label+' '+head.value:'')+(who.length?' · '+who.map(m=>m.name).join(' '):'')}
            style={image?{'--wkd-art':art(image)}:undefined} open={!readOnly&&(!locked||spare(b))?()=>openBlock(b):undefined}>
            {duo.length>0&&<span class="wkv-duo" aria-hidden="true">{duo.map(x=><i key={x} style={{backgroundImage:art(x)}}/>)}</span>}
            {split?<span class="wkd-split">{split.map((h,i)=>{const a=actOf(h.act),src=a?actArt(a,s,R,h.job?[h.job]:[]):h.job&&artOf(h.job);
              return <span key={h.half} class={h.name?'':'is-empty'} style={src?{backgroundImage:art(src)}:undefined}><small>{i?'':BLOCKS[b]!.label+' · '}{UI.half[h.half]}</small><b>{h.name||(locked?'여유':'빈칸')}</b>
                {cared(h.job?[h.job]:[]).map(id=><PxFace key={id} id={id}/>)}</span>})}</span>:<>
            <span class="wkd-top"><b class="wkd-day">{BLOCKS[b]!.label}{v.past?' · 완료':''}</b>
              {!locked&&!v.past&&!empty&&v.empty>0&&<small class="wb-gap">빈칸 {v.empty}칸</small>}</span>
            {empty&&!readOnly&&(!locked||spare(b))&&<span class="wkd-plus" aria-hidden="true">＋</span>}
            <span class="wkd-foot">
              {empty?locked?<strong>여유</strong>:b===next&&<strong class="wkd-pickme">고르기</strong>:<strong>{title}</strong>}
              {head&&!empty&&<small data-gain={placed===b||placed===-2?'yes':undefined}><span>{head.label} <b class={'tone-'+head.tone}>{head.value}</b></span></small>}
              {extras.map(x=><small key={x.name+x.title}>{x.name} · {x.title}</small>)}
            </span>
            {!v.past&&cared(jobs).length>0&&<span class="wkd-cared">{cared(jobs).map(id=><PxFace key={id} id={id}/>)}</span>}</>}
          </Card>
          {mails.map(j=><button class="mw-post" key={j.card} disabled={!openPost} onClick={()=>openPost?.(j.card!)}>
            POST · {s.members.filter(m=>participants(s,j).includes(m.id)).map(m=>m.name.slice(1)).join(' · ')} {jobName(j)} ›
          </button>)}
        </div>;
      })}
    </div>
      <div class="wkv-side">
        <p>{note.map(t=><span key={t}>{t}</span>)}</p>
        {goalName&&(missionOpen&&p.run
          ?<button class={'wkv-mission'+(note.length?' is-after':'')} onClick={editMission}><small>{UI.mission}</small><b>{goalName} ›</b></button>
          :<p class={'wkv-mission'+(note.length?' is-after':'')}><small>{UI.mission}</small><b>{goalName}</b></p>)}
        {readOnly?null:locked?s.phase==='morning'&&<button class="wb-cta wkd-go" data-state="start" onClick={p.confirm}>{p.confirmLabel}</button>:(nextPick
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

