import {expect,it} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {newGame} from '../src/core/setup';
import {serialize,deserialize} from '../src/core/save';
import {pairKey} from '../src/core/model';
import {buildMonthReport,closeNotebook,chargeDaily,chooseSettle} from '../src/core/notebook';
import {castingEncounter,contractKey,recordRequest,interveneCasting} from '../src/core/project-casting';
import {autoSubmit} from '../src/core/month-report';
import choices from '../data/casting-interventions.json';

import followups from '../data/casting-followups.json';
import {bookProject,completeAssignment} from '../src/core/personal-settlement';
import {advanceDays} from '../src/core/day';

const jobs:Record<string,string>={T01:'advert',T02:'editing',T03:'lyrics',T20:'acting'};
function setup(key:string,extra=false){
  const [a,b]=key.split(':') as [string,string];
  const s=newGame(9,Object.keys(jobs),R,F);
  s.company.debutDay=0;
  s.day=55;
  const job=jobs[b]!;
  s.processed.push(contractKey(1)+a);
  recordRequest(s,2,job,a);
  if(extra) s.processed.push('personal:hit:2:'+job+':'+a+':90');
  const rep=buildMonthReport(s,R,[])!;
  autoSubmit(s,R);
  for(const row of rep.sheets!) if(!row.done) chooseSettle(s,row.member,'fix',R);
  expect(bookProject(s,2,a,extra?10:3,extra)).toBe(true);
  return {s,a,b};
}
it('형 밥 · 기본 관계값과 선택 후 복원',()=>{
  for(const id of ['peer','rival','bridge']){
    const {s,a,b}=setup('T02:T20');
    const snapshot=(x:typeof s)=>{
      const {combi,battle,crack}=x.rel.pairs[pairKey(a,b)]!;
      return {trust:x.rel.mgr[b]!.rapport,combi,battle,crack};
    };
    const before=snapshot(s);
    expect(interveneCasting(s,2,false,id)).toBe(true);
    const result=snapshot(deserialize(serialize(s)));
    expect(result).toEqual({trust:before.trust+Number(id==='peer'),combi:before.combi+Number(id==='bridge'),
      battle:before.battle+(id==='rival'?2:0),crack:before.crack-Number(id==='bridge')});
  }
});

for(const [pair,options] of Object.entries(choices)){
  it.each(options.map(o=>[o.id,!pair.endsWith(':T20')] as const))(pair+' · %s 실제 일정 다음 날에만 도착하고 중복 효과가 없다',(id,extra)=>{
    const {s,a,b}=setup(pair,extra);
    expect(interveneCasting(s,2,extra,id)).toBe(true);
    const story=castingEncounter(s,2,extra)!;
    const texts=followups[pair as keyof typeof followups];
    expect(story.followup).toEqual(texts[id as keyof typeof texts]);
    expect([a,b]).toContain(story.followup!.sender);
    closeNotebook(s,R);
    const day=extra?65:58;
    s.day=day;
    completeAssignment(s);
    expect(s.inbox.some(m=>m.id.startsWith('personal:followup:'))).toBe(false);
    const saved=deserialize(serialize(s));
    const before=JSON.stringify(saved.rel);
    saved.day++;
    completeAssignment(saved);
    const loaded=deserialize(serialize(saved));
    completeAssignment(loaded);
    loaded.day++;
    completeAssignment(loaded);
    const mail=loaded.inbox.filter(m=>m.id.startsWith('personal:followup:'));
    expect(mail.map(m=>m.text)).toEqual(story.followup!.lines);
    expect(mail.every(m=>m.day===day+1 && m.from===story.followup!.sender && !m.read && m.channel==='dm')).toBe(true);
    expect(JSON.stringify(loaded.rel)).toBe(before);
  });
}
it('선택하지 않았거나 일정이 누락된 경우에는 연락이 오지 않는다',()=>{
  for(const choose of [false,true]){
    const {s}=setup('T02:T20');
    if(choose) interveneCasting(s,2,false,'rival');
    closeNotebook(s,R);
    s.day=58;
    if(!choose) chargeDaily(s,R);
    s.day++;
    chargeDaily(s,R);
    expect(s.inbox.some(m=>m.id.startsWith('personal:followup:'))).toBe(false);
  }
});
it('주간 일괄 진행에도 형 밥의 삼각대 약속이 이어진다',()=>{
  const {s}=setup('T02:T20');
  interveneCasting(s,2,false,'rival');
  closeNotebook(s,R);
  s.day=56;
  advanceDays(s,7,R,F);
  expect(s.inbox.find(m=>m.id==='personal:followup:58:0')).toMatchObject({day:59,from:'T20',text:expect.stringContaining('삼각대')});
});
it('높은 신뢰도 구간은 상승 폭이 줄고 상한은 100이다',()=>{
  for(const [start,end] of [[80,80.7],[95,95.4],[100,100]] as const){
    const {s,b}=setup('T02:T20');
    s.rel.mgr[b]!.rapport=start;
    interveneCasting(s,2,false,'peer');
    expect(deserialize(serialize(s)).rel.mgr[b]!.rapport).toBeCloseTo(end);
  }
});
it('두 계약의 응답과 발신자를 각각 보존한다',()=>{
  const {s}=setup('T02:T01',true);
  expect(interveneCasting(s,2,true,'cold')).toBe(true);
  expect(bookProject(s,2,'T02',3)).toBe(true);
  expect(interveneCasting(s,2,false,'rival')).toBe(true);
  closeNotebook(s,R);
  s.day=56;
  advanceDays(s,14,R,F);
  const mail=s.inbox.filter(m=>m.id.startsWith('personal:followup:'));
  expect(mail.filter(m=>m.day===59).map(m=>m.text)).toEqual(followups['T02:T20'].rival.lines);
  expect(mail.filter(m=>m.day===66).map(m=>m.text)).toEqual(followups['T02:T01'].cold.lines);
});
