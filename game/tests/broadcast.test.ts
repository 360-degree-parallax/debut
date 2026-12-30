import {expect,it} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {newGame} from '../src/core/setup';
import {resolveTask,taskChance,previewTask} from '../src/core/tasks';
import {afterBroadcast,broadcastEffect,currentBroadcast} from '../src/core/broadcast';
import {serialize,deserialize} from '../src/core/save';
import {recordTask} from '../src/core/followup';
import {Rng} from '../src/core/rng';

function fixture(){
  const s=newGame(11,F.memberIds,R,F);
  const live=(id:string)=>({task:'pr_fan',approach:'live',members:[id],uid:id});
  function hit(id:string){
    const rng=new Rng(5);
    rng.int=()=>100;
    const order=live(id);
    const r=resolveTask(s,order,0,rng,R);
    expect(r.roll.target).toBe(previewTask(s,order,R)?.chance);
    expect(r.roll.review?.join()).toContain('팬덤');
    expect(r.roll.grade).toBe('botch');
    afterBroadcast(s,r,R);
    return r;
  }
  return {s,live,hit};
}

it('같은 라이브 사고도 성향과 멘탈에 따라 다른 준비를 택한다',()=>{
  const {s,hit,live}=fixture();
  const phases=['quiet','practice','talk'];
  for(const [i,m] of s.members.slice(0,3).entries()){
    m.state.mental=i===0?0:100;
    Object.assign(m.temper,{talk:i===2?90:10,grit:80,swing:20});
    const old=taskChance(s,live(m.id),R);
    hit(m.id);
    expect(m.broadcast?.phase).toBe(phases[i]);
    expect(taskChance(s,live(m.id),R)).toBeLessThan(old);
  }
  const saved=deserialize(serialize(s));
  expect(saved.members[0]!.broadcast).toEqual(s.members[0]!.broadcast);
  expect(currentBroadcast(saved.members[0]!,s.day+8)).toBeUndefined();
});

it('대상 없는 해명 카드도 원래 당사자만 회복하고 팀 준비는 함께 받는다',()=>{
  const {s,hit,live}=fixture();
  const a=s.members[0]!,b=s.members[1]!;
  const f=recordTask(s,hit(a.id),R)!;
  f.card='response';
  hit(b.id);
  const reply=resolveTask(s,{uid:'reply',card:f.card,task:'pr_statement',approach:'explain',members:[]},0,new Rng(1),R,'success');
  afterBroadcast(s,reply,R);
  expect(a.broadcast?.phase).toBe('ready');
  expect(b.broadcast?.phase).not.toBe('ready');
  expect(broadcastEffect(s,b.id,'live',R).team).toBe(R.judge.perLevel);
  afterBroadcast(s,resolveTask(s,live(a.id),0,new Rng(1),R,'success'),R);
  expect(a.broadcast?.phase).toBe('overcome');
});

it('대응 카드 없이도 선호한 준비에 성공하면 회복한다',()=>{
  const {s,hit}=fixture();
  const m=s.members[0]!;
  m.state.mental=0;
  hit(m.id);
  const order={uid:'video',task:'pr_fan',approach:'letter',members:[m.id]};
  afterBroadcast(s,resolveTask(s,order,0,new Rng(1),R,'fail'),R);
  expect(m.broadcast?.phase).toBe('quiet');
  afterBroadcast(s,resolveTask(s,order,0,new Rng(1),R,'success'),R);
  expect(m.broadcast?.phase).toBe('ready');
});

it('일반 실패는 판정 설명만 남기고 불안을 만들지 않는다',()=>{
  const {s,live}=fixture();
  const m=s.members[0]!,order=live(m.id);
  const rng=new Rng(1);
  rng.int=()=>taskChance(s,order,R)+1;
  const r=resolveTask(s,order,0,rng,R);
  expect(r.roll.grade).toBe('fail');
  expect(r.roll.review?.join()).toContain('영상 편지');
  expect(afterBroadcast(s,r,R)).toEqual([]);
  expect(m.broadcast).toBeUndefined();
});
