import {Button,CheckRow,IconButton,Sheet} from './kit';
import {josa} from '../text/josa';
import {useRef,useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {draft} from '../core/studio';
import {preflight} from '../core/preflight';
import {jobName} from '../core/week-grid';
import {durationText} from '../core/offer-card';
import {FaceCrop} from './DayParts';
import {R} from '../game';
import {forecast} from '../core/week-forecast';
import './forecast.css';
import {money} from './num';
import {lazyComp} from './lazy';
const MemberPage=lazyComp(()=>import('./Notebook').then(m=>m.MemberPage),1);

const key='debut-preflight-normal';
export function skipNormal(){
  try{return localStorage.getItem(key)==='yes'}catch{return false}
}
const time=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
export function Preflight({s,close,start,edit}:{s:GameState;close:()=>void;start:(key:string)=>void;edit:(target:number|{index:number;day:number})=>void}){
  const drag=useRef(0);
  const [member,show]=useState('');
  const [skip,setSkip]=useState(skipNormal);
  const plan=preflight(s,draft(s,R),R);
  const week=s.day>=7&&s.day%7<5?forecast(s,draft(s,R),R):null;
  const blocked=plan.state==='blocked',normal=plan.state==='normal'&&!week?.warnings.length;
  const pm=s.day===1&&s.firstWeek08?.day2==='plan';
  const base=pm?R.dayStartMinute:s.minute;
  const end=(plan.rows.at(-1)?.end??0)-(s.minute-base);
  const name=(id:string)=>s.members.find(m=>m.id===id)?.name??'';
  const short=(id:string)=>name(id).length===3?name(id).slice(1):name(id);
  const half=plan.edit?.half==='pm'?'오후':'오전';
  const goBack=()=>member?show(''):close();
  return <Sheet class="pf42" label="오늘의 일정" onDismiss={goBack}>
    <div class="pf-grip" onPointerDown={e=>{drag.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{if(e.clientY-drag.current>58)goBack()}}/>
    <header><b>DAY {String(s.day+1).padStart(2,'0')}</b><IconButton variant="inherit" label="닫기" onClick={goBack}>×</IconButton></header>
    {member?<div class="nb pf-inner"><MemberPage s={s} id={member} run={()=>{}} ro back={()=>show('')}/></div>:<>
      <h2>오늘의 일정 <small>{plan.rows.length}건</small></h2>
      <p>{time(s.minute)} 시작　·　{time(s.minute+end)} 종료 예정　·　총 {durationText(end)}</p>
      <div class="pf-inner">
        {week&&<section class="ux-forecast">
          <strong>이번 주 남은 편성</strong>
          <p>{week.objective}</p>
          <dl><dt>예정 지출</dt><dd>{week.cost.toLocaleString('ko-KR')}원</dd>
          <dt>지출 후 잔고</dt><dd>{week.balance.toLocaleString('ko-KR')}원</dd></dl>
          <small>등록한 평일 업무 기준 · 변동 수입 제외</small>
          {week.warnings.map(a=><button onClick={()=>edit(a)}>{a.text}　›</button>)}
        </section>}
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
        {normal&&<CheckRow checked={skip} onChange={setSkip}>다음부터 주의할 일이 없으면 바로 시작</CheckRow>}
      </div>
      <footer><Button variant="inherit" onClick={()=>blocked?close():edit(0)}>{blocked?'닫기':'일정 수정'}</Button>
        <Button variant="inherit" class="pf-start" onClick={()=>{
          if(blocked){edit(plan.edit?.index??0);return}
          if(normal)try{localStorage.setItem(key,skip?'yes':'no')}catch{}
          start(plan.key)
        }}>{blocked?half+' 일정 수정하기':pm?'오후 일정 시작':s.day===1&&s.firstWeek08?.edition==='B'&&plan.rows[0]?.job.task==='train_team4'?'오전 연습 시작':'오늘 일정 시작'}　›</Button></footer>
    </>}
  </Sheet>
}
