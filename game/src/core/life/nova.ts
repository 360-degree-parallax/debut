// P1-07 라이벌 NHF의 한 주. 플레이어가 아무것도 하지 않아도 연습 · 홍보 · 휴식 · 컴백으로 스스로 자란다.
// 명단과 데뷔 날은 rival.ts의 고정 라이벌 그대로. 조건 = rules worldRival, 소식 = data/world-rival.json(초안).
// 다른 회사 세 팀은 같은 움직임 규칙을 rivals.ts에서 쓴다.
// 데뷔 전에는 공개된 소식만, 데뷔 뒤에는 실제 음악방송 순위 계산(activity.ts weekRanking)을 쓴다.
import script from '../../../data/world-rival.json'
import type {Rules} from '../config'
import {hashStr,Rng} from '../rng'
import {fixedRival} from '../rival'
import {render} from '../../text/josa'
import type {Book,State} from './shared'

export type Act='train'|'promo'|'rest'|'come'
export type Move='collab'|'own'|'focus'
export interface NovaWeek{w:number;act:Act;skill:number;fame:number;tired:number}
export interface Nova{seed:number;/** 지금 또는 다음 컴백이 시작하는 주 */come:number;weeks:NovaWeek[];moves:{day:number;kind:Move}[];/** 최근 두 번의 실제 순위 */ranks:{day:number;us:number;nova:number}[]}
/** 한 팀의 습관: 시작 값 · 한 주 변화 · 쉬는 문턱 · 새 노래 주기 · 활동하지 않는 주에 홍보할 확률 */
export interface Habit{start:{skill:number;fame:number;tired:number};week:Record<Act,{skill:number;fame:number;tired:number}>;rest:{at:number;max:number};comeback:{weeks:number;min:number;max:number;notice:number};promo:number}
export interface WorldRivalRules{
 start:{skill:number;fame:number;tired:number}
 /** 한 주에 바뀌는 값 */
 week:Record<Act,{skill:number;fame:number;tired:number}>
 /** 이만큼 지치면 쉰다. 컴백 중에도 max를 넘기면 쉰다 */
 rest:{at:number;max:number}
 /** 컴백 활동 주 수 · 다음 컴백까지 최소 · 최대 주 · 앞서 알리는 주 */
 comeback:{weeks:number;min:number;max:number;notice:number}
 /** 순위 점수. base = 데뷔 때 점수, 여기에 자란 만큼을 더한다(activity.json의 활동마다 grow는 쓰지 않음) */
 score:{base:number;growth:number;come:number;off:number;tired:number}
 /** 그 주에 고른 대응이 우리 순위 점수에 주는 배율 */
 push:Record<Move,number>
 collab:{fame:number;tired:number}
 /** 고른 멤버의 체력 · 팀 수치 */
 cost:Record<Move,{stamina:number;popularity:number;fandom:number}>
 teaser:number[]
 /** NHF가 아닌 세 팀. first = 첫 새 노래가 나오는 주(0부터), promo = 활동하지 않는 주에 홍보할 확률 */
 groups:Record<string,{first:number;weeks:number;min:number;max:number;promo:number}>
 /** 세 팀이 새 노래 없이 홍보만 하는 주의 점수 배율. 연습 · 휴식 주는 activity ranking.rivalOffFactor */
 promoScore:number
}
export const KEEP=16
/** PULSE의 라이벌 소식 · 순위 · 대응은 우리가 데뷔한 날부터 보인다(사용자 지시 2026-12-27). */
export const rivalOpen=(s:State,day=s.day)=>s.opening?.flow==='fixed4'&&s.company.debutDay!=null&&day>=s.company.debutDay
export const weekOf=(day:number)=>Math.floor(day/7)
const last=<T>(xs:readonly T[])=>xs[xs.length-1]
/** 그날의 라이벌. 없으면(옛 저장의 첫 밤 전 · 다른 시작 방식) undefined */
export const novaAt=(s:State,day:number):NovaWeek|undefined=>s.teamOps?.nova?.weeks.filter(x=>x.w<=weekOf(day)).at(-1)

export function nextWeek(n:{come:number},p:NovaWeek|undefined,w:number,debut:number,W:Habit,seed:string):NovaWeek{
 const rng=new Rng(hashStr(seed+w)),was=p??{...W.start}
 if(w>=n.come+W.comeback.weeks)n.come+=W.comeback.min+Math.floor(rng.next()*(W.comeback.max-W.comeback.min+1))
 const act:Act=w>=n.come?(was.tired>=W.rest.max?'rest':'come'):was.tired>=W.rest.at?'rest'
  :w<debut||w>=n.come-W.comeback.notice||rng.next()<1-W.promo?'train':'promo'
 const d=W.week[act]
 return {w,act,skill:Math.max(0,was.skill+d.skill),fame:Math.max(0,was.fame+(w<debut?0:d.fame)),tired:Math.min(100,Math.max(0,was.tired+d.tired))}
}
/** through 주까지 한 주에 한 번씩만 채운다. 이어하기 · 다시 부르기에도 같은 주를 두 번 움직이지 않는다. */
export function growNova(s:State,b:Book,through:number,R:Rules):Nova|undefined{
 const fx=fixedRival(s,R)
 if(!fx)return
 const debut=weekOf(fx.debut),n=b.nova??={seed:s.feed?.salt??s.rng>>>0,come:debut,weeks:[],moves:[],ranks:[]}
 for(let w=(last(n.weeks)?.w??-1)+1;w<=through;w++){n.weeks.push(nextWeek(n,last(n.weeks),w,debut,{...R.worldRival,promo:.5},n.seed+':nova-week:'));if(n.weeks.length>KEEP)n.weeks.shift()}
 return n
}
/** 음악방송 순위 점수. 자란 만큼이 이미 들어 있어 활동 번호로 다시 더하지 않는다. */
export function novaScore(s:State,day:number,R:Rules):number|undefined{
 const x=novaAt(s,day)
 if(!x)return
 const W=R.worldRival,K=W.score,grown=(x.skill+x.fame-W.start.skill-W.start.fame)/2
 return (K.base+K.growth*grown)*(x.act==='come'?K.come:K.off)*(x.tired>=W.rest.at?K.tired:1)
}
/** 그 주(from부터 7일)에 고른 대응의 배율 */
export function pushOf(s:State,from:number,R:Rules):number{
 const m=s.teamOps?.nova?.moves.find(x=>x.day>=from&&x.day<from+7)
 return m?R.worldRival.push[m.kind]:1
}
export function addMove(s:State,b:Book,kind:Move,R:Rules){
 const n=growNova(s,b,weekOf(s.day),R)
 if(!n)return
 n.moves.push({day:s.day,kind});n.moves=n.moves.slice(-4)
 const x=last(n.weeks)!
 if(kind==='collab'){x.fame+=R.worldRival.collab.fame;x.tired=Math.min(100,x.tired+R.worldRival.collab.tired)}
}
function news(s:State,R:Rules,key:string,text:string,vars:Record<string,string>={}){
 const id='nova:'+key+':d'+s.day,name=fixedRival(s,R)!.name
 if(!s.inbox.some(m=>m.id===id))s.inbox.push({id,day:s.day,minute:s.minute,channel:'news',from:'system',to:'manager',read:!rivalOpen(s),text:render(text,{라이벌:name,그룹:s.group.name,...vars})??text})
}
/** 순위가 나온 밤: 실제 순위를 적고, 그 주에 고른 대응이 있으면 기사로 돌아온다. */
export function rankNight(s:State,b:Book,us:number,nova:number,from:number,R:Rules){
 const n=b.nova
 if(!n||last(n.ranks)?.day===s.day)return
 const before=last(n.ranks),m=n.moves.find(x=>x.day>=from&&x.day<=s.day)
 n.ranks=[...n.ranks,{day:s.day,us,nova}].slice(-2)
 if(m)news(s,R,'move',script.move[m.kind][!before||us<before.us?'up':'down'],{n:String(us)})
}
/** 밤마다: 다음 날의 주가 바뀌면 한 주를 움직이고, 달라진 것만 알린다. */
export function novaNight(s:State,b:Book,R:Rules){
 if(!rivalOpen(s))for(const m of s.inbox)if(m.id.startsWith('nova:'))m.read=true // 아직 PULSE에 안 보이는 소식은 안 읽음으로 세지 않는다
 const w=weekOf(s.day+1),fresh=(last(b.nova?.weeks??[])?.w??-1)<w,old=!b.nova&&s.day>7
 const n=growNova(s,b,w,R)
 if(!n||!fresh||old)return
 const debut=weekOf(fixedRival(s,R)!.debut),x=last(n.weeks)!,W=R.worldRival
 if(w<debut){if(W.teaser.includes(w))news(s,R,'teaser',script.news.teaser);return}
 if(w===debut)return // 데뷔 소식은 원래 있던 기사가 맡는다
 if(w===n.come-W.comeback.notice)news(s,R,'soon',script.news.soon)
 else if(w===n.come&&x.act==='come')news(s,R,'come',script.news.come)
 else if(x.act==='rest')news(s,R,'tired',script.news.tired)
}
const trend=(now:number,was:number)=>now>was+.5?'오르는 중':now<was-.5?'주춤':'그대로'
/** 라이벌의 다가오는 새 노래가 우리 활동과 겹치는지 */
export function novaOverlap(s:State,R:Rules):boolean{
 const n=s.teamOps?.nova,c=s.activity?.comeback
 return !!n&&c!=null&&n.come*7<c+R.offseason.calendar.activeDays&&(n.come+R.worldRival.comeback.weeks)*7>c
}
export interface RivalBoard{name:string;act:Act;fresh:boolean;us?:number;nova?:number}
/** PULSE 첫 화면의 순위 두 줄. 우리 데뷔 전 · 옛 저장은 undefined */
export function rivalBoard(s:State,R:Rules):RivalBoard|undefined{
 const fx=fixedRival(s,R),x=novaAt(s,s.day),r=last(s.teamOps?.nova?.ranks??[])
 if(!fx||!x||!rivalOpen(s)||s.day<fx.debut)return
 return {name:fx.name,act:x.act,fresh:!r||s.day-r.day<7,us:r?.us,nova:r?.nova}
}
/** 노바 레이블 계정이 직접 올린 것으로 보여 줄 소식(기사로 남는 것은 undefined) */
export function labelPost(s:State,id:string,day:number,R:Rules):{text:string;overlap:boolean}|undefined{
 const kind=id.split(':')[1] as 'soon'|'come'|'tired',fx=fixedRival(s,R)
 if(!id.startsWith('nova:')||!fx||!['soon','come','tired'].includes(kind))return
 const at=weekOf(day+1)
 return {text:render(script.label[kind],{라이벌:fx.name})??'',overlap:kind!=='tired'&&s.teamOps?.nova?.come===at+(kind==='soon'?R.worldRival.comeback.notice:0)&&novaOverlap(s,R)}
}
export function novaLines(s:State,R:Rules):string[]{
 const fx=fixedRival(s,R),n=s.teamOps?.nova,x=novaAt(s,s.day)
 if(!fx||!n||!x)return []
 if(s.day<fx.debut)return [fx.name+' · 데뷔 전 · 공개된 것은 연습 영상뿐이에요.']
 const W=R.worldRival,was=n.weeks.filter(v=>v.w<x.w).slice(-3)[0]??x,r=last(n.ranks)
 const out=[fx.name+' · 이번 주 '+{train:'연습',promo:'홍보',rest:'휴식',come:'새 노래 활동'}[x.act]+' · 실력 '+trend(x.skill,was.skill)+' · 인지도 '+trend(x.fame,was.fame)+(x.tired>=W.rest.at?' · 지쳐 있음':'')]
 const at=weekOf(s.day),left=n.come-at
 if(left>0&&left<=W.comeback.notice)out.push(fx.name+' 새 노래 · '+left+'주 뒤'+(novaOverlap(s,R)?' · 우리 활동과 겹쳐요':''))
 out.push(r?'최근 음악방송 · 우리 '+r.us+'위 · '+fx.name+' '+r.nova+'위':'우리 순위는 데뷔한 뒤 음악방송부터 나와요.')
 return out
}
