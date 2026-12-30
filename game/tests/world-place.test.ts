import {describe,it,expect} from 'vitest'
import script from '../data/world-place.json'
import {act,newStoryGame,R} from '../src/game'
import {book} from '../src/core/life/shared'
import {chooseLife,views} from '../src/core/life/index'
import {location} from '../src/core/life/outing'
import {pickEvent,placeText,sendPlaceNext,topic} from '../src/core/life/place'
import {ensureChat,unreadCount} from '../src/core/chat'
import {serialize,deserialize} from '../src/core/save'
import type {GameState} from '../src/core/model'
const FOUR=['T01','T02','T03','T20'],PLACES=['편의점','연습실','카페','옥상','숙소']
function start(day=29){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=day;s.phase='night'
 for(const m of s.members){m.state.stamina=90;m.state.mental=90}
 ensureChat(s).threads=[]
 return s
}
const detail=(s:GameState,id:string)=>views(s,id,R).find(v=>v.title==='자유 시간')!
const outing=(s:GameState,id:string)=>detail(s,id).actions.map(a=>a.id)
/** 그 멤버가 그 장소에 있는 다음 날로 옮긴다 */
const goTo=(s:GameState,id:string,place:string)=>{do s.day++;while(location(s,id)!==place)}
describe('장소별 이야기',()=>{
 it('방문하면 그 장소의 장면이 한 번 열리고 두 가지 말 중 하나만 고른다',()=>{
  const s=start(),id='T01',place=location(s,id)
  expect(outing(s,id)).toEqual(['alone','visit']);expect(chooseLife(s,id,'visit',R)).toBe(true)
  expect(detail(s,id).detail).toContain(place+'\n');expect(outing(s,id)).toEqual(['placeAsk','placeTalk','alone','visit'])
  expect(outing(s,'T02')).toEqual(['alone','visit'])
  const before=s.rel.mgr[id]!.chemi
  expect(chooseLife(s,id,'placeAsk',R)).toBe(true);expect(s.rel.mgr[id]!.chemi).toBeGreaterThan(before)
  const rel=structuredClone(s.rel.mgr[id])
  expect(chooseLife(s,id,'placeAsk',R)).toBe(false);expect(chooseLife(s,id,'placeTalk',R)).toBe(false);expect(s.rel.mgr[id]).toEqual(rel)
 })
 it('같은 날 다시 불러와도 장면과 받은 효과가 같다',()=>{
  const s=start();chooseLife(s,'T03','visit',R);const text=placeText(s,book(s),'T03')
  const t=deserialize(serialize(s));expect(placeText(t,book(t),'T03')).toBe(text);expect(chooseLife(t,'T03','visit',R)).toBe(false)
  chooseLife(t,'T03','placeTalk',R);const u=deserialize(serialize(t))
  expect(outing(u,'T03')).toEqual(['alone','visit']);expect(placeText(u,book(u),'T03')).toContain('나　')
  // 방문 뒤 일정이나 약속이 달라져도 이미 연 장면은 그대로
  chooseLife(s,'T03','promise',R);s.members.find(m=>m.id==='T03')!.state.stamina=10;expect(placeText(s,book(s),'T03')).toBe(text)
 })
 it('같은 장면은 14일 안에 다시 나오지 않고, 다 보면 평범한 대화가 된다',()=>{
  const s=start(),b=book(s),seen:Record<string,number>={}
  for(let i=0;i<120;i++,s.day++){
   const place=location(s,'T20'),e=pickEvent(s,b,'T20',place,R)
   b.text.visitDaysT20='';chooseLife(s,'T20','visit',R)
   if(!e)continue
   const k=place+e.id;if(seen[k]!==undefined)expect(s.day-seen[k]!).toBeGreaterThanOrEqual(14)
   seen[k]=s.day
  }
  expect(Object.keys(seen)).toHaveLength(12)
  s.members.find(m=>m.id==='T20')!.state.stamina=20
  for(let i=0;i<3;i++,s.day++){b.text.visitDaysT20='';chooseLife(s,'T20','visit',R);expect(placeText(s,b,'T20')).toContain('숙소')}
  b.text.visitDaysT20='';chooseLife(s,'T20','visit',R);expect(placeText(s,b,'T20')).toBe('');expect(b.journal[0]).toContain('저녁을 보냈다')
  expect(s.rel.mgr.T20!.sharedLast).toBe(s.day)
 })
 it('체력이 낮으면 숙소가 먼저고, 효과가 없는 방문에는 장면이 없다',()=>{
  const s=start(),m=s.members[0]!;m.state.stamina=34;expect(location(s,m.id)).toBe('숙소')
  book(s).text['visitDays'+m.id]='25,26,27,28';chooseLife(s,m.id,'visit',R)
  expect(placeText(s,book(s),m.id)).toBe('');expect(book(s).text['visitDays'+m.id]).toBe('25,26,27,28')
 })
 it('두 번째 말은 약속 → 개인 이야기 → 그날 일정 → 평소 순으로 달라진다',()=>{
  const s=start(),b=book(s);expect(topic(s,b,'T02')).toBe('usual')
  s.hand={...(s.hand??{} as any),day:s.day,cards:[],slots:{am:{type:'practice'},pm:null}} as any;expect(topic(s,b,'T02')).toBe('work')
  b.numbers.storyT02=2;expect(topic(s,b,'T02')).toBe('worry')
  b.numbers.dueT02=s.day+2;expect(topic(s,b,'T02')).toBe('promise')
  chooseLife(s,'T02','visit',R);expect(detail(s,'T02').actions.find(a=>a.id==='placeTalk')!.label).toBe(script.talk.promise.T02.label)
 })
 it('요즘 일을 물으면 며칠 안에 한 번만 이어지는 연락이 오고, 늦으면 오지 않는다',()=>{
  const s=start();chooseLife(s,'T01','visit',R);chooseLife(s,'T01','placeTalk',R)
  expect(sendPlaceNext(s,R)).toBe(false);s.day++
  const t=deserialize(serialize(s));t.day+=7;expect(sendPlaceNext(t,R)).toBe(false);expect(t.chat!.threads).toHaveLength(0)
  expect(sendPlaceNext(s,R)).toBe(true);expect(sendPlaceNext(s,R)).toBe(false)
  expect(s.chat!.threads.at(-1)!.lines.map(l=>l.text)).toEqual(script.talk.usual.T01.link);expect(unreadCount(s,'T01')).toBe(1)
  goTo(s,'T01','카페');chooseLife(s,'T01','visit',R);chooseLife(s,'T01','placeAsk',R);s.day++;expect(sendPlaceNext(s,R)).toBe(false)
 })
 it('떠난 멤버의 뒷이야기는 오지 않는다',()=>{
  const s=start();chooseLife(s,'T01','visit',R);chooseLife(s,'T01','placeTalk',R);s.day++
  s.members=s.members.filter(m=>m.id!=='T01');expect(sendPlaceNext(s,R)).toBe(false);expect(book(s).text.placeNext).toBeUndefined()
 })
 it('원고는 다섯 장소마다 셋 이상, 네 명의 반응을 갖춘 초안이다',()=>{
  expect(script.status).toBe('초안')
  for(const p of PLACES){const list=(script.places as any)[p];expect(list.length).toBeGreaterThanOrEqual(3)
   for(const e of list)for(const id of FOUR)expect(e.members[id].scene.length*e.members[id].label.length*e.members[id].reply.length).toBeGreaterThan(0)}
  for(const t of Object.values(script.talk))for(const id of FOUR)expect((t as any)[id].link.length).toBeGreaterThan(0)
 })
})
