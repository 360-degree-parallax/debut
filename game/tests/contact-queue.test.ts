import {expect,test} from 'vitest';
import {act,enterMain,newStoryGame,R} from '../src/game';
import {arrived,ensureChat,readRoom,replyChat,threadOptions} from '../src/core/chat';
import {postRows,sendReply} from '../src/core/post';
import {ensureHand} from '../src/core/hand';
import {deserialize,serialize} from '../src/core/save';
import {syncContacts} from '../src/core/contact-queue';
import {memoryTick,prepareEve} from '../src/core/link-memory';
import type {ChatThread} from '../src/core/chat-model';

function setup(){
  const s=newStoryGame(5);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,true);enterMain(s);
  s.day=7;s.minute=R.dayStartMinute;s.phase='morning';s.hand=null;
  ensureHand(s,R);s.incidents=[];s.inbox=[];s.firstWeek08!.free=true;
  const ch=ensureChat(s);ch.threads=[];delete ch.delivery;
  const at=s.day*1440+s.minute;
  const t:ChatThread={id:'one',room:'T01',members:['T01'],kind:'member',tpl:'eve:duo',lines:[],chosen:[],turn:0,at,read:false,status:'wait',vars:{}};
  prepareEve(s,t,'T02','rap');
  ch.threads.push(t,{...structuredClone(t),id:'two',room:'T03',members:['T03'],vars:{page:'doha'}});
  return s;
}
test('읽음·중간 답·재접속은 자리를 유지하고 대기 중인 답은 거부한다',()=>{
  let s=setup();syncContacts(s);
  readRoom(s,'T01');
  expect(replyChat(s,'two','mum',R)).toBe(false);
  expect(replyChat(s,'one','ok',R)).toBe(true);
  s=deserialize(serialize(s))!;
  syncContacts(s);
  expect(arrived(s,s.chat!.threads[1]!)).toBe(false);
  expect(threadOptions(s,s.chat!.threads[1]!)).toEqual([]);
  for(const id of ['hear','second','bet','private'])expect(replyChat(s,'one',id,R)).toBe(true);
  expect(replyChat(s,'one','private',R)).toBe(false);
  expect(replyChat(s,'two','mum',R)).toBe(true);
  s.phase='night';memoryTick(s);
  expect(s.chat!.threads.some(t=>t.tpl==='memory:clip')).toBe(false);
});
test('진행 중 한 시간 간격 · POST 보류와 다음 연락 · 캡처 허락',()=>{
  const s=setup();s.phase='running';syncContacts(s);
  const offers=s.hand!.cards.filter(c=>c.kind==='chance');
  expect(offers.length).toBeGreaterThan(0);
  expect(sendReply(s,R,offers[0]!.uid,{kind:'hold'}).ok).toBe(false);
  for(const id of ['ok','hear','second','allow'])expect(replyChat(s,'one',id,R)).toBe(true);
  s.minute+=59;syncContacts(s);
  expect(arrived(s,s.chat!.threads[1]!)).toBe(false);
  s.minute++;syncContacts(s);
  expect(replyChat(s,'two','want',R)).toBe(true);
  expect(postRows(s,R).filter(r=>r.state==='need')).toHaveLength(0);
  s.minute+=60;syncContacts(s);
  const rows=postRows(s,R).filter(r=>r.state==='need');
  expect(rows).toHaveLength(1);
  expect(sendReply(s,R,rows[0]!.id,{kind:'hold'}).ok).toBe(true);
  expect(postRows(s,R).filter(r=>r.state==='need')).toHaveLength(0);
  s.phase='night';memoryTick(s);memoryTick(s);
  expect(s.chat!.threads.filter(t=>t.tpl==='memory:clip')).toHaveLength(1);
});
test('같은 방의 안부는 질문에 답한 뒤 마지막 답장 아래에 붙는다',()=>{
  const s=setup();s.phase='night';
  const t=s.chat!.threads[0]!;
  const other:ChatThread={...t,id:'extra',vars:{},chosen:[],turn:-1,status:'read',tpl:'ma:cross:T02',
    lines:[{at:t.at,from:t.room,text:'태건이 형 또 먼저 와 있어요'}]};
  s.chat!.threads.push(other);syncContacts(s);
  for(const id of ['ok','hear','second','allow']){
    expect(arrived(s,other)).toBe(false);
    expect(replyChat(s,t.id,id,R)).toBe(true);
  }
  expect(arrived(s,other)).toBe(true);
  expect(other.at).toBeGreaterThan(t.lines.at(-1)!.at);
});
