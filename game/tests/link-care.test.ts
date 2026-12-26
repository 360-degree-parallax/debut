// DEC-415 승재 · 준희 고민 LINK, 연습 불참 후속, 옛 저장.
import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {careOptions,isCare,noteAbsence,sendCare,sweepCare} from '../src/core/link-care';
import {ensureChat,relStageOf,replyChat,stageOfMember,threadOptions} from '../src/core/chat';
import type {GameState} from '../src/core/model';
import {deserialize,serialize} from '../src/core/save';

function game():GameState{
  const s=newStoryGame(7);
  act.nameCompany(s,'온결엔터');act.prologue(s,'한결','f','nerve');
  act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
  s.day=20;s.phase='night';s.minute=1300;ensureChat(s);
  return s;
}
const member=(s:GameState,id:string)=>s.members.find(m=>m.id===id)!;
const tired=(s:GameState,id='T01')=>{member(s,id).state.stamina=30};
const care=(s:GameState)=>s.chat!.threads.filter(isCare);
const last=(s:GameState)=>care(s).at(-1)!;
const send=(s:GameState,full=false)=>sendCare(s,R,'night',full);
/** 차례 대기 없이 바로 답한다 */
function reply(s:GameState,pick=0){
  delete s.chat!.delivery;
  const t=last(s);
  expect(replyChat(s,t.id,threadOptions(s,t)[pick]!.id,R)).toBe(true);
  return t;
}
const join=(s:GameState)=>{Object.assign(s.rel.mgr.T01!,{chemi:40,rapport:40,guard:40})};
const pair=(s:GameState)=>Object.values(s.rel.pairs).find(p=>p.a==='T01'||p.b==='T01')!;

describe('승재 · 준희 이야기', ()=>{
  it('조건이 안 되면 오지 않는다', ()=>{
    for(const cut of [(s:GameState)=>{s.day=13},(s:GameState)=>{member(s,'T01').state.stamina=41},
      (s:GameState)=>{Object.assign(s.rel.mgr.T01!,{chemi:0,rapport:0,guard:100,stage:0})},(s:GameState)=>{s.company.debutDay=1},(s:GameState)=>{delete s.opening!.flow}]){
      const s=game();join(s);tired(s);cut(s);
      expect(send(s)).toBe(false);
    }
    const s=game();join(s);tired(s);
    expect(send(s,true)).toBe(false); // 이번 주 두 통을 채우면 새 이야기는 미룸
  });
  it('고민 → 답 → 이틀 뒤 → 나흘 뒤 마무리, 효과는 한 번씩이고 저장해도 이어짐', ()=>{
    let s=game();join(s);tired(s);
    expect(send(s)).toBe(true);
    expect(last(s).life).toBe('care:sj1');
    expect(send(s)).toBe(false); // 답을 기다리는 동안 더 안 옴
    const before=s.rel.mgr.T01!.rapport,first=reply(s);
    expect(s.rel.mgr.T01!.rapport).toBeGreaterThan(before);
    const after=serialize(s);
    expect(replyChat(s,first.id,'care-home',R)).toBe(false);
    expect(serialize(s)).toBe(after);
    s=deserialize(after);
    s.day+=1;expect(send(s,true)).toBe(false);
    s.day+=1;expect(send(s,true)).toBe(true);
    expect(last(s).life).toBe('care:sj2');
    tired(s);const stamina=member(s,'T01').state.stamina;
    reply(s,0);
    expect(member(s,'T01').state.stamina).toBe(stamina+R.linkCare.effects['sj2.rest']!.stamina!);
    s.day+=3;expect(send(s,true)).toBe(false);
    s.day+=1;expect(send(s,true)).toBe(true);
    expect(last(s).life).toBe('care:sj3');
    const combi=pair(s).combi;
    reply(s,1);
    expect(pair(s).combi).toBeGreaterThan(combi);
    s.day+=30;tired(s);
    expect(send(s,true)).toBe(false);
    expect(care(s).map(t=>t.life)).toEqual(['care:sj1','care:sj2','care:sj3']);
  });
  it('답하지 않으면 조용히 끝난다', ()=>{
    const s=game();join(s);tired(s);send(s);
    delete s.chat!.delivery;
    s.day+=R.linkCare.expire.story;sweepCare(s,R);
    expect(last(s).status).toBe('ignored');
    s.day+=5;expect(send(s,true)).toBe(false);
  });
  it('최근 승재만 챙기면 준희가 연락하고, 준희에게 답했으면 오지 않는다', ()=>{
    const run=(jun:boolean)=>{
      const s=game();join(s);tired(s);send(s);reply(s);
      s.day+=2;send(s,true);reply(s);
      if(jun)s.chat!.threads.push({...last(s),id:'x',room:'T20',life:undefined,chosen:['r0']});
      member(s,'T01').state.stamina=80;
      s.day+=1;
      return {s,sent:send(s)};
    };
    expect(run(true).sent).toBe(false);
    const {s,sent}=run(false);
    expect(sent).toBe(true);
    expect(last(s)).toMatchObject({life:'care:jh1',room:'T20'});
    reply(s);
    s.day+=R.linkCare.junhee.follow;
    expect(send(s,true)).toBe(true);
    expect(last(s)).toMatchObject({life:'care:jh2',room:'T20'});
  });
  it('떠난 멤버 · 데뷔 뒤에는 사라진다', ()=>{
    for(const cut of [(s:GameState)=>{s.members=s.members.filter(m=>m.id!=='T01')},(s:GameState)=>{s.company.debutDay=s.day}]){
      const s=game();join(s);tired(s);send(s);
      const t=last(s);cut(s);
      expect(careOptions(s,t)).toEqual([]);
      sweepCare(s,R);
      expect(care(s)).toEqual([]);
    }
  });
});

describe('연습 불참 후속', ()=>{
  const absent=(id='T02')=>{const s=game();noteAbsence(s,id);member(s,id).state.stamina=30;return s};
  it('사흘 뒤 아직 지쳐 있으면 그 멤버가 연락하고, 쉬게 하기 · 같이 봐 주기를 고른다', ()=>{
    for(const pick of [0,1]){
      const s=absent();
      s.day+=2;expect(send(s,true)).toBe(false);
      s.day+=1;expect(send(s,true)).toBe(true);
      expect(last(s)).toMatchObject({life:'care:absent',room:'T02'});
      expect(threadOptions(s,last(s)).map(o=>o.id)).toEqual(['care-rest','care-coach']);
      const m=member(s,'T02'),stamina=m.state.stamina,motivation=m.state.motivation;
      reply(s,pick);
      if(pick===0)expect(m.state.stamina).toBeGreaterThan(stamina);
      else expect(m.state.motivation).toBeGreaterThan(motivation);
      s.day+=1;expect(send(s,true)).toBe(false);
    }
  });
  it('나아졌으면 오지 않는다', ()=>{
    const s=absent();s.day+=3;
    Object.assign(member(s,'T02').state,{stamina:60,motivation:60});
    expect(send(s)).toBe(false);
    expect(s.chat!.life!.care!.absent).toEqual({});
  });
  it('답하지 않으면 쉬는 쪽으로 한 번만 조용히 끝난다', ()=>{
    const s=absent();s.day+=3;send(s,true);delete s.chat!.delivery;
    const m=member(s,'T02'),stamina=m.state.stamina;
    s.day+=R.linkCare.expire.absent;sweepCare(s,R);sweepCare(s,R);
    expect(last(s).status).toBe('ignored');
    expect(m.state.stamina).toBe(stamina+R.linkCare.effects['absent.silent']!.stamina!);
  });
});

describe('옛 저장', ()=>{
  it('관계 단계가 바뀌지 않고 새 칸이 생기지 않는다', ()=>{
    const s=game();
    Object.assign(s.rel.mgr.T01!,{chemi:42,rapport:42,guard:37});
    const text=serialize(s),old=deserialize(text);
    expect(serialize(old)).toBe(text);
    expect(stageOfMember(old,'T01',R)).toBe(relStageOf(s.rel.mgr.T01,R));
    delete old.opening!.flow;tired(old);
    expect(send(old)).toBe(false);
    expect(old.chat!.life?.care).toBeUndefined();
  });
});

import {pulseLinkLife} from '../src/core/link-life';
it('밤 LINK 발송 경로에서 승재의 새 원고를 한 번만 띄운다',()=>{
  const s=game();join(s);tired(s);
  pulseLinkLife(s,R,'night');
  pulseLinkLife(s,R,'night');
  expect(care(s)).toHaveLength(1);
  expect(last(s).life).toBe('care:sj1');
  expect(JSON.stringify(last(s).lines)).toContain('발만요');
  expect(threadOptions(s,last(s))).toHaveLength(2);
});
