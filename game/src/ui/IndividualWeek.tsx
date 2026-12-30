import {additions,allowed,schedule} from '../core/schedule';
import {taskDef,approachOpen} from '../core/tasks';
import {personalDay} from '../core/week-plan';
import {scheduleOptions} from '../core/week-ac';
import type {Job} from '../core/studio';
import {useState,useRef,useEffect} from 'preact/hooks';
import type {GameState} from '../core/model';
import type {StudioState} from '../core/studio';
import {RULES} from '../core/config';
import {board,scheduleName} from '../core/week-ac';
import {actions,studies,freeChoices,type FreePlan} from '../core/free-time';
import {individualWeek} from '../core/individual-week';
import './individual-week.css';

export function IndividualWeek({s,w,put,close}:{s:GameState;w:StudioState;put:(v:StudioState)=>void;close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal()},[]);
  const cells=board(s,w,RULES);
  const [key,select]=useState(()=>cells.find(x=>!x.fixed&&!x.job)?.key??cells.find(x=>!x.fixed)?.key??0);
  const [edits,set]=useState<Record<number,FreePlan>>({});
  const [weekend,book]=useState<Record<string,Job>>(w.weekendJobs??{});
  const [cards,choose]=useState<Record<number,Job>>({});
  const [error,warn]=useState('');
  const cell=cells[key]!,job=cell.job,locked=cell.fixed||!!job?.card||!!job?.ending;
  const plan=edits[key]??job?.individual??{members:{}};
  const change=(p:FreePlan)=>{set({...edits,[key]:p});warn('')};
  const predicted=freeChoices(s,plan,w.week*7+cell.day);
  const picked=cards[key],def=picked&&taskDef(picked.task);
  const options=[...scheduleOptions(s,cell.day,RULES),...additions.map((t):Job=>({task:t.id,approach:t.approaches[0]!.id,members:[]}))]
    .filter(j=>allowed(j.task,cell.half)&&schedule[j.task]&&!j.card);
  const pick=(j?:Job)=>{
    const next={...cards},plans={...edits};delete plans[key];delete next[key];
    if(j)next[key]=j;
    choose(next);set(plans);warn('');
  };
  const kept=!picked&&job&&!job.individual&&!edits[key];
  const save=()=>{
    const result=individualWeek(s,w,RULES,edits,cards);
    if(result.error)return warn(result.error);
    put({...result.next,weekendJobs:weekend});
    close();
  };
  return <dialog class="ind-week" ref={ref} onClose={close} aria-label="개별 편성">
    <header><strong>개별 편성</strong><span>평일 · 오전 / 오후 / 저녁</span><button onClick={close}>취소</button></header>
    <main>
      <nav>{cells.map(x=>{
        const p=edits[x.key]??x.job?.individual;
        const fixed=x.fixed||!!x.job?.card||!!x.job?.ending;
        const auto=p&&!p.meeting&&!p.manager&&!Object.keys(p.members).length;
        return <button key={x.key} aria-pressed={x.key===key} onClick={()=>{select(x.key);warn('')}}>
          {x.label}<small>{fixed?'고정':cards[x.key]?scheduleName(cards[x.key]!):p?auto?'자율':'개별':x.job?scheduleName(x.job):'빈칸'}</small></button>
      })}</nav>
      <section>
        <h3>{cell.label} {kept&&scheduleName(job!)}</h3>
        {!locked&&<>
          <select aria-label="시간대별 카드" style={{maxWidth:'100%'}} value={picked?picked.task+'/'+(options.find(j=>j.task===picked.task&&j.approach===picked.approach)??options.find(j=>j.task===picked.task))?.approach:''} onChange={e=>{
            const j=options.find(j=>j.task+'/'+j.approach===e.currentTarget.value);
            pick(j&&{...j,members:j.members.length?j.members:s.members.slice(0,taskDef(j.task)!.arity).map(m=>m.id)});
          }}>
            <option value="">기존 일정 · 자율 편성</option>
            {options.map(j=><option value={j.task+'/'+j.approach}>{schedule[j.task]?.best===String(Math.floor(key/5)+1)?'★ ':''}{scheduleName(j)}{taskDef(j.task)?.approaches.length===1?'':' · '+taskDef(j.task)?.approaches.find(a=>a.id===j.approach)?.label}</option>)}
          </select>
          {picked&&def&&<>
            <p>{schedule[picked.task]?.hint}</p>
            {def.approaches.length>1&&<select aria-label="진행 방식" value={picked.approach} onChange={e=>pick({...picked,approach:e.currentTarget.value})}>{def.approaches.map(a=><option disabled={!approachOpen(s,a,RULES)} value={a.id}>{a.label}</option>)}</select>}
            {picked.members.map((mid,i)=><label>참여 {i+1}<select value={mid} onChange={e=>pick({...picked,members:picked.members.map((id,k)=>k===i?e.currentTarget.value:id)})}>{s.members.map(m=><option value={m.id}>{m.name}</option>)}</select></label>)}
            <button onClick={()=>pick()}>카드 취소</button>
          </>}
        </>}
        {picked?null:locked?<p>지난 시간이나 고정된 일정은 유지돼요.</p>:kept?
          <button onClick={()=>change({members:{}})}>이 일정 대신 개별 편성</button>:
          <>
          <label>매니저<select aria-label="매니저 일정" value={plan.meeting?'meet:'+plan.meeting:plan.manager??''} onChange={e=>{
            const copy={members:{...plan.members}} as FreePlan;const v=e.currentTarget.value;
            if(v.startsWith('meet:')){
              copy.meeting=v.slice(5);
              delete copy.members[copy.meeting];
            }else if(v)copy.manager=v as keyof typeof studies;
            change(copy);
          }}><option value="">자율</option>{Object.entries(studies).map(([id,text])=><option key={id} value={id}>{text}</option>)}{s.members.map(m=><option key={m.id} value={'meet:'+m.id}>{m.name} 면담</option>)}</select>
          <small>{predicted.meet?predicted.meet.name+' 면담':studies[predicted.manager]}</small></label>
          {predicted.members.map(({m,action,why})=><label key={m.id}>{m.name}
            <select disabled={plan.meeting===m.id} aria-label={m.name+' 일정'} value={plan.members[m.id]??''} onChange={e=>{
              const members={...plan.members},v=e.currentTarget.value;
              if(v)members[m.id]=v as keyof typeof actions;else delete members[m.id];
              change({...plan,members});
            }}><option value="">자율</option>{Object.entries(actions).map(([id,text])=><option key={id} value={id}>{text}</option>)}</select>
            <small>{predicted.meet===m?'매니저와 면담':actions[action]+' · '+why}</small></label>)}
          <button onClick={()=>change({members:{}})}>전원 자율</button>
          </>}
        {edits[key]&&<button onClick={()=>{const v={...edits};delete v[key];set(v);warn('')}}>이 칸 되돌리기</button>}
        {w.week>0&&<details><summary>토·일 세 칸 예약</summary>
          <small>탐방은 오전을 사용해요. 기존 약속은 유지하고, 조건이 맞지 않는 예약은 건너뛰어요.</small>
          {[5,6].filter(d=>personalDay(s,w.week*7+d)).map(d=>(['am','pm','eve'] as const).map((h,i)=>{
            const k=d+'-'+h,j=weekend[k],fixed=w.personal?.[k];
            return <label key={k}>{d===5?'토':'일'} {['오전','오후','저녁'][i]}
              <select disabled={!!fixed} value={j?.task??''} onChange={e=>{
                const task=e.currentTarget.value,def=taskDef(task),next={...weekend};
                if(!def)delete next[k];else next[k]={task,approach:def.approaches[0]!.id,members:s.members.slice(0,def.arity).map(x=>x.id)};
                book(next)
              }}><option value="">{fixed??'자율'}</option>
                {additions.filter(t=>allowed(t.id,h)&&['slot_meal','slot_check','slot_hello','slot_walk','slot_film','slot_snack','slot_sleep','slot_demo','slot_letter','slot_talk','slot_live'].includes(t.id)).map(t=><option value={t.id}>{t.name}</option>)}
              </select>
              {!!j?.members.length&&<select aria-label="주말 참여 멤버" value={j.members[0]} onChange={e=>book({...weekend,[k]:{...j,members:[e.currentTarget.value]}})}>{s.members.map(m=><option value={m.id}>{m.name}</option>)}</select>}
            </label>
          }))}
        </details>}
      </section>
    </main>
    <footer><span role="status">{error||'빈칸은 자율로 채워요. 예상 행동은 실행 시점의 상태와 사건에 따라 달라져요.'}</span><button onClick={save}>주간표에 적용</button></footer>
  </dialog>;
}
