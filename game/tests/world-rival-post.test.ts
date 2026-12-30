import {describe,it,expect} from 'vitest'
import {act,newStoryGame,R} from '../src/game'
import {TEST_FIXTURE} from '../src/core/config'
import {ensureActivity} from '../src/core/activity'
import {book} from '../src/core/life/shared'
import {chooseLife} from '../src/core/life/index'
import {novaNight,rivalBoard,rivalOpen} from '../src/core/life/nova'
import {replyRival,replyWho,rivalReplies} from '../src/core/life/rival-post'
import {newsItems} from '../src/core/pulse-stream'
import {ensureFeed,officialLeft,postOfficial} from '../src/core/feed'
import {deserialize,serialize} from '../src/core/save'
const F={...TEST_FIXTURE,calendar:{...TEST_FIXTURE.calendar,comebacks:[84],day0Weekday:0}}
function start(){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.phase='night';return s
}
function live(){
 const s=start();for(;s.day<84;s.day++)novaNight(s,book(s),R)
 s.calendar=F.calendar;s.company.debutDay=84;ensureActivity(s,R,F);s.phase='night';s.minute=1140
 for(const m of s.members)m.state.stamina=80
 return s
}
describe('PULSE의 경쟁 팀 · 순위 대응은 우리 데뷔 뒤에만',()=>{
 it('데뷔 전에는 글 줄 · 순위 · 대응이 없고 안 읽음도 남지 않는다',()=>{
  const s=start();for(;s.day<83;s.day++)novaNight(s,book(s),R)
  expect(s.inbox.some(m=>m.id.startsWith('nova:'))).toBe(true)
  expect(s.inbox.filter(m=>m.id.startsWith('nova:')&&!m.read)).toEqual([])
  expect(newsItems(s).some(x=>x.id.startsWith('nova:'))).toBe(false)
  expect(rivalOpen(s)).toBe(false);expect(rivalBoard(s,R)).toBeUndefined();expect(rivalReplies(s,R,'group').list).toEqual([])
  s.company.debutDay=84;expect(rivalOpen(s)).toBe(false);s.day=84;expect(rivalOpen(s)).toBe(true)
  // 데뷔 뒤에도 데뷔 전 소식이 새로 올라오지 않는다
  expect(newsItems(s).some(x=>x.id.startsWith('nova:'))).toBe(false)
 })
 it('공식 글 하나로 글과 대응이 함께 나가고, 효과는 저녁 행동과 같다',()=>{
  for(const id of ['collab','own','focus'] as const){
   const s=live(),w=live(),who=replyWho(s,'m:T03')!
   expect(who.id).toBe('T03');expect(rivalReplies(s,R,'m:T03').list.map(x=>x.id)).toEqual(['collab','own','focus'])
   expect(replyRival(s,R,'m:T03',id,'night')).toBeNull()
   // 공식 글 자체의 보상(최신 main)은 두 쪽에 똑같이 주고, 대응의 효과만 견준다
   expect(postOfficial(w,R,'m:T03','plain','night')).toBeNull();expect(chooseLife(w,'T03',id,R)).toBe(true)
   expect(s.members.map(m=>m.state)).toEqual(w.members.map(m=>m.state));expect(s.teamOps!.nova).toEqual(w.teamOps!.nova)
   expect([s.group.popularity,s.group.fandom]).toEqual([w.group.popularity,w.group.fandom])
   expect(s.feed!.posts.at(-1)!.text).toBeTruthy();expect(officialLeft(s,R)).toBe(0);expect(s.teamOps!.personal).toBe(84)
   const t=deserialize(serialize(s));t.day=85;t.phase='night';expect(rivalReplies(t,R,'group').list).toEqual([])
  }
 })
 it('단체 사진은 체력이 가장 많은 멤버가 맡는다',()=>{
  const s=live();s.members[2]!.state.stamina=95;expect(replyWho(s,'group')!.id).toBe(s.members[2]!.id)
 })
 it('저녁을 이미 썼거나 글을 올릴 수 없으면 아무것도 바뀌지 않는다',()=>{
  const s=live();chooseLife(s,'T01','alone',R);ensureFeed(s,R);const a=serialize(s)
  expect(rivalReplies(s,R,'group').spent).toBe(true);expect(replyRival(s,R,'group','own','night')).toBeTruthy();expect(serialize(s)).toBe(a)
  const t=live();t.minute=1400;ensureFeed(t,R);const b=serialize(t);expect(replyRival(t,R,'group','own','night')).toBeTruthy();expect(serialize(t)).toBe(b)
  t.phase='morning';t.minute=600;expect(rivalReplies(t,R,'group').list).toEqual([])
 })
})
