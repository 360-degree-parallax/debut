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

export function SoloPractice({s,j,choose,day,half,board}:{
 s:GameState;j:Job;choose:(j:Job)=>void;day:number;half:Half;board:(string|null)[][];
}){
 const m=s.members.find(x=>x.id===j.members[0])!;
 const def=taskDef(j.task)!;
 const result=practiceRange(s,j,m.id,R);
 const bust='roster/pixel/member-bust/'+m.id+'/'+(m.id==='T20'?'grin':'smile')+'.webp';
 const rank=result&&rankBand(result.now,R);
 const width=rank?Math.max(1,rank.end-rank.start):1;
 return <div class="grow-focus">
  <div class="grow-stage" style={{backgroundImage:'linear-gradient(90deg,#15141a 0%,#15141aaa 42%,transparent 85%),url('+portraitUrl('studio/day.webp')+')'}}>
   {hasArt(bust)&&<img src={portraitUrl(bust)} alt=""/>}
   <b>{days[day]}요일 {half==='am'?'오전':'오후'}　/　개인 연습</b>
   <div><strong>{m.name}</strong>　체력 {Math.floor(m.state.stamina)}</div>
   <div class="grow-people">{s.members.map(p=><button key={p.id} aria-label={p.name} aria-pressed={p.id===m.id}
    onClick={()=>choose({...j,members:[p.id]})}><FaceCrop id={p.id} round size={33}/></button>)}</div>
  </div>
  {result&&rank?<section class="grow-meter" aria-live="polite">
   <div><b>{SKILL_LABEL[result.axis]} 등급</b><em>{!rank.next?'최고 등급':result.max>=rank.end?rank.next+' 진입 가능':rank.next+'까지 '+(rank.end-result.now)+'점'}</em></div>
   <strong><i>{rank.grade}</i> {result.now} → <b>{span(result.min,result.max)}</b></strong>
   <div class="grow-bar"><i style={{width:(result.now-rank.start)/width*90+'%'}}/><b style={{width:Math.min(10+(rank.end-result.now)/width*90,(result.max-result.now)/width*90)+'%'}}/><u/></div>
   <div><small>1회 예상</small><em>{rank.next?rank.next+' 기준 '+rank.end:'SSS'}</em></div>
  </section>:<section class="grow-meter"><b>약점 보완</b><p>연습 후 성장한 능력치를 확인할 수 있어요.</p></section>}
  <div class="grow-board" aria-label="이번 주 편성"><div><b/><span>오전</span><span>오후</span></div>{days.map((name,d)=>
   <div key={name}><b>{name}</b>{(['am','pm'] as const).map((h,i)=><span class={d===day&&h===half?'chosen':''}>{d===day&&h===half?'선택':board[d]?.[i]?.slice(0,5)||'–'}</span>)}</div>)}</div>
  <div class="wg-cards grow-deck">{def.approaches.map(a=>{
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
 const f=final?null:forecast(s,w,R);
 return <section class="grow-sheet" aria-label={final?'주간 성적표':'금요일 예상 성적표'}>
  <h2>{final?'주간 성적표':'금요일 예상 성적표'}</h2>
  {f&&<><div class="grow-budget"><b>{f.objective}</b><span>예정 지출 {f.cost.toLocaleString('ko-KR')}원</span></div>
   {f.warnings.map(v=><p>{v.text}</p>)}
   <small>현재 상태로 각 연습을 한 번씩 계산한 합계예요. 단체 루틴과 보컬·댄스·랩 지정 연습만 반영해요. 반복 훈련과 사건에 따라 달라져요.</small></>}
  <div class="grow-overview"><b>멤버별 {final?'성장':'예상 성장'} 합계</b>
   {rows.map(row=>{
    const low=row.estimated.reduce((n,v)=>n+(final?v.now-(v.start??v.now):v.min-v.now),0);
    const high=row.estimated.reduce((n,v)=>n+(final?v.now-(v.start??v.now):v.max-v.now),0);
    const peak=Math.max(1,...rows.map(r=>r.estimated.reduce((n,v)=>n+(final?v.now-(v.start??v.now):v.max-v.now),0)));
    return <div key={row.id}><span>{row.name}</span><div class="grow-bar"><b style={{width:Math.max(0,low)/peak*100+'%'}}/><em style={{width:(high-low)/peak*100+'%'}}/></div>
      <strong>{final&&row.estimated.some(v=>v.start===null)?'기록 없음':(low>0?'+':'')+span(low,high)}</strong></div>;
   })}
  </div>
  {rows.map(row=><article key={row.id}>
   <div class="grow-name"><FaceCrop id={row.id} size={36} round/><b>{row.name}</b><span>완료 {row.done}건{!final&&' · 예상 반영 '+row.slots.length+'건'}</span></div>
   <div class="grow-key">{final?'주초 → 최종':'주초 → 현재 → 예상'}　·　{final?'실제 변화':'남은 성장'}</div>
   {row.estimated.map(v=>{
    const grade=rankBand(v.now,R),after=rankBand(v.max,R);
    return <div class="grow-line" key={v.axis}>
     <div><b>{SKILL_LABEL[v.axis]}　{grade.grade}</b>
      <span>{v.start??'—'} → {v.now}{!final&&' → '+span(v.min,v.max)}</span>
      <strong>{final?v.start==null?'—':signed(v.now-v.start):'+'+span(v.min-v.now,v.max-v.now)}</strong></div>
     <div class="grow-bar"><i style={{width:Math.min(v.start??v.now,v.now)/10+'%'}}/><b style={{width:Math.max(0,v.now-(v.start??v.now))/10+'%'}}/><em style={{width:(v.max-v.now)/10+'%'}}/>
      {grade.next&&<u style={{left:grade.end/10+'%'}}/>}</div>
     <small>{v.start!=null?'누적 '+signed(v.now-v.start)+'점　':''}{after.grade!==grade.grade?after.grade+' 진입 가능':grade.next?grade.next+'까지 '+(grade.end-v.now)+'점':'최고 등급'}</small>
    </div>;
   })}
  </article>)}
 </section>;
}
