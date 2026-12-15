import {useState} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import {R} from '../game';
import type {GameState} from '../core/model';
import {type Job,type StudioState} from '../core/studio';
import {growthReport,practiceRange,rankBand} from '../core/week-growth';
import {forecast} from '../core/week-forecast';
import {approachLock,approachOpen,taskDef,taskMinutes} from '../core/tasks';
import {SKILL_LABEL} from '../core/labels';
import {jobName,type Half} from '../core/week-grid';
import {artOf} from './StudioWeek';
import {portraitUrl} from './Face';
import {hasArt} from '../art';
import {FaceCrop} from './DayParts';

const span=(lo:number,hi:number)=>lo===hi?String(lo):lo+'~'+hi;
const signed=(n:number)=>n>0?'+'+n:String(n);
const days=[...'월화수목금'];

function MemberHero({s,id,tag,description,onChange}:{s:GameState;id:string;tag:string;description:string;onChange:(id:string)=>void}){
 const m=s.members.find(p=>p.id===id)!;
 const bust='roster/pixel/member-bust/'+id+'/'+(id==='T20'?'grin':'smile')+'.webp';
 return <div class="grow-stage" style={{backgroundImage:'linear-gradient(90deg,#15141a 0%,#15141aaa 42%,transparent 85%),url('+portraitUrl('studio/day.webp')+')'}}>
   {hasArt(bust)&&<img src={portraitUrl(bust)} alt=""/>}
   <b key={tag}>{tag}</b>
   <div><strong>{m.name}</strong>　{description}</div>
   <div class="grow-people wk-cast">{s.members.map(p=><button key={p.id} aria-label={p.name} aria-pressed={p.id===id}
    onClick={()=>onChange(p.id)}><FaceCrop id={p.id} round size={32}/><span>{p.name}</span><i aria-label={"체력 "+Math.floor(p.state.stamina)} style={{background:"linear-gradient(to right,#85ebc8 "+Math.floor(p.state.stamina)+"%,#554b58 0)"}}/></button>)}</div>
  </div>;
}

export function SoloPractice({s,j,choose,day,half,board,children,openAll,goalControl}:{
 goalControl?:ComponentChildren;
 s:GameState;j:Job;choose:(j:Job)=>void;day:number;half:Half;board?:(string|null)[][];children?:ComponentChildren;openAll?:()=>void;
}){
 const m=s.members.find(x=>x.id===j.members[0])!;
 const def=taskDef(j.task)!;
 const result=practiceRange(s,j,m.id,R);

 const rank=result&&rankBand(result.now,R);
 const width=rank?Math.max(1,rank.end-rank.start):1;
 return <div class="grow-focus">
  <MemberHero s={s} id={m.id} tag={days[day]+'요일 '+(half==='am'?'오전':'오후')+'　/　개인 연습'} description={'체력 '+Math.floor(m.state.stamina)} onChange={id=>choose({...j,members:[id]})}/>
  {result&&rank?<section class="grow-meter" aria-live="polite">
   <div><b>{SKILL_LABEL[result.axis]} 등급</b><em>{!rank.next?'최고 등급':result.max>=rank.end?rank.next+' 진입 가능':rank.next+'까지 '+(rank.end-result.now)+'점'}</em></div>
   <strong>{openAll&&SKILL_LABEL[result.axis]+" "}<i>{rank.grade}</i> {result.now} → <b>{span(result.min,result.max)}</b></strong>
   <div class="grow-bar"><i style={{width:(result.now-rank.start)/width*90+'%'}}/><b style={{width:Math.min(10+(rank.end-result.now)/width*90,(result.max-result.now)/width*90)+'%'}}/><u/></div>
   <div><small>1회 예상</small><em>{rank.next?rank.next+' 기준 '+rank.end:'SSS'}</em></div>
  </section>:<section class="grow-meter"><b>약점 보완</b><p>연습 후 성장한 능력치를 확인할 수 있어요.</p></section>}
  {board&&<div class="grow-board" aria-label="이번 주 편성"><div><b/><span>오전</span><span>오후</span></div>{days.map((name,d)=>
   <div key={name}><b>{name}</b>{(['am','pm'] as const).map((h,i)=><span class={d===day&&h===half?'chosen':''}>{d===day&&h===half?'선택':board[d]?.[i]?.slice(0,5)||'–'}</span>)}</div>)}</div>}
  {children}
  {openAll&&<div class="quick-label"><b>개인 연습　<small>1회 예상</small></b>{goalControl}<button onClick={openAll}>전체 분류　⌄</button></div>}
  <div class="wg-cards grow-deck">{def.approaches.filter(a=>!openAll||a.id!=='weak').map(a=>{
    const option={...j,approach:a.id},open=approachOpen(s,a,R),r=open&&practiceRange(s,option,m.id,R);
    const src=artOf(option)??'studio/day.webp';
    return <button key={a.id} disabled={!open} aria-pressed={j.approach===a.id} onClick={()=>choose(option)}>
     {src&&<img alt="" src={portraitUrl(src,.33)}/>}<b>{jobName(option)}</b>
     <strong>{!open?approachLock(s,a,R):r?'+'+span(r.min-r.now,r.max-r.now):'실력 ↑'}</strong>
    </button>;
  })}</div>
  <div class="grow-cost"><span>{taskMinutes(j)}분</span>{result&&<span>체력 {span(result.lowEnergy,result.highEnergy)} 소모</span>}<span>매니저 기력 −{def.energy}</span></div>
 </div>;
}

export function GrowthSheet({s,w,final=false}:{s:GameState;w:StudioState;final?:boolean}){
 const rows=growthReport(s,w,R,final);
 const [choice,pick]=useState('');
 const totals=rows.map(row=>{
  const sum=(key:'min'|'max'|'now')=>row.estimated.reduce((t,v)=>t+v[key]-(v.start??v.now),0);
  const known=row.estimated.every(v=>v.start!=null);
  const expected=final?w.expectedGrowth?.[row.id]:known?{low:sum('min'),high:sum('max')}:undefined;
  const gain=known?sum('now'):null;
  return {...row,expected,gain,value:final?gain??0:expected?.high??0};
 });
 const best=[...totals].sort((a,b)=>b.value-a.value)[0];
 const member=totals.find(m=>m.id===choice)??best;
 if(!member)return null;
 const peak=Math.max(1,...totals.map(r=>r.value));
 const f=final?null:forecast(s,w,R);
 const range=member.expected,actual=member.gain;
 const delta=range&&actual!=null?actual>range.high?'예상 상한 +'+(actual-range.high):actual<range.low?'예상 하한 −'+(range.low-actual):'예상 범위 내':'예상 기록 없음';
 const up=member.estimated.filter(v=>v.start!=null&&rankBand(v.now,R).grade!==rankBand(v.start,R).grade&&v.now>v.start!)
   .sort((a,b)=>(b.now-b.start!)-(a.now-a.start!))[0];
 const promoted=up&&final;
 const tag=promoted?SKILL_LABEL[up.axis]+'　'+rankBand(up.start!,R).grade+' → '+rankBand(up.now,R).grade+'　등급 상승':final?'금요일 · 주간 성장':'금요일 예상 · '+(w.week+1)+'주차';
 return <section class="grow-sheet" aria-label={final?'주간 성적표':'금요일 예상 성적표'}>
  {final&&<b>주간 성적표 · {w.week+1}주차</b>}
  <MemberHero s={s} id={member.id} tag={tag} description={final?actual==null?'비교 기록 없음':'합계 '+signed(actual)+'점':range?'합계 +'+span(range.low,range.high):'주초 기록 없음'} onChange={pick}/>
  {f&&<><div class="grow-budget"><b>{f.objective}</b><span>예정 지출 {f.cost.toLocaleString('ko-KR')}원</span></div>
   {f.warnings.map(v=><p>{v.text}</p>)}</>}
  <div class="team-scores">
   <div><span>멤버</span><span>3종 성장 합계</span><span>예상</span><span>{final?'실제':'반영'}</span></div>
   {totals.map(r=><button key={r.id} aria-pressed={member.id===r.id} onClick={()=>pick(r.id)}>
    <b>{r.name}</b><span class="grow-bar">
     <i style={{width:Math.max(0,final?r.value:r.expected?.low??0)/peak*100+'%'}}/>
     {!final&&r.expected&&<em style={{width:(r.expected.high-r.expected.low)/peak*100+'%'}}/>}
    </span><span>{r.expected?span(r.expected.low,r.expected.high):'—'}</span>
    <strong>{final?r.gain==null?'—':signed(r.gain):r.slots.length+'건'}</strong>
   </button>)}
  </div>
  <div class="grow-name"><b>{member.name} 상세</b><span>{final?delta+' · 참여 '+member.done+'건':'주초 → 금요일 예상'}</span></div>
  <article key={member.id} aria-live="polite">{member.estimated.map(v=>{
   const from=v.start??v.now,to=final?v.now:v.max;
   const grade=rankBand(final?v.now:from,R),original=rankBand(from,R);
   return <div class="grow-line" key={v.axis}>
    <div><b>{SKILL_LABEL[v.axis]}　{original.grade}{final&&original.grade!==grade.grade&&' → '+grade.grade}</b>
     <span>{v.start??'—'} → {final?v.now:span(v.min,v.max)}</span>
     <strong>{v.start==null?'—':final?signed(v.now-from):'+'+span(v.min-from,v.max-from)}</strong></div>
    <div class="grow-bar"><i style={{width:Math.min(from,to)/10+'%'}}/><b style={{width:Math.max(0,(final?to:v.min)-from)/10+'%'}}/>
     {!final&&<em style={{width:(v.max-v.min)/10+'%'}}/>}
     {grade.next&&<u style={{left:grade.end/10+'%'}}/>}</div>
    <small>{!grade.next?'최고 등급':to>=grade.end?grade.next+' 진입 가능':grade.next+'까지 '+(grade.end-(final?v.now:from))+'점'}</small>
   </div>;
  })}</article>
  <small>{final?'보컬 · 댄스 · 랩 변화량 합계. 예상은 확정 또는 첫 실행 기준이에요.':'현재 상태로 남은 그룹 루틴과 보컬·댄스·랩 연습을 합산해요. 반복과 사건에 따라 결과가 달라져요.'}</small>
 </section>;
}
