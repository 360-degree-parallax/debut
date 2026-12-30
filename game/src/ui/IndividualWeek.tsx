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
  const [error,warn]=useState('');
  const cell=cells[key]!,job=cell.job,locked=cell.fixed||!!job?.card||!!job?.ending;
  const plan=edits[key]??job?.individual??{members:{}};
  const change=(p:FreePlan)=>{set({...edits,[key]:p});warn('')};
  const predicted=freeChoices(s,plan,w.week*7+cell.day);
  const kept=job&&!job.individual&&!edits[key];
  const save=()=>{
    const result=individualWeek(s,w,RULES,edits);
    if(result.error)return warn(result.error);
    if(result.next!==w)put(result.next);
    close();
  };
  return <dialog class="ind-week" ref={ref} onClose={close} aria-label="개별 편성">
    <header><strong>개별 편성</strong><span>평일 · 오전 / 오후</span><button onClick={close}>취소</button></header>
    <main>
      <nav>{cells.map(x=>{
        const p=edits[x.key]??x.job?.individual;
        const fixed=x.fixed||!!x.job?.card||!!x.job?.ending;
        const auto=p&&!p.meeting&&!p.manager&&!Object.keys(p.members).length;
        return <button key={x.key} aria-pressed={x.key===key} onClick={()=>{select(x.key);warn('')}}>
          {x.label}<small>{fixed?'고정':p?auto?'자율':'개별':x.job?scheduleName(x.job):'빈칸'}</small></button>
      })}</nav>
      <section>
        <h3>{cell.label} {kept&&scheduleName(job!)}</h3>
        {locked?<p>지난 시간이나 고정된 일정은 유지돼요.</p>:kept?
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
      </section>
    </main>
    <footer><span role="status">{error||'빈칸은 자율로 채워요. 예상 행동은 실행 시점의 상태와 사건에 따라 달라져요.'}</span><button onClick={save}>주간표에 적용</button></footer>
  </dialog>;
}
