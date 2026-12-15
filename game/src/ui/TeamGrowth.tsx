import {useState} from 'preact/hooks';
import {growth,trainingChoices} from '../core/team-growth';
import {saveEdit} from '../core/week-plan';
import {SKILL_LABEL} from '../core/labels';
import type {GameState,SkillId} from '../core/model';
import {R} from '../game';
import {skillDetail} from './practice-result';

export function TeamGrowth({s,k,run}:{s:GameState;k:SkillId;run:(f:(s:GameState)=>unknown)=>void}){
 const [id,pick]=useState(''),[slot,select]=useState(''),[status,notify]=useState('');
 const options=id?trainingChoices(s,id,k,R):[];
 const chosen=options.find(x=>x.label===slot);
 const name=s.members.find(m=>m.id===id)?.name;
 return <section class="tm-block">
  <div class="tm-line tm-heading"><b>{SKILL_LABEL[k]} 성장</b><small>이번 주부터 최근 4주 · — 기록 없음</small></div>
  {s.members.map(m=>{
   const detail=skillDetail(m.skills[k]);
   return <div key={m.id} style={{paddingBlock:8,borderBottom:'1px solid var(--t-line)'}}>
    <div class="tm-line"><b>{m.name}　{detail.grade} · {detail.score}</b>
     {['vocal','dance','rap'].includes(k)&&s.day>=7&&<button style={{minHeight:44}} onClick={()=>{pick(m.id);select('');notify('')}}>주간표에 추가　›</button>}</div>
    <div class="tm-line">{growth(s,m.id,k,R).map((n,i)=><small>{i?i+'주 전':'이번 주'} {n==null?'—':n>0?'+'+n:n}</small>)}</div>
   </div>;
  })}
  {name&&<div><p>{name} · {SKILL_LABEL[k]} 개인 연습</p>
   {options.length?<div aria-label="주간표 빈칸">{[...'월화수목금'].map(day=><div class="tm-line"><b>{day}</b>{['오전','오후'].map(half=>{
     const o=options.find(v=>v.label===day+' '+half);
     return !o?<small>{half} · 불가</small>:<button style={{minHeight:44,margin:3}} aria-pressed={slot===o.label} onClick={()=>select(o.label)}>{o.label===slot?'✓ ':''}{o.label}</button>})}</div>)}</div>:<p>지금 추가할 수 있는 평일 빈칸이 없어요. HOME에서 목표와 일정을 확인해 주세요.</p>}
   <div class="tm-line"><button onClick={()=>pick('')}>취소</button>
   {chosen&&<button onClick={()=>run(x=>{
     const err=saveEdit(x,chosen.w,chosen.next,R);
     notify(err||name+' · '+chosen.label+' 개인 연습을 추가했어요.');
     if(!err)pick('');
   })}>{slot} 편성 확정</button>}</div></div>}
  <p role="status">{status}</p>
 </section>
}
