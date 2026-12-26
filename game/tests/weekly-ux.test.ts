import {it,expect} from 'vitest';
import {R,F,act,newStoryGame,newTestGame} from '../src/game';
import {ensureFeed} from '../src/core/feed';
import {revision,submitReview} from '../src/core/wordReview';
import {weekReview} from '../src/core/week-review';
import {serialize,deserialize} from '../src/core/save';
import {recordMorning,report} from '../src/core/weekly-record';
import {phaseGoal,agenda} from '../src/core/weekly-agenda';
import {endDay} from '../src/core/day';
import {draft} from '../src/core/studio';
import {people} from '../src/core/weekend';
import {CORE_SKILLS} from '../src/core/model';
import {stageNeed,debutTarget} from '../src/core/opening';
import {recordPerformance,closeLevelDay,levelView} from '../src/core/group-level';

function team(){
  const s=newStoryGame(3);
  act.nameCompany(s,'시험');act.prologue(s,'시험','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'시험');act.t4.done(s,false);
  s.firstWeek08={personal:[],practiceAnswer:'yes'};
  s.day=14;s.incidents=[];return s;
}
it('월요일 동시 마감 세 건 중 한 건 거절 후 저장 복귀 · 열람 중 변화 없음',()=>{
  const s=team();s.hand=null;
  ensureFeed(s,R).tasks=[1,2,3].map(i=>({uid:'post'+i,member:'T01',kind:'draft',status:'open',item:40,day:s.day,chosen:null}));
  const before=serialize(s);
  expect(weekReview(s).approvals).toHaveLength(3);
  expect(serialize(s)).toBe(before);
  submitReview(s,R,'post2',revision(s,'post2')!,'block');
  const loaded=deserialize(serialize(s));
  expect(weekReview(loaded).approvals.map(a=>a.id)).toEqual(['post1','post3']);
});
it('일별 잔액 차액으로만 정산 · 재열람 불변 · 최근 3주만 보관',()=>{
  const s=newTestGame(7);s.day=7;
  recordMorning(s,R);
  for(let i=0;i<28;i++)endDay(s,R,F);
  const loaded=deserialize(serialize(s)),before=serialize(loaded);
  expect(loaded.weeklyRecord!.rows.length).toBe(21);
  const a=report(loaded,28,R);
  expect(a.days).toBe(7);
  expect(a.cash).toBe(loaded.company.balance-a.rows[0]!.before!.cash);
  expect(serialize(loaded)).toBe(before);
});
it('기록 없음과 0, 데뷔로 인한 지표 전환 구분',()=>{
  const s=team();
  expect(report(s,14,R).cash).toBeUndefined();
  recordMorning(s,R);s.company.debutDay=15;s.day++;recordMorning(s,R);
  expect(report(s,14,R)).toMatchObject({cash:0,fans:null});
});
it('성과 중복과 레벨 상한 초과분 제외',()=>{
  const s=team();s.groupLevel={turns:0,bonus:0,pending:0,closed:13};recordMorning(s,R);
  for(let i=0;i<7;i++){
    recordPerformance(s,R,'great');recordPerformance(s,R,'great');
    closeLevelDay(s,R);s.day++;recordMorning(s,R);
  }
  const row=report(s,14,R);
  expect(row.bonus).toBe(s.groupLevel.bonus);
  expect(row.base!+row.bonus!).toBe(levelView(s,R).xp);
});
it('재평가 완화와 경계에서 실제 평가 조건 사용',()=>{
  const s=team(),o=s.opening!;
  o.step=R.opening.checkpoints.length-1;o.extensions=1;
  const target=debutTarget(R.opening.checkpoints[o.step]!.target,1,R);
  s.group.popularity=stageNeed(s,R)!.target;
  // DEC-415: 평가 점수에 무대 · 호흡이 들어가므로 같은 값으로 맞춤
  for(const m of s.members)for(const k of [...CORE_SKILLS,'stage'] as const)m.skills[k]=target;
  for(const p of Object.values(s.rel.pairs))p.combi=target;
  expect(phaseGoal(s,R)?.pass).toBe(true);
  s.members[0]!.skills.vocal-=0.01;
  expect(phaseGoal(s,R)?.pass).toBe(false);
});
it('오늘부터 28일 · 변경된 컴백과 공연 중 가까운 날짜 우선',()=>{
  const s=team();s.company.debutDay=0;s.day=R.idol.monthDays*R.groupLevel.months-10;
  s.calendar={day0Weekday:0,comebacks:[s.day+27,s.day+28]};
  expect(agenda(s,R).map(r=>r.day-s.day)).toEqual([10,27]);
  expect(phaseGoal(s,R)?.label).toContain('2주년');
  s.calendar.comebacks=[s.day];
  expect(agenda(s,R).map(r=>r.day-s.day)).toEqual([0,10]);
  expect(phaseGoal(s,R)?.label).toContain('컴백');
});
it('주말 약속은 편성된 칸만 표시하고 저장된 주간표는 유지한다',()=>{
  const s=team();s.studio=draft(s,R);
  s.studio.personal={'5-pm':people[0]!.name,'6-am':'휴식'};
  const before=serialize(s);
  expect(agenda(s,R).filter(x=>x.title.includes('약속'))).toEqual([
    expect.objectContaining({day:19,detail:people[0]!.hint,planned:false})]);
  expect(serialize(s)).toBe(before);
});
it('280턴과 107주를 같은 748일 성과표와 총 기본 XP로 환산해 비교한다',()=>{
  const c=R.groupLevel, days=c.prepDays+c.months*R.idol.monthDays;
  const runs=(turns:number,seed:number,cap:number)=>{
    let bonus=0,peak=0,r=seed;
    for(let d=1;d<=days;d++){
      // 민감도 확인용 합성 표본. 게임 성공률이나 실제 밸런스 규칙에 넣지 않는다.
      r=(Math.imul(r,1664525)+1013904223)>>>0;
      const x=r/4294967296;
      peak=Math.max(peak,x<.01?c.great:x<.045?c.success:0);
      if(Math.floor(d*turns/days)>Math.floor((d-1)*turns/days)){
        bonus+=Math.min(peak,Math.floor(c.base*cap/100));
        peak=0;
      }
    }
    return c.totalTurns*c.base+bonus>=c.thresholds.at(-1)!;
  };
  const rates=(cap:number)=>[c.totalTurns,107].map(n=>Array.from({length:48},(_,i)=>runs(n,i+1,cap)).filter(Boolean).length);
  expect(rates(30)).toEqual([20,19]); // DEC-170 이전 비교군
  expect(rates(c.bonusPercent)).toEqual([0,0]); // 현행 10% 상한
});
