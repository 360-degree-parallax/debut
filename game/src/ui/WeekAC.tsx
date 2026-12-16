import {ForecastTag} from './Signpost';
import {EndingPlan} from './EndingPlan';
import {targets} from '../core/ending';
import {useEffect,useLayoutEffect,useRef,useState} from 'preact/hooks';
import {useBack} from './navigation';
import {missionName,missionHint,missionEvidence} from '../core/mission-flow';
import type {ComponentChildren} from 'preact';
import {R} from '../game';
import type {GameState} from '../core/model';
import {energyCost,participants, type StudioState,type Job} from '../core/studio';
import {arrange,board,describe,category,categories,scheduleOptions,scheduleName,type Choice} from '../core/week-ac';
import {bundle,dayJobs,timetable,type Half} from '../core/week-grid';
import {forecast} from '../core/week-forecast';
import {practiceRange,rankBand} from '../core/week-growth';
import {artOf} from './StudioWeek';
import {portraitUrl} from './Face';
import {taskMinutes,taskDef} from '../core/tasks';
import {PlanTools} from './PlanTools';
import {money} from './num';
import {FaceCrop} from './DayParts';
import {WeekRepeatView} from './WeekGrowth';
import './week-ac.css';

const cards={
 vocal:['보컬 연습','T01'],dance:['댄스 연습','T02'],rap:['랩 연습','T03'],
 watch:['연습 참관','M01'],report:['보고서 작성','M04'],clear:['배정 해제','M07'],
 group:['그룹 연습','T07'],rest:['함께 휴식','H04']
} as const;
const background=(path:string)=>'url("'+portraitUrl(path)+'")';
const picture=(j:Job)=>artOf(j)??(j.task==='practice_group'?'activity-cards/T07.webp':j.task==='rest_dorm'?'activity-cards/H04.webp':
 j.task==='sched_rest'?'activity-cards/H05.webp':['studio/day.webp','studio/tv.webp','studio/dorm.webp','studio/office.webp'][category(j)]!);
// 첫 주와 본편의 배정 칸은 같은 활동 그림과 대체 배경을 쓴다.
export function slotArt(job?:Job){
 return job?{'--week-art':'url("'+new URL(portraitUrl(picture(job),.33),document.baseURI).href+'")'}:undefined;
}
const training=(id:string,approach:string,watch:boolean)=>({task:'train_solo',approach,members:[id],watch});

export function WeekAC({s,w,put,report,edit,locked,goalControl,start,blocked,onTools}:{
 s:GameState;w:StudioState;put:(next:StudioState)=>void;report:()=>void;
 edit:(d:number,h:Half,i:number,j?:Job)=>void;locked:(d:number)=>boolean;
 goalControl?:ComponentChildren;start:()=>void;blocked:string;onTools?:(opened:boolean)=>void;
}){
 const [ending,prep]=useState(false);
 const [mode,setMode]=useState<'calendar'|'edit'|'repeat'|'tools'>('calendar');
 const viewRef=useRef<HTMLDivElement>(null);
 const toolsVisible=mode==='tools'&&!ending;
 useEffect(()=>{onTools?.(toolsVisible);return ()=>{if(toolsVisible)onTools?.(false)}},[toolsVisible,onTools]);
 const cells=board(s,w,R);
 const [who,focus]=useState(s.members[0]!.id);
 const initial=(cells.find(c=>!c.fixed&&!c.job)??cells[s.day%7]??cells[0]!).key;
 const [anchor,anchorAt]=useState(initial);
 const [keys,choose]=useState<number[]>([initial]);
 const [pair,link]=useState(false),[confirm,review]=useState(false);
 const [choice,pick]=useState<Choice>('vocal');
 const m=s.members.find(x=>x.id===who),manager=who==='manager';
 const cell=cells[anchor]??cells[0]!;
 const name=m?.name??(manager?'매니저':'전체');
 const [cat,filter]=useState(0),[selected,setSelected]=useState(''),[partner,setPartner]=useState('');
 const [subtype,setSubtype]=useState<'solo'|'team'|'lesson'>('solo');
 const [lastMember,remember]=useState(s.members[0]!.id);
 const memberId=m?.id??lastMember;
 const keyOf=(j:Job)=>JSON.stringify([j.task,j.approach,j.card]);
 const options:Choice[]=cat===0?(subtype==='solo'?['vocal','dance','rap']:subtype==='team'?['group']:[]):cat===2?['rest']:cat===3?['watch','report']:[];
 const extras=scheduleOptions(s,cell.day,R).filter(j=>category(j)===cat&&(j.card||
   !['train_solo','practice_group','rest_dorm','co_report'].includes(j.task)));
 const chosen=extras.find(x=>keyOf(x)===selected);
 const groupOf=(j:Job)=>j.task==='lesson_ext'?'lesson':taskDef(j.task)?.arity===1?'solo':'team';
 const visibleExtras=cat===0?extras.filter(j=>groupOf(j)===subtype):extras;
 const arity=chosen?taskDef(chosen.task)!.arity:0;
 const other=s.members.find(x=>x.id===partner&&x.id!==memberId)??s.members.find(x=>x.id!==memberId);
 const custom=chosen&&{...chosen,members:chosen.card?chosen.members:arity===0?[]:arity===1?[memberId]:arity===2&&other?[memberId,other.id]:s.members.map(x=>x.id)};
 const solo=!selected&&['dance','rap','vocal'].includes(choice);
 const watch=pair||!!cell.job?.watch;
 const range=(v:Choice)=>m&&['dance','rap','vocal'].includes(v)?practiceRange(s,training(who,v,watch),who,R):undefined;
 const gain=solo?range(choice):undefined,band=gain&&rankBand(gain.now,R);
 const repeating=mode==='repeat';
 const result=arrange(s,w,R,repeating?keys:[anchor],who,custom??choice,pair);
 if(selected&&!custom)result.error='이 시간대에 가능한 카드를 골라 주세요.';
 const action=custom?scheduleName(custom):selected?'카드 선택':cards[choice][0];
 function basic(v:Choice){
   setSelected('');pick(v);
   if(v==='group'||v==='rest'){focus('all');link(false)}
   if(v==='group')setSubtype('team');
   if(['vocal','dance','rap'].includes(v)){focus(memberId);setSubtype('solo');}
   if(v==='report'||v==='watch'){focus('manager');link(false)}
   if(v==='clear')link(false);
 }
 function extra(j:Job){
   const n=taskDef(j.task)!.arity;
   focus(j.members[0]??(n===1||n===2?memberId:category(j)===3?'manager':'all'));
   setSelected(keyOf(j));link(false);
 }
 function changeCategory(i:number){
   filter(i);link(false);setSelected('');
   if(i===3){basic(cell.job?.task==='train_solo'?'watch':'report');return}
   if(i===0){focus(memberId);setSubtype('solo');pick('vocal');return}
   const list=scheduleOptions(s,cell.day,R);
   const first=list.find(j=>j.task===(i===1?'pr_fan':'care_talk')&&!j.card)??(i===1?list.find(j=>category(j)===i):undefined);
   if(first)extra(first);else if(i===2)basic('rest');else setSelected('__none__');
 }
 const weekForecast=forecast(s,w,R);
 const cost=weekForecast.cost;
 const total=(state:StudioState)=>[0,1,2,3,4].slice(s.day%7).reduce((n,d)=>n+energyCost(s,dayJobs(state,d),R),0);
 function select(id:string){
  focus(id);link(false);
  if(s.members.some(x=>x.id===id))remember(id);
  if(id!=='all'&&id!=='manager'&&(custom&&!custom.card&&arity>0||solo))return;
  setSelected('');filter(id==='manager'?3:0);setSubtype(id==='all'?'team':'solo');pick(id==='all'?'group':id==='manager'?(cell.job?.task==='train_solo'?'watch':'report'):'vocal');
 }
 function commit(){
  if(result.error)return;
  put(result.next);review(false);choose([anchor]);link(false);setMode('calendar');
 }
 function changeSubtype(v:'solo'|'team'|'lesson'){
  setSubtype(v);setSelected('');link(false);
  if(v==='solo'){focus(memberId);pick('vocal');}
  else if(v==='team'){focus('all');pick('group');}
  else {
   const j=extras.find(x=>groupOf(x)==='lesson');
   if(j)extra(j);
  }
 }
 function backToCalendar(){review(false);choose([anchor]);link(false);setMode('calendar')}
 function backToEditor(){review(false);choose([anchor]);setMode('edit')}
 function openCell(c:typeof cell){
  if(c.past||locked(c.day)||w.pinned?.includes(c.day+'-'+c.half))return;
  if(c.fixed){edit(c.day,c.half,c.index,c.job);return}
  anchorAt(c.key);choose([c.key]);review(false);link(false);
  if(c.job){
   const job=c.job;const ids=participants(s,job),arity=taskDef(job.task)?.arity??0;
   const member=arity===1||arity===2?job.members[0]??ids[0]:ids.length?'all':'manager';
   if(member)select(member);
   if(job.members[1])setPartner(job.members[1]);
   filter(category(job));setSelected('');
   if(job.task==='train_solo'&&['vocal','dance','rap'].includes(job.approach)){pick(job.approach as Choice);setSubtype('solo');}
   else if(job.task==='practice_group'){pick('group');setSubtype('team');}
   else if(job.task==='rest_dorm'){pick('rest');}
   else if(job.task==='co_report'){pick('report');}
   else{setSelected(keyOf(job));setSubtype(groupOf(job));}
  }
  setMode('edit');
 }
 useBack('today',ending?()=>prep(false):confirm?()=>review(false):mode==='repeat'?backToEditor:mode!=='calendar'?backToCalendar:undefined,2);
 useLayoutEffect(()=>{const body=viewRef.current?.closest('.hm-detail-body');if(body)body.scrollTop=0},[mode,confirm,ending]);
 const assignedCount=cells.filter(c=>!!c.job).length;
 const fixedCount=cells.filter(c=>c.fixed&&!c.past).length;
 function calendarSlot(c:typeof cell){
  const scheduled=c.past?w.actual?.[c.day]??[]:dayJobs(w,c.day);
  const rows=timetable(scheduled,R).filter(r=>r.half===c.half);
  const list=rows.flatMap(r=>bundle(r.job));
  const ids=[...new Set(list.flatMap(j=>participants(s,j)))];
  const title=c.job?scheduleName(c.job)+(list.length>1?' 외 '+(list.length-1):''):c.fixed?'예약':'';
  const single=ids.length===1?s.members.find(x=>x.id===ids[0]):undefined;
  const whoLabel=ids.length===s.members.length?'단체':single?.name??(ids.length?ids.length+'명':'매니저');
  const disabled=c.past||locked(c.day)||!!w.pinned?.includes(c.day+'-'+c.half);
  return <button key={c.key} class={'wa-slot'+(c.job?' booked':' empty')+(c.fixed?' fixed':'')+(c.past?' done':'')+(c.job&&category(c.job)===1?' content':'')}
    style={slotArt(c.job)} data-day={c.day} data-half={c.half} aria-label={c.label+' '+(c.past?'완료 ':c.fixed?'고정 ':'')+describe(s,c.job)} disabled={disabled}
    onClick={()=>openCell(c)}>
    {c.fixed&&<small class="wa-lock">{c.past?'완료':'고정'}</small>}
    {title?<><strong>{title}</strong>{c.job&&<span class="wa-person">{single&&<img width="18" height="18" alt="" src={portraitUrl('roster/pixel/portrait/'+single.id+'.webp')}/>} {whoLabel}</span>}</>:<span class="wa-plus">＋</span>}
  </button>;
 }
 if(!ending&&!confirm&&mode==='calendar')return <WeekOverview s={s} w={w} viewRef={viewRef} assignedCount={assignedCount}
   fixedCount={fixedCount} weekForecast={weekForecast} who={who} select={select} goalControl={goalControl}
   tools={()=>setMode('tools')} slot={(day,half)=>calendarSlot(cells.find(c=>c.day===day&&c.half===half)!)}
   blocked={blocked} report={report} start={start} disabled={!!blocked||locked(s.day%7)}/>;
 if(!ending&&!confirm&&mode==='tools')return <div class="wg wac ac-tools-page" ref={viewRef}>
  <div class="ac-row wa-subhead"><button onClick={backToCalendar}>‹　주간 일정</button><b>편성 도구</b></div>
  {goalControl}{w.mission?.selected&&<section><b>{missionName(w)}</b><p>{missionHint(w)}</p><p>{missionEvidence(w)}</p></section>}
  <section><b>{weekForecast.objective}　·　예정 지출 {money(cost)}</b>{weekForecast.warnings.map(v=><p>{v.text}</p>)}</section>
  <PlanTools s={s} w={w} put={put} locked={locked}/>
  <div class="ac-row"><button onClick={()=>{const free=cells.filter(c=>!c.fixed&&!c.job);if(free.length){openCell(free[0]!)}}} disabled={!cells.some(c=>!c.fixed&&!c.job)}>빈칸 여러 개 편성</button>
   {targets(s).length>0&&<button class="ep-open" onClick={()=>prep(true)}>엔딩 준비</button>}</div>
  <small>아래에서 오늘의 상세 업무와 제안을 확인할 수 있어요.</small>
 </div>;
 const repeatableCell=(c:typeof cell)=>!c.fixed&&!c.job&&!locked(c.day)&&!w.pinned?.includes(c.day+'-'+c.half);
 const allowRepeat=repeatableCell(cell)&&!result.error&&!custom?.card&&!custom?.ending&&(selected||choice!=='clear');
 const nextForecast=forecast(s,result.next,R);
 const priceDelta=nextForecast.cost-cost;
 const assignedText=describe(s,cell.job);
 if(ending)return <EndingPlan s={s} w={w} put={put} back={()=>prep(false)}/>;
 if(repeating)return <div class="wg wac wk-flow wk-repeat-screen" ref={viewRef}>
  <WeekRepeatView person={m&&{id:m.id,name:m.name}} title={action}
   count={keys.length} price={money(Math.max(0,priceDelta))}
   detail={result.cost||'기존 일정 유지'} error={result.error}
   back={backToEditor} apply={commit} legacyClass="ac-go"
   tiles={cells.map(c=>({day:c.day,half:c.half,selected:keys.includes(c.key),
     disabled:c.key===anchor||!repeatableCell(c),fixed:c.fixed,
     title:keys.includes(c.key)?action:c.job?scheduleName(c.job):c.fixed?'예약':'빈칸',
     onClick:()=>choose(keys.includes(c.key)?keys.filter(k=>k!==c.key):[...keys,c.key])}))}/>
 </div>;
 if(confirm)return <div class="wg wac ac-check wk-flow" ref={viewRef}>
   <header class="wk-flow-head"><button onClick={()=>review(false)}>‹　편성 변경</button><small>{result.edits.length}칸</small></header>
   <div class="wk-change-scroll">{result.edits.map(t=><p>{t}</p>)}{result.skipped.map(t=><small>제외　{t}</small>)}
   <b>남은 일정 기력 {total(w)} → {total(result.next)}　·　지출 {money(cost)} → {money(nextForecast.cost)}</b>
   <p>{result.error||result.cost}</p></div>
   <footer class="wk-flow-foot"><div/><button onClick={()=>review(false)}>취소</button><button class="ac-go" disabled={!!result.error} onClick={commit}>변경 적용</button></footer>
 </div>;
 return <div class="wg wac ac-editor wk-flow wk-activity-editor" ref={viewRef}>
  <header class="wk-flow-head wa-subhead"><button onClick={backToCalendar}>‹　일정 선택</button><small>{cell.label} / {m?'개인 일정':manager?'매니저 업무':'단체 일정'}</small></header>
  <div class="wk-editor-body">
   <aside class="ac-cast wk-member-list">{s.members.map(p=><button key={p.id} aria-pressed={p.id===who} onClick={()=>select(p.id)}><FaceCrop id={p.id} round size={28}/><span><b>{p.name}</b><small>체력 {Math.floor(p.state.stamina)}</small></span></button>)}
    <div class="wk-member-extras"><button aria-pressed={who==='all'} onClick={()=>select('all')}>전체</button><button aria-pressed={manager} onClick={()=>select('manager')}>매니저</button></div>
   </aside>
   <div class="ac-right wk-activity-panel">
    <div class="ac-row ac-types" role="group" aria-label="일정 종류">{categories.map((n,i)=><button key={n} aria-pressed={cat===i} onClick={()=>changeCategory(i)}>{n}</button>)}</div>
    <div class="wk-subtypes">
      {cat===0&&([['solo','개인 연습'],['team','단체'],['lesson','레슨']] as const).map(([v,n])=><button disabled={v==='lesson'&&!extras.some(x=>groupOf(x)==='lesson')} aria-pressed={subtype===v} onClick={()=>changeSubtype(v)}>{n}</button>)}
      {cell.job&&<button aria-pressed={!selected&&choice==='clear'} onClick={()=>basic('clear')}>배정 해제</button>}
      <button class="wk-detail-link" disabled={cell.past||locked(cell.day)||!!w.pinned?.includes(cell.day+'-'+cell.half)} onClick={()=>edit(cell.day,cell.half,cell.index,cell.job)}>상세 편성 ›</button>
    </div>
    <div class="ac-deck wk-card-list" key={cat+':'+subtype}>{options.map(v=>{
      const g=range(v);
      return <button key={v} class="wk-activity" aria-pressed={!selected&&choice===v} onClick={()=>basic(v)}>
       <i style={{backgroundImage:background('activity-cards/'+cards[v][1]+'.webp')}}/><span><b>{cards[v][0]}</b>
       {g&&<em>+{g.min-g.now}~{g.max-g.now}</em>}</span></button>;
    })}{visibleExtras.map(j=><button key={keyOf(j)} class="wk-activity" aria-pressed={keyOf(j)===selected} onClick={()=>extra(j)}>
      <i style={{backgroundImage:background(picture(j))}}/><span><b>{scheduleName(j)}</b><em>{j.card?'오늘 제안 · ':''}{taskMinutes(j)}분</em></span></button>)}
     {!options.length&&!visibleExtras.length&&<small>현재 배치할 수 있는 일정이 없어요.</small>}
    </div>
    {custom&&!custom.card&&arity===2&&<div class="wk-partner"><b>함께할 멤버</b>{s.members.filter(x=>x.id!==who).map(x=><button aria-pressed={x.id===other?.id} onClick={()=>setPartner(x.id)}>{x.name}</button>)}</div>}
    <div class="wk-forecast" aria-live="polite">
      {gain&&band?<><span>{name} · {cards[choice][0].split(' ')[0]} {band.grade} {gain.now}　<strong>{gain.min}~{gain.max}</strong></span><progress max={Math.max(1,band.end-band.start)} value={gain.now-band.start}/>
       <small>{band.next?(gain.max>=band.end?band.next+' 진입 가능':band.next+'까지 '+(band.end-gain.now)):'최고 등급'}</small></>:<span>{custom?describe(s,custom):cell.job?assignedText:action}</span>}
    </div>
   </div>
  </div>
  <footer class="wk-flow-foot"><div><b>{priceDelta<0?'예정 지출 절감':'예정 지출'} {money(Math.abs(priceDelta))}</b><small role="status">{result.error||(gain?'체력 −'+gain.lowEnergy+'~'+gain.highEnergy:custom?taskMinutes(custom)+'분':action)}</small></div>
   {m&&solo&&<button class="ac-link" aria-pressed={watch} title={'성장 +'+R.weekPlan.watchPoints+' · 기력 −'+R.weekPlan.watchEnergy} onClick={()=>{if(cell.job?.watch){select('manager');pick('clear')}else link(!pair)}}>참관 {watch?'●':'○'}</button>}
   <button class="wk-repeat-open" disabled={!allowRepeat} onClick={()=>{choose([anchor]);setMode('repeat')}}>반복 편성</button>
   <button onClick={backToCalendar}>취소</button>
   <button class="ac-go" disabled={!!result.error} onClick={()=>cell.job||result.cost?review(true):commit()}>{choice==='clear'&&!selected?'배정 해제':cell.job?'변경하기':'배정하기'}　›</button>
  </footer>
 </div>;
}


// HOME 첫 화면. 주차별 편성 규칙은 호출부에 두고 화면 구조는 공유한다.
export function WeekOverview({s,w,viewRef,assignedCount,fixedCount,weekForecast,who,select,goalControl,
 tools,slot,blocked,report,start,disabled,first,hint,startLabel='오늘 일정 시작',reportDisabled}:{
 s:GameState;w:StudioState;viewRef:import('preact').Ref<HTMLDivElement>;assignedCount:number;fixedCount:number;
 weekForecast:ReturnType<typeof forecast>;who?:string;select:(id:string)=>void;goalControl?:ComponentChildren;
 tools:()=>void;slot:(day:number,half:Half)=>ComponentChildren;blocked:string;report:()=>void;start:()=>void;
 disabled:boolean;first?:boolean;hint?:string;startLabel?:string;reportDisabled?:boolean;
}){
 return <div class="wg wac week-a-overview" ref={viewRef} data-first={first||undefined}>
  <div class="wa-head"><span class="wa-count"><b>{w.week+1}주차</b>　<strong>{assignedCount}<small>/10</small></strong><ForecastTag s={s}/></span>
   {hint&&<small class="wa-hint">{hint}</small>}
   <div>{goalControl??(w.mission?.selected&&<button class="wa-quiet" onClick={()=>tools()}>{missionName(w)}　›</button>)}
   <details class="wa-castmenu"><summary>멤버 체력</summary><div class="wk-cast" aria-label="멤버별 체력">{s.members.map(p=><button key={p.id} aria-pressed={who===p.id} onClick={()=>select(p.id)}><img width="26" height="26" alt="" src={portraitUrl('roster/pixel/portrait/'+p.id+'.webp')}/><span>{p.name} <b>{Math.floor(p.state.stamina)}</b></span></button>)}</div></details>
   <button class="wa-quiet" onClick={()=>tools()}>편성 도구　›</button></div>
  </div>
  <div class="wa-grid wk-grid" aria-label="이번 주 시간표">
   <div class="wg-row wg-label"><span/><span class="wa-time">오전</span><span class="wa-time">오후</span></div>
   {[...'월화수목금'].map((n,d)=><div class={'wg-row '+(s.day%7===d?'current':'')} data-col={d} key={d}>
    <b class={'wa-day'+(s.day%7===d?' today':'')} aria-current={s.day%7===d?'date':undefined}>{n} <small>{s.day%7===d?'오늘':String(w.week*7+d+1).padStart(2,'0')}</small></b>
    {(['am','pm'] as const).map(h=><div key={h}>{slot(d,h)}</div>)}
   </div>)}
  </div>
  <div class="wa-footer">
   <div class="wa-summary"><span>예정 지출 <b>{money(weekForecast.cost)}</b></span>{fixedCount>0&&<span>고정 {fixedCount}칸</span>}{weekForecast.warnings.length>0&&<button class="wa-quiet wa-warn" onClick={()=>tools()}>주의 {weekForecast.warnings.length}건　›</button>}</div>
   <div class="wa-actions">{blocked&&<small role="status">{blocked}</small>}
    <button disabled={reportDisabled} onClick={report}>예상 성적표</button><button class="wa-primary st-go" disabled={disabled} onClick={start}>{startLabel}　›</button></div>
  </div>
 </div>;
}
