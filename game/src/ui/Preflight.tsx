import {josa} from '../text/josa';
import {useLayoutEffect,useRef,useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {draft} from '../core/studio';
import {preflight} from '../core/preflight';
import {jobName} from '../core/week-grid';
import {durationText} from '../core/offer-card';
import {FaceCrop} from './DayParts';
import {R} from '../game';
import {money} from './num';
import {lazyComp} from './lazy';
const MemberPage=lazyComp(()=>import('./Notebook').then(m=>m.MemberPage),1);

const key='debut-preflight-normal';
export function skipNormal(){
  try{return localStorage.getItem(key)==='yes'}catch{return false}
}
const time=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
export function Preflight({s,close,start,edit}:{s:GameState;close:()=>void;start:(key:string)=>void;edit:(index:number)=>void}){
  const dialog=useRef<HTMLDialogElement>(null),drag=useRef(0);
  const [member,show]=useState('');
  const [skip,setSkip]=useState(skipNormal);
  const plan=preflight(s,draft(s,R),R);
  const blocked=plan.state==='blocked',normal=plan.state==='normal';
  const pm=s.day===1&&s.firstWeek08?.day2==='plan';
  const base=pm?R.dayStartMinute:s.minute;
  const end=(plan.rows.at(-1)?.end??0)-(s.minute-base);
  const name=(id:string)=>s.members.find(m=>m.id===id)?.name??'';
  const short=(id:string)=>name(id).length===3?name(id).slice(1):name(id);
  const half=plan.edit?.half==='pm'?'오후':'오전';
  const goBack=()=>member?show(''):close();
  const back=useRef(goBack);
  back.current=goBack;
  useLayoutEffect(()=>{
    const el=dialog.current!;
    const focus=document.activeElement as HTMLElement|null;
    el.showModal();
    const token='preflight-'+Date.now();
    history.pushState({...history.state,preflight:token},'');
    const pop=()=>{if(el.open)back.current()};
    window.addEventListener('popstate',pop);
    return ()=>{
      window.removeEventListener('popstate',pop);
      if(history.state?.preflight===token)history.back();
      el.close();focus?.focus({preventScroll:true});
    };
  },[]);
  return <dialog class="pf42" ref={dialog} aria-label="오늘의 일정" onCancel={e=>{e.preventDefault();goBack()}}
    onClick={e=>{if(e.target===dialog.current&&e.clientY<e.currentTarget.getBoundingClientRect().top)goBack()}}>
    <div class="pf-grip" onPointerDown={e=>{drag.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{if(e.clientY-drag.current>58)goBack()}}/>
    <header><b>DAY {String(s.day+1).padStart(2,'0')}</b><button aria-label="닫기" onClick={goBack}>×</button></header>
    {member?<div class="nb pf-inner"><MemberPage s={s} id={member} run={()=>{}} ro back={()=>show('')}/></div>:<>
      <h2>오늘의 일정 <small>{plan.rows.length}건</small></h2>
      <p>{time(s.minute)} 시작　·　{time(s.minute+end)} 종료 예정　·　총 {durationText(end)}</p>
      <div class="pf-inner">
        {plan.rows.map(r=><button key={r.index} class="pf-job" onClick={()=>edit(r.index)}>
          <time>{time(base+r.start)}<small>{time(base+r.end)}</small></time>
          <span><strong>{jobName(r.job)}</strong><span class="pf-cast">
            {r.ids.map(id=><span class={id===plan.off?'off':plan.low.some(m=>m.id===id)?'low':''} key={id}><FaceCrop id={id} size={32} round/></span>)}
            {r.ids.length>2&&r.ids.length===s.members.length?'전원':r.ids.map(name).join(' · ')||'매니저'}
          </span></span>›</button>)}
        <div class="pf-totals"><div>매니저 기력<b>{Math.floor(s.manager.energy)} → {Math.max(0,Math.floor(s.manager.energy-plan.energy))}</b></div><div>예상 지출<b>{plan.cost?money(plan.cost):'0원'}</b></div></div>
        {blocked?<button class="pf-warn blocked" onClick={()=>edit(plan.edit?.index??0)}>
          {plan.off&&<FaceCrop id={plan.off} size={36} round/>}
          <span>{plan.off?short(plan.off)+josa(short(plan.off),'은/는')+' 오늘 휴가예요':plan.reason}<small>{plan.off?half+' 연습 멤버를 바꿔 주세요.':half+' 일정을 확인해 주세요.'}</small></span>›</button>:
        plan.low.map(m=><button key={m.id} class="pf-warn" onClick={()=>show(m.id)}><FaceCrop id={m.id} size={36} round/><span>{short(m.id)}의 체력이 낮아요<small>체력 {Math.round(s.members.find(x=>x.id===m.id)!.state.stamina)}　·　멤버 수첩</small></span>›</button>)}
        {!blocked&&plan.shortage&&<p>기력이 부족해요. 뒤에 잡은 일은 힘에 부칠 수 있어요.</p>}
        {!blocked&&plan.repeat&&<p>같은 연습이 이어져서 평소보다 덜 늘어요.</p>}
        {normal&&<label><input type="checkbox" checked={skip} onChange={e=>setSkip(e.currentTarget.checked)}/>다음부터 주의할 일이 없으면 바로 시작</label>}
      </div>
      <footer><button onClick={()=>blocked?close():edit(0)}>{blocked?'닫기':'일정 수정'}</button>
        <button class="pf-start" onClick={()=>{
          if(blocked){edit(plan.edit?.index??0);return}
          if(normal)try{localStorage.setItem(key,skip?'yes':'no')}catch{}
          start(plan.key)
        }}>{blocked?half+' 일정 수정하기':pm?'오후 일정 시작':s.day===1&&s.firstWeek08?.edition==='B'&&plan.rows[0]?.job.task==='train_team4'?'오전 연습 시작':'오늘 일정 시작'}　›</button></footer>
    </>}
  </dialog>
}
