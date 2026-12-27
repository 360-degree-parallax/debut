// 이야기 LINK(개인톡 · 단톡)는 답해야 평일을 마친다. 주말 · 답할 수 없는 대화 · 이야기 아닌 LINK는 막지 않는다.
import {expect,test} from 'vitest';
import {act,R} from '../src/game';
import {ensureChat,replyChat,threadOptions} from '../src/core/chat';
import {endDayItems} from '../src/core/end-day';
import {allEvents,ensureLink,lkSync,send} from '../src/core/link-events';
import {Rng} from '../src/core/rng';
import {deserialize,serialize} from '../src/core/save';
import {syncContacts} from '../src/core/contact-queue';
import {storyWait} from '../src/core/story-wait';
import {monday} from './week1';

function night(){
  let s=monday();
  s.day=22;s.minute=1300;s.phase='night';s.incidents=[];
  const ch=ensureChat(s);ch.threads=[];ch.call=null;ch.day=s.day;delete ch.delivery;
  const e=allEvents().find(x=>x.id==='slate')!;
  ensureLink(s);
  send(s,R,new Rng(1),{e,es:null,b:e.beats[0]!,i:0});
  const t=ch.threads.find(x=>x.tpl.startsWith('lk:'))!;
  t.at=s.day*1440+600;
  return {s,t};
}
test('평일 밤에 답할 이야기 LINK가 남으면 다음 날로 가지 않고, 답하면 풀린다',()=>{
  const {s,t}=night();
  expect(storyWait(s)?.id).toBe(t.id);
  expect(endDayItems(s,true)[0]).toMatchObject({kind:'link',target:t.room,must:true,note:'답해야 하루를 마칠 수 있어요'});
  const day=s.day;
  act.week.next(s,day);
  expect(s.day).toBe(day);
  const loaded=deserialize(serialize(s))!;
  expect(storyWait(loaded)?.id).toBe(t.id);
  expect(replyChat(s,t.id,threadOptions(s,t)[0]!.id,R)).toBe(true);
  expect(storyWait(s)).toBeUndefined();
  expect(endDayItems(s,true).some(x=>x.must)).toBe(false);
});
test('주말 · 아직 안 온 것 · 지나간 장면 · 다른 LINK는 막지 않는다',()=>{
  const a=night();a.s.day=26;expect(storyWait(a.s)).toBeUndefined();
  const b=night();b.t.at=(b.s.day+1)*1440;expect(storyWait(b.s)).toBeUndefined();
  const c=night();c.s.link!.ev[c.t.tpl.split(':')[1]!]!.wait='';expect(storyWait(c.s)).toBeUndefined();
  const d=night();d.t.status='done';expect(storyWait(d.s)).toBeUndefined();
});
test('답하지 않은 제안과 다른 방의 톡이 쌓여 있어도 이야기 LINK는 바로 보이고 하루를 막는다',()=>{
  const {s,t}=night(),ch=s.chat!,at=s.day*1440+500;
  ch.threads.unshift({id:'old',room:t.room==='T01'?'T02':'T01',members:[],kind:'member',tpl:'eve:duo',lines:[],chosen:[],turn:0,at,read:true,status:'wait',vars:{page:'doha'}});
  const card=(n:number)=>({uid:'x'+n,kind:'chance',id:'x',expires:s.day+5});
  s.hand={...(s.hand??{}),cards:[card(1),card(2)]} as unknown as typeof s.hand;
  ch.delivery={day:s.day-1,active:'post:x1',wait:['link:'+t.id],last:0,slots:{}};
  syncContacts(s);
  expect(ch.delivery!.wait).not.toContain('link:'+t.id);
  expect(ch.delivery!.active.startsWith('post:')).toBe(false);
  expect(storyWait(s)?.id).toBe(t.id);
});
test('같은 방에 먼저 온 질문이 있으면 그 뒤에 서고, 숨어 있는 동안에는 끝나지 않는다',()=>{
  const {s,t}=night(),ch=s.chat!;
  const first={id:'old',room:t.room,members:[t.room],kind:'member' as const,tpl:'eve:duo',lines:[],chosen:[],turn:0,at:t.at-60,read:true,status:'wait' as const,vars:{page:'doha'}};
  ch.threads.unshift(first);
  ch.delivery={day:s.day,active:'link:old',wait:[],last:0,slots:{}};
  syncContacts(s);
  if(!ch.delivery!.active)throw new Error('먼저 온 질문에 답이 없어 시험이 되지 않음');
  expect(storyWait(s)).toBeUndefined();
  s.day+=3;syncContacts(s);lkSync(s,R);
  expect(t.status).toBe('wait');
  // 앞 질문이 끝나면 보이고, 답을 기다리는 날은 그날부터 센다
  Object.assign(first,{status:'done'});
  syncContacts(s);lkSync(s,R);
  expect(t.status).toBe('wait');
  expect(storyWait(s)?.id).toBe(t.id);
});
