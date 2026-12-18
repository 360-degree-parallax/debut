import { currentRepair,chooseRepair,repairs,dismissRepair } from '../src/core/fandom-repair';
import scenes from '../data/fandom-repair.json';
import { expect,it } from 'vitest';
import { act } from '../src/game';
import { RULES as R,TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { needsChoice } from '../src/core/week-auto';
import { ensureActivity } from '../src/core/activity';
import { serialize,deserialize } from '../src/core/save';
import { scheduleFollowup,deliverFollowups } from '../src/core/fandom-followup';
import { answerFandom,fandomReplies } from '../src/core/fandom-reply';
import { currentPromise,decidePromise,dismissPromise,promiseStory } from '../src/core/fandom-promise';
import { currentResponse,respond } from '../src/core/fandom-response';
import answers from '../data/fandom-reply.json';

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
  it.each(['skip','stop','act'] as const)(id+' '+topic+' '+i+' · %s',path=>{
    const s=setup();
    const job=send(s,id,topic,early?0:i,early);
    if(story.when==='tomorrow') s.day++;
    const p=currentPromise(s)!;
    const before=structuredClone(s.rel.mgr);
    const feed=structuredClone(s.feed);
    expect(decidePromise(s,p.key,'cancel')).toBe(true);
    dismissPromise(s,p.key);
    expect(currentRepair(s)).toBeUndefined();
    expect(repairs(s)[0]?.day).toBe(s.day+1);
    s.day++;
    const {key,story:script}=currentRepair(s)!;
    expect(script).toEqual(scenes[p.code]);
    expect(chooseRepair(s,key,'act')).toBe(false);
    expect(chooseRepair(s,key+'x','skip')).toBe(false);
    expect(dismissRepair(s,key)).toBe(false);
    if(path!=='skip'){
      expect(chooseRepair(s,key,'apologize')).toBe(true);
      expect(chooseRepair(s,key,'apologize')).toBe(false);
      expect(chooseRepair(s,key,'skip')).toBe(false);
      expect(dismissRepair(s,key)).toBe(false);
      expect(s.rel.mgr[id]!.guard).toBe(before[id]!.guard);
      expect(s.rel.mgr[id]!.rapport).toBe(before[id]!.rapport-2);
    }
    const saved=deserialize(serialize(s));
    expect(chooseRepair(saved,key,path)).toBe(true);
    const back=deserialize(serialize(saved));
    expect(chooseRepair(back,key,path)).toBe(false);
    expect(dismissRepair(back,key)).toBe(true);
    expect(dismissRepair(back,key)).toBe(false);
    expect(currentRepair(back)).toBeUndefined();
    expect(back.feed).toEqual(feed);
    for(const other of ids) if(other!==id)expect(back.rel.mgr[other]).toEqual(before[other]);
    expect(back.rel.mgr[id]).toMatchObject({chemi:before[id]!.chemi,
      rapport:before[id]!.rapport-(path==='act'?0:2),guard:before[id]!.guard+(path==='skip'?1:0)});
    back.chat!.threads=[];back.inbox=[];back.day=110;
    back.processed.push('published:personal:fandom:109:'+job+':'+id+':split');
    const next=currentResponse(back)!;
    expect(next.ask).toBe(path==='skip'?story.no:path==='act'?script.full:script.partial);
    expect(respond(back,next.key,'wait')).toBe(true);
    expect(back.processed).toContain('recalled:'+next.memory!.key);
  });
}
it('13편과 모든 대화의 화자 확인',()=>{
  expect(seen.size).toBe(13);
  expect(Object.keys(scenes)).toHaveLength(13);
  for(const v of Object.values(scenes)){
    for(const part of [v.opening,v.reply,v.done]){
      expect(part.some(x=>x.who==='member')).toBe(true);
      for(const l of part)expect(['','manager','member']).toContain(l.who);
    }
  }
});
it('약속을 지켰거나 이월만 한 날에는 사과 장면이 없다',()=>{
  const s=setup();send(s,'T02','team',1);
  const p=currentPromise(s)!;
  decidePromise(s,p.key,'move');dismissPromise(s,p.key);s.day++;
  expect(repairs(s)).toEqual([]);
  decidePromise(s,p.key,'keep');dismissPromise(s,p.key);s.day++;
  expect(repairs(s)).toEqual([]);
});
it.each([[0,100],[1,99.5],[95,30]])('실제 손실 한도와 신뢰도 구간 보정 %i %i',(rapport,guard)=>{
  const s=setup();send(s,'T01','editing',0);
  const rel=s.rel.mgr.T01!;
  rel.rapport=rapport;rel.guard=guard;
  const p=currentPromise(s)!;
  decidePromise(s,p.key,'cancel');dismissPromise(s,p.key);s.day++;
  const r=currentRepair(s)!;
  chooseRepair(s,r.key,'apologize');chooseRepair(s,r.key,'act');
  expect(rel.guard).toBe(guard);
  if(rapport===95) {expect(rel.rapport).toBeGreaterThan(93);expect(rel.rapport).toBeLessThan(95);}
  else expect(rel.rapport).toBe(rapport);
});
it('동시 취소 · 멤버별 순서와 이탈',()=>{
  const s=setup();send(s,'T02','team',0);send(s,'T01','editing',0,true);
  for(let i=0;i<2;i++){
    const p=currentPromise(s)!;
    decidePromise(s,p.key,'cancel');dismissPromise(s,p.key);
  }
  s.day++;
  const [a,b]=repairs(s);
  expect(chooseRepair(s,b!.key,'skip')).toBe(false);
  s.members=s.members.filter(x=>x.id!==a!.p.id);
  expect(currentRepair(s)?.key).toBe(b!.key);
});
it('공백기 하루 모드 · 이월 후 취소하면 사과 대화가 끝날 때까지 진행을 멈춘다',()=>{
  const s=setup();s.day=27;send(s,'T02','team',1);
  s.mode='offseason'; // DEC-181: 공백기도 하루 모드. 평일 자동 진행은 needsChoice에서 멈춘다
  const run=()=>{for(let i=0;i<9&&needsChoice(s)!=='scene';i++)act.endDay(s);};
  run();
  const p=currentPromise(s)!;
  decidePromise(s,p.key,'move');act.promiseDone(s,p.key);
  run();
  expect(s.day).toBe(29);
  expect(currentPromise(s)?.shifted).toBe(true);
  decidePromise(s,p.key,'cancel');act.promiseDone(s,p.key);
  run();
  const r=currentRepair(s)!;
  chooseRepair(s,r.key,'apologize');act.repairDone(s,r.key);
  expect(needsChoice(s)).toBe('scene');
  const day=s.day;
  chooseRepair(s,r.key,'act');act.repairDone(s,r.key);
  expect(s.day).toBe(day);
  expect(currentRepair(s)).toBeUndefined();
});
it('다른 활동에서 한 번 떠올린 사과가 이전 취소 대사로 되돌아가지 않는다',()=>{
  const s=setup();
  send(s,'T02','team',1);
  const p=currentPromise(s)!;
  decidePromise(s,p.key,'cancel');dismissPromise(s,p.key);s.day++;
  const r=currentRepair(s)!;
  chooseRepair(s,r.key,'apologize');chooseRepair(s,r.key,'act');dismissRepair(s,r.key);
  s.day=100;
  s.processed.push('published:personal:fandom:99:music:T02:split');
  const next=currentResponse(s)!;
  expect(next.ask).toBe(scenes.photo.full);
  respond(s,next.key,'protect');
  s.day++;
  s.processed.push('published:personal:fandom:100:editing:T02:split');
  const again=currentResponse(s)!;
  expect(again.ask).not.toBe(scenes.photo.full);
  expect(again.ask).not.toBe(p.story.no);
});
