import type {GameState as State,MgrRel} from './model'
import type {Rules} from './config'
import {applyEvent} from './events'

export interface History {
 days:number[]; weekly?:{week:number;a:number;t:number;g:number}; planDay?:number; kept?:boolean; done?:boolean; invite?:number; last?:number; sj?:number; since?:number; broken?:number
}
export interface Desk {
 review?:{step:number;due:number}; personal?:{day:number;id:string}[]; used?:number; log:string[]; trained?:number[]; room?:{day:number;base:number;cut:boolean;result?:string;until?:number}
 cases:Record<string,{day:number;mode:string;closed?:boolean}>
}
export function desk(s:State):Desk{return s.desk??={log:[],cases:{}}}
export function record(s:State,msg:string){
 const d=desk(s);d.log.unshift('D'+(s.day+1)+' · '+msg);d.log.length=Math.min(16,d.log.length)
}
export const active=(s:State)=>s.opening?.flow==='fixed4'&&s.company.debutDay==null
export function gain(s:State,stamina:number,skill:number){
 if(!active(s))return 1
 const room=s.desk?.room
 const factor=room?.until&&s.day<room.until?(room.result==="전용 계약"?1.1:.94):1
 if(s.day<28)return factor
 return factor*(stamina<=20?.25:stamina<=40?.6:stamina<=60?.85:1)*(skill>=85?.25:skill>=70?.45:skill>=55?.7:1)
}
export const mean=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/Math.max(1,xs.length)
export function exam(s:State,step=s.opening?.step??0){
 const ms=s.members, cores=ms.map(({skills:k})=>(k.vocal+k.dance+k.rap)/3)
 const core=mean(cores), low=Math.min(...cores), stamina=Math.min(...ms.map(m=>m.state.stamina))
 const live=mean(ms.map(({skills:k})=>.6*k.vocal+.4*k.stage))
 const sync=mean(ms.map(({skills:k})=>k.dance))*.75+.25*mean(Object.values(s.rel.pairs).filter(p=>ms.some(m=>m.id===p.a)&&ms.some(m=>m.id===p.b)).map(p=>p.combi))
 const show=mean(ms.map(({skills:k})=>k.stage))
 const score=step===0?core:step===1?.30*core+.35*live+.35*sync:.35*core+.2*live+.15*sync+.30*show
 const gates:[string,number,number][]=step===0?[['개인 최저',low,16]]:step===1?[['라이브',live,22],['호흡',sync,22]]:[['무대',show,21],['라이브',live,24],['호흡',sync,24]]
 gates.push(['최저 체력',stamina,21])
 const target=[23.5,26,30][Math.min(2,step)]!,avg=score
 const miss=gates.filter(([,v,t])=>v<t)
 const review=avg>=target-2&&miss.length<=1&&miss.every(([k,v,t])=>v>=t-(k==='최저 체력'?10:5))
 const detail=gates.map(([k,v,t])=>k+' '+Math.floor(v*10)/10+'/'+t+(v<t?' ↓':'')).join(' · ')
 return {avg,target,detail,ok:!miss.length,review}
}
export function touch(r:MgrRel,day:number){
 const h:History=r.story??={days:[]}
 if(!h.days.includes(day)){h.days.push(day);if(h.days.length>28)h.days.shift()}
}
export function intimacy(r:MgrRel){
 const h=r.story
 const n=h?.days.length??0
 const a=r.chemi,t=r.rapport,g=r.guard
 if(a>=68&&t>=75&&g<=20&&n>=18&&h?.kept&&h.done)return 5
 if(a>=50&&t>=60&&g<=30&&n>=12&&h?.kept)return 4
 if(a>=40&&t>=40&&g<=45&&n>=8)return 3
 if(a>=25&&t>=25&&g<=65&&n>=5)return 2
 return a>=12&&t>=10&&g<=85&&n>=2?1:0
}
export const names=['낯선 사이','안면 있는 사이','익숙한 사이','편한 사이','의지하는 사이','깊은 유대']
export function checkIn(s:State,id:string){
 const m=s.members.find(x=>x.id===id),r=s.rel.mgr[id]
 if(!m||!r||m.name.includes('승재')||r.story?.sj)return ''
 const visits=(s.desk?.personal??[]).filter(x=>x.day>s.day-7)
 const sj=s.members.find(x=>x.name.includes('승재'))
 if(m.name.includes('준희')&&sj&&visits.filter(v=>v.id===sj.id).length>=3&&!visits.some(v=>v.id===id))return r.rapport>=30?'“제 역할도 같이 생각해 주실래요?”':'트레이너가 준희와의 면담을 요청했다'
 if(intimacy(r)>=4)return '“다음 무대에서 제가 해 보고 싶은 게 있어요.”'
 return ''
}
export function visit(s:State,id:string,choice:string,R:Rules){
 const m=s.members.find(m=>m.id===id),r=s.rel.mgr[id],d=desk(s)
 if(!m||!r||d.used===s.day||!active(s))return
 const h:History=r.story??={days:[]}
 let a=2,t=1,g=-1,cost=0,stamina=0,msg='안부를 나눴다'
 if(h.invite!==undefined){
  if(choice!=='walk'||s.day>h.invite)return
  delete h.invite;h.kept=true;t=4;g=-2;msg='약속대로 함께 걸었다'
 }else if(choice==='ask'&&s.day-(h.planDay??-8)>=7&&intimacy(r)>=3&&!Object.values(s.rel.mgr).some(x=>x.story?.invite!==undefined)){
  h.planDay=s.day;h.invite=s.day+(s.day%7===4?3:1);msg='다음 평일 산책 약속 · D'+(h.invite+1);a=t=g=0
 }else if(choice==='meal'&&s.company.balance>=20000&&s.day-(h.last??-8)>=7){
  cost=-20000;a=4;t=2;g=-2;msg='같이 저녁을 먹었다'
 }else if(choice==='role'&&checkIn(s,id)){
  h.sj=1;h.since=s.day;t=3;g=-3;msg='팀에서 맡고 싶은 역할을 들었다. 이틀 뒤 다시 만나기로 했다.'
 }else if(choice==='listen'&&m.name.includes('승재')&&!h.sj&&s.day>=14&&intimacy(r)>=2&&m.state.stamina<=40){
  h.sj=1;h.since=s.day;t=4;g=-3;msg='“연습을 더 안 하면 저만 뒤처질까 봐요.”'
 }else if(choice==='rest'&&h.sj===1&&s.day>=(h.since??0)+2){
  h.sj=2;h.since=s.day;stamina=12;t=3;msg='“그날 이야기 기억하셨어요?” 함께 쉬었다'
 }else if((choice==='private'||choice==='team')&&h.sj===2&&s.day>=(h.since??0)+4&&r.rapport>=50&&r.guard<=40){
  h.sj=3;h.done=true;t=choice==='private'?5:3;g=-4;msg=choice==='private'?'둘만의 연습 노트를 만들었다':'동의를 받고 팀원들과 동작을 맞췄다'
  if(choice==='team')for(const p of Object.values(s.rel.pairs))if([p.a,p.b].includes(id))p.combi=Math.min(100,p.combi+1)
 }else if(choice!=='hi'||h.days.includes(s.day))return
 if(choice==='hi'||choice==='meal'){
 const week=Math.floor(s.day/7)
 if(h.weekly?.week!==week)h.weekly={week,a:0,t:0,g:0}
 const w=h.weekly
 a=Math.min(a,6-w.a);t=Math.min(t,6-w.t);g=Math.max(g,w.g-5)
 if(!a&&!t&&!g){record(s,'이번 주 일반 교류 한도에 도달했습니다. 비용은 들지 않았습니다.');return}
 w.a+=a;w.t+=t;w.g-=g;if(choice==='meal')h.last=s.day
 }
 d.used=s.day
 if(a||t){
 touch(r,s.day)
 d.personal=[...(d.personal??[]).filter(v=>v.day>s.day-7),{day:s.day,id}]
 }
 applyEvent(s,{id:'desk:'+s.day,day:s.day,minute:s.minute,kind:'evening',contacts:[{kind:'mgr',member:id,axis:'rapport'}],memories:[],deltas:[
 {kind:'mgr',member:id,axis:'chemi',by:a},{kind:'mgr',member:id,axis:'rapport',by:t},{kind:'mgr',member:id,axis:'guard',by:g},
 ...(cost?[{kind:'company' as const,key:'balance' as const,by:cost,cat:'식비'}]:[]),
 ...(stamina?[{kind:'state' as const,member:id,stat:'stamina' as const,by:stamina}]:[])
 ]},R)
 record(s,m.name+' · '+msg)
}
export function settleNight(s:State,R:Rules){
 if(!active(s))return
 for(const m of s.members){
 const r=s.rel.mgr[m.id];if(!r)continue
 const h=r.story
 if(h?.invite!==undefined&&s.day>=h.invite){
 delete h.invite;r.chemi=Math.max(0,r.chemi-3);r.rapport=Math.max(0,r.rapport-6);r.guard=Math.min(100,r.guard+5)
 record(s,m.name+' · 산책 약속을 놓쳤다. 신뢰 −6')
 }
 }
 const d=desk(s),room=d.room
 if(d.review&&s.day>=d.review.due){
 const check=exam(s,d.review.step)
 const passed=check.ok&&check.avg>=check.target
 s.company.trust=Math.max(0,Math.min(100,s.company.trust+(passed?3:-2)))
 record(s,'보완 심사 '+(passed?'통과 · 신뢰 +3':'미달 · 신뢰 −2')+' · '+check.detail)
 delete d.review
 }
 if(room&&!room.result&&s.day>=room.day){
 if(exam(s,1).avg>=room.base+(room.cut?0:.9)){
 room.result='승인';s.company.trust=Math.min(100,s.company.trust+3);record(s,'연습실 약속 이행 · 대표 신뢰 +3')
 }else{room.result='협상';record(s,'연습실 성과 미달 · 계약 방식을 선택하세요')}
 }
 for(const [id,c] of Object.entries(d.cases)){
 if(c.closed||s.day<c.day)continue
 const m=s.members.find(x=>x.id===id)
 if(!m||m.state.stamina>40&&m.state.motivation>30){c.closed=true;record(s,(m?.name??id)+' · 불참 사유 해결')}
 else if(s.day>=c.day+4)follow(s,id,'rest',R)
 }
}
export function follow(s:State,id:string,action:string,R:Rules){
 const d=desk(s),room=d.room,c=d.cases[id]
 if(id==='room'){
 if(room?.result!=='협상'||!['share','own'].includes(action))return
 if(action==='own'&&s.company.balance<240000)return
 room.result=action==='share'?'공동 사용':'전용 계약';room.until=s.day+28
 }else{
 if(!c||c.closed||s.day<c.day||!['rest','coach'].includes(action)||action==='coach'&&s.company.balance<30000)return
 c.closed=true
 }
 const by=action==='own'?-240000:action==='coach'?-30000:action==='share'?120000:0
 applyEvent(s,{id:'follow:'+id+':'+s.day,day:s.day,minute:s.minute,kind:'followup',contacts:[],memories:[],deltas:[
 ...(by?[{kind:'company' as const,key:'balance' as const,by,cat:'운영'}]:[]),
 ...(id==='room'?[]:[{kind:'state' as const,member:id,stat:'stamina' as const,by:action==='rest'?20:12},{kind:'state' as const,member:id,stat:'motivation' as const,by:action==='coach'?12:4},{kind:'mgr' as const,member:id,axis:'rapport' as const,by:action==='coach'?2:0}])
 ]},R)
 record(s,id==='room'?room!.result!:(s.members.find(m=>m.id===id)?.name??id)+(action==='coach'?' · 상담 완료':' · 휴식 보장'))
}
