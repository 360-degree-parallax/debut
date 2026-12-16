import {expect,it} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {newGame} from '../src/core/setup';
import {ensureActivity} from '../src/core/activity';
import {showDates,reserveShow,finishShow,recordMinutes,rescueShow} from '../src/core/shows';
import {settleConcert,ownedSongs,type ConcertPlan} from '../src/core/concert';
import {monthEndReview,promote,raiseSalary} from '../src/core/manager-career';
import {buyFacility,chargeUpkeep} from '../src/core/company-growth';
import {buildMonthReport} from '../src/core/notebook';
import {serialize,deserialize} from '../src/core/save';
import {scheduleConflict} from '../src/core/solo-career';
import {endDay} from '../src/core/day';
import {feedView} from '../src/core/feed';

function fixture(){
  const s=newGame(5,['T01','T02','T03','T20'],R,F);
  s.company.debutDay=0;s.day=200;s.company.trust=90;s.company.balance=30000000;
  s.group.fandom=72;s.group.popularity=90;s.group.opinion=60;
  s.team={roles:{},set:false,roleOpen:false,setDay:null,meeting:null,subTold:[],plans:[{comeback:100,day:80,concept:'x',title:'a' as never,fit:0,repeat:false,wanted:false,how:'ceo'}]};
  s.calendar={comebacks:[],day0Weekday:0};
  ensureActivity(s,R,F);s.activity!.stats.wins=3;
  const plan:ConcertPlan={tier:1,price:'normal',kind:'concert',day:showDates(s,R,1)[0]!,setlist:[{song:ownedSongs(s)[0]!.id,members:s.members.map(m=>m.id)}]};
  return {s,plan};
}
it('예매 후 판매율 고정 · 섭외 차단 · 당일 밤에 장부와 공연 티켓 한 건',()=>{
  const {s,plan}=fixture(),cash=s.company.balance;
  expect(reserveShow(s,R,plan)).toBe(true);
  expect(reserveShow(s,R,plan)).toBe(false);
  expect(feedView(s,R).some(p=>p.text.includes('콘서트'))).toBe(true);
  expect(scheduleConflict(s,'T01',[plan.day])).toContainEqual({day:plan.day,kind:'booked'});
  const prev=settleConcert(s,R,s.concert!.plan!);
  expect(finishShow(s,R)).toBe(false);
  expect(s.company.balance).toBe(cash);
  const x=deserialize(serialize(s));x.group.fandom=1;x.day=plan.day;
  endDay(x,R,F);
  const r=x.concert!.history[0]!;
  expect(r.seatsSold).toBe(prev.seatsSold);
  expect(r.viewed).toBe(false);
  expect(x.ledger!.in['공연 매출']).toBe(prev.revenue);
  expect(finishShow(x,R)).toBe(false);
  expect(x.concert!.history).toHaveLength(1);
});
it('초대석은 매출에서 제외하고 판매 부진 대책은 한 번만 적용한다',()=>{
  const {s,plan}=fixture();s.group.fandom=55;s.group.opinion=0;plan.price='high';
  expect(reserveShow(s,R,plan)).toBe(true);
  const first=settleConcert(s,R,s.concert!.plan!);
  expect(rescueShow(s,R,'invite')).toBe(true);
  expect(rescueShow(s,R,'discount')).toBe(false);
  const after=settleConcert(s,R,s.concert!.plan!);
  expect(after.sell).toBeGreaterThan(first.sell);expect(after.revenue).toBe(first.revenue);
});
it('공연 취소 비용은 한 번만, 당일 재정산 없음',()=>{
  const {s,plan}=fixture();s.group.fandom=55;s.group.opinion=0;plan.price='high';
  reserveShow(s,R,plan);expect(rescueShow(s,R,'cancel')).toBe(true);
  const balance=s.company.balance;s.day=plan.day;
  expect(finishShow(s,R)).toBe(false);expect(s.company.balance).toBe(balance);
  expect(s.concert!.history[0]!.cancelled).toBe(true);
});
it('월말 보고에서 시설 유지비와 승진 심사를 한 번만 처리한다',()=>{
  const {s}=fixture();s.day=R.idol.monthDays*6-1;
  expect(buyFacility(s,'practice')).toBe(true);
  expect(buyFacility(s,'booth')).toBe(true);expect(recordMinutes(s,2)).toBe(96);
  buildMonthReport(s,R,[]);
  expect(chargeUpkeep(s,6)).toBe(0);
  expect(promote(s)).toBe(true);expect(raiseSalary(s,5)).toBe('accepted');
  expect(raiseSalary(s,5)).toBe('closed');
  s.company.tier=R.company.tiers[2]!;s.company.trust=90;
  s.day=R.idol.monthDays*15-1;
  expect(monthEndReview(s,R).ok).toBe(true);
  expect(promote(s)).toBe(true);expect(s.career!.rank).toBe('chief');
});
it('공연 굿즈의 수입과 제작비는 표 매출과 따로 한 번만 기록한다',()=>{
  const {s,plan}=fixture();s.group.fandom=100;s.group.opinion=100;
  expect(reserveShow(s,R,plan)).toBe(true);
  const p=s.concert!.plan!;p.goods=true;p.encore=p.setlist[0]!.song;
  const cash=s.company.balance;
  const preview=settleConcert(s,R,p);
  s.day=plan.day;
  expect(finishShow(s,R)).toBe(true);
  expect(s.ledger!.in['공연 굿즈']).toBe(preview.goods!.revenue);
  expect(s.ledger!.out['공연 굿즈 제작']).toBe(preview.goods!.cost);
  expect(s.company.balance-cash).toBe(preview.companyNet);
  expect(finishShow(s,R)).toBe(false);
});
