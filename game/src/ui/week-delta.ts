// 주간 일정 화면의 「평소대로 했을 때」 변화 읽기(DEC-196). 값은 core/week-preview.ts, 여기서는 고르고 꾸미기만.
import {crowdPoints} from '../core/crowd';
import {R} from '../game';
import {SKILLS,CORE_SKILLS,type SkillId} from '../core/model';
import {REL_LABEL,SKILL_LABEL} from '../core/labels';
import {signed as signedWon} from '../core/settle-fmt';
import {points} from '../core/points';
import type {PreviewSnap,WeekPreview} from '../core/week-preview';

export interface Delta{before:PreviewSnap;after:PreviewSnap}
export const skillGain=(d:Delta)=>points(d.after.average,R)-points(d.before.average,R);
export const popGain=(d:Delta)=>crowdPoints(d.after.popularity,'popularity',R)-crowdPoints(d.before.popularity,'popularity',R);
export const fandomGain=(d:Delta)=>crowdPoints(d.after.fandom,'fandom',R)-crowdPoints(d.before.fandom,'fandom',R);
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
/** 멤버 한 명이 오르는 능력, 많이 오르는 순서 */
export function memberGains(d:Delta,id:string):{key:SkillId;label:string;by:number}[]{
  const i=d.after.members.findIndex(m=>m.id===id);
  return i<0?[]:SKILLS.map(k=>({key:k,label:SKILL_LABEL[k],by:memberGain(d,i,k)})).filter(x=>x.by>0).sort((a,b)=>b.by-a.by);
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

// ── 월요일 카드 고르기 · 주간 일정(DEC-338): 오르는 것 · 내리는 것 · 드는 돈을 수로 ──
export interface Fact{key:string;label:string;value:string;/** 줄거나 드는 것 */down?:true}
const mean=(d:Delta,k:'stamina'|'mental'|'motivation')=>Math.round(d.after.members.reduce((a,m,i)=>a+m[k]-d.before.members[i]![k],0)/Math.max(1,d.after.members.length));
const fact=(key:string,label:string,v:number,text=signed(v)):Fact[]=>v?[{key,label,value:text,...(v<0?{down:true as const}:{})}]:[];
const own=(id:string)=>SKILLS.find(k=>k===id);
/** 멤버 평균으로 오른 능력. first = 목표가 노리는 능력(맨 앞) */
const skillFacts=(d:Delta,first?:string)=>{
  const n=Math.max(1,d.after.members.length),top=own(first??'');
  return SKILLS.map(k=>({k,by:Math.round(d.after.members.reduce((a,_,i)=>a+memberGain(d,i,k),0)/n)})).filter(x=>x.by>0)
    .sort((a,b)=>Number(b.k===top)-Number(a.k===top)||b.by-a.by).flatMap(x=>fact(x.k,SKILL_LABEL[x.k],x.by));
};
const stateFacts=(d:Delta)=>({mental:fact('mental','멘탈',mean(d,'mental')),stamina:fact('stamina','체력',mean(d,'stamina')),motivation:fact('motivation','의욕',mean(d,'motivation')),
  chemi:fact('chemi',REL_LABEL.chemi,Math.round(d.after.chemi-d.before.chemi))});
/** 한 주 앞뒤 값. 밤마다 쉬어서 돌아오는 몫이 있어 요일 칸의 합과 다르다. 그래서 합이 아니라 「처음 → 끝」으로 보인다 */
const spanFact=(d:Delta,key:'stamina'|'mental'|'motivation',label:string):Fact[]=>{
  const avg=(x:PreviewSnap)=>Math.round(x.members.reduce((a,m)=>a+m[key],0)/Math.max(1,x.members.length)),from=avg(d.before),to=avg(d.after);
  return from===to?[]:[{key,label,value:from+' → '+to,...(to<from?{down:true as const}:{})}];
};
const crowdFacts=(d:Delta,line='')=>{const list=[...fact('popularity','인기',popGain(d)),...fact('fandom','팬덤',fandomGain(d)),...fact('opinion','여론',opinionGain(d))];return line==='팬덤'?list.sort((a,b)=>Number(b.key==='fandom')-Number(a.key==='fandom')):list};
/** 드는 돈 · 들어오는 돈(레슨비 · 여행비는 예상에 이미 들어 있음) */
const moneyFacts=(d:Delta)=>{const v=Math.round(d.after.balance-d.before.balance);return fact('money',v<0?'지출':'수입',v,signedWon(v))};
/** 한 주의 변화. main = 그 목표가 노리는 것과 드는 돈, more = 나머지 */
export function weekFacts(d:Delta,goal:{line:string},id:string):{main:Fact[];more:Fact[]}{
  const skills=skillFacts(d,id).slice(0,3),st={...stateFacts(d),mental:spanFact(d,'mental','멘탈'),stamina:spanFact(d,'stamina','체력'),motivation:spanFact(d,'motivation','의욕')},crowd=crowdFacts(d,goal.line),money=moneyFacts(d);
  const lead=goal.line==='건강'?[...st.mental,...st.stamina,...st.chemi]:['인지도','사업','팬덤'].includes(goal.line)&&crowd.some(x=>!x.down)?[...crowd.filter(x=>!x.down),...skills].slice(0,3):skills;
  const all=[...lead,...st.stamina,...skills,...crowd,...st.mental,...st.motivation,...st.chemi],seen=new Set(lead.map(x=>x.key));
  return {main:[...lead,...money],more:all.filter(x=>!seen.has(x.key)&&!!seen.add(x.key))};
}
/** 하루의 변화 넷까지: 연습은 능력, 콘텐츠 · 외부 일은 인기부터, 쉬는 날은 회복부터 */
export function dayFacts(d:Delta,max=4):Fact[]{
  const st=stateFacts(d),money=moneyFacts(d),rest=[...st.mental,...st.stamina].some(x=>!x.down)&&!st.stamina.some(x=>x.down);
  const skills=skillFacts(d),big=skills.length?Number(skills[0]!.value.replace(/\D/g,'')):0,crowd=crowdFacts(d).filter(x=>!x.down);
  // 큰 능력의 1/4도 안 되는 것은 하루 칸에서 뺀다
  const main=skills.filter(x=>Number(x.value.replace(/\D/g,''))*4>=big).slice(0,crowd.length?1:2);
  const list=rest?[...st.stamina.filter(()=>!st.motivation.length),...st.mental,...st.motivation,...st.chemi,...(main.length?main:[])]:[...crowd.slice(0,2),...main,...st.stamina];
  return [...list.slice(0,max-money.length),...money];
}

/** 남은 일정 중 하루를 끝낼 때 가장 낮은 체력. 같으면 먼저 오는 날. */
export function lowestStamina(blocks:WeekPreview['blocks']){
  let low:{day:number;id:string;value:number}|undefined;
  for(const [day,block] of blocks.entries()){
    if(!block)continue;
    for(const m of block.after.members){
      const value=Math.round(m.stamina);
      if(value<20&&(!low||value<low.value))low={day,id:m.id,value};
    }
  }
  return low;
}
