import { useEffect, useRef, useState } from 'preact/hooks';
import { RULES as R } from '../core/config';
import type { GameState } from '../core/model';
import { taskFamiliarity } from '../core/raising';
import { draft, elapsed, energyCost, issue, jobCost, participants, type StudioState } from '../core/studio';
import { taskDef, taskMinutes } from '../core/tasks';
import { Face } from './WorkSummary';
import './shift.css';

export const time = (n:number) => [Math.floor(n/60), n%60].map(v=>String(v).padStart(2,'0')).join(':');
const pref = 'debut-skip-clear-shift';
export function previewShift(s:GameState, w:StudioState) {
  let at=s.minute;
  const rows=w.jobs.map(j=>{
    const start=at;
    at+=taskMinutes(j);
    const people=participants(s,j).flatMap(id=>s.members.filter(m=>m.id===id));
    return {start,end:at,people,title:taskDef(j.task)?.name??'일정 확인',j};
  });
  const energy=energyCost(s,w.jobs,R);
  const cost=w.jobs.reduce((sum,j)=>sum+jobCost(s,j,R),0);
  const reason=issue(s,w,R);
  const leave=w.jobs.filter(j=>j.task==='care_leave').flatMap(j=>j.members);
  const conflict=rows.findIndex(r=>r.j.task!=='care_leave'&&r.people.some(m=>leave.includes(m.id)));
  const away=rows[conflict]?.people.find(m=>leave.includes(m.id));
  const low=s.members.filter(m=>m.state.stamina<=R.studio.lowStamina && rows.some(r=>r.people.includes(m)&&!r.j.task.startsWith('rest')&&r.j.task!=='care_leave'));
  const repeat=w.jobs.some(j=>(taskFamiliarity(s,j.task,j.members,R,j.approach)?.mult??1)<1);
  const tired=energy>s.manager.energy;
  const normal=!reason&&!low.length&&!repeat&&!tired;
  const stamp=JSON.stringify([s.day,s.minute,w.jobs,reason,low.map(m=>m.id),repeat,s.manager.energy,energy,cost,at]);
  return {rows,energy,cost,reason,conflict,away,low,repeat,tired,normal,stamp,at};
}
export function usePreflight(s:GameState,w:StudioState,start:()=>void,edit:(i:number)=>void,member:(id:string)=>void) {
  const [stamp,setStamp]=useState('');
  const [skip,setSkip]=useState(false);
  const [changed,setChanged]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const y=useRef(0);
  const close=()=>{setStamp('');setChanged(false);};
  const v=previewShift(s,w);
  const open=()=>{
    let fast=false;
    try { fast=localStorage.getItem(pref)==='yes'; } catch {}
    if(fast&&v.normal&&s.day>0){start();return;}
    setSkip(fast);setStamp(v.stamp);
  };
  useEffect(()=>{
    if(!stamp)return;
    const el=dialog.current!;
    el.showModal();
    const resume=()=>{if(el.isConnected&&!el.open)el.showModal();};
    window.addEventListener('debut:home',resume);
    return ()=>{window.removeEventListener('debut:home',resume);el.close();};
  },[!!stamp]);
  const change=(i:number)=>{close();edit(i);};
  const accept=()=>{
    if(s.phase!=='queue'&&s.phase!=='morning')return;
    const now=previewShift(s,draft(s,R));
    if(now.stamp!==stamp){setChanged(true);setStamp(now.stamp);return;}
    if(now.reason)return;
    if(now.normal)try{localStorage.setItem(pref,skip?'yes':'no');}catch{}
    close();start();
  };
  const i=Math.max(0,v.conflict);
  const nick=(name:string)=>name.length===3?name.slice(1):name;
  return {open, sheet:stamp&&<dialog ref={dialog} class="shift-sheet" aria-label="오늘의 일정" onCancel={close}
    onClick={e=>{if(e.target===dialog.current)close();}}>
    <div class="shift-body">
      <div class="shift-heading" onTouchStart={e=>y.current=e.touches[0]!.clientY}
        onTouchEnd={e=>{if(e.changedTouches[0]!.clientY-y.current>68)close();}}>
        <button aria-label="닫기" onClick={close}>×</button>
        <b>DAY {String(s.day+1).padStart(2,'0')}</b>
        <h2>오늘의 일정 <small>{v.rows.length}건</small></h2>
        <small>{time(s.minute)} 시작　|　{time(v.at)} 종료 예정　|　총 {elapsed(w.jobs)/60%1===0?elapsed(w.jobs)/60+'시간':elapsed(w.jobs)+'분'}</small>
      </div>
      <div class="shift-scroll">
        {v.rows.map((r,n)=><button key={n} class="shift-job" onClick={()=>change(n)}>
          <span>{time(r.start)}<small>{time(r.end)}</small></span>
          <span><strong>{r.title}</strong><span class="shift-faces">{r.people.map(m=><span key={m.id} class={v.low.includes(m)||m===v.away?'caution':''}><Face id={m.id}/>{r.people.length<=2&&m.name}</span>)}{!r.people.length&&'매니저'}</span></span>›
        </button>)}
        <div class="shift-sum"><span><small>매니저 기력</small>{Math.round(s.manager.energy)} → {Math.max(0,Math.round(s.manager.energy-v.energy))}</span>
          <span><small>예상 지출</small>{v.cost.toLocaleString('ko-KR')}원</span></div>
        {changed&&<p role="alert">일정이 바뀌었어요. 다시 확인해 주세요.</p>}
        {v.reason?<p role="alert">{v.away?nick(v.away.name)+'은 오늘 휴가예요. '+v.rows[i]?.title+' 참여자를 바꿔 주세요.':v.reason}</p>:
          v.low.map(m=><button key={m.id} class="shift-warn" onClick={()=>{dialog.current?.close();member(m.id);}}><Face id={m.id}/>{nick(m.name)}의 체력이 낮아요　›</button>)}
        {v.tired&&<p>기력이 부족해요. 뒤에 잡은 일은 힘에 부칠 수 있어요.</p>}
        {v.repeat&&<p>같은 연습이 이어져서 평소보다 덜 늘어요.</p>}
        {v.normal&&<label><input type="checkbox" checked={skip} onChange={e=>setSkip(e.currentTarget.checked)}/> 다음부터 주의할 일이 없으면 바로 시작</label>}
      </div>
      <div class="shift-actions"><button onClick={()=>v.reason?close():change(0)}>{v.reason?'닫기':'일정 수정'}</button>
        <button onClick={()=>v.reason?change(i):accept()}>{v.reason?(v.conflict<0?'':v.rows[i]!.start>=720?'오후 ':'오전 ')+'일정 수정하기':'오늘 일정 시작'}　›</button></div>
    </div>
  </dialog>};
}
