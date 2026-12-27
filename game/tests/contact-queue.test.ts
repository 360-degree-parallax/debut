import {pulseLinkLife} from '../src/core/link-life';
import {isDailyPing} from '../src/core/link-daily';
import {expect,test} from 'vitest';
import {act,enterMain,newStoryGame,R} from '../src/game';
import {answerCall,declineCall,laterCall,ringing,arrived,ensureChat,readRoom,replyChat,threadOptions} from '../src/core/chat';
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
test('전화는 거는 멤버의 대기 LINK까지 끝내는 순간 울린다. 읽음·중간 답·저장·POST는 마지막 답이 아니다',()=>{
  let s=setup();s.phase='running';
  s.chat!.call={id:'pending',script:'call_homesick',member:'T03',at:s.day*1440+s.minute,status:'ring',urgent:false,thread:null};
  syncContacts(s);
  readRoom(s,'T01');
  expect(ringing(s)).toBeNull();
  expect(answerCall(s,R)).toBe(false);
  expect(laterCall(s)).toBe(false);
  expect(declineCall(s,R)).toBe(false);
  for(const id of ['ok','hear','second','allow']){
    expect(replyChat(s,'one',id,R)).toBe(true);
    expect(ringing(s)).toBeNull();
  }
  s=deserialize(serialize(s))!;
  s.minute+=60;syncContacts(s);
  expect(ringing(s)).toBeNull();
  const now=s.day*1440+s.minute;
  expect(replyChat(s,'two','want',R)).toBe(true);
  expect(ringing(s)).toMatchObject({id:'pending',at:now});
  expect(answerCall(s,R)).toBe(true);
  expect(ringing(s)).toBeNull();
});
test('다른 멤버에게 답할 LINK가 남아도 전화는 제시간에 울리고 받은 뒤에도 LINK가 남는다',()=>{
  for(const phase of ['running','night'] as const){
    const s=setup(),ch=s.chat!,at=s.day*1440+s.minute;s.phase=phase;
    ch.call={id:'own',script:'call_homesick',member:'T20',at,status:'ring',urgent:false,thread:null};
    syncContacts(s);
    expect(ringing(s)).toMatchObject({id:'own',at});
    expect(answerCall(s,R)).toBe(true);
    expect(ch.threads.filter(t=>t.id==='one'||t.id==='two').every(t=>t.status==='wait')).toBe(true);
  }
});
test('미래 LINK와 읽기 전용 안부는 전화 대기 사유가 아니다',()=>{
  const s=setup(),ch=s.chat!,at=s.day*1440+s.minute;
  ch.threads[0]!.at+=90;ch.threads[1]!.status='read';
  ch.call={id:'now',script:'lk:rice:pot',member:'T02',at,status:'ring',urgent:false,thread:null};
  syncContacts(s);
  expect(ringing(s)?.id).toBe('now');
});
test('밤에 예약된 관계 전화도 마지막 LINK 직후 열고 다음 POST는 앞세우지 않는다',()=>{
  const s=setup(),ch=s.chat!,at=s.day*1440+s.minute;
  s.phase='night';
  ch.threads.shift();
  ch.call={id:'rice',script:'lk:rice:pot',member:'T03',at:at+80,status:'ring',urgent:false,thread:null};
  syncContacts(s);
  expect(ringing(s)).toBeNull();
  expect(replyChat(s,'two','want',R)).toBe(true);
  expect(ringing(s)).toMatchObject({id:'rice',at});
  expect(ch.delivery?.active).toBe('');
});
test('108주차 시리즈 전화도 마지막 LINK에 답한 즉시 울린다',()=>{
  const s=setup(),ch=s.chat!;
  s.day=749;s.phase='night';
  const at=s.day*1440+s.minute;
  ch.threads.shift();
  ch.threads[0]!.at=at;
  ch.call={id:'last',script:'lk:phone20:talk',member:'T03',at:at+50,status:'ring',urgent:false,thread:null};
  syncContacts(s);
  expect(ch.call.waitingForLink).toBe(true);
  expect(replyChat(s,'two','want',R)).toBe(true);
  expect(ringing(s)).toMatchObject({id:'last',at});
});
test('답해야 하루가 이어지는 메일은 다른 연락이 먼저여도 편지함에 보인다',()=>{
  const s=setup();
  s.phase='running';s.minute=540;
  s.studio={...(s.studio??{}),week:1,jobs:[],receipts:[],plan:{daily:true,weekdaysOnly:true,original:{},edits:[],excluded:{},completed:[]}} as unknown as NonNullable<typeof s.studio>;
  s.incidents=[{uid:'i7',id:'fan_letter',members:['T02'],day:7,minute:540,deadline:7*1440+900,blocking:false,status:'open',chosen:null}] as unknown as typeof s.incidents;
  s.inbox=[{id:'m7',incident:'i7',channel:'mail',from:'fan',day:7,minute:540,text:'편지',read:false}] as unknown as typeof s.inbox;
  syncContacts(s);
  expect(s.chat!.delivery!.wait).toContain('post:inc:i7');
  expect(postRows(s,R).some(r=>r.id==='inc:i7')).toBe(true);
});


function callbackDay(){
  const s=setup(), ch=s.chat!;
  const at=(s.day-1)*1440+1200;
  ch.threads=['T02','T03'].map(room=>({
    id:'first-'+room,room,members:[room],kind:'first',tpl:'first-daily:'+room+'-21',
    lines:[{at,from:room,text:'어제'}],at,read:true,status:'done',turn:-1,
    vars:{daily:room+'-21'},chosen:['daily:'+room+'-21','daily-1']
  }));
  ch.life={used:[],pushDay:s.day,pushWeek:{week:1,count:2}};
  return s;
}

for(const first of ['POST','LINK'])test(first+' 먼저 회신해도 다른 쪽이 남는다 · 생활 연락 한도 소진 및 저장 복귀',()=>{
  let s=callbackDay();
  syncContacts(s);
  const offer=postRows(s,R).find(r=>r.state==='need')!;
  expect(offer).toBeDefined();
  const left=s.chat!.firstLeft;
  pulseLinkLife(s,R,'morning');
  syncContacts(s);
  const ping=s.chat!.threads.find(isDailyPing)!;
  expect(ping?.tpl).toBe('daily:T02-53');
  expect(s.chat!.delivery!.active).toBe('post:'+offer.id);
  expect(arrived(s,ping)).toBe(true);
  expect(threadOptions(s,ping)).toHaveLength(2);
  expect(postRows(s,R).some(r=>r.id===offer.id)).toBe(true);
  const link=()=>expect(replyChat(s,ping.id,'daily-0',R)).toBe(true);
  const post=()=>expect(sendReply(s,R,offer.id,{kind:'hold'}).ok).toBe(true);
  (first==='POST'?post:link)();
  s=deserialize(serialize(s));
  syncContacts(s);
  (first==='POST'?link:post)();
  pulseLinkLife(s,R,'night');
  expect(s.chat!.threads.filter(isDailyPing)).toHaveLength(1);
  expect(s.chat!.firstLeft).toBe(left);
  expect(s.chat!.life!.pushWeek).toEqual({week:1,count:2});
  s.day++;
  s.minute=600;
  pulseLinkLife(s,R,'morning');
  expect(s.chat!.threads.filter(isDailyPing).map(t=>t.room)).toEqual(['T02','T03']);
  expect(s.chat!.life!.pushDay).toBe(s.day-1);
});

test('기존 저장의 POST 뒤에 있던 선연락을 복원하고 같은 방의 다음 질문은 순서를 지킨다',()=>{
  const s=callbackDay();
  pulseLinkLife(s,R,'morning');
  const ch=s.chat!, ping=ch.threads.find(isDailyPing)!;
  syncContacts(s);
  ch.delivery!.wait.push('link:'+ping.id);
  const other={...structuredClone(setup().chat!.threads[1]!),room:ping.room,members:[ping.room]};
  ch.threads.push(other);
  const restored=deserialize(serialize(s));
  syncContacts(restored);
  expect(arrived(restored,ping)).toBe(true);
  expect(arrived(restored,other)).toBe(false);
  expect(replyChat(restored,ping.id,'daily-0',R)).toBe(true);
  expect(arrived(restored,other)).toBe(false);
  const mail=postRows(restored,R).find(r=>r.state==='need')!;
  expect(sendReply(restored,R,mail.id,{kind:'hold'}).ok).toBe(true);
  expect(arrived(restored,other)).toBe(true);
});
