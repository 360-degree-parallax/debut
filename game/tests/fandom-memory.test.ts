import { expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { currentResponse, dismissResponse, respond, actions } from '../src/core/fandom-response';
import { answerFandom, fandomReplies } from '../src/core/fandom-reply';
import { deliverFollowups } from '../src/core/fandom-followup';
import { recallFandom } from '../src/core/fandom-memory';
import { serialize, deserialize } from '../src/core/save';
import type { GameState } from '../src/core/model';
import original from '../data/fandom-response.json';
import memory from '../data/fandom-memory.json';

const members=['T01','T02','T03','T20'] as const;
const jobs=['advert','acting','editing','lyrics','music'] as const;
type Member=typeof members[number];
type Job=typeof jobs[number];
function setup(){return newGame(9,[...members],R,F);}
function open(s:GameState, day:number, id:Member, job:Job) {
  s.day=day;
  s.processed.push(`published:personal:fandom:${day-1}:${job}:${id}:split`);
  return currentResponse(s)!;
}
function decide(s:GameState,id:Member,job:Job,action:typeof actions[number],day=34) {
  const scene=open(s,day,id,job);
  expect(respond(s,scene.key,action)).toBe(true);
  expect(dismissResponse(s,scene.key)).toBe(true);
}
function reply(s:GameState,id:Member,index:number,early=false){
  if(!early){s.day+=id==='T03'?3:1;deliverFollowups(s);}
  const key=fandomReplies(s,id).at(-1)!.key;
  expect(answerFandom(s,id,key,index,early)).toBe(true);
  expect(answerFandom(s,id,key,1-index,early)).toBe(false);
}
for(const id of members) {
  for(const topic of ['notice','protect','team',...jobs] as const){
    it.each([0,1])(id+' '+topic+' %i · 대화 삭제·저장 복원 뒤에도 지난 답을 기억',index=>{
      const s=setup();
      if(topic==='notice'||topic==='protect'||topic==='team') decide(s,id,'editing',topic);
      else decide(s,id,topic,'wait');
      reply(s,id,index);
      s.chat!.threads=[];
      s.inbox=[];
      const back=deserialize(serialize(s));
      const rel=structuredClone(back.rel);
      const next=open(back,400,id,'editing');
      expect(next.ask).toBe(memory[id][topic][index]);
      expect(next.memory?.beat).toBe(memory[id].beat.editing);
      expect(next.memory?.now).toBe(memory[id].now.editing);
      const before=serialize(back);
      expect(currentResponse(back)).toEqual(next);
      expect(serialize(back)).toBe(before);
      expect(back.rel).toEqual(rel);
      expect(back.feed).toEqual(s.feed);
      expect(currentResponse(deserialize(before))).toEqual(next);
    });
  }
  it.each(actions)(id+' %s · 답장 없이는 대면한 사실만 기억',action=>{
    const s=setup();
    decide(s,id,'lyrics',action);
    expect(open(s,78,id,'music').ask).toBe(memory[id].fallback[action]);
  });
}
it.each(jobs)('승재 선연락과 다음 날 첫 답을 구별 · %s',job=>{
  const s=setup();
  decide(s,'T01',job,'wait');
  reply(s,'T01',0,true);
  const scene=open(s,90,'T01',job);
  expect(scene.ask).toBe(memory.T01.early[job]);
  expect(scene.ask).not.toBe(memory.T01[job][0]);
  expect(scene.memory?.now).toBe(memory.T01.now[job]);
});
it.each([true,false])('선택 구분이 없던 저장 · 실제로 보낸 문장이 남아 있을 때만 복원 %s',early=>{
  const s=setup();
  decide(s,'T01','editing','wait');
  reply(s,'T01',0,early);
  s.processed=s.processed.filter(k=>!k.startsWith('fandom:memory:'));
  expect(open(s,90,'T01','editing').ask).toBe(early?memory.T01.early.editing:memory.T01.editing[0]);
  s.chat!.threads=[];
  expect(currentResponse(s)!.ask).toBe(memory.T01.fallback.wait);
});
it('멤버별 기억 격리와 응답 직후 소진 · 새 선택으로 갱신',()=>{
  const s=setup();
  decide(s,'T02','acting','wait');
  reply(s,'T02',1);
  expect(open(s,60,'T20','advert').ask).toBe(original.topics.advert.ask.T20);
  const next=open(s,90,'T02','advert');
  expect(next.ask).toBe(memory.T02.acting[1]);
  expect(next.memory?.now).toBe(memory.T02.now.advert);
  expect(respond(s,'wrong','team')).toBe(false);
  expect(currentResponse(s)!.ask).toBe(next.ask);
  expect(respond(s,next.key,'team')).toBe(true);
  expect(currentResponse(s)?.memory).toBeUndefined();
  expect(dismissResponse(s,next.key)).toBe(true);
  reply(s,'T02',0);
  expect(open(s,120,'T02','acting').ask).toBe(memory.T02.team[0]);
});
it('늦은 답장은 남아 있는 같은 활동의 다음 논쟁에서 우선한다',()=>{
  const s=setup();
  decide(s,'T03','music','wait');
  s.day+=3;
  deliverFollowups(s);
  const old=fandomReplies(s,'T03')[0]!;
  decide(s,'T03','acting','notice',70);
  reply(s,'T03',1);
  expect(answerFandom(s,'T03',old.key,0,false)).toBe(true);
  expect(recallFandom(s,'T03','music')?.opening).toBe(memory.T03.music[0]);
  expect(recallFandom(s,'T03','lyrics')?.opening).toBe(memory.T03.notice[1]);
});

it.each([0,1,'early'] as const)('개고 전 편집 대화의 저장된 선택 복원 · %s',choice=>{
  const s=setup();
  decide(s,'T01','editing','wait');
  reply(s,'T01',choice==='early'?0:choice,choice==='early');
  s.processed=s.processed.filter(k=>!k.startsWith('fandom:memory:'));
  const thread=s.chat!.threads.find(t=>t.tpl==='fandom-reply')!;
  const msg=thread.lines.find(l=>l.from==='manager')!;
  msg.text=choice==='early'?'승재야, 편집에 네 이름은 그대로 두고 맡은 구간을 옆에 적으면 어떨까?':
    choice===0?'응. 네 이름 옆에 맡은 구간까지 적자. 어디부터 어디까지 네가 편집했어?':
    '일단 이름을 내렸다가 조용해지면 다시 올리는 건 어때?';
  expect(open(deserialize(serialize(s)),90,'T01','editing').ask).toBe(
    choice==='early'?memory.T01.early.editing:memory.T01.editing[choice]);
  thread.chosen=[];
  expect(open(s,90,'T01','editing').ask).toBe(memory.T01.fallback.wait);
});
