import {describe,it,expect} from 'vitest'
import script from '../data/world-work.json'
import {act,newStoryGame,R} from '../src/game'
import {book} from '../src/core/life/shared'
import {entrusted,setEntrust} from '../src/core/life/delegate'
import {bundled,followOf,followText,isGeneral,logLine,markFollow,noteWork,roomFor,slotsToday,takeSlot} from '../src/core/life/workload'
import {checkIncidents,incidentDef,INCIDENTS} from '../src/core/incidents'
import {inEight} from '../src/core/free-eight'
import {has} from '../src/core/story-mark'
import {Rng} from '../src/core/rng'
import {serialize,deserialize} from '../src/core/save'
import type {GameState,Incident} from '../src/core/model'
function start(day=70){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=day;s.phase='night';s.incidents=[];s.cooldown={}
 return s
}
const had=(s:GameState,id:string,day:number)=>s.incidents.push({uid:`i${day}.1:${id}:${s.incidents.length}`,id,members:['T01'],day,minute:1,deadline:0,blocking:false,status:'done',chosen:'x'} as Incident)
const logs=(s:GameState)=>(s.teamOps?.work??[]).map(logLine).join('\n')
describe('반복 업무 줄이기',()=>{
 it('위기 · 기한 · 대표 지시 · 서사 사건은 일반 업무가 아니다',()=>{
  for(const d of INCIDENTS)if(isGeneral(d.id,R)){expect(d.blocking,d.id).toBe(false);expect(d.family,d.id).toBeUndefined();expect(d.press,d.id).toBeUndefined()}
  for(const id of ['sick','opinion_drop','rumor_article','live_slip','variety_offer','birthday','eval_eve','group_silence','part_dispute','duo_request','exit_after','sports_injury','skip_practice'])expect(isGeneral(id,R),id).toBe(false)
  for(const id of R.worldWork.general)expect(incidentDef(id),id).toBeDefined()
 })
 it('일반 업무만 하루 2건 · 주 7건에서 멈추고 나머지는 그대로 열린다',()=>{
  const s=start(73);had(s,'guard_check',73);expect(roomFor(s,'late_night',R)).toBe(true);had(s,'settle_q',73)
  expect(roomFor(s,'late_night',R)).toBe(false);expect(roomFor(s,'opinion_drop',R)).toBe(true);expect(roomFor(s,'ceo_order',R)).toBe(true)
  const t=start(76);for(let i=0;i<7;i++)had(t,'late_night',70+i%5);expect(roomFor(t,'guard_check',R)).toBe(false);t.day=77;expect(roomFor(t,'guard_check',R)).toBe(true)
 })
 it('일주일 안에 같은 유형이 또 오면 묶고, 그날 자리는 비워 둔다',()=>{
  const s=start(73);had(s,'late_night',68);const m=structuredClone(s.members)
  expect(bundled(s,'late_night',R)).toBe(true);expect(slotsToday(s)).toBe(1);expect(s.members).toEqual(m)
  expect(logs(s)).toContain('늦은 밤 안부 1건');takeSlot(s);expect(roomFor(s,'guard_check',R)).toBe(false)
  s.day=75;expect(bundled(s,'late_night',R)).toBe(false);expect(slotsToday(s)).toBe(0)
  had(s,'opinion_drop',74);expect(bundled(s,'opinion_drop',R)).toBe(false)
 })
 it('그 멤버가 처음 꺼내는 개인 이야기는 묶거나 막지 않고, 다시 올 때부터 묶는다',()=>{
  const s=start(20);had(s,'family_call',18);for(let i=0;i<7;i++)had(s,'late_night',14+i%6)
  s.firstWeek08={personal:[],free:true} as never
  expect(inEight(s)).toBe(true);expect(bundled(s,'family_call',R,['T02'])).toBe(false);expect(roomFor(s,'family_call',R,['T02'])).toBe(true)
  expect(bundled(s,'family_call',R,['T01'])).toBe(true);expect(roomFor(s,'family_call',R,['T01'])).toBe(false)
 })
 it('묶인 업무가 있어도 문턱을 넘은 위기 사건은 같은 날 열린다',()=>{
  const s=start(73);had(s,'guard_check',70);s.group.opinion=5;for(const m of s.members)s.rel.mgr[m.id]!.guard=95
  let crisis=false
  for(let i=0;i<40&&!crisis;i++){const t=structuredClone(s);checkIncidents(t,new Rng(i+1),3,R);crisis=t.incidents.some(x=>x.id==='opinion_drop')&&!t.incidents.some(x=>x.id==='guard_check'&&x.day===73)}
  expect(crisis).toBe(true)
 })
 it('연습 불참은 다른 멤버가 며칠 전에 빠졌어도, 일반 업무가 꽉 찬 주에도 따로 열린다',()=>{
  const s=start(73);had(s,'skip_practice',71);for(let i=0;i<7;i++)had(s,'late_night',70+i%3)
  s.cooldown['skip_practice:T01']=76
  for(const m of s.members)m.state.motivation=m.id==='T02'?10:80
  let opened:Incident|undefined
  for(let i=0;i<40&&!opened;i++){const t=structuredClone(s);checkIncidents(t,new Rng(i+1),3,R);opened=t.incidents.find(x=>x.id==='skip_practice'&&x.day===73);expect(t.teamOps?.work?.some(x=>x.id==='skip_practice')??false).toBe(false)}
  expect(opened?.members).toEqual(['T02'])
 })
 it('이미 불참을 묶어 둔 이전 저장의 처리 내역도 읽힌다',()=>{
  const s=start(73);book(s).work=[{day:72,kind:'bundle',id:'skip_practice',n:2}]
  expect(logs(deserialize(serialize(s)))).toContain('불참 보고 2건')
 })
 it('팬레터와 일반 게시물을 따로 맡기고 되돌린다',()=>{
  const s=start(),b=book(s);setEntrust(s,'letters',true);expect([entrusted(b,'letters'),entrusted(b,'posts')]).toEqual([true,false])
  setEntrust(s,'posts',true);setEntrust(s,'letters',false);expect([entrusted(b,'letters'),entrusted(b,'posts')]).toEqual([false,true])
  const t=deserialize(serialize(s));expect(entrusted(t.teamOps,'posts')).toBe(true);setEntrust(t,'posts',false);expect(entrusted(t.teamOps,'posts')).toBe(false)
 })
 it('둘을 함께 맡기던 이전 저장은 그대로 이어진다',()=>{
  const s=start();s.teamOps={numbers:{delegate:1,letters:20},text:{},journal:[]};const t=deserialize(serialize(s))
  expect([entrusted(t.teamOps,'letters'),entrusted(t.teamOps,'posts')]).toEqual([true,true]);setEntrust(t,'posts',false);expect(entrusted(t.teamOps,'letters')).toBe(true)
 })
 it('연습실 비용 · 숙소 · 식단은 지난 답에 따라 해결 · 다시 정하기 · 되돌아온 문제로 갈린다',()=>{
  const s=start();noteWork(s,'budget_cut',[],'report',true,false,R);expect(followOf(s,'budget_cut',[],R)).toBe('settled')
  s.day+=28;expect(followOf(s,'budget_cut',[],R)).toBeUndefined()
  noteWork(s,'budget_cut',[],'night',undefined,false,R);expect(followText(s,'budget_cut',[],R)).toBe(script.follow.budget_cut.renew)
  noteWork(s,'budget_cut',[],'cut',undefined,true,R);expect(followText(s,'budget_cut',[],R)).toBe(script.follow.budget_cut.again)
  noteWork(s,'skip_meal',['T02'],'rule',undefined,false,R);expect(followOf(s,'skip_meal',['T02'],R)).toBe('again');expect(followOf(s,'skip_meal',['T03'],R)).toBeUndefined()
  noteWork(s,'sasaeng',['T01'],'guard',undefined,false,R);expect(followOf(s,'sasaeng',['T03'],R)).toBe('settled')
  s.day+=57;expect(followOf(s,'skip_meal',['T02'],R)).toBeUndefined()
 })
 it('되돌아온 연락과 묶은 일은 이벤트맵에서 이을 수 있게 적힌다',()=>{
  const s=start(72);noteWork(s,'sasaeng',['T01'],'curtain',undefined,false,R);markFollow(s,'sasaeng',['T01'],R);expect(has(s,{ev:'WORK/sasaeng'})).toBe(true)
  noteWork(s,'budget_cut',[],'report',false,false,R);markFollow(s,'budget_cut',[],R);expect(has(s,{ev:'WORK/budget_cut',beat:'again'})).toBe(true)
  had(s,'late_night',70);bundled(s,'late_night',R);expect(has(s,{ev:'WORK/bundle'})).toBe(true)
 })
 it('정한 답은 모두 실제 선택지이고, 되돌아온 글이 있다',()=>{
  for(const [id,map] of Object.entries(R.worldWork.follow)){
   const def=incidentDef(id)!,keys=Object.keys(map).filter(k=>k!=='auto')
   for(const o of def.options)expect(keys.some(k=>k===o.id||o.check&&k.startsWith(o.id+'.')),id+' '+o.id).toBe(true)
   for(const next of new Set(Object.values(map)))if(next!=='settled')expect((script.follow as any)[id][next],id+' '+next).toBeTruthy()
  }
  for(const id of R.worldWork.general)expect((script.digest as any)[id],id).toBeTruthy()
 })
 it('다른 시작 방식의 판에는 적용하지 않는다',()=>{const s=start();s.opening!.flow='normal' as any;had(s,'late_night',72);expect(bundled(s,'late_night',R)).toBe(false);expect(roomFor(s,'late_night',R)).toBe(true)})
 it('맡긴 일 스위치는 하나씩 따로 바뀌고, 둘 다 맡긴 옛 저장도 이어서 바꾼다',()=>{
  const s=start(),b=book(s);s.phase='morning';setEntrust(s,'letters',true)
  expect([entrusted(b,'letters'),entrusted(b,'posts')]).toEqual([true,false]);expect(b.personal).toBeUndefined()
  const lines=b.journal.length;setEntrust(s,'letters',true);expect(b.journal.length).toBe(lines)
  const t=start(),o=book(t);o.numbers.delegate=1;setEntrust(t,'posts',false)
  expect([entrusted(o,'letters'),entrusted(o,'posts')]).toEqual([true,false])
  setEntrust(t,'letters',false);expect(o.numbers.delegate).toBe(0)
 })
})
