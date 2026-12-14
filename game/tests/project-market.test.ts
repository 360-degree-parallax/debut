import {expect,it} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {newGame} from '../src/core/setup';
import {ensureActivity} from '../src/core/activity';
import {autoSubmit} from '../src/core/month-report';
import {buildMonthReport,chooseSettle,closeNotebook} from '../src/core/notebook';
import {assigned,castingBrief,castingPlan} from '../src/core/project-casting';
import {assignmentAt,bookProject,completeAssignment,issueOffers,offersFor,projectsFor,quote} from '../src/core/personal-settlement';
import {serialize,deserialize} from '../src/core/save';
import {pairKey,type GameState} from '../src/core/model';

function setup(score=100){
  const s=newGame(9,['T01','T02','T03','T20'],R,F);
  s.company.debutDay=0;
  s.manager.xp.negotiate=99;
  const a=ensureActivity(s,R,F)!;
  a.pub={T01:score,T02:0,T03:10,T20:20};
  a.core={...a.pub};
  return s;
}
function settle(s:GameState,n:number){
  s.day=n*R.idol.monthDays-1;
  const rep=buildMonthReport(s,R,[])!;
  autoSubmit(s,R);
  for(const row of rep.sheets!) if(!row.done) chooseSettle(s,row.member,'fix',R);
  return rep;
}
it('업종별 견적은 발송 시 고정되고 추가 제안은 인기 기준부터 열린다',()=>{
  const s=setup(59);
  settle(s,1);
  expect(offersFor(s,1)).toHaveLength(1);
  const hot=setup(60);
  settle(hot,1);
  const offers=offersFor(hot,1);
  expect(offers).toHaveLength(2);
  for(const job of offers) expect(castingBrief(hot,1,job.id).request).toBe('T01');
  hot.activity!.core.T01=0;
  issueOffers(hot,1);
  expect(quote(deserialize(serialize(hot)),1,offers[0]!,'T01')).toBe(780000);
  expect(quote(hot,1,offers[0]!,'T02')).toBe(600000);
});
it.each(['T01','T02'])('추가 계약 먼저 확정, 날짜 충돌 차단, 개인별 장부 대조 %s',id=>{
  const s=setup();
  settle(s,1);
  const control=deserialize(serialize(s));
  expect(bookProject(s,1,id,3,true)).toBe(true);
  expect(bookProject(s,1,'T01',3)).toBe(false);
  expect(bookProject(s,1,'T01',10)).toBe(true);
  expect(bookProject(s,1,'T02',10,true)).toBe(false);
  const loaded=deserialize(serialize(s));
  expect(assignmentAt(loaded,30)?.member).toBe(id);
  expect(assignmentAt(loaded,37)?.member).toBe('T01');
  expect(assigned(loaded,2,'T01')).toBe(id==='T01'?2:1);
  closeNotebook(loaded,R);
  closeNotebook(control,R);
  const jobs=projectsFor(loaded,2);
  const rep=settle(loaded,2),plain=settle(control,2);
  expect(rep.book.end-plain.book.end).toBe(jobs.reduce((v,j)=>v+j.fee-j.cost,0));
  for(const row of rep.sheets!){
    const base=plain.sheets!.find(r=>r.member===row.member)!;
    expect(row.revenue).toBe(base.revenue);
    expect(row.result-base.result).toBe(jobs.filter(j=>j.member===row.member)
      .reduce((v,j)=>v+Math.round(j.fee*R.notebook.split.member)-j.cost,0));
  }
});
it.each([0,100])('실제 완료일의 현장 성과로 이전 담당자를 재섭외한다 %i',skill=>{
  const s=setup(50);
  settle(s,1);
  bookProject(s,1,'T01');
  closeNotebook(s,R);
  s.day=30;
  s.members.find(m=>m.id==='T01')!.skills.allure=skill;
  completeAssignment(s);
  completeAssignment(s);
  expect(s.inbox.filter(m=>m.id==='personal:work:30')).toHaveLength(1);
  s.activity!.pub.T01=0;
  s.activity!.core.T01=0;
  settle(s,2);
  expect(offersFor(s,2).map(o=>o.id)).toEqual(skill?['acting','advert']:['acting']);
  if(skill) expect(castingBrief(s,2,'advert')).toMatchObject({request:'T01',repeat:true});
});
it('몰아주기 누적 시 경고가 강해지고 기회를 돌려주면 당사자 사이 긴장이 완화된다',()=>{
  const s=setup();
  settle(s,1);
  bookProject(s,1,'T01',3);
  bookProject(s,1,'T01',10,true);
  closeNotebook(s,R);
  settle(s,2);
  const plan=castingPlan(s,2,'acting','T01');
  expect(plan.severe).toBe(true);
  const pair=s.rel.pairs[pairKey('T01',plan.peer)]!;
  const before=pair.crack;
  bookProject(s,2,'T01',3);
  expect(pair.crack).toBe(before+4);
  expect(s.inbox.at(-1)?.from).toBe(plan.peer);
  bookProject(s,2,plan.peer,10,true);
  expect(pair.crack).toBe(before+2);
});
