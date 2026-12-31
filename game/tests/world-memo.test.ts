import {describe,it,expect} from 'vitest'
import script from '../data/world-memo.json'
import {act,newStoryGame,R} from '../src/game'
import {book} from '../src/core/life/shared'
import {chooseLife,lifeNight} from '../src/core/life/index'
import {memoFor,memos,sendMemo,siteOf,sweepMemo} from '../src/core/life/memo'
import {ensureChat,replyChat,threadOptions} from '../src/core/chat'
import {serialize,deserialize} from '../src/core/save'
import type {GameState} from '../src/core/model'
const FOUR=['T01','T02','T03','T20'],KINDS=['kept','secret','broken','leak'] as const
function start(day=40){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=day;s.phase='night';s.checkpoint.day=day+20;s.checkpoint.done=false
 for(const m of s.members){m.state.stamina=90;m.state.mental=60;s.rel.mgr[m.id]!.rapport=50;s.rel.mgr[m.id]!.guard=50}
 ensureChat(s).threads=[]
 return s
}
const eve=(s:GameState)=>{s.checkpoint.day=s.day+1}
const last=(s:GameState)=>s.chat!.threads.at(-1)!
const keep=(s:GameState,id:string)=>{expect(chooseLife(s,id,'promise',R)).toBe(true);expect(chooseLife(s,id,'keep',R)).toBe(true)}
describe('약속과 비밀의 결과',()=>{
 it('겪은 일이 없으면 평가 전날에도 아무도 지난 일을 말하지 않는다',()=>{
  const s=start();eve(s);expect(sendMemo(s,R)).toBe(false);expect(s.chat!.threads).toEqual([])
 })
 it('지킨 약속은 다음 평가 전날 그 멤버의 긴장을 한 번 풀어 준다',()=>{
  const s=start();keep(s,'T03');eve(s);expect(sendMemo(s,R)).toBe(false)
  s.day++;eve(s);expect(sendMemo(s,R)).toBe(true);const t=last(s),m=s.members.find(m=>m.id==='T03')!,was=m.state.mental
  expect(t.room).toBe('T03');expect(t.lines.map(l=>l.text)).toEqual(script.open.eve.kept.T03)
  expect(replyChat(s,t.id,'memo-yes',R)).toBe(true);expect(m.state.mental).toBe(was+6)
  const u=deserialize(serialize(s));expect(replyChat(u,t.id,'memo-yes',R)).toBe(false)
  expect(u.teamOps!.memos![0]!.used).toEqual({day:s.day,site:'eve'});expect(sendMemo(u,R)).toBe(false)
  // 14일 뒤 회상 보상은 따로 남아 있다
  expect(u.teamOps!.numbers.recallT03).toBe(54)
 })
 it('어긴 약속과 흘린 비밀이 좋은 기억보다 먼저 돌아온다',()=>{
  const s=start(),b=book(s);keep(s,'T01');chooseLife(s,'T01','promise',R);s.day++;chooseLife(s,'T01','disclose',R)
  s.day++;expect(memoFor(s,b,'T01',R)!.kind).toBe('leak')
  const t=start();chooseLife(t,'T02','promise',R);t.day+=3;lifeNight(t,R);t.day++
  expect(memoFor(t,book(t),'T02',R)!.kind).toBe('broken');eve(t);sendMemo(t,R)
  const r=t.rel.mgr.T02!.rapport;replyChat(t,last(t).id,'memo-yes',R);expect(t.rel.mgr.T02!.rapport).toBe(r+2)
 })
 it('비밀을 흘린 뒤에는 지킨 비밀의 보상이 없고, 사과한 뒤 두 주가 지나야 신뢰가 돌아온다',()=>{
  const s=start(),b=book(s);keep(s,'T20');s.day+=14;lifeNight(s,R)
  expect(b.memos!.map(m=>m.kind)).toEqual(['kept','secret'])
  s.day++;chooseLife(s,'T20','disclose',R);expect(b.memos!.map(m=>m.kind)).toEqual(['kept','leak'])
  s.day++;eve(s);sendMemo(s,R);const r=s.rel.mgr.T20!.rapport
  replyChat(s,last(s).id,'memo-yes',R);expect(s.rel.mgr.T20!.rapport).toBe(r)
  s.checkpoint.day=s.day+60;s.day+=13;expect(sendMemo(s,R)).toBe(false)
  s.day++;expect(sendMemo(s,R)).toBe(true);expect(s.rel.mgr.T20!.rapport).toBe(r+5);expect(sendMemo(s,R)).toBe(false)
 })
 it('사과한 뒤 다시 어기면 회복이 취소된다',()=>{
  const s=start(),b=book(s);keep(s,'T01');s.day++;chooseLife(s,'T01','disclose',R);s.day++;eve(s);sendMemo(s,R);replyChat(s,last(s).id,'memo-yes',R)
  expect(b.numbers.mendT01).toBe(s.day+14);chooseLife(s,'T01','promise',R);s.day+=3;lifeNight(s,R)
  expect(b.numbers.mendT01).toBeUndefined();s.checkpoint.day=s.day+60;s.day+=20;const r=s.rel.mgr.T01!.rapport
  sendMemo(s,R);expect(s.rel.mgr.T01!.rapport).toBe(r)
 })
 it('불참 면담과 개인 이야기 갈등에서도 그 멤버의 기억만 쓴다',()=>{
  const s=start(),b=book(s);keep(s,'T02');s.day++;b.text.caseT02='지난번 면담 뒤에도 피로가 남았다고 합니다.';b.numbers.storyT03=4
  expect(siteOf(s,b,'T02',R)).toBe('absence');expect(siteOf(s,b,'T03',R)).toBe('goal')
  expect(sendMemo(s,R)).toBe(true);expect(last(s).lines[0]!.text).toBe(script.open.absence.kept.T02[0]);expect(s.chat!.threads).toHaveLength(1)
  // 면담을 먼저 끝내면 늦은 답은 받지 않는다
  delete b.text.caseT02;expect(threadOptions(s,last(s))).toEqual([]);sweepMemo(s,R);expect(last(s).status).toBe('ignored');expect(b.memos![0]!.used).toBeUndefined()
 })
 it('답하지 않거나 미뤄도 불이익이 없고 기억은 다음 자리로 남는다',()=>{
  const s=start(),b=book(s);keep(s,'T01');s.day++;eve(s);sendMemo(s,R);const rel=structuredClone(s.rel.mgr.T01)
  replyChat(s,last(s).id,'memo-later',R);expect(s.rel.mgr.T01).toEqual(rel);expect(sendMemo(s,R)).toBe(false)
  s.day+=5;s.checkpoint.day=s.day+30;b.numbers.storyT01=4;expect(sendMemo(s,R)).toBe(true);expect(last(s).life).toBe('memo:goal')
  s.members=s.members.filter(m=>m.id!=='T01');sweepMemo(s,R);expect(last(s).status).toBe('ignored')
 })
 it('이전 저장은 날짜가 남은 일만 기억으로 옮긴다',()=>{
  const s=start(60);s.teamOps={numbers:{keptT01:3,recallT01:70,missT02:50},text:{secretT01:'비공개',secretT03:'공유됨'},journal:[]}
  const t=deserialize(serialize(s));expect(memos(t,book(t)).map(m=>[m.member,m.kind,m.day])).toEqual([['T01','kept',56],['T02','broken',50]])
 })
 it('원고는 세 자리 × 네 기억 × 네 명을 갖춘 초안이다',()=>{
  expect(script.status).toBe('초안')
  for(const k of KINDS)for(const id of FOUR){
   for(const site of ['eve','absence','goal'] as const)expect(script.open[site][k][id as 'T01'].length).toBeGreaterThan(0)
   expect(script.answer[k][id as 'T01'].reply.length).toBeGreaterThan(0)
  }
 })
})
