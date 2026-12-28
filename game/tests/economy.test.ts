import {it,expect} from 'vitest';
import {debuted} from '../src/dev/saves';
import {R,F} from '../src/game';
import {deserialize,serialize} from '../src/core/save';
import {amount,businessOffers,closeBusiness,investStart,reliefStart,reserve,runBusiness,spendWeekend,weekendOptions,weekendOffer} from '../src/core/economy';
import {scheduleBusiness,recommendBusiness} from '../src/core/business-plan';
import {ensurePressure,trainFeeMult} from '../src/core/pressure-state';
import {draft} from '../src/core/studio';
import {board} from '../src/core/week-ac';
import {recommendWeek} from '../src/core/week-recommend';
import {confirmWeek} from '../src/core/week-plan';
import {openMonday,toNight} from './week1';

it('기간·데뷔별 최소 잔액, 10/14일 레슨비',()=>{
  const s=debuted();
  expect(reserve(s)).toBe(800000);
  delete s.company.debutDay;
  for(const [day,n] of [[28,120],[56,150],[84,120]] as const){
    s.day=day;expect(reserve(s)).toBe(n*10000);
  }
  const p=ensurePressure(s);
  p.limited=true;p.debtDays=10;expect(trainFeeMult(s,R)).toBe(1.5);
  p.debtDays=14;expect(trainFeeMult(s,R)).toBe(2);
});
it('예약은 무료, 실행 때 잔액 재검사, 재접속 후 재결제 금지',()=>{
  let s=debuted();const price=-amount(s,investStart);
  const money=s.company.balance;
  const r=scheduleBusiness(s,draft(s,R),R,investStart);
  expect(r.error).toBe('');
  expect(s.company.balance).toBe(money);
  s.company.balance=price+reserve(s)-1;
  runBusiness(s,R,investStart);
  expect(s.company.balance).toBe(price+reserve(s)-1);
  s.company.balance++;
  runBusiness(s,R,investStart);
  expect(s.company.balance).toBe(reserve(s));
  s=deserialize(serialize(s));
  runBusiness(s,R,investStart);
  expect(s.company.balance).toBe(reserve(s));
});
it('주간표 확정 → 저장 복귀 → 실제 업무에서 한 번만 결제',()=>{
  let s=debuted();openMonday(s);
  const r=scheduleBusiness(s,draft(s,R),R,investStart+1);
  expect(r.error).toBe('');
  s.studio=recommendWeek(s,r.next,R,F).next;
  const chosen=board(s,s.studio,R).find(c=>c.job?.task==='business_20')!;
  expect(chosen).toBeDefined();
  expect(confirmWeek(s,s.studio,R,{daily:true})).toBe(true);
  s=deserialize(serialize(s));
  toNight(s,s.day+chosen.day);
  expect(s.cashHistory?.filter(x=>x.label==='보컬 집중 레슨'&&x.by===-350000)).toHaveLength(1);
});
it('저잔액 추천은 미리보기이고 이미 편성한 업무를 중복 제안하지 않는다',()=>{
  const s=debuted();s.company.balance=300000;
  const w=draft(s,R),before=serialize(s),next=recommendBusiness(s,w,R);
  expect(serialize(s)).toEqual(before);
  const j=board(s,next,R).find(c=>c.job?.task.startsWith('business_'))!.job!;
  const i=Number(j.task.slice(9));
  expect(businessOffers(s)).toContain(i);
  expect(scheduleBusiness(s,next,R,i).error).toBeTruthy();
  expect(amount(s,i)).toBeGreaterThan(0);
});
it('계약과 위기 지원금은 저장 후에도 정산일에 한 번만 반영',()=>{
  let s=debuted(),v=amount(s,13);
  runBusiness(s,R,13);
  s=deserialize(serialize(s));
  for(let i=0;i<2;i++){
    s.day+=7;const cash=s.company.balance;closeBusiness(s,R);closeBusiness(s,R);
    expect(s.company.balance-cash).toBe(v);
  }
  s.company.balance=-200000;ensurePressure(s).debtDays=5;
  runBusiness(s,R,reliefStart);
  expect(s.company.balance).toBe(-60000);
  s.day+=14;closeBusiness(s,R);closeBusiness(s,R);
  expect(s.company.balance).toBe(-200000);
});
it('주말은 약속·보충 연습을 먼저 지키고 여행과 외주 중 하나만 정산',()=>{
  const s=debuted();s.company.balance=-1;
  for(let i=0;i<5;i++){closeBusiness(s,R);s.day++}
  const job=weekendOffer(s)!;
  expect(job).toBeDefined();
  s.weekendRoom={turn:0,visits:{},items:[],now:{week:32,pick:'meet-0',stage:'news'}};
  expect(weekendOptions(s)).toBeUndefined();
  const now=s.weekendRoom.now!;now.pick='out-0';now.drill=true;
  expect(weekendOptions(s)).toBeUndefined();
  delete now.drill;s.company.balance=2000000;
  const alt=structuredClone(s);
  expect(spendWeekend(s,R,true)).toBe(true);expect(s.company.balance).toBe(1300000);
  expect(spendWeekend(s,R,false)).toBe(false);
  expect(spendWeekend(alt,R,false)).toBe(true);expect(alt.company.balance).toBe(2000000+job[2]*10000);
  expect(spendWeekend(alt,R,false)).toBe(false);
});
it('실행 단계에서도 한도와 중복 정산을 확인하고 상환할 돈을 매출에서 제외한다',async()=>{
  const s=debuted(),start=s.company.balance;
  const {revenueOf,ensureLedger}=await import('../src/core/ledger');
  runBusiness(s,R,0);runBusiness(s,R,0);runBusiness(s,R,1);runBusiness(s,R,2);
  expect(s.company.balance-start).toBe(amount(s,0)+amount(s,1));
  s.company.balance=-900000;ensurePressure(s).debtDays=6;
  const before=revenueOf(ensureLedger(s));
  runBusiness(s,R,reliefStart+2);
  expect(revenueOf(ensureLedger(s))).toBe(before);
});
it('편성 미리보기와 지출 예정액을 봐도 실제 결제는 일어나지 않는다',async()=>{
  const {forecast}=await import('../src/core/week-forecast');
  const {previewWeek}=await import('../src/core/week-preview');
  const s=debuted(),w=draft(s,R),before=serialize(s);
  const r=scheduleBusiness(s,w,R,investStart+2);
  expect(r.error).toBe('');
  expect(forecast(s,r.next,R).cost-forecast(s,w,R).cost).toBe(500000);
  previewWeek(s,r.next,R,F);
  expect(serialize(s)).toBe(before);
});
