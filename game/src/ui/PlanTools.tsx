import {useState} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import type {StudioState} from '../core/studio';
import {presets,propose,canCopy,type Preset} from '../core/plan-tools';
import {dayJobs,timetable,jobName} from '../core/week-grid';

export function PlanTools({s,w,put,locked}:{s:GameState;w:StudioState;put:(w:StudioState)=>void;locked:(d:number)=>boolean}){
 const [mode,set]=useState<Preset>();
 const preview=mode&&propose(s,w,R,mode,locked);
 return <details class="ux-plan" onToggle={e=>{if(!e.currentTarget.open)set(undefined)}}>
   <summary><b>주간표</b><span>복사　·　추천　·　고정　⌄</span></summary>
   <div>{presets.map(p=><button key={p} disabled={p===presets[0]&&!canCopy(w)} aria-pressed={p===mode} onClick={()=>set(p)}>{p}</button>)}</div>
   {!canCopy(w)&&<small>지난주에 복사할 수 있는 일반 일정이 없어요.</small>}
   <details><summary>추천으로 바꾸지 않을 일정　{w.pinned?.length??0}</summary>
   <div>{Array.from({length:5},(_,d)=>locked(d)?null:timetable(dayJobs(w,d),R).map(r=>{
     const key=d+'-'+r.half,pins=new Set(w.pinned),on=pins.has(key);
     return <button disabled={!!r.job.card||r.job.task==='care_leave'} aria-pressed={on} onClick={()=>{
       if(on)pins.delete(key);else pins.add(key);
       set(undefined);put({...w,pinned:[...pins]});
     }}>{'월화수목금'[d]} {r.half==='am'?'오전':'오후'} · {jobName(r.job)} {on?'고정됨':''}</button>;
   }))}</div></details>
   {preview&&<section aria-live="polite">
    <b>바뀔 일정 {preview.edits.length}칸</b>
    {preview.edits.map(x=><p>{x}</p>)}
    {preview.skipped.map(x=><small>{x}</small>)}
    <p>{preview.error||preview.price}</p>
    <div><button onClick={()=>set(undefined)}>취소</button><button disabled={!!preview.error||!preview.edits.length} onClick={()=>{put(preview.next);set(undefined)}}>주간표에 적용</button></div>
   </section>}
 </details>
}
