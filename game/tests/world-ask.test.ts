import {describe,it,expect} from 'vitest'
import memo from '../data/world-memo.json'
import script from '../data/world-ask.json'
import {act,newStoryGame,R} from '../src/game'
import {book} from '../src/core/life/shared'
import {chooseLife,lifeNight} from '../src/core/life/index'
import {sendMemo} from '../src/core/life/memo'
import {sendAsk,sweepAsk,type AskKind} from '../src/core/life/ask'
import {ensureChat,replyChat,threadOptions} from '../src/core/chat'
import {serialize,deserialize} from '../src/core/save'
import type {GameState} from '../src/core/model'
function start(){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=29;s.phase='night'
 for(const m of s.members)m.state.stamina=80
 ensureChat(s).threads=[]
 return s
}
const all:AskKind[]=['due','boss','weary']
const thread=(s:GameState)=>s.chat!.threads.find(t=>t.life?.startsWith('ask:')&&t.status==='wait')!
const ids=(s:GameState)=>threadOptions(s,thread(s)).map(o=>o.id)

describe('밤 LINK에서 답하는 약속 · 대표의 질문 · 회복 동행',()=>{
 it('용건이 없으면 오지 않는다',()=>{expect(sendAsk(start(),R,all)).toBe(false)})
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
 it('네 사람 모두 고를 수 있는 행동마다 답이 있다',()=>{
  for(const row of Object.values(script.members)){
   for(const text of [row.promise,row.due.keep,row.due.move,row.weary.care])expect(text.length).toBeGreaterThan(0)
  }
 })
 it('저녁을 이미 썼으면 만남은 고를 수 없고, 미룬 답은 잃는 것이 없다',()=>{
  const s=start(),b=book(s);b.numbers.dueT02=29;sendAsk(s,R,all);b.personal=29
  expect(ids(s)).toEqual(['ask-later']);const rel=structuredClone(s.rel.mgr.T02)
  expect(replyChat(s,thread(s).id,'ask-keep',R)).toBe(false);expect(replyChat(s,thread(s).id,'ask-later',R)).toBe(true)
  expect(s.rel.mgr.T02).toEqual(rel)
 })
 it('저장을 다시 열어도 답할 수 있고, 떠난 멤버의 연락은 닫는다',()=>{
  let s=start();book(s).numbers.dueT03=30;sendAsk(s,R,all);s=deserialize(serialize(s))
  expect(sendAsk(s,R,all)).toBe(false);expect(ids(s)).toHaveLength(3)
  const t=thread(s);s.members=s.members.filter(m=>m.id!=='T03');sweepAsk(s,R);expect(t.status).toBe('ignored')
 })
 it('지친 밤에 약속을 잡으면 사흘 안에 만날 시간을 먼저 묻는다',()=>{
  const s=start(),b=book(s);s.members[1]!.state.stamina=30;sendAsk(s,R,all)
  expect(ids(s)).toEqual(['ask-care','ask-promise','ask-later'])
  expect(replyChat(s,thread(s).id,'ask-promise',R)).toBe(true);expect(b.numbers.dueT02).toBe(32);expect(b.personal).toBeUndefined()
  s.day=30;expect(sendAsk(s,R,['due'])).toBe(false);s.day=31;expect(sendAsk(s,R,['due'])).toBe(true)
 })
 it('만날 시간을 묻지 못한 약속은 어긴 것으로 보지 않는다',()=>{
  const s=start(),b=book(s);b.numbers.dueT01=29;b.numbers.byLinkT01=1;const rapport=s.rel.mgr.T01!.rapport
  lifeNight(s,R);expect(b.numbers.dueT01).toBe(30);expect(b.memos??[]).toEqual([])
  for(s.day=30;s.day<40;s.day++)lifeNight(s,R)
  expect(b.numbers.dueT01).toBeUndefined();expect(s.rel.mgr.T01!.rapport).toBe(rapport);expect(b.numbers.missT01).toBeUndefined()
  b.numbers.dueT01=41;s.day=40;expect(sendAsk(s,R,['due'])).toBe(true);s.day=41;lifeNight(s,R)
  expect(b.memos!.map(m=>m.kind)).toEqual(['broken'])
 })
 it('비밀을 들은 지 4일 뒤 대표가 한 번 묻고, 말하면 그 멤버가 먼저 안다',()=>{
  for(const key of ['hold','tell'] as const){
   const s=start(),b=book(s);chooseLife(s,'T20','promise',R);chooseLife(s,'T20','keep',R)
   s.day=32;expect(sendAsk(s,R,['boss'])).toBe(false);s.day=33;expect(sendAsk(s,R,['boss'])).toBe(true)
   const t=thread(s),r=s.rel.mgr.T20!.rapport;expect(t.room).toBe('ceo');expect(ids(s)).toEqual(['ask-hold','ask-tell'])
   expect(replyChat(s,t.id,'ask-'+key,R)).toBe(true)
   expect(b.text.secretT20).toBe(key==='hold'?'비공개':'공유됨');expect(s.rel.mgr.T20!.rapport).toBe(key==='hold'?r:r-10)
   expect(b.memos!.map(m=>m.kind)).toEqual(key==='hold'?['kept']:['kept','leak'])
   s.day=34;expect(sendAsk(s,R,['boss'])).toBe(false)
   s.checkpoint.day=90;s.day=36
   if(key==='tell'){expect(sendMemo(s,R)).toBe(true);expect(s.chat!.threads.at(-1)!.lines.map(l=>l.text)).toEqual(memo.open.quiet.leak.T20)}
  }
 })
 it('같은 약속을 지킨 판과 어긴 판은 뒤에 오는 말이 다르다',()=>{
  const say=(keep:boolean)=>{
   const s=start(),b=book(s);s.checkpoint.day=200;chooseLife(s,'T01','promise',R);s.day=31;sendAsk(s,R,['due'])
   if(keep)replyChat(s,thread(s).id,'ask-keep',R)
   s.day=32;lifeNight(s,R);b.personal=undefined
   for(s.day=33;s.day<60;s.day++){sweepAsk(s,R);if(sendMemo(s,R))return s.chat!.threads.at(-1)!.lines.map(l=>l.text)}
   return []
  }
  expect(say(true)).toEqual(memo.open.quiet.kept.T01);expect(say(false)).toEqual(memo.open.quiet.broken.T01)
 })
 it('옛 저장에서 기다리던 약속은 물어보기 전에는 어긴 것이 아니다',()=>{
  const old=start();book(old).numbers.dueT02=30;const j=JSON.parse(serialize(old)),st=j.state??j
  st.version=40;const s=deserialize(JSON.stringify(j));expect(s.version).toBe(41)
  s.day=31;lifeNight(s,R);expect(book(s).numbers.missT02).toBeUndefined();expect(book(s).memos??[]).toEqual([])
  expect(book(s).numbers.dueT02).toBe(32);expect(sendAsk(s,R,['due'])).toBe(true)
 })
})
