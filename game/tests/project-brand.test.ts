import {activeBrand,brandOffer} from '../src/core/project-brand';
import {expect,it} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {newGame} from '../src/core/setup';
import {ensureActivity} from '../src/core/activity';
import {autoSubmit} from '../src/core/month-report';
import {buildMonthReport,chooseSettle,closeNotebook} from '../src/core/notebook';
import {castingBrief,confirmCasting} from '../src/core/project-casting';
import {assignmentAt,bookProject,postProject,offersFor,projectsFor,quote} from '../src/core/personal-settlement';
import {serialize,deserialize} from '../src/core/save';
import {type GameState} from '../src/core/model';

function setup(score=100){
  const s=newGame(9,['T01','T02','T03','T20'],R,F);
  s.company.debutDay=0;
  s.manager.xp.negotiate=99;
  const a=ensureActivity(s,R,F)!;
  a.pub={T01:score,T02:0,T03:10,T20:20};
  a.core={...a.pub};
  s.members.find(m=>m.id==="T01")!.skills.allure=score;
  return s;
}
function settle(s:GameState,n:number){
  s.day=n*R.idol.monthDays-1;
  const rep=buildMonthReport(s,R,[])!;
  autoSubmit(s,R);
  for(const row of rep.sheets!) if(!row.done) chooseSettle(s,row.member,'fix',R);
  return rep;
}

it.each([[59,0],[60,2],[79,2],[80,3]])('브랜드 가치 %i · 전속 %i개월',(score,months)=>{
  const s=setup(score);
  settle(s,1);
  expect(brandOffer(s,1,'T01')?.months??0).toBe(months);
  expect(bookProject(s,1,'T01',3,false,true)).toBe(months!==0);
  if(!months) expect(bookProject(s,1,'T01')).toBe(true);
});
it('매혹이 등급을 바꾸되 제안 발송 후에는 조건 고정',()=>{
  const s=setup(70);
  s.members.find(m=>m.id==='T01')!.skills.allure=20;
  settle(s,1);
  expect(brandOffer(s,1,'T01')).toBeUndefined();
  s.members.find(m=>m.id==='T01')!.skills.allure=100;
  expect(bookProject(s,1,'T01',3,false,true)).toBe(false);
});
it('단건은 전속을 발생시키지 않고 다른 업종에는 전속을 붙일 수 없다',()=>{
  const s=setup();
  settle(s,1);
  expect(bookProject(s,1,'T01',10,true,true)).toBe(false);
  expect(bookProject(s,1,'T01')).toBe(true);
  expect(activeBrand(s,2,'T01')).toBeUndefined();
  expect(projectsFor(s,2)[0]!.fee).toBe(900000);
});
it('3개월 전속 · 촬영 월 한 번만 회사와 개인 장부 반영',()=>{
  const s=setup();
  settle(s,1);
  const control=deserialize(serialize(s));
  const advert=offersFor(s,1)[0]!;
  expect(quote(s,1,advert,'T01')).toBe(900000);
  expect(bookProject(s,1,'T01',3,false,true)).toBe(true);
  expect(bookProject(s,1,'T01',3,false,true)).toBe(false);
  const loaded=deserialize(serialize(s));
  expect(assignmentAt(loaded,30)?.fee).toBe(2430000);
  expect(quote(loaded,1,advert,'T02')).toBe(600000);
  closeNotebook(loaded,R);
  closeNotebook(control,R);
  const rep=settle(loaded,2),base=settle(control,2);
  expect(rep.book.end-base.book.end).toBe(2430000-60000);
  for(const row of rep.sheets!){
    const old=base.sheets!.find(m=>m.member===row.member)!;
    expect(row.result-old.result).toBe(row.member==='T01'?669000:0);
  }
  const balance=loaded.company.balance;
  postProject(loaded,2,R);
  postProject(loaded,3,R);
  expect(loaded.company.balance).toBe(balance);
  expect(projectsFor(loaded,3)).toHaveLength(0);
});
it('전속 중 광고 후보와 확정에서 제외 · 동료의 광고와 본인 연기는 허용',()=>{
  const s=setup();
  settle(s,1);
  bookProject(s,1,'T01',3,false,true);
  closeNotebook(s,R);
  s.activity!.pub.T02=s.activity!.core.T02=100;
  s.activity!.core.T01=50;
  s.processed.push('personal:hit:2:advert:T01:95');
  settle(s,2);
  expect(offersFor(s,2).map(j=>j.id)).toEqual(['acting','advert']);
  expect(castingBrief(s,2,'advert').request).toBe('T02');
  expect(confirmCasting(s,2,'advert','T01',10,R,true)).toBe(false);
  expect(bookProject(s,2,'T01',10,true)).toBe(false);
  expect(bookProject(s,2,'T01',3)).toBe(true);
  expect(bookProject(s,2,'T02',10,true)).toBe(true);
});
it.each([49,50,80])('만료 시 재평가 %i · 재계약은 별도 동의 후 다음 달 시작',score=>{
  const s=setup(60);
  settle(s,1);
  bookProject(s,1,'T01',3,false,true);
  closeNotebook(s,R);
  settle(s,2);
  closeNotebook(s,R);
  s.activity!.pub.T01=s.activity!.core.T01=score;
  s.members.find(m=>m.id==='T01')!.skills.allure=score;
  settle(s,3);
  expect(activeBrand(s,3,'T01')?.end).toBe(3);
  expect(activeBrand(s,4,'T01')).toBeUndefined();
  if(score<50){
    expect(brandOffer(s,3,'T01')).toBeUndefined();
    return;
  }
  const offer=offersFor(s,3)[1]!;
  expect(offer.id).toBe('advert');
  expect(castingBrief(s,3,'advert').request).toBe('T01');
  const fee=Math.round(quote(s,3,offer,'T01')*(score===80?2.7:1.8)*1.15);
  expect(brandOffer(s,3,'T01')).toMatchObject({renewal:true,fee,signed:false});
  expect(bookProject(s,3,'T01',10,true,true)).toBe(true);
  expect(activeBrand(s,4,'T01')?.end).toBe(score===80?6:5);
  expect(projectsFor(s,4)[0]!.fee).toBe(fee);
});
it('날짜 중복으로 거절되면 독점도 생기지 않는다',()=>{
  const s=setup();
  settle(s,1);
  bookProject(s,1,'T02',3,true);
  expect(bookProject(s,1,'T01',3,false,true)).toBe(false);
  expect(activeBrand(s,2,'T01')).toBeUndefined();
});
