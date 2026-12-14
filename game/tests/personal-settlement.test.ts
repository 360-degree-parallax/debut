import { expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { buildMonthReport, chargeDaily, chooseSettle, closeNotebook } from '../src/core/notebook';
import { autoSubmit } from '../src/core/month-report';
import { ensureLedger } from '../src/core/ledger';
import { bookProject, bookedMember, firstPaid, offerFor, preparationOf } from '../src/core/personal-settlement';
import { reviewScenes, personalChat, personalLines } from '../src/core/review';
import { deserialize, serialize } from '../src/core/save';
import type { GameState, MonthReport } from '../src/core/model';

const ids = ['T01','T02','T03','T20'];
function start() {
  const st=newGame(9,ids,R,F);
  st.company.debutDay=0;
  st.manager.xp.negotiate=99;
  return st;
}
function month(st:GameState,n:number,income=0) {
  st.day=n*R.idol.monthDays-1;
  ensureLedger(st).in['앨범']=income;
  return buildMonthReport(st,R,[])!;
}
function finish(st:GameState,rep:MonthReport,order=ids) {
  autoSubmit(st,R);
  for (const id of order) expect(chooseSettle(st,id,'fix',R)).toBe(true);
  return reviewScenes(st,rep.month).map(x=>x.key);
}

it('같은 매출에서 네 멤버가 각자 처음 입금받는다. 준비비는 한 번만 뗀다',()=>{
  const st=start();
  const first:Record<string,number>={};
  for (let n=1;n<=9;n++) {
    const rep=month(st,n,3300000);
    finish(st,rep);
    for (const row of rep.sheets!) {
      const prep = row.deductions.filter(x=>x.id==='preparation');
      expect(prep.length).toBe(n===1?1:0);
      if (n===1) expect(prep[0]?.amount).toBe(preparationOf(row.member)?.amount);
      if (firstPaid(st,rep,row.member)) {
        expect(first[row.member]).toBeUndefined();
        first[row.member]=n;
        expect(row.paid).toBeGreaterThan(0);
      }
    }
    closeNotebook(st,R);
  }
  console.log('공동 매출 월 330만 원 추가 · 첫 입금 월',first);
  expect(Object.keys(first)).toEqual(['T03','T01','T20','T02']);
  expect(new Set(Object.values(first)).size).toBe(4);
  expect(new Set(ids.map(personalChat)).size).toBe(4);
  expect(new Set(ids.map(id=>personalLines(id)[0])).size).toBe(4);
  expect(st.inbox.filter(m=>m.id.endsWith(':dm') && m.id.includes(':settle:'))).toHaveLength(4);
});

it('같은 날 연습을 두 번 한 멤버만 하루치 레슨비를 내며 다음 달에는 반복되지 않는다',()=>{
  const st=start();
  st.processed.push('d0:train_solo.vocal:T20:a','d0:train_solo.vocal:T20:b');
  chargeDaily(st,R);
  const rep=month(st,1);
  const fees=(r:MonthReport)=>r.sheets!.map(x=>x.deductions.find(d=>d.id==='lesson')?.amount??0);
  expect(fees(rep)).toEqual([0,0,0,R.notebook.lessonPerMemberDay]);
  closeNotebook(st,R);
  expect(fees(month(st,2))).toEqual([0,0,0,0]);
});

it('개인 계약 5종은 다음 달 해당 멤버에게만 반영하고 회사 매출과 경비를 중복하지 않는다',()=>{
  let st=start();
  let rep=month(st,1);
  for (let i=1;i<=5;i++) {
    expect(bookProject(st,i,'T01')).toBe(false);
    finish(st,rep);
    const control=deserialize(serialize(st));
    const offer=offerFor(st,i)!;
    expect(bookProject(st,i,'missing')).toBe(false);
    expect(bookProject(st,i,'T02')).toBe(true);
    expect(bookProject(st,i,'T01')).toBe(false);
    st=deserialize(serialize(st));
    expect(bookedMember(st,i)).toBe('T02');
    closeNotebook(st,R); closeNotebook(control,R);
    rep=month(st,i+1);
    const plain=month(control,i+1);
    expect(rep.book.end-plain.book.end).toBe(offer.fee-offer.cost);
    for (const row of rep.sheets!) {
      const other=plain.sheets!.find(x=>x.member===row.member)!;
      expect(row.revenue).toBe(other.revenue);
      expect(row.result-other.result).toBe(row.member==='T02'?Math.round(offer.fee*R.notebook.split.member)-offer.cost:0);
    }
  }
});

it.each([1,2,3,4])('첫 입금 %i명 · 정산 순서가 달라도 같은 반응과 관계 결과', count=>{
  function run(order:string[]) {
    const st=start(),rep=month(st,1);
    rep.sheets!.forEach((row,i)=>{row.share=i<count?3000000:0;});
    const keys=finish(st,rep,order);
    expect(keys).toContain(['','ahead','two','three','together'][count]);
    expect(st.processed.filter(x=>x.includes(':solo:'))).toHaveLength(count===1?3:0);
    closeNotebook(st,R);
    const next=finish(st,month(st,2,50000000));
    expect(next.includes('last')).toBe(count<4);
    return {keys,pairs:st.rel.pairs};
  }
  expect(run(ids)).toEqual(run([...ids].reverse()));
});

it('미입금 상태로 장기 적자에 처음 도달한 달만 면담한다',()=>{
  const st=start();
  for(let n=1;n<=R.notebook.settleReact.longMinusMonths+2;n++){
    const rep=month(st,n);
    for(const row of rep.sheets!) row.share=0;
    finish(st,rep);
    closeNotebook(st,R);
  }
  expect(st.processed.filter(x=>x.endsWith(':T02') && x.startsWith('review:longWait:')))
    .toEqual(['review:longWait:'+(R.notebook.settleReact.longMinusMonths+1)+':T02']);
});

it('첫 외주를 태건에게 주면 공동 매출이 같아도 첫 입금이 당겨진다',()=>{
  function firstMonth(book:boolean){
    const st=start();
    for(let i=1;i<=9;i++){
      const rep=month(st,i,3300000);
      finish(st,rep);
      if(i===1 && book) expect(bookProject(st,i,'T02')).toBe(true);
      if(firstPaid(st,rep,'T02')) return i;
      closeNotebook(st,R);
    }
    throw new Error('태건 첫 입금 없음');
  }
  const normal=firstMonth(false),solo=firstMonth(true);
  console.log('태건 첫 입금 · 기본/개인 광고',normal,solo);
  expect(solo).toBeLessThan(normal);
});
