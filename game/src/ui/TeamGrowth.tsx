import {useState} from 'preact/hooks';
import {growth,trainingChoices} from '../core/team-growth';
import {saveEdit} from '../core/week-plan';
import {SKILL_LABEL} from '../core/labels';
import type {GameState,SkillId} from '../core/model';
import {R} from '../game';
import {skillDetail} from './practice-result';
import {Grade} from './pixel';

export function TeamGrowth({s,k,run,id}:{s:GameState;k:SkillId;id:string;run:(f:(s:GameState)=>unknown)=>void}){
 const [editing,edit]=useState(false),[slot,select]=useState(''),[status,notify]=useState('');
 const member=s.members.find(m=>m.id===id)!;
 const label=SKILL_LABEL[k];
 const options=editing?trainingChoices(s,id,k,R):[];
 const chosen=options.find(x=>x.label===slot);
 const marks=growth(s,id,k,R).reverse();
 const max=Math.max(1,...marks.map(n=>Math.abs(n??0)));
 const d=skillDetail(member.skills[k]);
 if(editing)return <div class="compare-plan">
   <b>{member.name} · {label} 개인 연습</b>
   {options.length?<div class="compare-slots">{options.map(o=>
     <button key={o.label} aria-pressed={slot===o.label} onClick={()=>select(o.label)}>{o.label}</button>)}</div>:
     <p>지금 편성할 수 있는 평일 빈칸이 없어요.</p>}
   <button onClick={()=>edit(false)}>취소</button>
   {chosen&&<button class="team-apply" onClick={()=>run(x=>{
     const err=saveEdit(x,chosen.w,chosen.next,R);
     notify(err||chosen.label+' 편성 완료');
     edit(false);
   })}>{slot} 편성 확정</button>}
 </div>;
 return <div class="compare-growth">
   <div class="tm-line"><b>{label}　<Grade g={d.grade}/>등급　{d.score}점</b><small>{d.target==null?'최고 등급':<><Grade g={d.next!}/>까지 {d.target-d.score}점</>}</small></div>
   <progress data-grade={d.grade} max="1" value={d.progress} aria-label="현재 등급 진척도"/>
   <strong>최근 4주 성장</strong>
   <div class="compare-chart">{marks.map((n,i)=><div key={i}>
     <i style={{height:(Math.abs(n??0)/max*100)+'%'}}/>
     <b>{n==null?'—':n>0?'+'+n:n}</b><small>{i===3?'이번 주':(3-i)+'주 전'}</small>
   </div>)}</div>
   <footer>{s.phase==='morning'&&s.day%7<5&&['vocal','dance','rap'].includes(k)&&<button class="team-apply" onClick={()=>{edit(true);select('');notify('')}}>개인 연습 편성</button>}
   <span role="status">{status}</span></footer>
 </div>;
}
