import {Grade} from './pixel';
import { memberImg, useMemberScreen } from './member-art';
import {careerCalendar,dayLabel as day} from '../core/calendar';
import { Film } from './AssetMotion';
import { useEffect, useRef, useState } from 'preact/hooks';
import stories from '../../data/first-takes.json';
import { RULES as R } from '../core/config';
import { SKILLS, SKILL_GROUPS, type GameState, type Member, type SkillId } from '../core/model';
import { gradeOfScore, nextGrade } from '../core/grade';
import { SKILL_LABEL } from '../core/labels';
import { profileOf } from '../core/profile';
import { taskDef } from '../core/tasks';
import type { Promotion } from '../core/first-takes';
import { memberDetail } from './notebook-view';
import { skillDetail } from './practice-result';
import { TEAM } from './team-view';

import { MemberFace, portraitUrl } from './Face';
import { FaceCrop } from './DayParts';
import './first-takes.css';
import { bustArt, takeArt, ROOM_ART, standArt } from './new-art';

const floors=R.notebook.skillGrade;
const grade=(v:number)=>gradeOfScore(v,floors);
function recordDate(s:GameState,n:number){
  const {label}=careerCalendar({day:n,company:s.company,opening:s.opening},R);
  return label===day(n)?label:label+' · '+day(n);
}
const story=(id:string)=>stories[id as keyof typeof stories];
const change=(p:Promotion)=><>{SKILL_LABEL[p.skill]+'　'}<Grade g={grade(p.before)}/> → <Grade g={grade(p.after)}/></>;
const signed=(n:number)=>n>0?'+'+n:String(n);
const pages=['실력','강점','기록'] as const;
type Page=typeof pages[number];
function Bar({value}:{value:number}){
  return <span class="tm-rail" aria-hidden="true"><i style={{width:Math.min(100,Math.max(0,value))+'%'}}/></span>;
}
function Portrait({m}:{m:Member}) {
  const path=bustArt(m.id);
  const screen=useMemberScreen();
  return story(m.id)?<img class="ft-bust" alt="" {...memberImg(portraitUrl(path), 'chest', { screen })}/>:<MemberFace id={m.id} size={100}/>;
}

export function TakeReplay({m,p,first,photo=false}:{m:Member;p:Promotion;first:boolean;photo?:boolean}) {
  const copy=first?story(m.id):undefined;
  const [show,setShow]=useState(photo && !!copy);
  const [done,finish]=useState(show || matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{
    if(done)return;
    const timer=setTimeout(()=>finish(true),550);
    return ()=>clearTimeout(timer);
  },[done]);
  const letter=grade(done?p.after:p.before),next=nextGrade(letter);
  const score=done?p.after:p.before;
  const pct=next?(score-floors[letter])*100/(floors[next]-floors[letter]):100;
  const time=String(Math.floor(p.minute/60)%24).padStart(2,'0')+':'+String(p.minute%60).padStart(2,'0');
  return <div class="ft-replay">
    {show&&copy?<>
      <div class="ft-line"><em>{day(p.day)}　/　{time}</em><small>{m.name}</small></div>
      <Film id={m.id} alt={m.name+' · '+copy[0]}/>
      <strong class="ft-title">{copy[0]}</strong><p>{copy[1]}</p>
      <b class="ft-speaker">{m.name}</b><p>“{copy[2]}”</p>
    </>:<>
      <div class="ft-hero" style={{backgroundImage:'url('+portraitUrl(ROOM_ART.night!)+')'}}>
        <small>{day(p.day)}</small><strong>{m.name}</strong><b>{SKILL_LABEL[p.skill]} 등급 상승</b><Portrait m={m}/>
      </div>
      <div class="tm-paper ft-paper">
        <em>RANK UP</em>
        <div class="ft-line"><strong><Grade g={grade(p.before)}/> → {done?<Grade g={grade(p.after)}/>:<em>…</em>}</strong><b class="ft-speaker">+{p.after-p.before}점</b></div>
        <div>{SKILL_LABEL[p.skill]}　{p.before} → {p.after}</div>
        <div class={done?'':'ft-filling'}><Bar value={pct}/></div>
        <div class="ft-line"><small>{letter}　{floors[letter]}</small><small>{next?floors[next]+'　'+next:'최고 등급'}</small></div>
      </div>
      {done&&copy&&<><b class="ft-speaker">{m.name}</b><p>“{copy[3]}”</p></>}
      {copy&&<button class="ft-row" onClick={()=>{finish(true);setShow(true)}}><em>기념 사진 보기</em>›</button>}
    </>}
    <button class="ft-row" onClick={()=>{setShow(false);finish(!done||matchMedia('(prefers-reduced-motion: reduce)').matches)}}>{done?'연출 다시 보기':'바로 보기'}　{show&&change(p)}</button>
  </div>;
}

function Records({s,m}:{s:GameState;m:Member}){
  const [open,pick]=useState<Promotion|null>(null);
  const book=s.firstTakes?.[m.id],first=book?.promotions[0];
  const copy=story(m.id);
  const all=[...(book?.promotions??[]),...(book?.later??[])];
  if(open&&all.includes(open))return <>
    <TakeReplay m={m} p={open} first={open===first} photo={open===first}/>
    <button class="ft-row" onClick={()=>pick(null)}>기록으로 돌아가기　›</button>
  </>;
  const rows=[
    ...(book?.practice?[{...book.practice,title:'첫 연습'}]:[]),
    ...(book?.stage?[{...book.stage,title:'첫 공개 무대'}]:[]),
    ...all.map(p=>({...p,title:change(p),promotion:p}))
  ].sort((a,b)=>b.day-a.day||b.minute-a.minute);
  return <>
    <div class="ft-line"><FaceCrop id={m.id} size={44} round/><b>{m.name}의 기록</b><small>{rows.length}개</small></div>
    {first&&copy&&<button class="ft-album" onClick={()=>pick(first)}>
      <img class="ft-film" src={portraitUrl(takeArt(m.id))} alt=""/>
      <span class="ft-line"><b>{copy[0]}</b><small>{day(first.day)}　›</small></span>
    </button>}
    {!rows.length&&<p class="tm-muted">새로 완료한 연습과 첫 등급 상승이 여기에 남아요.</p>}
    {rows.map(row=>'promotion' in row
      ? <button key={row.event+row.promotion.skill} class="ft-row" onClick={()=>pick(row.promotion)}><em>{recordDate(s,row.day)}</em><b>{row.title}</b>{row.promotion.after}점　›</button>
      : <div key={row.title} class="ft-row"><small>{recordDate(s,row.day)}</small><b>{row.title}</b><small>{taskDef(row.task)?.name??row.title}</small></div>)}
  </>;
}

type Props={s:GameState;m:Member;pick:(id:string)=>void;back:(skill?:SkillId)=>void;note:(id:string)=>void;home:()=>void;initial?:Page};
export function MemberTakes({s,m,pick,back,note,home,initial='실력'}:Props) {
  const screen=useMemberScreen();
  const [page,select]=useState<Page>(initial);
  const [growth,toggle]=useState(false);
  const [skill,setSkill]=useState<SkillId|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const profile=profileOf(m.id);
  const detail=memberDetail(s,m.id,R,SKILL_GROUPS)!;
  const bars=detail.card.bars;
  const low=bars.find(x=>x.pct<R.notebook.lowBar);
  const base=s.opening?.baseline;
  const before=base?.skills[m.id];
  const compare=!!before&&!!base&&base.day<s.day;
  const skills=SKILLS.map(id=>{
    const d=skillDetail(m.skills[id]),old=before?skillDetail(before[id]):d;
    return {...d,id,old,gain:d.score-old.score,gap:d.target===null?Infinity:d.target-d.score};
  });
  const best=[...skills].sort((a,b)=>b.score-a.score);
  const near=[...skills].sort((a,b)=>a.gap-b.gap)[0]!;
  const top=[...skills].sort((a,b)=>Number(b.grade!==b.old.grade)-Number(a.grade!==a.old.grade)||b.gain-a.gain)[0]!;
  const max=Math.max(1,...skills.map(x=>Math.abs(x.gain)));
  const chosen=skills.find(x=>x.id===skill);
  const showGrowth=compare&&growth&&page==='실력';
  const focus=compare&&top.gain>0?top:best[0]!;
  const up=focus.grade!==focus.old.grade&&focus.gain>0;
  useEffect(()=>{if(skill)dialog.current?.showModal()},[skill]);
  return <div class="ft t1-takes">
    <nav class="nb-tabs" aria-label="멤버 선택">{s.members.map(x=><button key={x.id} class={x.id===m.id?'on':''} aria-pressed={x.id===m.id} onClick={()=>pick(x.id)}>{x.name}</button>)}</nav>
    <div class="nb-body" key={m.id+page+showGrowth}>
      <div class="ft-tabs">{pages.map(t=><button key={t} aria-pressed={t===page} onClick={()=>select(t)}>{t}</button>)}</div>
      {page==='기록'?<Records s={s} m={m}/>:<>
        {showGrowth?<div class="ft-line"><FaceCrop id={m.id} round size={44}/><b>{m.name}</b><small>{s.group.name}</small></div>:
          <div class="ft-hero" style={{backgroundImage:'url('+portraitUrl(ROOM_ART[page==='강점'?'night':'day']!)+')'}}>
            <small>{page==='강점'?profile?.concept[0]??s.group.name:s.group.name}</small><strong>{m.name}</strong>
            {page==='강점'?<><small>특기</small><b>{profile?.specialty??'기록 전'}</b><Portrait m={m}/></>:
              <><small>{up?'등급 상승':compare&&focus.gain>0?'가장 많이 오른 실력':'가장 높은 실력'}</small>
                <b>{SKILL_LABEL[focus.id]}　{up?<><Grade g={focus.old.grade}/> → <Grade g={focus.grade}/></>:compare&&focus.gain>0?'+'+focus.gain+'점':focus.grade+'　'+focus.score}</b>
                <img class="ft-body" {...memberImg(portraitUrl(standArt(m.id)), 'arms', { screen })} alt=""/></>}
          </div>}
        {page==='실력'&&!showGrowth&&<div class="tm-states ft-states">{bars.map(v=><span key={v.label} class={v.pct<R.notebook.lowBar?'warn':''}>{v.label}<b>{Math.round(v.pct)}</b><Bar value={v.pct}/></span>)}</div>}
        {low&&!showGrowth&&<button class="ft-row ft-warn" onClick={home}>{m.name.slice(1)}의 {low.label}이 낮아요<small>오늘 일정　›</small></button>}
        <div class="ft-line">{page==='강점'?<b>지금의 강점</b>:<div class="ft-tabs">
          <button aria-pressed={!showGrowth} onClick={()=>toggle(false)}>실력</button>
          {compare&&<button aria-pressed={showGrowth} onClick={()=>toggle(true)}>성장</button>}</div>}
          <small>{showGrowth?day(base.day)+' → '+day(s.day):'10,000점 기준'}</small></div>
        {showGrowth&&top.gain>0&&<div class="tm-paper ft-paper"><div class="ft-line"><b>{SKILL_LABEL[top.id]}　{top.old.grade!==top.grade&&<><Grade g={top.old.grade}/> → </>}<Grade g={top.grade}/></b><b class="ft-speaker">+{top.gain}점</b></div><strong>{top.old.score} → {top.score}</strong></div>}
        {(page==='강점'?best.slice(0,3):skills).map(d=>
          <button key={d.id} class="ft-row ft-skill pr-track" data-grade={d.grade} onClick={()=>setSkill(d.id)}>
            <b>{SKILL_LABEL[d.id]}</b>
            {showGrowth?<><Bar value={Math.abs(d.gain)*100/max}/><small>{d.old.score} → {d.score}</small><b class="ft-speaker">{signed(d.gain)}</b></>:
              <><b style={{color:'var(--skill)'}}>{d.grade}</b><Bar value={d.score/100}/><b>{d.score}</b></>}<small>›</small>
          </button>)}
        {page==='강점'&&near.next&&<button class="tm-paper ft-paper ft-near" onClick={()=>setSkill(near.id)}>
          <small>다음 등급이 가장 가까워요</small><span class="ft-line"><b>{SKILL_LABEL[near.id]}　<Grade g={near.grade}/> → <Grade g={near.next}/></b><em>{near.gap}점 남음</em></span><Bar value={100*near.progress}/></button>}
        {showGrowth&&<p class="tm-muted">가장 큰 변화량을 기준으로 표시해요.</p>}
        <button class="ft-row" onClick={()=>note(m.id)}>{m.name} {TEAM.common.note}　›</button>
      </>}
    </div>
    <dialog ref={dialog} class="ft-dialog" onClose={()=>setSkill(null)}>
      {chosen&&<>
        <div class="ft-line"><b>{m.name}　/　{SKILL_LABEL[chosen.id]}</b><button aria-label="닫기" onClick={()=>dialog.current?.close()}>×</button></div>
        <strong class="ft-title"><Grade g={chosen.grade}/>　{chosen.score} <small>/ 10,000점</small></strong>
        <em>{chosen.next?'다음 등급까지 '+chosen.gap+'점':'최고 등급'}</em><Bar value={chosen.progress*100}/>
        <div class="ft-line"><small><Grade g={chosen.grade}/>　{floors[chosen.grade]}</small><small>{chosen.next&&<>{chosen.target}　<Grade g={chosen.next}/></>}</small></div>
        {compare&&<div class="ft-row">{day(base.day)} → {day(s.day)}<b>{chosen.old.score} → {chosen.score}</b><b class="ft-speaker">{signed(chosen.gain)}</b></div>}
        <button class="ft-row" onClick={()=>{dialog.current?.close();back(chosen.id)}}>{SKILL_LABEL[chosen.id]} 비교　›</button>
      </>}
    </dialog>
  </div>;
}

// 기존 첫 승급 화면을 그대로 재생한다. 읽기로 능력치나 확인 상태를 변경하지 않는다.
export function WeeklyTakes({s,from}:{s:GameState;from:number}){
  const inWeek=(p:{day:number})=>p.day>=from&&p.day<from+7;
  const rows=s.members.flatMap(m=>{
    const b=s.firstTakes?.[m.id];
    if(!b)return [];
    const first=[b.practice&&inWeek(b.practice)?'첫 연습':'',b.stage&&inWeek(b.stage)?'첫 공개 무대':''].filter(Boolean);
    const items=[...b.promotions,...b.later??[]].filter(inWeek);
    if(!first.length&&!items.length)return [];
    return [<details key={m.id}>
      <summary>{m.name}　{[...first,...items.map(change)].join(' · ')}</summary>
      {b.practice&&inWeek(b.practice)&&<p>{day(b.practice.day)}　{taskDef(b.practice.task)?.name??'첫 연습'}</p>}
      {b.stage&&inWeek(b.stage)&&<p>{day(b.stage.day)}　{taskDef(b.stage.task)?.name??'첫 공개 무대'}</p>}
      {items.map(p=><details key={p.event+p.skill}><summary>{day(p.day)}　{change(p)}</summary>
        <TakeReplay m={m} p={p} first={p===b.promotions[0]}/></details>)}
    </details>];
  });
  return rows.length?<div class="career-log"><b>이번 주 성장 기록</b>{rows}</div>:null;
}
