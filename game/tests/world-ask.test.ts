import {describe,it,expect} from 'vitest'
import script from '../data/world-ask.json'
import {act,newStoryGame,R} from '../src/game'
import {book} from '../src/core/life/shared'
import {chooseLife,lifeNight,views} from '../src/core/life/index'
import {sendAsk,sweepAsk,type AskKind} from '../src/core/life/ask'
import {cracked} from '../src/core/life/bond'
import {ensureChat,replyChat,threadOptions} from '../src/core/chat'
import {serialize,deserialize} from '../src/core/save'
import type {GameState} from '../src/core/model'
import {memberNow} from '../src/ui/night-moon-view'
function start(){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=29;s.phase='night'
 for(const m of s.members)m.state.stamina=80
 ensureChat(s).threads=[]
 return s
}
const all:AskKind[]=['due','case','weary']
const thread=(s:GameState)=>s.chat!.threads.find(t=>t.life?.startsWith('ask:')&&t.status==='wait')!
const ids=(s:GameState)=>threadOptions(s,thread(s)).map(o=>o.id)

describe('밤 LINK에서 답하는 면담 · 약속 · 회복 동행',()=>{
 it('용건이 없으면 오지 않는다',()=>{expect(sendAsk(start(),R,all)).toBe(false)})
 it('불참 면담: LINK로 답한 결과가 운영 창에서 고른 결과와 같다',()=>{
  for(const key of ['absRest','absTalk'] as const){
   const s=start();book(s).text.caseT01='지난 벌점';const w=structuredClone(s)
   expect(sendAsk(s,R,all)).toBe(true);expect(ids(s)).toEqual(['ask-absRest','ask-absTalk','ask-later'])
   expect(replyChat(s,thread(s).id,'ask-'+key,R)).toBe(true)
   expect(chooseLife(w,'T01',key,R)).toBe(true)
   expect(s.rel.mgr).toEqual(w.rel.mgr);expect(s.members.map(m=>m.state)).toEqual(w.members.map(m=>m.state))
   expect(s.teamOps!.personal).toBe(29);expect(s.teamOps!.text.caseT01).toBeUndefined()
   expect(chooseLife(s,'T01','visit',R)).toBe(false)
  }
 })
 it('약속은 마감 전날부터 한 번 묻고, 미루면 새 날짜에 다시 묻는다',()=>{
  const s=start(),b=book(s);b.numbers.dueT20=31
  expect(sendAsk(s,R,all)).toBe(false);s.day=30;expect(sendAsk(s,R,all)).toBe(true)
  expect(ids(s)).toEqual(['ask-keep','ask-move','ask-later'])
  expect(replyChat(s,thread(s).id,'ask-move',R)).toBe(true);expect(b.numbers.dueT20).toBe(33)
  expect(b.personal).toBeUndefined();expect(sendAsk(s,R,all)).toBe(false)
  s.day=32;expect(sendAsk(s,R,all)).toBe(true);expect(ids(s)).toEqual(['ask-keep','ask-later'])
  const kept=s.rel.mgr.T20!.promisesKept??0
  expect(replyChat(s,thread(s).id,'ask-keep',R)).toBe(true)
  expect(s.rel.mgr.T20!.promisesKept).toBe(kept+1);expect(b.numbers.dueT20).toBeUndefined()
 })
 it('회복 동행은 가장 지친 한 사람, 팀에서 7일에 한 번',()=>{
  const s=start();s.members[1]!.state.stamina=44;s.members[2]!.state.stamina=30
  expect(sendAsk(s,R,all)).toBe(true);expect(thread(s).room).toBe(s.members[2]!.id)
  expect(replyChat(s,thread(s).id,'ask-care',R)).toBe(true);expect(s.members[2]!.state.stamina).toBe(50)
  s.day=35;expect(sendAsk(s,R,all)).toBe(false);s.day=36;expect(sendAsk(s,R,all)).toBe(true)
 })
 it('저녁을 이미 썼으면 만남은 고를 수 없고, 답하지 않아도 관계와 사정이 그대로다',()=>{
  const s=start(),b=book(s);b.text.caseT02='x';sendAsk(s,R,all)
  chooseLife(s,'T01','alone',R);expect(ids(s)).toEqual(['ask-later'])
  expect(replyChat(s,thread(s).id,'ask-absTalk',R)).toBe(false)
  const rel=structuredClone(s.rel.mgr.T02);lifeNight(s,R);s.day=31;sweepAsk(s,R)
  expect(thread(s)).toBeUndefined();expect(s.rel.mgr.T02).toEqual(rel);expect(b.text.caseT02).toBe('x')
  s.day=35;expect(sendAsk(s,R,all)).toBe(false);s.day=36;expect(sendAsk(s,R,all)).toBe(true)
 })
 it('저장을 다시 열어도 답할 수 있고, 운영 창에서 먼저 풀면 연락이 닫힌다',()=>{
  let s=start();book(s).text.caseT03='x';sendAsk(s,R,all);s=deserialize(serialize(s))
  expect(sendAsk(s,R,all)).toBe(false);expect(ids(s)).toHaveLength(3)
  chooseLife(s,'T03','absRest',R);expect(threadOptions(s,thread(s))).toEqual([]);sweepAsk(s,R);expect(thread(s)).toBeUndefined()
 })
 it('떠난 멤버의 연락은 닫는다',()=>{
  const s=start();book(s).text.caseT03='x';sendAsk(s,R,all);const t=thread(s)
  s.members=s.members.filter(m=>m.id!=='T03');sweepAsk(s,R);expect(t.status).toBe('ignored')
 })
 it('네 사람 모두 고를 수 있는 행동마다 답이 있다',()=>{
  for(const row of Object.values(script.members)){
   for(const text of [row.case.absRest,row.case.absTalk,row.due.keep,row.due.move,row.weary.care])expect(text.length).toBeGreaterThan(0)
  }
 })
})
describe('HOME 밤의 근황',()=>{
 it('답을 기다리는 말, 약속, 깊은 갈등, 있는 곳 순으로 보인다',()=>{
  const s=start(),b=book(s),p=s.rel.pairs['T01|T03']!
  expect(memberNow(s,R,'T01',false)).toMatchObject({tone:'plain'})
  expect(memberNow(s,R,'T01',true)).toBeUndefined()
  p.crack=62;expect(cracked(s,R)).toEqual([p])
  expect(memberNow(s,R,'T01',true)).toEqual({text:'도하와 갈등이 깊어요',tone:'rift'})
  b.numbers.dueT01=30;expect(memberNow(s,R,'T01',false)?.text).toBe('내일 만나기로 했어요')
  delete b.numbers.dueT01;b.text.caseT01='x';sendAsk(s,R,['case'])
  expect(memberNow(s,R,'T01',false)).toEqual({text:'할 말이 있대요',tone:'ask'})
  expect(views(s,'T01',R).length).toBeGreaterThan(0)
 })
 it('옛 진행 방식의 저장에는 근황을 넣지 않는다',()=>{
  const s=start();s.opening!.flow=undefined as never
  expect(memberNow(s,R,'T01',false)).toBeUndefined();expect(cracked(s,R)).toEqual([])
 })
})
