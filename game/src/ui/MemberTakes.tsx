import {Grade} from './pixel';
import { memberImg, useMemberScreen } from './member-art';
import {careerCalendar,dayLabel as day} from '../core/calendar';
import { Film } from './AssetMotion';
import { useEffect, useState } from 'preact/hooks';
import stories from '../../data/first-takes.json';
import { RULES as R } from '../core/config';
import { type GameState, type Member } from '../core/model';
import { gradeOfScore, nextGrade } from '../core/grade';
import { SKILL_LABEL } from '../core/labels';
import { taskDef } from '../core/tasks';
import type { Promotion } from '../core/first-takes';

import { MemberFace, portraitUrl } from './Face';
import './first-takes.css';
import { bustArt, ROOM_ART } from './new-art';

const floors=R.notebook.skillGrade;
const grade=(v:number)=>gradeOfScore(v,floors);
function recordDate(s:GameState,n:number){
  const {label}=careerCalendar({day:n,company:s.company,opening:s.opening},R);
  return label===day(n)?label:label+' · '+day(n);
}
const story=(id:string)=>stories[id as keyof typeof stories];
const change=(p:Promotion)=><>{SKILL_LABEL[p.skill]+'　'}<Grade g={grade(p.before)}/> → <Grade g={grade(p.after)}/></>;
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
