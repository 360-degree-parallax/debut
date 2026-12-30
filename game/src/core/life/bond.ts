// P1-06 멤버 사이가 합동 연습과 무대 성장에 미치는 영향. 조건 · 배율 = rules worldPair, 메일 = data/world-pair.json(초안).
// 월말 평가의 팀워크(rubric.ts, #435)는 모든 쌍의 평균만 본다. 여기서는 기준 점수를 건드리지 않고, 평균에 묻히는 가장 약한 둘이 함께 뛰는 성장에만 반영한다.
import script from '../../../data/world-pair.json'
import type {Rules} from '../config'
import type {Delta} from '../events'
import {CORE_SKILLS,pairKey,type PairRel} from '../model'
import {note as mark} from '../story-mark'
import {render} from '../../text/josa'
import {book,selected,type Book,type State} from './shared'

export type Tie='crack'|'mended'|'spar'|'battle'|'far'|'close'|'plain'
export interface WorldPairRules{
 /** 갈등 · 경쟁 문턱과, 합 − 균열 ÷ 2로 본 서먹함 · 가까움 */
 at:{crack:number;battle:number;far:number;close:number}
 /** 가장 약한 둘에 따른 함께 연습 · 무대 성장 배율 */
 growth:Record<Tie,number>
 /** 중재 · 선의의 경쟁이 남는 날 */
 days:{mended:number;spar:number}
 /** 같은 주력을 가진 사람이 센터일 때 오르는 경쟁, 두 번 이상 이어질 때 오르는 갈등 */
 center:{battle:number;crack:number}
 /** 어느 사건에서 어떤 답이 잘 풀리면 회복 · 겨루기로 남는지 */
 solve:Record<string,'mended'|'spar'>
 /** 평가 며칠 전에 알리는지 */
 mail:number
}
const joint=new Set(['practice_group','train_joint','train_team4','train_open','train_drill'])
const names:Record<string,string>={dance:'댄스',vocal:'보컬',rap:'랩'}
export const pairsOf=(s:State,ids:readonly string[]=s.members.map(m=>m.id)):PairRel[]=>
 Object.values(s.rel.pairs).filter(p=>ids.includes(p.a)&&ids.includes(p.b)&&!!selected(s,p.a)&&!!selected(s,p.b))
/** 합 − 균열 ÷ 2. 평가의 팀워크와 같은 식을 쌍 하나에 쓴다. */
export const closeness=(p:PairRel)=>p.combi-p.crack/2
const since=(s:State,kind:'mended'|'spar',p:PairRel)=>s.day-(s.teamOps?.numbers[kind+':'+pairKey(p.a,p.b)]??-999)
export function tieOf(s:State,p:PairRel,R:Rules):Tie{
 const W=R.worldPair
 if(since(s,'mended',p)<W.days.mended)return 'mended'
 if(p.crack>=W.at.crack)return 'crack'
 if(since(s,'spar',p)<W.days.spar)return 'spar'
 if(p.battle>=W.at.battle)return 'battle'
 const v=closeness(p)
 return v<W.at.far?'far':v>=W.at.close?'close':'plain'
}
/** 위험한 순서: 풀지 않은 갈등 → 그냥 둔 경쟁 → 가장 서먹한 사이 */
export function riskiest(s:State,R:Rules,ids?:readonly string[]):{pair:PairRel;tie:Tie}|undefined{
 const order=(t:Tie)=>t==='crack'?0:t==='battle'?1:2
 return pairsOf(s,ids).map(pair=>({pair,tie:tieOf(s,pair,R)}))
  .sort((x,y)=>order(x.tie)-order(y.tie)||closeness(x.pair)-closeness(y.pair)||pairKey(x.pair.a,x.pair.b).localeCompare(pairKey(y.pair.a,y.pair.b)))[0]
}
/** 함께 연습하거나 무대에 서는 일의 성장 배율. 실제 진행과 편성 예상이 같은 함수를 지난다. */
export function together(s:State,ids:readonly string[],task:string,field:boolean,R:Rules):number{
 if(s.opening?.flow!=='fixed4'||ids.length<2||!(field||joint.has(task)))return 1
 const list=pairsOf(s,ids)
 return list.length?Math.min(...list.map(p=>R.worldPair.growth[tieOf(s,p,R)])):1
}
/** 둘의 주력이 같은 본업이면 그 이름. 파트를 나눌 때 부딪친다. */
export function samePart(s:State,a:string,b:string):string|undefined{
 const top=(id:string)=>{const m=selected(s,id);return m&&CORE_SKILLS.reduce((x,k)=>m.skills[k]>m.skills[x]?k:x)}
 const x=top(a)
 return x&&x===top(b)?names[x]:undefined
}
/** 센터 회의(#448): 주력이 같은 멤버는 센터를 의식하고, 같은 센터가 이어지면 서운함도 쌓인다. 새 센터의 질투는 team.ts centerSeed가 이미 줘서 여기서는 이어질 때만 */
export const centerRivals=(s:State,lead:string,same:boolean,R:Rules):Delta[]=>s.opening?.flow!=='fixed4'?[]:
 s.members.filter(x=>x.id!==lead&&samePart(s,lead,x.id)).flatMap((x):Delta[]=>[{kind:'pair',a:lead,b:x.id,axis:'battle',by:R.worldPair.center.battle},
  ...(same?[{kind:'pair' as const,a:lead,b:x.id,axis:'crack' as const,by:R.worldPair.center.crack}]:[])])
const both=(s:State,p:PairRel)=>selected(s,p.a)!.name+' · '+selected(s,p.b)!.name
const percent=(R:Rules,t:Tie)=>{const n=Math.round((R.worldPair.growth[t]-1)*100);return n?(n>0?' +':' -')+Math.abs(n)+'%':' 변화 없음'}
export function tieLine(s:State,p:PairRel,R:Rules):string{
 const t=tieOf(s,p,R),part=samePart(s,p.a,p.b)
 return both(s,p)+' · '+{crack:'갈등이 깊어요',mended:'갈등을 풀고 다시 맞추는 중이에요',spar:'서로 실력을 겨루는 중이에요',battle:part?part+' 파트를 두고 경쟁해요':'경쟁심이 커졌어요',far:'아직 서먹해요',close:'호흡이 잘 맞아요',plain:'무난해요'}[t]+' · 합동 연습과 무대 성장'+percent(R,t)
}
/** 단톡과 파트 사건의 답으로 갈등을 풀거나 겨루게 한 날을 적는다. 답의 효과를 주기 전에 부른다(지금 갈등 · 경쟁이 문턱 이상일 때만). */
export function solvePair(s:State,event:string,option:string,members:readonly string[],ok:boolean,R:Rules){
 const kind=R.worldPair.solve[event+'.'+option],p=members[1]?s.rel.pairs[pairKey(members[0]!,members[1])]:undefined
 if(s.opening?.flow!=='fixed4'||!kind||!p||!ok)return
 if(kind==='mended'?p.crack<R.worldPair.at.crack:p.battle<R.worldPair.at.battle||p.crack>=R.worldPair.at.crack)return
 book(s).numbers[kind+':'+pairKey(p.a,p.b)]=s.day
}
/** 풀지 않은 갈등이 있는 둘(깊은 순). 관계 지도와 HOME 밤이 함께 읽는다. */
export const cracked=(s:State,R:Rules):PairRel[]=>s.opening?.flow!=='fixed4'?[]:
 pairsOf(s).filter(p=>tieOf(s,p,R)==='crack').sort((x,y)=>closeness(x)-closeness(y))
/** 평가 전에 보여 줄 가장 걱정되는 둘과 할 수 있는 일 */
export function riskLine(s:State,R:Rules):string{
 const r=s.opening?.flow==='fixed4'?riskiest(s,R):undefined
 if(!r)return ''
 const way={crack:'갈등 조정으로 풀 수 있어요.',battle:'서로 실력 겨루기로 의욕을 살릴 수 있어요.',far:'둘이 함께 연습하면 가까워져요.',mended:'',spar:'',close:'',plain:''}[r.tie]
 return way?'가장 걱정되는 둘 · '+tieLine(s,r.pair,R)+'. '+way:'지금 크게 걱정되는 사이는 없어요.'
}
/** 평가 일주일 전, 걱정되는 둘이 있으면 트레이너가 한 번 알린다. */
export function pairMail(s:State,b:Book,R:Rules){
 const cp=s.checkpoint
 if(s.company.debutDay!=null||cp.done||cp.day-s.day!==R.worldPair.mail||b.numbers.pairMail===cp.day)return
 const r=riskiest(s,R),text=r&&(script.mail as Partial<Record<Tie,string>>)[r.tie]
 if(!text)return
 b.numbers.pairMail=cp.day;mark(s,R,'TIE/'+r.tie)
 s.inbox.push({id:'pair:'+cp.day,day:s.day,minute:s.minute,channel:'mail',from:'system',to:'manager',read:false,
  text:render(text,{이름A:selected(s,r.pair.a)!.name,이름B:selected(s,r.pair.b)!.name})??text})
}
