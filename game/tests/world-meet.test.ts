// 만남은 초대로 오든 직접 찾아가든 하루 한 번 · 발생 ID 하나(3단계 통과 기준)
import {describe,it,expect} from 'vitest'
import {act,newStoryGame,R} from '../src/game'
import {book} from '../src/core/life/shared'
import {chooseLife,lifeNight} from '../src/core/life/index'
import {inviter,sendInvite} from '../src/core/life/invite'
import {spotOptions,startVisit,sweepSpot,visitOption} from '../src/core/life/place'
import {ensureChat,replyChat,threadOptions} from '../src/core/chat'
import {pulseLinkLife} from '../src/core/link-life'
import {weekendInvite} from '../src/core/weekend'
import {serialize,deserialize} from '../src/core/save'
import type {GameState} from '../src/core/model'
function start(day=29){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=day;s.phase='night'
 for(const m of s.members){m.state.stamina=80;s.rel.mgr[m.id]!.rapport=40}
 ensureChat(s).threads=[]
 return s
}
const meets=(s:GameState)=>s.processed.filter(x=>/^life\/(meet|visit|invite)\//.test(x))
describe('만남 한 번에 효과 한 번',()=>{
 it('초대를 받은 밤에 다른 멤버를 찾아가면 수락은 사라지고 효과는 한 번이다',()=>{
  const s=start();sendInvite(s,R);const v=s.teamOps!.invite!,other=s.members.find(m=>m.id!==v.member)!.id
  // 초대한 멤버의 방에는 답이 먼저다
  expect(visitOption(s,v.member,R)).toBeUndefined()
  expect(startVisit(s,R,other)).toBeDefined();expect(meets(s)).toEqual(['life/meet/29'])
  const t=s.chat!.threads.find(t=>t.id===v.thread)!
  expect(threadOptions(s,t).map(o=>o.id)).toEqual(['meet-later','meet-no']);expect(replyChat(s,t.id,'meet-yes',R)).toBe(false)
  expect(startVisit(s,R,s.members.at(-1)!.id)).toBeUndefined();expect(meets(s)).toHaveLength(1)
 })
 it('초대에 답해 만난 밤에는 찾아갈 수 없다',()=>{
  const s=start();sendInvite(s,R);const v=s.teamOps!.invite!
  expect(replyChat(s,v.thread,'meet-yes',R)).toBe(true);expect(meets(s)).toEqual(['life/meet/29'])
  for(const m of s.members)expect(startVisit(s,R,m.id)).toBeUndefined()
  expect(meets(s)).toHaveLength(1);expect(s.rel.mgr[v.member]!.sharedDays).toBe(1)
 })
 it('내일로 미룬 멤버를 그날 찾아가 만나면 다음 날 다시 묻지 않는다',()=>{
  const s=start();sendInvite(s,R);const v=s.teamOps!.invite!
  replyChat(s,v.thread,'meet-later',R);expect(startVisit(s,R,v.member)).toBeDefined()
  expect(s.teamOps!.invite).toBeUndefined();lifeNight(s,R);s.day++;s.chat!.life={used:[],invitation:'accepted'}
  const n=s.chat!.threads.filter(t=>t.life?.startsWith('meet:')).length
  pulseLinkLife(s,R,'night');expect(s.chat!.threads.filter(t=>t.life?.startsWith('meet:')&&t.room===v.member)).toHaveLength(n)
 })
 it('찾아가면 그 방에 장면이 이어지고, 저장을 다시 열어도 답은 한 번이다',()=>{
  let s=start();const id='T02',o=visitOption(s,id,R)!
  expect(o.label).toMatch(/에서 만나기$/);const chemi=s.rel.mgr[id]!.chemi+s.rel.mgr[id]!.rapport
  const t=startVisit(s,R,id)!;expect(t.lines[0]!.from).toBe('manager');expect(t.status).toBe('wait')
  expect(s.rel.mgr[id]!.chemi+s.rel.mgr[id]!.rapport).toBeGreaterThan(chemi)
  s=deserialize(serialize(s));const u=s.chat!.threads.find(x=>x.id===t.id)!
  expect(spotOptions(s,u,R).map(x=>x.id)).toEqual(['spot-ask','spot-talk'])
  expect(replyChat(s,u.id,'spot-talk',R)).toBe(true);expect(replyChat(s,u.id,'spot-ask',R)).toBe(false)
  expect(s.processed.filter(x=>x==='life/meet-talk/29')).toHaveLength(1);expect(book(s).text.placeNext).toContain(id)
 })
 it('고르지 않고 하루가 지나면 불이익 없이 닫힌다',()=>{
  const s=start(),t=startVisit(s,R,'T01')!,rel=structuredClone(s.rel.mgr.T01);s.day++;sweepSpot(s)
  expect(t.status).toBe('done');expect(s.rel.mgr.T01).toEqual(rel)
 })
 it('이레 동안 네 번까지만 효과가 줄어들며 들어가고, 다섯째는 갈 수 없다',()=>{
  const s=start(28),rates=[]
  for(let i=0;i<5;i++,s.day++){const o=visitOption(s,'T03',R)!;rates.push(o.rate);const t=startVisit(s,R,'T03');if(t)replyChat(s,t.id,'spot-ask',R)}
  expect(rates).toEqual([1,.8,.5,.2,0]);expect(meets(s)).toHaveLength(4);expect(book(s).personal).toBe(31)
 })
 it('주말 밤에는 묻지도 찾아가지도 않고, 주말 약속을 물은 금요일에는 멤버 제안을 겹치지 않는다',()=>{
  for(const day of [33,34]){const s=start(day);expect(inviter(s,R)).toBeUndefined();expect(visitOption(s,'T01',R)).toBeUndefined()}
  const s=start(32);s.firstWeek08={personal:[],free:true} as never
  expect(!!weekendInvite({...s,phase:'morning'},R)).toBe(true);expect(inviter(s,R)).toBeUndefined()
  s.day=31;expect(inviter(s,R)).toBeDefined()
 })
 it('따로 잡은 약속을 지킨 밤에도 저녁은 한 번이다',()=>{
  const s=start();chooseLife(s,'T20','promise',R);expect(chooseLife(s,'T20','keep',R)).toBe(true)
  expect(startVisit(s,R,'T01')).toBeUndefined();expect(inviter(s,R)).toBeUndefined()
 })
})
