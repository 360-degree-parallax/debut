import {EndingPlan} from './EndingPlan';
import {targets} from '../core/ending';
import {useLayoutEffect,useRef,useState} from 'preact/hooks';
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
import './week-ac.css';

const cards={
 vocal:['보컬 연습','T01'],dance:['댄스 연습','T02'],rap:['랩 연습','T03'],
 watch:['연습 참관','M01'],report:['보고서 작성','M04'],clear:['배정 해제','M07'],
 group:['그룹 연습','T07'],rest:['함께 휴식','H04']
} as const;
const background=(path:string)=>'url("'+portraitUrl(path)+'")';
const picture=(j:Job)=>artOf(j)??(j.task==='practice_group'?'activity-cards/T07.webp':j.task==='rest_dorm'?'activity-cards/H04.webp':
 j.task==='sched_rest'?'activity-cards/H05.webp':['studio/day.webp','studio/tv.webp','studio/dorm.webp','studio/office.webp'][category(j)]!);
const training=(id:string,approach:string,watch:boolean)=>({task:'train_solo',approach,members:[id],watch});

export function WeekAC({s,w,put,report,edit,locked,goalControl,start,blocked}:{
 s:GameState;w:StudioState;put:(next:StudioState)=>void;report:()=>void;
 edit:(d:number,h:Half,i:number,j?:Job)=>void;locked:(d:number)=>boolean;
 goalControl?:ComponentChildren;start:()=>void;blocked:string;
}){
 const [ending,prep]=useState(false);
 const [mode,setMode]=useState<'calendar'|'edit'|'tools'>('calendar');
 const viewRef=useRef<HTMLDivElement>(null);
 const cells=board(s,w,R);
 const [who,focus]=useState(s.members[0]!.id);
 const [keys,choose]=useState<number[]>(()=>[(cells.find(c=>!c.fixed&&!c.job)??cells[s.day%7]!).key]);
 const [multi,toggle]=useState(false),[pair,link]=useState(false),[confirm,review]=useState(false);
 const [choice,pick]=useState<Choice>('vocal');
 const m=s.members.find(x=>x.id===who),manager=who==='manager';
 const cell=cells[keys.at(-1)??s.day%7]!;
 const name=m?.name??(manager?'매니저':'전체');
 const [cat,filter]=useState(0),[selected,setSelected]=useState(''),[partner,setPartner]=useState('');
 const [lastMember,remember]=useState(s.members[0]!.id);
 const memberId=m?.id??lastMember;
 const keyOf=(j:Job)=>JSON.stringify([j.task,j.approach,j.card]);
 const options:Choice[]=cat===0?(m?['vocal','dance','rap','group']:['group']):cat===2?['rest']:cat===3?['watch','report']:[];
 const extras=scheduleOptions(s,cell.day,R).filter(j=>category(j)===cat&&(j.card||
   !['train_solo','practice_group','rest_dorm','co_report'].includes(j.task)));
 const chosen=extras.find(x=>keyOf(x)===selected);
 const arity=chosen?taskDef(chosen.task)!.arity:0;
 const other=s.members.find(x=>x.id===partner&&x.id!==memberId)??s.members.find(x=>x.id!==memberId);
 const custom=chosen&&{...chosen,members:chosen.card?chosen.members:arity===0?[]:arity===1?[memberId]:arity===2&&other?[memberId,other.id]:s.members.map(x=>x.id)};
 const solo=!selected&&['dance','rap','vocal'].includes(choice);
 const watch=pair||!!cell.job?.watch;
 const range=(v:Choice)=>m&&['dance','rap','vocal'].includes(v)?practiceRange(s,training(who,v,watch),who,R):undefined;
 const gain=solo?range(choice):undefined,band=gain&&rankBand(gain.now,R);
 const result=arrange(s,w,R,keys,who,custom??choice,pair);
 if(selected&&!custom)result.error='이 시간대에 가능한 카드를 골라 주세요.';
 const action=custom?scheduleName(custom):selected?'카드 선택':cards[choice][0];
 function basic(v:Choice){
   setSelected('');pick(v);
   if(v==='group'||v==='rest'){focus('all');link(false)}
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
   if(i===0){focus(memberId);pick('vocal');return}
   const list=scheduleOptions(s,cell.day,R);
   const first=list.find(j=>j.task===(i===1?'pr_fan':'care_talk')&&!j.card);
   if(first)extra(first);else basic('rest');
 }
 const weekForecast=forecast(s,w,R);
 const cost=weekForecast.cost;
 const total=(state:StudioState)=>[0,1,2,3,4].slice(s.day%7).reduce((n,d)=>n+energyCost(s,dayJobs(state,d),R),0);
 function select(id:string){
  focus(id);link(false);
  if(s.members.some(x=>x.id===id))remember(id);
  if(id!=='all'&&id!=='manager'&&(custom&&!custom.card&&arity>0||solo))return;
  setSelected('');filter(id==='manager'?3:0);pick(id==='all'?'group':id==='manager'?(cell.job?.task==='train_solo'?'watch':'report'):'vocal');
 }
 function tap(key:number){
  choose(!multi?[key]:keys.includes(key)?keys.filter(k=>k!==key):[...keys,key]);
 }
 function commit(){
  if(result.error)return;
  put(result.next);review(false);toggle(false);choose([cell.key]);link(false);setMode('calendar');
 }
 function label(j:Job){
  const list=bundle(j);
  if(manager)return j.watch?'연습 참관':list.some(x=>x.task==='co_report')?'보고서 작성':j.card||j.task==='pr_monitor'?scheduleName(j):'자동 업무';
  const personal=list.find(x=>x.members.includes(who));
  return personal?scheduleName(personal):m&&['train_solo','co_report'].includes(j.task)?'자율 활동':scheduleName(j)+(list.length>1?' 외 '+(list.length-1):'');
 }
 const roster=[['all','전체'],...s.members.map(x=>[x.id,x.name]),['manager','매니저']] as [string,string][];
 function backToCalendar(){review(false);toggle(false);link(false);setMode('calendar')}
 function openCell(c:typeof cell){
  if(c.past||locked(c.day)||w.pinned?.includes(c.day+'-'+c.half))return;
  if(c.fixed){edit(c.day,c.half,c.index,c.job);return}
  choose([c.key]);toggle(false);review(false);link(false);
  if(c.job){
   const job=c.job;const ids=participants(s,job);const member=ids.length===1?ids[0]:ids.length?'all':'manager';
   if(member)select(member);
  }
  setMode('edit');
 }
 useBack('today',ending?()=>prep(false):confirm?()=>review(false):mode!=='calendar'?backToCalendar:undefined,2);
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
    data-day={c.day} data-half={c.half} aria-label={c.label+' '+(c.past?'완료 ':c.fixed?'고정 ':'')+describe(s,c.job)} disabled={disabled}
    onClick={()=>openCell(c)}>
    {c.fixed&&<small class="wa-lock">{c.past?'완료':'고정'}</small>}
    {title?<><strong>{title}</strong>{c.job&&<span class="wa-person">{single&&<img width="18" height="18" alt="" src={portraitUrl('roster/pixel/portrait/'+single.id+'.webp')}/>} {whoLabel}</span>}</>:<span class="wa-plus">＋</span>}
  </button>;
 }
 if(!ending&&!confirm&&mode==='calendar')return <div class="wg wac week-a-overview" ref={viewRef}>
  <div class="wa-head"><span><b>{w.week+1}주차</b>　<strong>{assignedCount}<small>/10</small></strong></span>
   <div>{goalControl??(w.mission?.selected&&<button class="wa-quiet" onClick={()=>setMode('tools')}>{missionName(w)}　›</button>)}
   <details class="wa-castmenu"><summary>멤버 체력</summary><div class="wk-cast" aria-label="멤버별 체력">{s.members.map(p=><button key={p.id} aria-pressed={who===p.id} onClick={()=>select(p.id)}><img width="26" height="26" alt="" src={portraitUrl('roster/pixel/portrait/'+p.id+'.webp')}/><span>{p.name} <b>{Math.floor(p.state.stamina)}</b></span></button>)}</div></details>
   <button class="wa-quiet" onClick={()=>setMode('tools')}>편성 도구　›</button></div>
  </div>
  <div class="wa-grid wk-grid" aria-label="이번 주 시간표">
   <div class="wg-row wg-label"><span/><span class="wa-time">오전</span><span class="wa-time">오후</span></div>
   {[...'월화수목금'].map((n,d)=><div class={'wg-row '+(s.day%7===d?'current':'')} data-col={d} key={d}>
    <b class={'wa-day'+(s.day%7===d?' today':'')} aria-current={s.day%7===d?'date':undefined}>{n} <small>{s.day%7===d?'오늘':String(w.week*7+d+1).padStart(2,'0')}</small></b>
    {cells.filter(c=>c.day===d).map(c=><div key={c.key}>{calendarSlot(c)}</div>)}
   </div>)}
  </div>
  <div class="wa-footer">
   <div class="wa-summary"><span>예정 지출 <b>{money(cost)}</b></span>{fixedCount>0&&<span>고정 {fixedCount}칸</span>}{weekForecast.warnings.length>0&&<button class="wa-quiet wa-warn" onClick={()=>setMode('tools')}>주의 {weekForecast.warnings.length}건　›</button>}</div>
   <div class="wa-actions">{blocked&&<small role="status">{blocked}</small>}
    <button onClick={report}>예상 성적표</button><button class="wa-primary st-go" disabled={!!blocked||locked(s.day%7)} onClick={start}>오늘 일정 시작　›</button></div>
  </div>
 </div>;
 if(!ending&&!confirm&&mode==='tools')return <div class="wg wac ac-tools-page" ref={viewRef}>
  <div class="ac-row wa-subhead"><button onClick={backToCalendar}>‹　주간 일정</button><b>편성 도구</b></div>
  {goalControl}{w.mission?.selected&&<section><b>{missionName(w)}</b><p>{missionHint(w)}</p><p>{missionEvidence(w)}</p></section>}
  <section><b>{weekForecast.objective}　·　예정 지출 {money(cost)}</b>{weekForecast.warnings.map(v=><p>{v.text}</p>)}</section>
  <PlanTools s={s} w={w} put={put} locked={locked}/>
  <div class="ac-row"><button onClick={()=>{const free=cells.filter(c=>!c.fixed&&!c.job);if(free.length){choose(free.map(c=>c.key));toggle(true);setMode('edit')}}} disabled={!cells.some(c=>!c.fixed&&!c.job)}>빈칸 여러 개 편성</button>
   {targets(s).length>0&&<button class="ep-open" onClick={()=>prep(true)}>엔딩 준비</button>}</div>
  <small>아래에서 오늘의 상세 업무와 제안을 확인할 수 있어요.</small>
 </div>;
 if(ending)return <EndingPlan s={s} w={w} put={put} back={()=>prep(false)}/>;
 if(confirm)return <div class="wg wac ac-check" ref={viewRef}>
   <strong>편성 변경　{result.edits.length}칸</strong>
   {result.edits.map(t=><div>{t}</div>)}{result.skipped.map(t=><small>제외　{t}</small>)}
   <b>남은 일정 기력 {total(w)} → {total(result.next)}　·　지출 {money(cost)} → {money(forecast(s,result.next,R).cost)}</b>
   <b>{result.error||result.cost}</b>
   <div class="ac-row"><button onClick={()=>review(false)}>취소</button><button class="ac-go" disabled={!!result.error} onClick={commit}>변경 적용</button></div>
 </div>;
 return <div class="wg wac ac-editor" ref={viewRef}>
  <div class="ac-row wa-subhead"><button onClick={backToCalendar}>‹　주간 일정</button><b>{cell.label} 편성</b></div>
  <div class="ac-left">
   <div class="ac-hero" style={{backgroundImage:'linear-gradient(90deg,#251433ed,transparent),'+background(manager?'studio/office.webp':'studio/day.webp')}}>
    {m&&<img alt="" src={portraitUrl('roster/pixel/member-bust/'+who+'/'+(who==='T20'?'grin':'smile')+'.webp')}/>}
    <b>{cell.label}　/　{multi?keys.length+'칸 선택':m?'개인 일정':manager?'매니저 업무':'단체 일정'}</b>
    <strong>{name}</strong>
    {m?<><span>체력 {Math.floor(m.state.stamina)}</span><meter max="100" value={m.state.stamina}/></>:manager?'기력 '+Math.floor(s.manager.energy):s.members.length+'명 함께'}
   </div>
   <div class="ac-cast">{roster.map(([id,n])=><button key={id} aria-pressed={id===who} onClick={()=>select(id)}>
     {id==='all'||id==='manager'?<i>{id==='all'?'♧':'▣'}</i>:<img width="29" height="29" alt="" src={portraitUrl("roster/pixel/portrait/"+id+".webp")}/>}{n}
   </button>)}</div>
   <div class="ac-est" aria-live="polite">{gain&&band?<><strong>{cards[choice][0].split(' ')[0]} <mark>{band.grade}</mark> {gain.now} → <em>{gain.min}~{gain.max}</em></strong>
    {band.next&&gain.max>=band.end&&<small>{band.next} 진입 가능</small>}
    <progress max={Math.max(1,band.end-band.start)} value={gain.now-band.start}/></>:describe(s,cell.job)}</div>
   {m&&solo?<button class="ac-link" aria-pressed={watch} onClick={()=>{
      if(cell.job?.watch){select('manager');pick('clear')}else link(!pair);
    }}>매니저 · 연습 참관　{watch?'●':'○'}<small>성장 +{R.weekPlan.watchPoints} · 기력 −{R.weekPlan.watchEnergy}{cell.job?.watch?'　해제하기':''}</small></button>:
    <small>{manager?'참관은 같은 시간의 개인 연습에 적용돼요.':custom?'선택한 일정으로 시간대 전체를 변경해요.':'단체 일정은 같은 칸의 개인 배정을 교체해요.'}</small>}
   <div class="ac-row"> {targets(s).length>0&&<button class="ep-open" onClick={()=>prep(true)}>엔딩 준비</button>}<button onClick={report}>예상 성적표　›</button><button class="st-go" disabled={!!blocked||locked(s.day%7)} onClick={start}>오늘 일정 시작</button></div>
  </div>
  <div class="ac-right">
   <div class="ac-row"><b>{w.week+1}주차 · {money(cost)} 예정</b><button aria-pressed={multi} onClick={()=>{toggle(!multi);choose([cell.key])}}>여러 칸</button>
    <button onClick={()=>{toggle(true);choose(cells.filter(c=>!c.fixed&&!c.job).map(c=>c.key))}}>빈칸 선택</button></div>
   <div class="ac-grid"><div class="ac-times"><span/><b>오전</b><b>오후</b></div>
    {[...'월화수목금'].map((n,i)=><div class="wg-row" data-day={i}>
     <b class={cell.day===i?'current':''}>{n}</b>
     {cells.filter(c=>c.day===i).map(c=>{
     const assigned=c.job&&bundle(c.job).find(x=>x.members.includes(who));
     const art=c.job?picture(assigned??c.job):null;
     return <button key={c.key} data-day={c.day} data-half={c.half} aria-label={c.label+' '+describe(s,c.job)} aria-pressed={keys.includes(c.key)}
      disabled={multi&&c.fixed} class={c.job?'booked':''}
      style={art?{backgroundImage:'linear-gradient(#210f3855,#210f38da),'+background(art)}:{}}
      onClick={()=>tap(c.key)}>{c.fixed?<small>{c.past?'완료':'고정'}</small>:null}<strong>{c.job?label(c.job):c.fixed?'예약':'+ 배정'}</strong></button>;
    })}</div>)}</div>
   <div class="ac-row ac-types" role="group" aria-label="일정 종류">
    {categories.map((n,i)=><button key={n} aria-pressed={cat===i} onClick={()=>changeCategory(i)}>{n}</button>)}
    <button aria-pressed={!selected&&choice==='clear'} onClick={()=>basic('clear')}>해제</button>
    <button disabled={cell.past||locked(cell.day)||!!w.pinned?.includes(cell.day+'-'+cell.half)} onClick={()=>edit(cell.day,cell.half,cell.index,cell.job)}>상세 편성 ›</button></div>
   <div class={'ac-deck'+(options.length+extras.length>4?' dense':'')} key={cat}>{options.map(v=>{
    const g=range(v);
    return <button key={v} aria-pressed={!selected&&choice===v} onClick={()=>basic(v)}>
     <i style={{backgroundImage:background('activity-cards/'+cards[v][1]+'.webp')}}/>{cards[v][0]}
     {g&&<em>+{g.min-g.now}~{g.max-g.now}</em>}</button>;
   })}{extras.map(j=>{
    const image=picture(j);
    return <button key={keyOf(j)} aria-pressed={keyOf(j)===selected} onClick={()=>extra(j)}>
     <i style={{backgroundImage:background(image)}}/>{scheduleName(j)}
     <em>{j.card?'오늘 제안 · ':''}{taskMinutes(j)}분</em></button>;
   })}</div>
   {custom&&!custom.card&&arity===2&&<div class="ac-row"><b>함께할 멤버</b>{s.members.filter(x=>x.id!==who).map(x=><button aria-pressed={x.id===other?.id} onClick={()=>setPartner(x.id)}>{x.name}</button>)}</div>}
   {cat===1&&!extras.some(x=>x.task==='field_shoot')&&<small>단체 촬영은 촬영 제안이 들어온 날에 열려요.</small>}
   <div class="ac-row"><small role="status">{result.error||(gain?taskMinutes(training(who,choice,watch))+'분 · 체력 −'+gain.lowEnergy+'~'+gain.highEnergy:custom?describe(s,custom):action)}</small>
    <button class="ac-go" disabled={!!result.error} onClick={()=>multi||cell.job||result.cost?review(true):commit()}>{multi?result.edits.length+'칸 검토':choice==='clear'&&!selected?'배정 해제':action+(cell.job?' 변경':' 넣기')}　→</button></div>
  </div>
  <div class="ac-tools"><PlanTools s={s} w={w} put={put} locked={locked}/>{goalControl}
   {blocked&&<small>{blocked}</small>}<small>{cell.label}　{describe(s,cell.job)}</small>
  </div>
 </div>;
}
