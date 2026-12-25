// 주간 일정 화면의 「평소대로 했을 때」 변화 읽기(DEC-196). 값은 core/week-preview.ts, 여기서는 고르고 꾸미기만.
import {R} from '../game';
import {SKILLS,CORE_SKILLS,type SkillId} from '../core/model';
import {SKILL_LABEL} from '../core/labels';
import {points} from '../core/points';
import type {PreviewSnap} from '../core/week-preview';

export interface Delta{before:PreviewSnap;after:PreviewSnap}
export const skillGain=(d:Delta)=>points(d.after.average,R)-points(d.before.average,R);
export const popGain=(d:Delta)=>Math.round((d.after.popularity-d.before.popularity)*10)/10;
export const fandomGain=(d:Delta)=>Math.round((d.after.fandom-d.before.fandom)*10)/10;
export const opinionGain=(d:Delta)=>Math.round((d.after.opinion-d.before.opinion)*10)/10;
export const staminaGain=(d:Delta)=>Math.round(d.after.members.reduce((a,m,i)=>a+m.stamina-d.before.members[i]!.stamina,0)/Math.max(1,d.after.members.length));
const memberGain=(d:Delta,i:number,k:SkillId)=>points(d.after.members[i]!.skills[k],R)-points(d.before.members[i]!.skills[k],R);
/** 팀 평균으로 가장 많이 오른 능력(없으면 null) */
export function topSkill(d:Delta){
  const n=Math.max(1,d.after.members.length);
  return SKILLS.map(k=>({k,by:Math.round(d.after.members.reduce((a,_,i)=>a+memberGain(d,i,k),0)/n)}))
    .filter(x=>x.by>0).sort((a,b)=>b.by-a.by)[0]??null;
}
/** 멤버 한 명이 가장 많이 오른 능력과 점수(앞뒤) */
export function memberRow(d:Delta,id:string){
  const i=d.after.members.findIndex(m=>m.id===id);
  if(i<0)return null;
  const top=SKILLS.map(k=>({k,by:memberGain(d,i,k)})).filter(x=>x.by>0).sort((a,b)=>b.by-a.by)[0];
  if(!top)return null;
  return {skill:top.k,label:SKILL_LABEL[top.k],by:top.by,from:points(d.before.members[i]!.skills[top.k],R),to:points(d.after.members[i]!.skills[top.k],R),core:CORE_SKILLS.includes(top.k)};
}
export const num=(n:number)=>Math.abs(n).toLocaleString('ko-KR');
export const signed=(n:number)=>(n<0?'−':'+')+num(n);
export interface Headline{label:string;value:string;tone:'mint'|'pink'|'coral'}
/** 활동 하나의 대표 변화: 연습 = 실력, 콘텐츠 = 인기(없으면 오르는 능력), 휴식 = 체력. */
export function headline(d:Delta,cat:number):Headline|null{
  const st=staminaGain(d),stamina:Headline|null=st?{label:'체력',value:signed(st),tone:st<0?'coral':'mint'}:null;
  if(cat===4)return stamina;
  if(cat>=2){
    const p=popGain(d);
    if(p)return {label:'인기',value:signed(p),tone:p<0?'coral':'pink'};
    const t=topSkill(d);
    return t?{label:SKILL_LABEL[t.k],value:signed(t.by),tone:'mint'}:stamina;
  }
  const g=skillGain(d);
  if(g)return {label:'실력',value:signed(g),tone:g<0?'coral':'mint'};
  const t=topSkill(d);
  return t?{label:SKILL_LABEL[t.k],value:signed(t.by),tone:'mint'}:stamina;
}

/** 한 주에 오르는 것(월요일 목표 카드 · 아래 줄): 그 목표가 노리는 값을 맨 앞에, 나머지 능력은 큰 셋을 늘 같은 차례로. 오르지 않는 것은 빼고 센다 */
export function weekGains(d:Delta,goal:{line:string},id:string):Headline[]{
  const n=Math.max(1,d.after.members.length),pop=popGain(d),fan=fandomGain(d);
  const skills=SKILLS.map(k=>({k,by:Math.round(d.after.members.reduce((a,_,i)=>a+memberGain(d,i,k),0)/n)})).filter(x=>x.by>0)
    .sort((a,b)=>Number(b.k===id)-Number(a.k===id)||b.by-a.by).slice(0,3).sort((a,b)=>Number(b.k===id)-Number(a.k===id)||SKILLS.indexOf(a.k)-SKILLS.indexOf(b.k)).map((x):Headline=>({label:SKILL_LABEL[x.k],value:signed(x.by),tone:'mint'}));
  const crowd=[...(pop>0?[{label:'인기',value:signed(pop),tone:'pink'} as Headline]:[]),...(fan>0?[{label:'팬덤',value:signed(fan),tone:'pink'} as Headline]:[])];
  if(goal.line==='팬덤')crowd.reverse();
  const st=staminaGain(d),rest:Headline[]=goal.line==='건강'&&st>0?[{label:'체력',value:signed(st),tone:'mint'}]:[];
  return [...rest,...(['인지도','사업','팬덤'].includes(goal.line)?[...crowd,...skills]:[...skills,...crowd])];
}
