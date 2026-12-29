import {expect,it} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {newGame} from '../src/core/setup';
import {resolveOrder,stageChance} from '../src/core/activity';
import {chatPulse,drawChat,replyChat,threadOptions} from '../src/core/chat';
import {serialize,deserialize} from '../src/core/save';
import {recordTask} from '../src/core/followup';
import {adjustment,recoveryStep,policyFor} from '../src/core/recovery';
import {Rng} from '../src/core/rng';
import type {Grade} from '../src/core/model';
import settings from '../config/recovery.json';

function scene(){
  const s=newGame(11,F.memberIds,R,F);
  s.day=10;
  const [a,b,c]=s.members;
  a!.state.mental=1;
  b!.state.mental=100;
  Object.assign(b!.temper,{grit:100,talk:0,swing:0});
  let serial=0;
  function play(task:string,approach:string,members:string[],grade:Grade='fail'){
    const r=resolveOrder(s,{task,approach,members,uid:task+grade+(serial++)},0,new Rng(1),R,grade);
    recoveryStep(s,r);
    const f=recordTask(s,r,R);
    return {r,f};
  }
  return {s,a:a!,b:b!,c:c!,play};
}

it('무대 단체 판정은 도움이 필요한 사람에게 연결하고 무대 성공 때 극복한다',()=>{
  const {s,a,play}=scene();
  const {f}=play('act_live','quick',[]);
  expect(f?.target).toBe(a.id);
  expect(a.recovery?.stage?.style).toBe('quiet');
  const before=stageChance(s,R);
  play('rest_dorm','dorm',[],'success');
  expect(stageChance(s,R)).toBeGreaterThan(before);
  play('act_live','quick',[],'success');
  expect(a.recovery?.stage).toBeUndefined();
});

it('갈등은 양쪽 대사와 준비가 다르며 제삼자와 연습해도 풀리지 않는다',()=>{
  const {s,a,b,c,play}=scene();
  const {r}=play('train_joint','free',[a.id,b.id]);
  expect(r.roll.review).toHaveLength(2);
  expect(r.roll.review?.[0]).not.toContain('{상대');
  expect(a.recovery?.conflict?.style).toBe('quiet');
  expect(b.recovery?.conflict?.style).toBe('practice');
  play('train_solo','vocal',[b.id],'success');
  expect(b.recovery?.conflict?.ready).toBe(true);
  expect(adjustment(s,'train_joint',[a.id,c.id]).personal).toBe(0);
  play('train_joint','free',[a.id,c.id],'success');
  expect(a.recovery?.conflict).toBeTruthy();
  play('train_joint','free',[a.id,b.id],'success');
  expect(a.recovery?.conflict).toBeUndefined();
  expect(b.recovery?.conflict).toBeUndefined();
});

it('두 번째 주 연습 실패에 답하면 팀 전체에 방침과 기회비용이 저장된다',()=>{
  const {s,a,b,play}=scene();
  const {f}=play('train_solo','vocal',[a.id]);
  chatPulse(s,R);
  drawChat(s,'slot',R,{},'slot:t');
  s.minute=23*60;
  const thread=s.chat!.threads.find(t=>t.id===f!.dm)!;
  expect(threadOptions(s,thread).find(o=>o.id==='retry')?.label).toContain('반복 훈련');
  expect(replyChat(s,thread.id,'retry',R)).toBe(true);
  expect(replyChat(s,thread.id,'line',R)).toBe(false);
  const loaded=deserialize(serialize(s));
  expect(loaded.teamPolicy?.type).toBe(2);
  expect(adjustment(loaded,'train_solo',[b.id]).team).toBe(settings.benefit);
  expect(adjustment(loaded,'pr_fan',[b.id]).team).toBe(-settings.cost);
  expect(policyFor('train_joint','mediate')).toBe(3);
});

it('주간표 둘이 연습은 같은 시간대 두 번째 판정으로 마찰을 지우지 않는다',()=>{
  const {s,a,b}=scene();
  const duo=(me:string,other:string,grade:Grade)=>{
    const r=resolveOrder(s,{uid:me+s.day,task:'train_solo',approach:'vocal',members:[me],duoSync:{with:other}},0,new Rng(5),R,grade);
    recoveryStep(s,r);
    return recordTask(s,r,R);
  };
  expect(duo(a.id,b.id,'botch')?.publicOutcomeTag).toBe('joint_friction');
  duo(b.id,a.id,'success');
  expect(b.recovery?.conflict?.partner).toBe(a.id);
  s.day++;
  duo(b.id,a.id,'success');
  duo(a.id,b.id,'success');
  expect(a.recovery?.conflict).toBeUndefined();
  expect(b.recovery?.conflict).toBeUndefined();
});

it('같은 멤버도 컨디션에 따라 다른 대사를 남긴다',()=>{
  const {b,play}=scene();
  const first=play('train_solo','vocal',[b.id]).r.roll.review;
  b.state.mental=0;
  expect(play('train_solo','vocal',[b.id]).r.roll.review).not.toEqual(first);
});
