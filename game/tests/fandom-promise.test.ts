import { note } from '../src/core/story-mark';
import { expect,it } from 'vitest';
import { act } from '../src/game';
import { RULES as R,TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { needsChoice } from '../src/core/week-auto';
import { ensureActivity } from '../src/core/activity';
import { serialize,deserialize } from '../src/core/save';
import { scheduleFollowup,deliverFollowups } from '../src/core/fandom-followup';
import { answerFandom,fandomReplies } from '../src/core/fandom-reply';
import { appointments,currentPromise,decidePromise,dismissPromise,promiseStory } from '../src/core/fandom-promise';
import { currentResponse,respond } from '../src/core/fandom-response';
import answers from '../data/fandom-reply.json';
import book from '../data/fandom-promise.json';

const ids=['T01','T02','T03','T20'] as const;
const topics=['notice','team','protect','advert','acting','editing','lyrics','music'] as const;
type Id=typeof ids[number];
function setup(){
  const s=newGame(9,[...ids],R,F);
  s.day=28;
  s.company.debutDay=0;
  s.calendar={day0Weekday:0,comebacks:[]};
  ensureActivity(s,R,F);
  for(const r of Object.values(s.rel.mgr)) r.rapport=r.chemi=r.guard=30;
  return s;
}
function send(s:ReturnType<typeof setup>,id:Id,topic:typeof topics[number],i:number,early=false){
  const common=topic==='notice'||topic==='team'||topic==='protect';
  const job=common?'editing':topic;
  scheduleFollowup(s,id,job,common?topic:'wait');
  if(!early){s.day+=id==='T03'?3:1;deliverFollowups(s);}
  const row=fandomReplies(s,id).at(-1)!;
  expect(answerFandom(s,id,row.key,i,early)).toBe(true);
  expect(answerFandom(s,id,row.key,i,early)).toBe(false);
  return job;
}
const seen=new Set();
for(const id of ids) for(const topic of topics) for(const i of [0,1,2]){
  const early=i===2;
  if(early && (id!=='T01'||!(topic in answers.early))) continue;
  const story=promiseStory(early?answers.early[topic as keyof typeof answers.early]:answers.answers[id][topic][i]!);
  if(!story) continue;
  seen.add(story.title);
  it.each(['keep','cancel'] as const)(id+' '+topic+' '+i+' · %s 후 다시 만남',choice=>{
    const s=setup();
    const job=send(s,id,topic,early?0:i,early);
    expect(appointments(s)).toHaveLength(1);
    if(story.when==='tomorrow'){expect(currentPromise(s)).toBeUndefined();s.day++;}
    const p=currentPromise(s)!;
    expect(p.story).toEqual(story);
    const before=structuredClone(s.rel.mgr);
    const feed=structuredClone(s.feed);
    expect(decidePromise(s,p.key+'x',choice)).toBe(false);
    expect(dismissPromise(s,p.key)).toBe(false);
    expect(decidePromise(s,p.key,choice)).toBe(true);
    const back=deserialize(serialize(s));
    const rel=structuredClone(back.rel);
    expect(decidePromise(back,p.key,'cancel')).toBe(false);
    expect(dismissPromise(back,p.key)).toBe(true);
    expect(dismissPromise(back,p.key)).toBe(false);
    expect(back.rel).toEqual(rel);
    expect(back.feed).toEqual(feed);
    for(const who of ids) if(who!==id) expect(back.rel.mgr[who]).toEqual(before[who]);
    const a=before[id]!,b=back.rel.mgr[id]!;
    expect(Math.sign(b.rapport-a.rapport)).toBe(choice==='keep'?1:-1);
    expect(b.chemi-a.chemi).toBe(choice==='keep'?1:0);
    expect(b.guard-a.guard).toBe(choice==='keep'?Math.max(-2,-a.guard):1); // DEC-164 G2: 지킴 경계 0 → −2(0 아래로는 안 내려감)
    back.chat!.threads=[];back.inbox=[];back.day=400;
    back.processed.push('published:personal:fandom:399:'+job+':'+id+':split');
    const next=currentResponse(back)!;
    expect(next.ask).toBe(choice==='keep'?story.yes:story.no);
    expect(respond(back,next.key,'wait')).toBe(true);
    expect(back.processed).toContain('recalled:'+next.memory!.key);
  });
}
it('모든 장면 연결 · 일반 답변에는 예약 없음',()=>{
  expect(seen.size).toBe(Object.keys(book).length);
  const s=setup();
  send(s,'T01','editing',1);
  expect(appointments(s)).toHaveLength(0);
});
it('같은 날 두 건 · 이월 저장과 재개 · 재이월 금지',()=>{
  const s=setup();
  send(s,'T02','team',1);
  send(s,'T01','editing',0,true);
  const first=currentPromise(s)!;
  const expected=structuredClone(s);
  note(expected,R,'PROMISE/'+first.code,'move');
  expect(decidePromise(s,first.key,'move')).toBe(true);
  const back=deserialize(serialize(s));
  expect(currentPromise(back)?.moving).toBe(true);
  expect(decidePromise(back,first.key,'keep')).toBe(false);
  expect(dismissPromise(back,first.key)).toBe(true);
  expect(back.rel).toEqual(expected.rel);
  const second=currentPromise(back)!;
  expect(second.id).toBe('T01');
  decidePromise(back,second.key,'keep');dismissPromise(back,second.key);
  expect(currentPromise(back)).toBeUndefined();
  back.day++;
  expect(currentPromise(back)?.key).toBe(first.key);
  expect(decidePromise(back,first.key,'move')).toBe(false);
  expect(decidePromise(back,first.key,'keep')).toBe(true);
});
it('공백기 하루 모드 · 도하와 약속한 다음 날 멈추고, 이월하면 그다음 날 한 번 더 멈춘다',()=>{
  const s=setup();
  s.day=25;
  send(s,'T03','music',0);
  s.mode='offseason'; // PR #237: 공백기도 하루 모드. 평일 자동 진행은 needsChoice에서 멈춘다
  for(let i=0;i<9&&needsChoice(s)!=='scene';i++)act.endDay(s);
  expect(s.day).toBe(29);
  const p=currentPromise(s)!;
  decidePromise(s,p.key,'move');act.promiseDone(s,p.key);
  expect(needsChoice(s)).not.toBe('scene');
  act.endDay(s);
  expect(s.day).toBe(30);
  expect(currentPromise(s)?.shifted).toBe(true);
  decidePromise(s,p.key,'keep');act.promiseDone(s,p.key);
  expect(currentPromise(s)).toBeUndefined();
});
