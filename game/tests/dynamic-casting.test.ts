import { expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { ensureActivity } from '../src/core/activity';
import { castingBrief, recordRequest, castingPlan } from '../src/core/project-casting';
import { assignmentAt, bookProject } from '../src/core/personal-settlement';
import { buildMonthReport, closeNotebook, chooseSettle } from '../src/core/notebook';
import { autoSubmit } from '../src/core/month-report';
import { advanceDays } from '../src/core/day';
import { serialize, deserialize } from '../src/core/save';

const ids=['T01','T02','T03','T20'];
function setup(){
  const s=newGame(9,ids,R,F);
  s.company.debutDay=0;
  s.day=27;
  s.manager.xp.negotiate=99;
  s.calendar={comebacks:[],day0Weekday:0};
  const a=ensureActivity(s,R,F)!;
  a.pub={T01:10,T02:20,T03:90,T20:10};
  a.core={T01:90,T02:20,T03:10,T20:10};
  return s;
}
it('같은 팀의 업종별 섭외와 멤버별 반응이 달라진다',()=>{
  const s=setup();
  for(const job of ['advert','acting']) expect(castingBrief(s,1,job).request).toBe('T03');
  for(const job of ['editing','lyrics','music']) expect(castingBrief(s,1,job).request).toBe('T01');
  s.activity!.pub.T01=100;
  const next=castingBrief(s,1,'advert');
  expect(next.request).toBe('T01');
  expect(next.volunteer).toBe('T03');
  expect(next.pitch).toContain('반 가린');
  expect(next.reason).toBeTruthy();
  expect(next.reason).not.toMatch(/\d/);
});
it('같은 업종에서도 팬덤만 변해 희망 멤버가 바뀌고 월말 발송 당시 기록은 유지된다',()=>{
  const s=setup();
  s.activity!.pub.T03=25;
  s.activity!.core.T01=10;
  expect(castingBrief(s,1,'advert').request).toBe('T03');
  s.activity!.core.T01=95;
  buildMonthReport(s,R,[]);
  const saved=castingBrief(s,1,'advert');
  expect(saved.request).toBe('T01');
  expect(saved.reason).toContain('팬');
  s.activity!.core.T01=0;
  recordRequest(s,1,'advert');
  const loaded=deserialize(serialize(s));
  expect(castingBrief(loaded,1,'advert')).toEqual(saved);
  expect(castingBrief(loaded,6,'advert').request).toBe('T03');
  expect(loaded.processed.filter(k=>k.startsWith('personal:request:1:'))).toHaveLength(1);
});
it('모두 동점이면 원래 희망자를 유지하고, 이탈한 멤버는 요청에서 제외한다',()=>{
  const s=setup();
  for(const id of ids) s.activity!.core[id]=s.activity!.pub[id]=30;
  expect(castingBrief(s,1,'advert').request).toBe('T03');
  recordRequest(s,1,'advert');
  s.members=s.members.filter(x=>x.id!=='T03');
  const brief=castingBrief(s,1,'advert');
  expect(s.members.some(m=>m.id===brief.request)).toBe(true);
  expect(brief.request).not.toBe(brief.volunteer);
});
it('선택에서 밀린 실제 지원자가 관계 판정에도 반영된다',()=>{
  const s=setup();
  s.activity!.pub.T01=100;
  s.processed.push('personal:book:5:T01');
  expect(castingPlan(s,6,'advert','T01')).toMatchObject({action:'repeat',peer:'T03'});
});

function booked(){
  const s=setup();
  const rep=buildMonthReport(s,R,[])!;
  autoSubmit(s,R);
  for(const sh of rep.sheets!) if(!sh.done) chooseSettle(s,sh.member,'fix',R);
  expect(bookProject(s,1,'T02',3)).toBe(true);
  closeNotebook(s,R);
  s.day=28;s.mode='offseason'; // DEC-181: 공백기도 하루 모드
  return s;
}
it('선택한 날에 개인 일정이 한 번만 끝나고 개인 톡과 기록에 한 번씩 남는다',()=>{
  const s=booked();
  expect(assignmentAt(s,30)?.name).toBe('진태건');
  expect(assignmentAt(s,37)).toBeUndefined();
  advanceDays(s,7,R,F);
  expect(s.inbox.filter(m=>m.id==='personal:work:30')).toHaveLength(1);
  expect(s.log.filter(l=>l.text==='진태건 · 개인 광고 · 룩북 모델 완료')).toHaveLength(1);
  const again=deserialize(serialize(s));
  advanceDays(again,1,R,F);
  expect(again.inbox.filter(m=>m.id==='personal:work:30')).toHaveLength(1);
});
