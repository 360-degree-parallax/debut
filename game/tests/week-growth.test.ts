import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {draft} from '../src/core/studio';
import {ensureHand} from "../src/core/hand";
function setup(day=7,seed=3){
 const s=newStoryGame(seed);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 return s;
}
import {practiceRange,growthReport,rankBand} from '../src/core/week-growth';
import {solo,launch} from '../src/core/studio';
import {points} from '../src/core/points';
it('선택한 멤버·축을 기준으로 판정 범위를 표시하고 저장과 난수 상태를 유지한다',()=>{
 const s=setup(),m=s.members[2]!,j={...solo(m.id),approach:'dance'};
 const before=JSON.stringify(s),r=practiceRange(s,j,m.id,R)!;
 expect(r.axis).toBe('dance');
 expect(r.now).toBe(points(m.skills.dance,R));
 expect(r.max).toBeGreaterThanOrEqual(r.min);
 expect(r.min).toBeGreaterThanOrEqual(r.now);
 expect(practiceRange(s,{...j,approach:'weak'},m.id,R)).toBeUndefined();
 expect(JSON.stringify(s)).toBe(before);
 expect(rankBand(649,R).next).toBe('A');
 expect(rankBand(650,R).grade).toBe('A');
 expect(rankBand(R.notebook.skillGrade.SSS,R).next).toBeUndefined();
});
it('오늘 이후 평일 훈련만 집계하고 결산에는 예상치를 넣지 않는다',()=>{
 const s=setup(8),m=s.members[0]!,j=solo(m.id),w=draft(s,R);
 w.calendar={0:j,2:j,5:j};w.afternoons={};w.jobs=[j];
 const rows=growthReport(s,w,R);
 expect(rows[0]!.slots).toEqual(['1-0','2-0']);
 expect(rows[1]!.slots).toEqual([]);
 expect(growthReport(s,w,R,true)[0]!.slots).toEqual([]);
});
it('그룹 루틴은 세 축을 올리되 참여 횟수는 한 번으로 센다',()=>{
 const s=setup(14),w=draft(s,R);
 w.calendar={};w.afternoons={};w.jobs=[{task:'practice_group',approach:'routine',members:[]}];
 for(const row of growthReport(s,w,R)){
  expect(row.slots).toHaveLength(1);
  expect(row.estimated.every(v=>v.max>=v.now)).toBe(true);
  expect(row.estimated.some(v=>v.max>v.now)).toBe(true);
 }
});

import {confirmWeek} from '../src/core/week-plan';
import {weekRanges} from '../src/core/week-growth';
import {serialize,deserialize} from '../src/core/save';
import {growthAmount} from '../src/core/effects';
import {gameYearDays} from '../src/core/calendar';

it('확정한 예상치는 저장·복원과 실력 변화 후에도 유지한다',()=>{
 const s=setup(14),w=draft(s,R),id=s.members[0]!.id;
 w.jobs=[{...solo(id),approach:'dance'}];
 s.studio=w;
 const expected=weekRanges(s,w,R);
 expect(expected[id]!.high).toBeGreaterThan(0);
 expect(confirmWeek(s,w,R)).toBe(true);
 s.members[0]!.skills.dance+=1;
 expect(deserialize(serialize(s)).studio?.expectedGrowth).toEqual(expected);
 expect(confirmWeek(s,s.studio!,R)).toBe(false);
});
it('데뷔 후 첫해만 본업 3종의 성장량에 배율을 적용한다',()=>{
 const s=setup(84),id=s.members[0]!.id,year=gameYearDays(R);
 const base={...R,growth:{...R.growth,firstCareerYear:1}};
 s.company.debutDay=84;
 for(const day of [-1,0,year-1,year]){
  s.day=84+day;
  for(const axis of ['vocal','dance','rap','allure'] as const){
   const factor=day>=0&&day<year&&axis!=='allure'?0.9:1;
   for(const field of [true,false]){
    expect(growthAmount(s,id,axis,1,R,field)).toBeCloseTo(factor*growthAmount(s,id,axis,1,base,field));
   }
  }
 }
});
it('예상이 없는 구버전 확정 일정은 실행할 때 과거 수치를 만들지 않는다',()=>{
 const s=setup(14),w=draft(s,R);
 w.jobs=[{...solo(s.members[0]!.id),approach:'dance'}];
 s.studio=w;
 expect(confirmWeek(s,w,R)).toBe(true);
 delete s.studio!.expectedGrowth;
 expect(launch(s,s.studio!,R)).toBe(true);
 expect(s.studio?.expectedGrowth).toBeUndefined();
});
