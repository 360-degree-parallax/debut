import {useState} from 'preact/hooks';
import {gradeLabel} from './practice-result';
import type {ComponentChildren} from 'preact';
import {R} from '../game';
import type {GameState} from '../core/model';
import {type Job,type StudioState} from '../core/studio';
import {growthReport,practiceGuide,practiceRange,rankBand} from '../core/week-growth';
import {Grade} from './pixel';
import {forecast} from '../core/week-forecast';
import {approachLock,approachOpen,taskDef} from '../core/tasks';
import {SKILL_LABEL} from '../core/labels';
import {jobName,type Half} from '../core/week-grid';
import {artOf} from './StudioWeek';
import {portraitUrl} from './Face';
import {FaceCrop} from './DayParts';
import { PRACTICE_BG } from './new-art';

const span=(lo:number,hi:number)=>lo===hi?String(lo):lo+'~'+hi;
const signed=(n:number)=>n>0?'+'+n:String(n);

// 개인 능력치 예측은 엔진의 실제 성장 범위와 등급 기준을 그대로 사용한다.
export function SoloPractice({s,j,choose,day,half,board,children,openAll,goalControl}:{
 goalControl?:ComponentChildren;
 s:GameState;j:Job;choose:(j:Job)=>void;day:number;half:Half;board?:(string|null)[][];children?:ComponentChildren;openAll?:()=>void;
}){
 const m=s.members.find(x=>x.id===j.members[0])!;
 const def=taskDef(j.task)!;
 const result=practiceRange(s,j,m.id,R);
 const rank=result&&rankBand(result.now,R);
 const width=rank?Math.max(1,rank.end-rank.start):1;
 return <div class="grow-focus compact-solo">
  {children}
  {openAll&&<div class="quick-label"><b>개인 연습</b>{goalControl}<button onClick={openAll}>전체 분류　⌄</button></div>}
  <div class="wg-cards grow-deck">{def.approaches.filter(a=>!openAll||a.id!=='weak').map(a=>{
    const option={...j,approach:a.id},open=approachOpen(s,a,R),r=open&&practiceRange(s,option,m.id,R);
    const src=artOf(option)??PRACTICE_BG;
    return <button class="wk-activity" key={a.id} disabled={!open} aria-pressed={j.approach===a.id} onClick={()=>choose(option)}>
     {src&&<img alt="" src={portraitUrl(src,.33)}/>}<b>{jobName(option)}</b>
     <strong>{!open?approachLock(s,a,R):r?'+'+span(r.min-r.now,r.max-r.now):'실력 ↑'}</strong>
    </button>;
  })}</div>
  {result&&rank?<section class="wk-forecast" aria-live="polite">
   <span>{m.name} · {SKILL_LABEL[result.axis]} <Grade g={gradeLabel(result.now)}/> {result.now} <strong>{span(result.min,result.max)}</strong></span>
   <div class="grow-bar" data-grade={rank.grade}><i style={{width:(result.now-rank.start)/width*100+'%'}}/><b style={{width:Math.min((rank.end-result.now)/width*100,(result.max-result.now)/width*100)+'%'}}/></div>
   <small>{!rank.next?'최고 등급':result.max>=rank.end?<><Grade g={rank.next}/> 진입 가능</>:<><Grade g={rank.next}/>까지 {rank.end-result.now}점</>}</small>
  </section>:<section class="wk-forecast"><span>약점 보완 · 연습 후 성장 확인</span></section>}
 </div>;
}

export function GrowthSheet({s,w,final=false}:{s:GameState;w:StudioState;final?:boolean}){
 const rows=growthReport(s,w,R,final);
 const [choice,pick]=useState('');
 const [compare,setCompare]=useState(false);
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
 const f=final?null:forecast(s,w,R);
 const range=member.expected,actual=member.gain;
 const delta=range&&actual!=null?actual>range.high?'예상 상한 +'+(actual-range.high):actual<range.low?'예상 하한 −'+(range.low-actual):'예상 범위 내':'예상 기록 없음';
 const up=member.estimated.filter(v=>v.start!=null&&rankBand(v.now,R).grade!==rankBand(v.start,R).grade&&v.now>v.start!)
   .sort((a,b)=>(b.now-b.start!)-(a.now-a.start!))[0];
 const promoted=up&&final;
 const tag=promoted?<>{SKILL_LABEL[up.axis]+'　'}<Grade g={rankBand(up.start!,R).grade}/> → <Grade g={rankBand(up.now,R).grade}/>　등급 상승</>:final?'금요일 · 주간 성장':'금요일 예상 · '+(w.week+1)+'주차';
 return <section class={'grow-sheet compact-growth'+(final?' growth-final':'')} aria-label={final?'주간 성적표':'금요일 예상 성적표'}>
  {final&&<b class="grow-final-title">주간 성적표 · {w.week+1}주차</b>}
  <div class="grow-summary-panel">
   <div class="grow-panel-label"><span>{compare?'강점 / 본업 보완':final?'실제 성장':'예상 성장'}</span>
    <button type="button" aria-pressed={compare} style={{color:'inherit',font:'inherit',textDecoration:'underline',padding:'3px'}} onClick={()=>setCompare(!compare)}>{compare?'성장 보기':'강점 비교'}</button>
   </div>
   <div class="team-scores">
    {compare?totals.map(r=>{
     const m=s.members.find(x=>x.id===r.id);
     if(!m)return null;
     const g=practiceGuide(m.skills,R);
     const top=g.strongest.length===1?SKILL_LABEL[g.strongest[0]!]:g.strongest.length+'종 동률';
     const low=g.focus.length?g.focus.map(k=>SKILL_LABEL[k]).join('·'):'균형';
     const desc=m.name+' · 강점 '+g.strongest.map(k=>SKILL_LABEL[k]).join('·')+' '+g.high+'점 / 본업 '+(g.focus.length?'보완 '+low+' '+g.low+'점':'균형');
     return <button type="button" key={r.id} title={desc} aria-label={desc} aria-pressed={member.id===r.id} onClick={()=>pick(r.id)} style={{display:'flex',justifyContent:'space-between',gap:3}}>
      <b>{r.name}</b><small>{top}</small><strong>{low}</strong>
     </button>;
    }):totals.map(r=><button key={r.id} aria-pressed={member.id===r.id} onClick={()=>pick(r.id)}>
     <FaceCrop id={r.id} round size={28}/><b>{r.name}</b><small>{final?'참여 '+r.done+'건':r.slots.length+'회 연습'}</small>
     {final&&<span>{r.expected?span(r.expected.low,r.expected.high):'—'}</span>}
     <strong>{final?r.gain==null?'—':signed(r.gain):r.expected?signed(r.expected.low)+'~'+r.expected.high:'—'}</strong>
    </button>)}
   </div>
  </div>
  <article key={member.id} class="grow-detail-panel" aria-live="polite">
   <div class="grow-detail-head"><FaceCrop id={member.id} round size={30}/><b>{member.name}</b>{promoted&&<small>{tag}</small>}<span>{final?'참여 '+member.done+'건':member.slots.length+'회 연습'}</span></div>
   {member.estimated.map(v=>{
    const from=v.start??v.now,to=final?v.now:v.max;
    const grade=rankBand(final?v.now:from,R),original=rankBand(from,R);
    return <div class="grow-line" key={v.axis}>
     <div><b>{SKILL_LABEL[v.axis]}　<Grade g={gradeLabel(from)}/>{final&&gradeLabel(from)!==gradeLabel(v.now)&&<> → <Grade g={gradeLabel(v.now)}/></>}</b>
      <span>{v.start??'—'} → <strong>{final?v.now:span(v.min,v.max)}</strong></span></div>
     <div class="grow-bar" data-grade={grade.grade}><i style={{width:Math.max(0,Math.min(100,Math.min(from,to)/100))+'%'}}/><b style={{width:Math.max(0,(final?to:v.min)-from)/100+'%'}}/>
      {!final&&<em style={{width:(v.max-v.min)/100+'%'}}/>}
      {grade.next&&<u style={{left:grade.end/100+'%'}}/>}</div>
     <small>{!grade.next?'최고 등급':to>=grade.end?<><Grade g={grade.next}/> 진입 가능</>:<><Grade g={grade.next}/>까지 {grade.end-(final?v.now:from)}점</>}{final&&v.start!=null?'　'+signed(v.now-from)+'점':''}</small>
    </div>;
   })}
   {final&&<small>{delta}</small>}
  </article>
  {f&&<div class="grow-budget"><b>{f.objective}</b><span>예정 지출 {f.cost.toLocaleString('ko-KR')}원</span>{!!f.warnings.length&&<details><summary>주의 {f.warnings.length}건</summary>{f.warnings.map(v=><p>{v.text}</p>)}</details>}</div>}
  {final&&<small class="grow-note">보컬 · 댄스 · 랩 변화량 합계. 예상은 확정 또는 첫 실행 기준이에요.</small>}
 </section>;
}
