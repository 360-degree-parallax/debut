import {useState} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import {R} from '../game';
import type {GameState} from '../core/model';
import {energyCost, type StudioState,type Job} from '../core/studio';
import {arrange,board,describe,type Choice} from '../core/week-ac';
import {bundle,jobName,dayJobs,type Half} from '../core/week-grid';
import {forecast} from '../core/week-forecast';
import {practiceRange,rankBand} from '../core/week-growth';
import {artOf} from './StudioWeek';
import {portraitUrl} from './Face';
import {taskMinutes} from '../core/tasks';
import {PlanTools} from './PlanTools';
import {money} from './num';
import './week-ac.css';

const cards={
 vocal:['보컬 연습','T01'],dance:['댄스 연습','T02'],rap:['랩 연습','T03'],
 watch:['연습 참관','M01'],report:['보고서 작성','M04'],clear:['배정 해제','M07'],
 group:['그룹 연습','T07'],rest:['함께 휴식','H04']
} as const;
const background=(path:string)=>'url("'+portraitUrl(path)+'")';
const training=(id:string,approach:string,watch:boolean)=>({task:'train_solo',approach,members:[id],watch});

export function WeekAC({s,w,put,report,edit,locked,goalControl,start,blocked}:{
 s:GameState;w:StudioState;put:(next:StudioState)=>void;report:()=>void;
 edit:(d:number,h:Half,i:number,j?:Job)=>void;locked:(d:number)=>boolean;
 goalControl?:ComponentChildren;start:()=>void;blocked:string;
}){
 const cells=board(s,w,R);
 const [who,focus]=useState(s.members[0]!.id);
 const [keys,choose]=useState<number[]>(()=>[(cells.find(c=>!c.fixed&&!c.job)??cells[s.day%7]!).key]);
 const [multi,toggle]=useState(false),[pair,link]=useState(false),[confirm,review]=useState(false);
 const [choice,pick]=useState<Choice>('vocal');
 const m=s.members.find(x=>x.id===who),manager=who==='manager';
 const cell=cells[keys.at(-1)??s.day%7]!;
 const name=m?.name??(manager?'매니저':'전체');
 const options:Choice[]=m?['vocal','dance','rap']:manager?['watch','report','clear']:['group','rest','clear'];
 const watch=pair||!!cell.job?.watch;
 const range=(v:Choice)=>m&&v!=='clear'?practiceRange(s,training(who,v,watch),who,R):undefined;
 const gain=range(choice),band=gain&&rankBand(gain.now,R);
 const result=arrange(s,w,R,keys,who,choice,pair);
 const cost=forecast(s,w,R).cost;
 const total=(state:StudioState)=>[0,1,2,3,4].slice(s.day%7).reduce((n,d)=>n+energyCost(s,dayJobs(state,d),R),0);
 function select(id:string){
  focus(id);pick(id==='all'?'group':id==='manager'?'watch':'vocal');link(false);
 }
 function tap(key:number){
  choose(!multi?[key]:keys.includes(key)?keys.filter(k=>k!==key):[...keys,key]);
 }
 function commit(){
  if(result.error)return;
  put(result.next);review(false);toggle(false);choose([cell.key]);link(false);
 }
 function label(j:Job){
  const list=bundle(j);
  if(manager)return j.watch?'연습 참관':list.some(x=>x.task==='co_report')?'보고서 작성':j.card?jobName(j):'자동 업무';
  const personal=list.find(x=>x.members.includes(who));
  return personal?jobName(personal):m&&['train_solo','co_report'].includes(j.task)?'자율 활동':jobName(j)+(list.length>1?' 외 '+(list.length-1):'');
 }
 const roster=[['all','전체'],...s.members.map(x=>[x.id,x.name]),['manager','매니저']] as [string,string][];
 if(confirm)return <div class="wg wac ac-check">
   <strong>편성 변경　{result.edits.length}칸</strong>
   {result.edits.map(t=><div>{t}</div>)}{result.skipped.map(t=><small>제외　{t}</small>)}
   <b>남은 일정 기력 {total(w)} → {total(result.next)}　·　지출 {money(cost)} → {money(forecast(s,result.next,R).cost)}</b>
   <b>{result.error||result.cost}</b>
   <div class="ac-row"><button onClick={()=>review(false)}>취소</button><button class="ac-go" disabled={!!result.error} onClick={commit}>변경 적용</button></div>
 </div>;
 return <div class="wg wac">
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
   {m&&choice!=='clear'?<button class="ac-link" aria-pressed={watch} onClick={()=>{
      if(cell.job?.watch){select('manager');pick('clear')}else link(!pair);
    }}>매니저 · 연습 참관　{watch?'●':'○'}<small>성장 +{R.weekPlan.watchPoints} · 기력 −{R.weekPlan.watchEnergy}{cell.job?.watch?'　해제하기':''}</small></button>:
    <small>{manager?'참관은 같은 시간의 개인 연습에 적용돼요.':'단체 일정은 같은 칸의 개인 배정을 교체해요.'}</small>}
   <div class="ac-row"><button onClick={report}>예상 성적표　›</button><button class="st-go" disabled={!!blocked||locked(s.day%7)} onClick={start}>오늘 일정 시작</button></div>
  </div>
  <div class="ac-right">
   <div class="ac-row"><b>{w.week+1}주차 · {money(cost)} 예정</b><button aria-pressed={multi} onClick={()=>{toggle(!multi);choose([cell.key])}}>여러 칸</button>
    <button onClick={()=>{toggle(true);choose(cells.filter(c=>!c.fixed&&!c.job).map(c=>c.key))}}>빈칸 선택</button></div>
   <div class="ac-grid"><div class="ac-times"><span/><b>오전</b><b>오후</b></div>
    {[...'월화수목금'].map((n,i)=><div class="wg-row" data-day={i}>
     <b class={cell.day===i?'current':''}>{n}</b>
     {cells.filter(c=>c.day===i).map(c=>{
     const assigned=c.job&&bundle(c.job).find(x=>x.members.includes(who));
     const art=artOf(assigned??c.job)??(c.job?'activity-cards/'+(c.job.task==='practice_group'?'T07':c.job.task==='rest_dorm'?'H04':'M04')+'.webp':null);
     return <button key={c.key} data-day={c.day} data-half={c.half} aria-label={c.label+' '+describe(s,c.job)} aria-pressed={keys.includes(c.key)}
      disabled={multi&&c.fixed} class={c.job?'booked':''}
      style={art?{backgroundImage:'linear-gradient(#210f3855,#210f38da),'+background(art)}:{}}
      onClick={()=>tap(c.key)}>{c.fixed?<small>{c.past?'완료':'고정'}</small>:null}<strong>{c.job?label(c.job):c.fixed?'예약':'+ 배정'}</strong></button>;
    })}</div>)}</div>
   <div class="ac-row"><b>{m?'개인 연습':manager?'매니저 업무':'단체 일정'}　<small>1회 예상</small></b>
    {m&&<button aria-pressed={choice==='clear'} onClick={()=>{pick('clear');link(false)}}>배정 해제</button>}
    <button disabled={cell.past||locked(cell.day)||!!w.pinned?.includes(cell.day+'-'+cell.half)} onClick={()=>edit(cell.day,cell.half,cell.index,cell.job)}>상세 편성 ›</button></div>
   <div class="ac-deck">{options.map(v=>{
    const g=range(v);
    return <button aria-pressed={choice===v} onClick={()=>pick(v)}>
     <i style={{backgroundImage:background('activity-cards/'+cards[v][1]+'.webp')}}/>{cards[v][0]}
     {g&&<em>+{g.min-g.now}~{g.max-g.now}</em>}</button>;
   })}</div>
   <div class="ac-row"><small role="status">{result.error||(gain?taskMinutes(training(who,choice,watch))+'분 · 체력 −'+gain.lowEnergy+'~'+gain.highEnergy:cards[choice][0])}</small>
    <button class="ac-go" disabled={!!result.error} onClick={()=>multi||cell.job||result.cost?review(true):commit()}>{multi?result.edits.length+'칸 검토':cards[choice][0]+(cell.job?' 변경':' 넣기')}　→</button></div>
  </div>
  <div class="ac-tools"><PlanTools s={s} w={w} put={put} locked={locked}/>{goalControl}
   {blocked&&<small>{blocked}</small>}<small>{cell.label}　{describe(s,cell.job)}</small>
  </div>
 </div>;
}
