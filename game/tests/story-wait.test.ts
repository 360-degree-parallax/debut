// 이야기 LINK(개인톡 · 단톡)는 답해야 평일을 마친다. 주말 · 답할 수 없는 대화 · 이야기 아닌 LINK는 막지 않는다.
import {expect,test} from 'vitest';
import {act,R} from '../src/game';
import {ensureChat,replyChat,threadOptions} from '../src/core/chat';
import {endDayItems} from '../src/core/end-day';
import {allEvents,ensureLink,send} from '../src/core/link-events';
import {Rng} from '../src/core/rng';
import {deserialize,serialize} from '../src/core/save';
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
