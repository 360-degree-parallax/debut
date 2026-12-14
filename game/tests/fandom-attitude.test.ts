import { attitude } from '../src/core/fandom-attitude';
import { currentRepair,chooseRepair,dismissRepair } from '../src/core/fandom-repair';
import scenes from '../data/fandom-attitude.json';
import { expect,it } from 'vitest';
import { RULES as R,TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { ensureActivity } from '../src/core/activity';
import { serialize,deserialize } from '../src/core/save';
import { scheduleFollowup,deliverFollowups } from '../src/core/fandom-followup';
import { answerFandom,fandomReplies } from '../src/core/fandom-reply';
import { currentPromise,decidePromise,dismissPromise } from '../src/core/fandom-promise';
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
function send(s:ReturnType<typeof setup>,id:Id,topic:typeof topics[number],i:number){
  const common=topic==='notice'||topic==='team'||topic==='protect';
  const job=common?'editing':topic;
  scheduleFollowup(s,id,job,common?topic:'wait');
  s.day+=id==='T03'?3:1;
  deliverFollowups(s);
  const row=fandomReplies(s,id).at(-1)!;
  expect(answerFandom(s,id,row.key,i,false)).toBe(true);
  expect(answerFandom(s,id,row.key,i,false)).toBe(false);
}

const modes=['steady','rebuilding','cautious'] as const;
type State=ReturnType<typeof setup>;
function finish(s:State,id:Id,way:'keep'|'skip'|'stop'|'act'){
  const topic={T01:'advert',T02:'team',T03:'music',T20:'protect'} as const;
  send(s,id,topic[id],0);
  if(id==='T03') s.day++;
  const p=currentPromise(s)!;
  expect(decidePromise(s,p.key,way==='keep'?'keep':'cancel')).toBe(true);
  expect(dismissPromise(s,p.key)).toBe(true);
  if(way==='keep') return;
  s.day++;
  const r=currentRepair(s)!;
  if(way!=='skip') expect(chooseRepair(s,r.key,'apologize')).toBe(true);
  expect(chooseRepair(s,r.key,way)).toBe(true);
  expect(dismissRepair(s,r.key)).toBe(true);
}

for(const id of ids) for(const topic of topics){
  const pair=answers.answers[id][topic];
  if(!pair.some(o=>'appointment' in o)) continue;
  const early=id==='T01' && topic in answers.early ? answers.early[topic as keyof typeof answers.early] : undefined;
  for(const [i,opt] of [...pair,...(early && 'appointment' in early?[early]:[])].entries()){
    it.each(modes)(id+' '+topic+' '+i+' · %s',mode=>{
      const s=setup();
      const way=mode==='steady'?'keep':mode==='rebuilding'?'act':'stop';
      finish(s,id,way);
      expect(attitude(s,id)).toBeUndefined();
      finish(s,id,way);
      s.rel.mgr[id]!.rapport=70;
      const before=structuredClone(s.rel.mgr);
      expect(attitude(s,id)).toBe(mode);
      const story=pair.find(o=>'appointment' in o)!;
      if(!('appointment' in story)) throw Error('약속 누락');
      const branch=scenes[story.appointment as keyof typeof scenes][mode];
      const common=topic==='team'||topic==='protect'||topic==='notice';
      scheduleFollowup(s,id,common?'editing':topic,common?topic:'wait');
      const start=s.inbox.length;
      if(i!==2){
        s.day+=id==='T03'?3:1;
        deliverFollowups(s);
        deliverFollowups(s);
        expect(s.inbox.slice(start).map(m=>m.text)).toEqual(branch.link);
      }
      expect(s.rel.mgr).toEqual(before);
      const row=fandomReplies(s,id).at(-1)!;
      expect(row.anchor).toBe(i===2?null:s.inbox.at(-1)!.id);
      expect(answerFandom(s,id,row.key,i===2?0:i,i===2)).toBe(true);
      if(i===2) {s.day++;deliverFollowups(s);expect(s.inbox.length).toBe(start);}
      if(id==='T03') s.day++;
      const p=currentPromise(deserialize(serialize(s)));
      if('appointment' in opt) expect(p?.opening).toEqual(branch.ask);
      else expect(p).toBeUndefined();
    });
  }
}

it('취소 후 사과만 한 경우, 수습, 연속 이행과 다른 멤버의 이력을 구분한다',()=>{
  const s=setup();
  finish(s,'T02','skip');
  finish(s,'T02','skip');
  expect(attitude(s,'T02')).toBe('cautious');
  finish(s,'T01','keep');
  expect(attitude(s,'T01')).toBeUndefined();
  finish(s,'T02','act');
  expect(attitude(s,'T02')).toBe('rebuilding');
  finish(s,'T02','keep');
  expect(attitude(s,'T02')).toBe('rebuilding');
  finish(s,'T02','keep');
  expect(attitude(s,'T02')).toBe('steady');
  finish(s,'T02','stop');
  expect(attitude(s,'T02')).toBe('cautious');
});

it('받아 둔 톡과 연기한 만남을 다시 분류하지 않는다. 실제 마친 순서로 센다',()=>{
  const s=setup();
  finish(s,'T02','keep');
  finish(s,'T02','keep');
  scheduleFollowup(s,'T02','editing','wait');
  s.day++;deliverFollowups(s);
  const key=fandomReplies(s,'T02')[0]!.key;
  send(s,'T02','team',0);
  const photo=currentPromise(s)!;
  decidePromise(s,photo.key,'move');
  dismissPromise(s,photo.key);
  expect(attitude(s,'T02')).toBe('steady');
  expect(answerFandom(s,'T02',key,0,false)).toBe(true);
  const file=currentPromise(s)!;
  expect(file.opening).toEqual(scenes.file.steady.ask);
  decidePromise(s,file.key,'cancel');
  dismissPromise(s,file.key);
  expect(attitude(s,'T02')).toBe('cautious');
  s.day++;
  expect(currentPromise(s)).toMatchObject({key:photo.key,shifted:true,opening:scenes.photo.steady.ask});
  decidePromise(s,photo.key,'keep');
  dismissPromise(s,photo.key);
  expect(attitude(s,'T02')).toBe('rebuilding');
});

it('선톡이 이미 도착한 뒤에 이력이 쌓여도 옛 저장의 대면은 기본 원고다',()=>{
  const s=setup();
  scheduleFollowup(s,'T02','editing','wait');
  s.day++;deliverFollowups(s);
  const key=fandomReplies(s,'T02')[0]!.key;
  finish(s,'T02','keep');
  finish(s,'T02','keep');
  expect(answerFandom(s,'T02',key,0,false)).toBe(true);
  const p=currentPromise(s)!;
  expect(p.opening).toEqual(p.story.ask);
});
