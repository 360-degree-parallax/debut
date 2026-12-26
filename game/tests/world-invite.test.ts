import {describe,it,expect} from 'vitest'
import script from '../data/world-invite.json'
import {act,newStoryGame,R} from '../src/game'
import {book,val} from '../src/core/life/shared'
import {chooseLife,lifeNight,views} from '../src/core/life/index'
import {inviter,sendInvite,sweepInvite} from '../src/core/life/invite'
import {ensureChat,replyChat,threadOptions} from '../src/core/chat'
import {pulseLinkLife} from '../src/core/link-life'
import {serialize,deserialize} from '../src/core/save'
import type {GameState} from '../src/core/model'
import {simulateWorld} from './world-sim'
function start(){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=29;s.phase='night'
 for(const m of s.members){m.state.stamina=80;s.rel.mgr[m.id]!.rapport=40}
 ensureChat(s).threads=[]
 return s
}
const thread=(s:GameState)=>s.chat!.threads.find(t=>t.id===s.teamOps!.invite!.thread)!
const ids=(s:GameState)=>threadOptions(s,thread(s)).map(o=>o.id)
function ask(s=start()){expect(sendInvite(s,R)).toBe(true);return s}

describe('멤버가 먼저 제안하는 만남',()=>{
 it('2주차부터, 신뢰 35 이상이거나 함께한 날이 3일 이상일 때만',()=>{
  const s=start();s.day=6;expect(inviter(s,R)).toBeUndefined();s.day=7;expect(inviter(s,R)).toBeDefined()
  for(const m of s.members)s.rel.mgr[m.id]!.rapport=34
  expect(inviter(s,R)).toBeUndefined()
  s.rel.mgr.T03!.sharedDays=3
  expect(inviter(s,R)?.id).toBe('T03')
 })
 it('가장 오래 못 본 멤버가 먼저, 목표가 진행 중이면 그 이야기로 부른다',()=>{
  const s=start();for(const m of s.members)s.rel.mgr[m.id]!.sharedLast=27
  s.rel.mgr.T20!.sharedLast=12
  expect(inviter(s,R)).toMatchObject({id:'T20',ctx:'away'})
  book(s).numbers.storyT20=1;expect(inviter(s,R)?.ctx).toBe('goal')
  s.members.find(m=>m.id==='T20')!.state.stamina=20;expect(inviter(s,R)?.ctx).toBe('tired')
 })
 it('수락하면 저녁을 한 번 쓰고 방문 감쇠에는 들어가지 않는다',()=>{
  const s=ask(),id=s.teamOps!.invite!.member,rel=s.rel.mgr[id]!,days=rel.sharedDays??0,chemi=rel.chemi
  const t=thread(s)
  expect(replyChat(s,t.id,'meet-yes',R)).toBe(true)
  expect(s.teamOps).toMatchObject({personal:29});expect(s.teamOps!.invite).toBeUndefined()
  expect(rel.sharedDays).toBe(days+1);expect(rel.chemi).toBeGreaterThan(chemi)
  expect(s.teamOps!.text['visitDays'+id]).toBeUndefined()
  expect(chooseLife(s,id,'visit',R)).toBe(false)
  expect(replyChat(s,t.id,'meet-yes',R)).toBe(false);expect(rel.sharedDays).toBe(days+1)
 })
 it('이미 저녁을 썼으면 미루거나 거절만 할 수 있다',()=>{
  const s=ask();chooseLife(s,'T01','alone',R)
  expect(ids(s)).toEqual(['meet-later','meet-no'])
  expect(replyChat(s,thread(s).id,'meet-yes',R)).toBe(false)
 })
 it('하루 미루면 다음 날 밤에 다시 묻고, 두 번은 못 미룬다',()=>{
  let s=ask();const id=s.teamOps!.invite!.member
  replyChat(s,thread(s).id,'meet-later',R);lifeNight(s,R)
  s=deserialize(serialize(s));s.day++;s.phase='night'
  pulseLinkLife(s,R,'night');pulseLinkLife(s,R,'night')
  expect(s.chat!.threads.filter(t=>t.status==='wait'&&t.life?.startsWith('meet:'))).toHaveLength(1)
  expect(s.teamOps!.invite!.member).toBe(id);expect(ids(s)).toEqual(['meet-yes','meet-no'])
  expect(replyChat(s,thread(s).id,'meet-yes',R)).toBe(true);expect(s.teamOps!.personal).toBe(30)
 })
 it('답하지 않으면 관계 변화 없이 끝나고 같은 멤버는 7일 뒤에 다시 묻는다',()=>{
  const s=ask(),id=s.teamOps!.invite!.member,rel=structuredClone(s.rel.mgr[id])
  s.chat!.delivery=undefined;lifeNight(s,R)
  expect(s.teamOps!.invite).toBeUndefined();expect(s.rel.mgr[id]).toEqual(rel)
  for(const m of s.members)if(m.id!==id)s.rel.mgr[m.id]!.rapport=0
  s.day=35;expect(inviter(s,R)).toBeUndefined();s.day=36;expect(inviter(s,R)?.id).toBe(id)
 })
 it('한 번에 한 사람, 팀 주 2회까지. 저장을 다시 열어도 늘지 않는다',()=>{
  let s=ask();expect(sendInvite(s,R)).toBe(false)
  s=deserialize(serialize(s));expect(sendInvite(s,R)).toBe(false)
  replyChat(s,thread(s).id,'meet-no',R);s.day=30;ask(s);replyChat(s,thread(s).id,'meet-no',R)
  s.day=31;expect(sendInvite(s,R)).toBe(false);s.day=35;expect(sendInvite(s,R)).toBe(true)
 })
 it('떠난 멤버의 제안은 치우고, 약속이 잡힌 멤버는 부르지 않는다',()=>{
  const s=ask(),v=s.teamOps!.invite!,t=thread(s)
  s.members=s.members.filter(m=>m.id!==v.member);sweepInvite(s)
  expect(s.teamOps!.invite).toBeUndefined();expect(t.status).toBe('ignored')
  const x=start();for(const m of x.members)book(x).numbers['due'+m.id]=31
  expect(inviter(x,R)).toBeUndefined()
 })
 it('이전 저장에는 제안 기록이 없어도 열리고, 운영 창에 진행 상태가 보인다',()=>{
  const s=start();s.teamOps={numbers:{delegate:1},text:{},journal:[]}
  const t=ask(deserialize(serialize(s)));expect(val(book(t),'delegate')).toBe(1)
  expect(views(t,t.teamOps!.invite!.member,R).find(v=>v.title==='자유 시간')!.detail).toContain('LINK')
 })
 it('원고는 네 명 모두 네 상황을 갖추고 장소마다 효과가 있다',()=>{
  expect(script.status).toBe('초안')
  for(const m of Object.values(script.members))for(const k of ['tired','goal','away','usual'] as const){
   expect(m[k].lines.length*m[k].again.length*m[k].reply.length).toBeGreaterThan(0)
   expect(R.worldInvite.effects[m[k].place]).toBeDefined()
  }
 })
 it('13주 동안 상한과 간격을 지키고 하루가 막히지 않는다',()=>{
  const sent:Record<number,number>={},last:Record<string,number>={}
  const run=simulateWorld('mixed','집중',3,91,s=>{
   for(const m of s.members){const d=s.teamOps?.numbers['invited'+m.id];if(d===undefined||d===last[m.id])continue
    if(last[m.id]!==undefined)expect(d-last[m.id]!).toBeGreaterThanOrEqual(7)
    last[m.id]=d;sent[Math.floor(d/7)]=(sent[Math.floor(d/7)]??0)+1}
  })
  expect(run.state.day).toBe(91);expect(run.errors).toEqual([])
  expect(Object.keys(sent).length).toBeGreaterThan(5);expect(Math.max(...Object.values(sent))).toBeLessThanOrEqual(2)
 })
})
