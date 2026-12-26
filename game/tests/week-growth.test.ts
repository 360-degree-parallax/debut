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
import {practiceRange,growthReport,rankBand,practiceGuide} from '../src/core/week-growth';
it('네 명의 강점은 달라도 보완은 본업 세 축에서만 고른다',()=>{
 const s=setup(),before=JSON.stringify(s);
 expect(Object.fromEntries(s.members.map(m=>[m.id,practiceGuide(m.skills,R).strongest]))).toEqual({
  T01:['vocal'],T02:['dance'],T03:['allure'],T20:['rap']
 });
 expect(JSON.stringify(s)).toBe(before);
 const skills={...s.members[0]!.skills,rap:30,vocal:30,dance:30};
 expect(practiceGuide(skills,R).focus).toEqual([]);
 expect(practiceGuide({...skills,rap:40},R).focus).toEqual(['vocal','dance']);
 expect(practiceGuide({...skills,vocal:60,dance:60},R).strongest).toEqual(['vocal','dance']);
});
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
 expect(rankBand(6499,R).next).toBe('A');
 expect(rankBand(6500,R).grade).toBe('A');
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

import {enqueue, finishAll, startRun} from '../src/core/day';
import {recordGrowth} from '../src/core/team-growth';
import {CORE_SKILLS} from '../src/core/model';

function plateau(seed=3) {
  const s=setup(112, seed);
  s.company.debutDay=84;
  for (const m of s.members) {
    m.skills.vocal=35;
    m.skills.dance=25;
    m.skills.rap=30;
  }
  for (s.day=90; s.day<=111; s.day+=7) recordGrowth(s);
  s.day=112;
  return s;
}
function recover(s:ReturnType<typeof setup>, task='rest_dorm', approach='dorm', members:string[]=[]) {
  expect(enqueue(s,task,approach,members,R)).toBeNull();
  startRun(s);
  const [result]=finishAll(s,R);
  expect(result).toBeDefined();
  return result!;
}
it('3주 정체 뒤 단체 휴식은 각자 성장 여력이 있는 가장 낮은 본업에 표시 10점만 더한다',()=>{
  const s=plateau(), [one,two]=s.members;
  one!.potential.ceiling.dance=25;
  for (const k of CORE_SKILLS) two!.potential.ceiling[k]=two!.skills[k];
  const result=recover(s);
  expect(result.note).toContain('회복 효과');
  expect(points(one!.skills.rap,R)).toBe(3010);
  expect(two!.skills.rap).toBe(30);
  expect(points(s.members[2]!.skills.dance,R)).toBe(2510);
  expect(result.event.deltas.filter(d=>d.kind==='skill')).toHaveLength(s.members.length-1);
});
it('개인 휴식은 해당 멤버만 적용하고 저장 후 같은 주의 재지급을 막는다',()=>{
  const s=plateau(), id=s.members[1]!.id;
  const r=recover(s,'rest_one','one',[id]);
  expect(r.event.deltas.filter(d=>d.kind==='skill').map(d=>d.member)).toEqual([id]);
  const next=deserialize(serialize(s));
  next.day++;
  next.phase='morning';
  next.minute=R.dayStartMinute;
  expect(recover(next).event.deltas.some(d=>d.kind==='skill')).toBe(false);
});
it('데뷔 전·기록 부족·멤버 교체·표시 1점 미만의 실제 성장도 정체 보정에서 제외한다',()=>{
  for (const change of [
    (s:ReturnType<typeof setup>)=>s.company.debutDay=null,
    (s:ReturnType<typeof setup>)=>s.company.debutDay=91,
    (s:ReturnType<typeof setup>)=>s.growthMarks!.splice(1,1),
    (s:ReturnType<typeof setup>)=>delete s.growthMarks![0]!.members[s.members[0]!.id],
    (s:ReturnType<typeof setup>)=>s.members[0]!.skills.rap+=0.001,
  ]) {
    const s=plateau();
    change(s);
    expect(recover(s).event.deltas.some(d=>d.kind==='skill')).toBe(false);
  }
});
it('면담은 성공한 대상에게만 회복 효과를 준다',()=>{
  const seen=new Set<boolean>();
  for(let seed=1;seed<=40&&seen.size<2;seed++){
    const s=plateau(seed),id=s.members[0]!.id;
    const result=recover(s,'care_talk','listen',[id]);
    const success=['success','great'].includes(result.roll.grade);
    seen.add(success);
    expect(result.event.deltas.filter(d=>d.kind==='skill').map(d=>d.member)).toEqual(success?[id]:[]);
  }
  expect(seen.size).toBe(2);
});
