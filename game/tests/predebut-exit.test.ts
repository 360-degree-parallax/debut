import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureLife,type ExitCase} from '../src/core/life';
import {exitTalk,talkChance} from '../src/core/exit';
import {serialize,deserialize} from '../src/core/save';

function meeting(){
  const s=newStoryGame(7);
  act.nameCompany(s,'온결엔터');
  act.prologue(s,'한결','f','nerve');
  s.day=30;
  const m=s.members[0]!;
  const ex:ExitCase={member:m.id,name:m.name,day:s.day,reasons:['empty','tired'],
    step:'talk',talk:null,money:null,result:null,lines:[]};
  ensureLife(s).exit=ex;
  return {s,ex};
}

it('첫 팀 데뷔 전에는 두 이유를 말한 순서가 상담 결과를 바꾸지 않는다',()=>{
  const {s,ex}=meeting();
  const chance=(id:string)=>talkChance(s,ex,id,R);
  expect(chance('rest')).toBe(chance('role'));
  expect(chance('promise')).toBeLessThan(chance('role'));
  expect(chance('promise')).toBeGreaterThan(chance('endure'));
  const saved=deserialize(serialize(s));
  saved.life!.exit!.reasons.reverse();
  expect(exitTalk(s,'rest',R)).toBeNull();
  expect(exitTalk(saved,'rest',R)).toBeNull();
  expect(saved.life!.exit).toEqual({...s.life!.exit,reasons:[...ex.reasons].reverse()});
  expect(exitTalk(saved,'rest',R)).toBe('단계');
});

it('같은 이유가 두 번 겹쳐도 가산하지 않고 데뷔 후에는 기존 판정을 쓴다',()=>{
  const {s,ex}=meeting();
  const chance=(id:string)=>talkChance(s,ex,id,R);
  const fit=chance('role'),near=chance('promise'),wrong=chance('dream');
  ex.reasons=['empty','behind'];
  expect(chance('role')).toBe(fit);
  expect(chance('rest')).toBe(near);
  ex.reasons=['empty','tired'];
  s.company.debutDay=0;
  expect(chance('rest')).toBe(chance('promise'));
  expect(near-chance('promise')).toBeCloseTo(R.life.exit.talk.prepNear-R.life.exit.talk.near);
  expect(chance('role')).toBe(fit);
  expect(chance('dream')).toBe(wrong);
});
