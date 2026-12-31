import {describe,it,expect} from 'vitest'
import script from '../data/world-story.json'
import {act,newStoryGame,R} from '../src/game'
import {book} from '../src/core/life/shared'
import {chooseLife,views} from '../src/core/life/index'
import {CHAPTERS,lastScene,opensAt,step,storyChoices} from '../src/core/life/stories'
import {sendStory,sweepStory} from '../src/core/life/story-link'
import {epilogue} from '../src/core/life/legacy'
import {ensureChat,replyChat,threadOptions} from '../src/core/chat'
import {serialize,deserialize} from '../src/core/save'
import type {GameState} from '../src/core/model'
const FOUR=['T01','T02','T03','T20']
function start(day=7){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=day;s.phase='night'
 for(const m of s.members){m.state.stamina=90;m.state.mental=90;s.rel.mgr[m.id]!.rapport=60}
 ensureChat(s).threads=[]
 return s
}
const refill=(s:GameState)=>{for(const m of s.members)m.state.stamina=90}
/** 열리는 날마다 한 장씩. 본 날을 돌려준다. */
function walk(s:GameState,id:string,path:1|2,help:1|2,until=6){
 const days:number[]=[]
 for(let g=0;g<400&&step(book(s),id)<until;g++,s.day++){
  refill(s)
  const list=storyChoices(s,book(s),id,R)
  if(!list.length)continue
  const pick=list.find(x=>x.id==='path'+path||x.id==='help'+help)??list[0]!
  expect(chooseLife(s,id,pick.id,R),pick.id).toBe(true)
  days.push(s.day)
  expect(chooseLife(s,id,'result',R)||chooseLife(s,id,'clash',R),'하루에 한 장').toBe(false)
 }
 return days
}
describe('첫 팀 개인 이야기 12주',()=>{
 it.each(FOUR.flatMap(id=>[1,2].flatMap(p=>[1,2].map(h=>[id,p as 1|2,h as 1|2] as const))))('%s 길 %i 개입 %i: 제때 시작하면 11~12주차에 결과, 데뷔 뒤 회상',(id,p,h)=>{
  const s=start(7),days=walk(s,id,p,h)
  expect(days.map(d=>Math.floor(d/7)+1)).toEqual([2,3,5,7,9,11])
  expect(s.teamOps!.text['outcome'+id]).toContain(p===1?'개인':'팀')
  expect(epilogue(s).find(x=>x.startsWith(s.members.find(m=>m.id===id)!.name))).toContain(s.teamOps!.text['final'+id])
  expect(opensAt(s,book(s),id,R)).toBeUndefined();expect(storyChoices(s,book(s),id,R)).toEqual([])
  s.company.debutDay=110;s.day=123;expect(storyChoices(s,book(s),id,R)).toEqual([])
  s.day=124;const chemi=s.rel.mgr[id]!.chemi
  expect(chooseLife(s,id,'recall',R)).toBe(true);expect(s.rel.mgr[id]!.chemi).toBeGreaterThan(chemi)
  const t=deserialize(serialize(s));t.day=160;expect(chooseLife(t,id,'recall',R)).toBe(false)
  expect(lastScene(book(t),id)).toEqual((script.members as any)[id].paths[p-1].recall)
 })
 it('늦게 시작해도 장을 건너뛰지 않고 간격을 둔다',()=>{
  const s=start(80),days=walk(s,'T02',1,1)
  expect(days).toHaveLength(6)
  expect(days.slice(1).map((d,i)=>d-days[i]!)).toEqual([3,7,7,7,7])
 })
 it('첫 작품까지 마친 이전 저장은 완료 기록을 두고 갈등으로 이어진다',()=>{
  const s=start(60);s.teamOps={numbers:{storyT03:3,nextstoryT03:50},text:{storyT03:'화보 기획',outcomeT03:'화보 기획 팀 프로젝트 공개'},journal:[]}
  const t=deserialize(serialize(s))
  expect(storyChoices(t,book(t),'T03',R).map(x=>x.id)).toEqual(['clash'])
  const comm=t.members.find(m=>m.id==='T03')!.skills.comm
  expect(chooseLife(t,'T03','finish',R)).toBe(false);expect(t.members.find(m=>m.id==='T03')!.skills.comm).toBe(comm)
  expect(chooseLife(t,'T03','clash',R)).toBe(true);expect(t.teamOps!.text.outcomeT03).toContain('공개')
  expect(views(t,'T03',R).find(v=>v.title==='개인 목표')!.detail).toContain('정면을 보고')
 })
 it('데뷔 평가가 연장돼도 결과 장은 열리고 회상만 데뷔를 기다린다',()=>{
  const s=start(7);walk(s,'T20',1,2);s.day=130
  expect(s.company.debutDay).toBeNull();expect(step(book(s),'T20')).toBe(6)
  expect(views(s,'T20',R).find(v=>v.title==='개인 목표')!.detail).toContain('데뷔한 뒤')
 })
 it('LINK로 먼저 꺼내고, 답하면 운영 창과 같은 길로 한 번만 진행된다',()=>{
  const s=start(8);expect(sendStory(s,R)).toBe(true)
  const t=s.chat!.threads.at(-1)!,id=t.room
  expect(threadOptions(s,t).map(o=>o.id)).toEqual(['story-hear','story-promise','story-later'])
  expect(replyChat(s,t.id,'story-hear',R)).toBe(true);expect(replyChat(s,t.id,'story-hear',R)).toBe(false)
  expect(step(book(s),id)).toBe(1);expect(s.teamOps!.personal).toBe(8);expect(s.rel.mgr[id]!.sharedDays).toBe(1)
  expect(t.lines.filter(l=>l.kind==='note').length).toBeGreaterThan(0)
  expect(sendStory(s,R)).toBe(false)
 })
 it('미루거나 답하지 않으면 그대로 남고 일주일 뒤 다시 묻는다',()=>{
  const s=start(8);sendStory(s,R);const t=s.chat!.threads.at(-1)!,id=t.room,rel=structuredClone(s.rel.mgr[id])
  s.day=11;sweepStory(s);expect(t.status).toBe('ignored');expect(s.rel.mgr[id]).toEqual(rel)
  expect(step(book(s),id)).toBe(0);expect(storyChoices(s,book(s),id,R)).toHaveLength(1)
  for(const m of FOUR)if(m!==id)book(s).numbers['storyAsk'+m]=s.day
  s.day=14;expect(sendStory(s,R)).toBe(false);s.day=15;expect(sendStory(s,R)).toBe(true)
  expect(s.chat!.threads.at(-1)!.room).toBe(id)
  s.members=s.members.filter(m=>m.id!==id);sweepStory(s);expect(s.chat!.threads.at(-1)!.status).toBe('ignored')
 })
 it('운영 창에서 이미 본 장의 연락은 답할 수 없고 정리된다',()=>{
  const s=start(8);sendStory(s,R);const t=s.chat!.threads.at(-1)!
  chooseLife(s,t.room,'hear',R);expect(threadOptions(s,t)).toEqual([]);sweepStory(s);expect(t.status).toBe('ignored')
 })
 it('원고는 네 명 × 두 갈래 모두 일곱 장을 갖춘 초안이다',()=>{
  expect(script.status).toBe('초안');expect(CHAPTERS).toHaveLength(7)
  for(const id of FOUR){
   const m=(script.members as any)[id];expect(m.paths).toHaveLength(2)
   for(const p of m.paths)for(const x of [p.choose,p.finish,p.clash.link,p.clash.scene,p.help.link,p.help.scene,p.help.options[0].scene,p.help.options[1].scene,p.result[0],p.result[1],p.recall])expect(x.length).toBeGreaterThan(0)
  }
 })
})
