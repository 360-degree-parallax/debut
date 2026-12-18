import {it,expect} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {newGame} from '../src/core/setup';
import {ensureActivity} from '../src/core/activity';
import {serialize,deserialize} from '../src/core/save';
import {chooseField,currentField,completeAssignment,issueOffers,offersFor} from '../src/core/personal-settlement';
import {dismissField,fieldChoices,fieldScore} from '../src/core/project-field';
import {castingBrief} from '../src/core/project-casting';
import {advanceDays} from '../src/core/day';
import scripts from '../data/project-field.json';

const ids=['T01','T02','T03','T20'];
function setup(month=1,member='T01',extra=false){
  const s=newGame(9,ids,R,F);
  s.calendar={day0Weekday:0,comebacks:[]};
  s.company.debutDay=0;
  s.day=28*month+(extra?9:2);
  const a=ensureActivity(s,R,F)!;
  a.pub[member]=a.core[member]=54;
  if(extra) s.processed.push('personal:second:'+month+':music','personal:extra:'+month+':'+member,'personal:extraDate:'+month+':10');
  else s.processed.push('personal:book:'+month+':'+member,'personal:date:'+month+':3');
  const m=s.members.find(m=>m.id===member)!;
  m.state.stamina=50;
  return {s,m};
}
for(const [index,job] of Object.keys(scripts).entries()){
  for(const id of ids) it.each(fieldChoices)(job+' '+id+' · %s 선택과 저장 복원',choice=>{
    const {s,m}=setup(index+1,id);
    const scene=currentField(s)!;
    expect(scene.job.id).toBe(job);
    expect(scene.lines.ask).toBeTruthy();
    expect(scene.lines[choice]).toBeTruthy();
    const skill=scene.skill;
    m.skills[skill]=45;
    m.potential.ceiling[skill]=85;
    const old=s.rel.mgr[id]!.rapport;
    const money=s.company.balance;
    expect(chooseField(s,s.day,choice)).toBe(true);
    const back=deserialize(serialize(s));
    expect(currentField(back)?.choice).toBe(choice);
    expect(chooseField(back,back.day,'trust')).toBe(false);
    expect(back.rel.mgr[id]!.rapport-old).toBe(choice==='trust'?1:0);
    expect(m.state.stamina).toBe(choice==='take'?46:50);
    expect(m.skills[skill]).toBe(choice==='learn'?46:45);
    expect(dismissField(back,back.day)).toBe(true);
    expect(dismissField(back,back.day)).toBe(false);
    expect(currentField(back)).toBeUndefined();
    completeAssignment(back);
    completeAssignment(back);
    expect(back.inbox.filter(msg=>msg.id==='personal:work:'+s.day)).toHaveLength(1);
    expect(back.company.balance).toBe(money);
  });
}
it('현장 판단이 다음 달 실제 재섭외를 바꾼다',()=>{
  for(const choice of fieldChoices){
    const {s,m}=setup();
    m.skills.allure=54;
    chooseField(s,s.day,choice);
    dismissField(s,s.day);
    completeAssignment(s);
    issueOffers(s,2);
    expect(offersFor(s,2).some(o=>o.id==='advert')).toBe(choice==='take');
    expect(castingBrief(s,2,'advert').repeat).toBe(choice==='take');
  }
});
it('체력 부족, 실력 상한, 날짜 오류와 완료된 계약',()=>{
  const {s,m}=setup();
  m.state.stamina=3;
  m.skills.allure=m.potential.ceiling.allure;
  expect(chooseField(s,s.day,'take')).toBe(false);
  expect(chooseField(s,s.day+1,'learn')).toBe(false);
  expect(dismissField(s,s.day)).toBe(false);
  expect(currentField(s)?.canGrow).toBe(false);
  expect(chooseField(s,s.day,'learn')).toBe(true);
  expect(m.skills.allure).toBe(m.potential.ceiling.allure);
  expect(fieldScore(s,s.day)).toBe(3);
  completeAssignment(s);
  expect(currentField(s)).toBeUndefined();
});
it.each([false,true])('공백기 하루 모드 당일 현장에서 멈추고 한 번만 처리 · 추가 계약 %s',extra=>{
  const {s}=setup(1,'T01',extra);
  const day=s.day;
  s.day-=2;s.mode='offseason';
  expect(currentField(s)).toBeUndefined();
  // DEC-181: 공백기도 하루 모드. 현장이 열린 날 아침에 평일 자동 진행이 멈춘다(needsChoice 'scene')
  for(let i=0;i<9&&!currentField(s);i++)advanceDays(s,1,R,F);
  expect(s.day).toBe(day);
  expect(currentField(s)?.job.id).toBe(extra?'music':'advert');
  expect(chooseField(s,day,'trust')).toBe(true);
  const saved=deserialize(serialize(s));
  expect(saved.day).toBe(day);
  dismissField(saved,day);
  advanceDays(saved,2,R,F);
  expect(saved.processed.filter(k=>k==='personal:work:'+day)).toHaveLength(1);
});
