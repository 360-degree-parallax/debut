import { it, expect } from 'vitest';
import { act } from '../src/game';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { ensureActivity } from '../src/core/activity';
import { completeAssignment, currentField } from '../src/core/personal-settlement';
import { feedView, officialLeft } from '../src/core/feed';
import { actions, currentResponse, dismissResponse, respond } from '../src/core/fandom-response';
import { serialize, deserialize } from '../src/core/save';
import { needsChoice } from '../src/core/week-auto';
import { pairKey } from '../src/core/model';
import copy from '../data/fandom-response.json';

const ids = ['T01','T02','T03','T20'] as const;
const jobs = ['advert','acting','editing','lyrics','music'] as const;
function setup(id:string, job:string, route='split') {
  const s=newGame(9,[...ids],R,F);
  s.company.debutDay=0;
  s.calendar={day0Weekday:0,comebacks:[]};
  s.day=33;
  ensureActivity(s,R,F);
  s.group.opinion=50;
  s.group.fandom=40;
  s.rel.mgr[id]!.rapport=40;
  s.members.find(m=>m.id===id)!.state.mental=50;
  for(const pair of Object.values(s.rel.pairs)) pair.combi=20;
  s.processed.push(`personal:fandom:33:${job}:${id}:${route}`);
  return s;
}
for (const id of ids) {
  for (const job of jobs) it(id+' '+job+' · 실제 논쟁 다음 날에만 대화 시작',()=>{
    const s=setup(id,job);
    completeAssignment(s);
    expect(currentResponse(s)).toBeUndefined();
    s.day++;
    const scene=currentResponse(s)!;
    expect(scene.ask).toBe(copy.topics[job].ask[id]);
    expect(scene.headline).toContain(scene.name);
    expect(dismissResponse(s,scene.key)).toBe(false);
    expect(respond(s,'stale','notice')).toBe(false);
    expect(respond(s,scene.key,'notice')).toBe(true);
    expect(feedView(s,R,'group')[0]!.text).toBe(copy.topics[job].notice);
  });
  for (const action of actions) it(id+' '+action+' · 수치·게시 범위·재진입',()=>{
    const s=setup(id,'editing');
    completeAssignment(s);
    s.day++;
    const key=currentResponse(s)!.key;
    const slots=officialLeft(s,R);
    const before=s.group.fandom;
    expect(respond(s,key,action)).toBe(true);
    const restored=deserialize(serialize(s));
    expect(currentResponse(restored)?.beat).toBeTruthy();
    expect(currentResponse(restored)?.reply).toEqual(copy.replies[id][action]);
    for(const alternative of actions) expect(respond(restored,key,alternative)).toBe(false);
    expect(restored.group.opinion).toBe({notice:50,team:49,protect:48,wait:48}[action]);
    expect(restored.group.fandom>before).toBe(action==='team');
    expect(restored.members.find(m=>m.id===id)!.state.mental).toBe(action==='protect'?53:50);
    const trust=restored.rel.mgr[id]!.rapport;
    if(action==='protect') expect(trust).toBeGreaterThan(40);
    else expect(trust).toBe(action==='wait'?39:40);
    for(const other of ids) if(other!==id)
      expect(restored.rel.pairs[pairKey(id,other)]!.combi).toBe(action==='team'?21:20);
    const posts=feedView(restored,R,'group');
    expect(posts).toHaveLength(action==='notice'||action==='team'?1:0);
    expect(officialLeft(restored,R)).toBe(slots);
    if(action==='team') expect(posts[0]).toMatchObject({text:copy.team.text,photo:copy.team.photo});
    for(const line of copy.replies[id][action]) expect(JSON.stringify(restored.feed)).not.toContain(line);
    expect(dismissResponse(restored,key)).toBe(true);
    expect(dismissResponse(restored,key)).toBe(false);
    expect(currentResponse(deserialize(serialize(restored)))).toBeUndefined();
  });
}
it.each(['team','solo'])('논쟁 없는 %s 유입에는 개입하지 않음',route=>{
  const s=setup('T01','acting',route);
  completeAssignment(s);
  s.day++;
  expect(currentResponse(s)).toBeUndefined();
});
it('실제 광고 흥행부터 논쟁, 대응까지',()=>{
  const s=setup('T01','advert');
  s.processed.pop();
  s.day=30;
  s.processed.push('personal:book:1:T01','personal:date:1:3','published:personal:release:20:acting:T01:solid');
  s.activity!.pub.T01=s.activity!.core.T01=90;
  s.members.find(m=>m.id==='T01')!.skills.allure=80;
  for(;s.day<34;s.day++) completeAssignment(s);
  expect(currentResponse(s)?.ask).toBe(copy.topics.advert.ask.T01);
});
it('공백기 하루 모드 · 대응에서 멈추고 같은 날 현장이 그다음, 저장 후 이어서 진행',()=>{
  const s=setup('T02','acting');
  s.processed=['personal:fandom:29:acting:T02:split','personal:book:1:T01','personal:date:1:3'];
  s.day=28;
  s.mode='offseason'; // DEC-179: 공백기도 하루 모드. 평일 자동 진행은 needsChoice에서 멈춘다
  for(let i=0;i<9&&!currentResponse(s);i++)act.endDay(s);
  expect(s.day).toBe(30);
  expect(needsChoice(s)).not.toBe(''); // 평일 자동 진행은 여기서 멈춘다
  const key=currentResponse(s)!.key;
  expect(respond(s,key,'team')).toBe(true);
  const back=deserialize(serialize(s));
  act.responseDone(back,key);
  expect(currentResponse(back)).toBeUndefined();
  expect(back.day).toBe(30);
  expect(currentField(back)?.job.id).toBe('advert');
});
it('공백기 하루 모드 · 대응을 고르기 전에는 닫아도 멈춘 채로 둔다',()=>{
  const s=setup('T03','lyrics');
  s.day=28;
  s.mode='offseason'; // DEC-179
  for(let i=0;i<9&&!currentResponse(s);i++)act.endDay(s);
  expect(s.day).toBe(34);
  expect(needsChoice(s)).not.toBe('');
  const key=currentResponse(s)!.key;
  act.responseDone(s,key);
  expect(currentResponse(s)?.key).toBe(key);
  respond(s,key,'protect');
  act.responseDone(s,key);
  expect(currentResponse(s)).toBeUndefined();
});
