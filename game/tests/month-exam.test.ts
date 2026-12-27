import {lowestStamina} from '../src/ui/week-delta';
// DEC-421 평가 점수와 기준(PR #435): 한 곳에서 계산하고, 준비도 = 판정.
import {describe,expect,it} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {rubric} from '../src/core/life/rubric';
import {exam} from '../src/core/month-exam';
import type {GameState} from '../src/core/model';
import {debutTarget,openingNight} from '../src/core/opening';
import {readiness,readinessAfter} from '../src/core/readiness';
import {evalAverage,snapOf} from '../src/core/week-preview';
import {phaseGoal} from '../src/core/weekly-agenda';
import {targets} from '../src/core/week-goal';
import {points} from '../src/core/points';
import {todayGoal} from '../src/core/today';
import {act,newStoryGame} from '../src/game';

const C=R.opening.checkpoints;
/** 차례 step의 평가 사흘 전, 부족분이 없는 새 저장 */
function at(step:number):GameState{
  const s=newStoryGame(7);
  act.nameCompany(s,'온결엔터');
  expect(act.prologue(s,'한결','f','nerve')).toBe(true);
  s.opening!.step=step;
  s.checkpoint={day:C[step]!.day,name:C[step]!.name,done:false,result:null};
  s.day=C[step]!.day-3;
  for(const m of s.members){for(const k of ['vocal','dance','rap','stage'] as const){m.skills[k]=C[step]!.target+1;m.potential.ceiling[k]=90}m.skills.vocal+=20;m.skills.dance-=20;m.skills.stage=40;m.state.stamina=m.state.mental=100}
  for(const p of Object.values(s.rel.pairs)){p.combi=60;p.crack=0}
  s.group.popularity=90;
  return s;
}
function night(s:GameState){const c=structuredClone(s);c.day=c.checkpoint.day;openingNight(c,R,F);return c.opening!.evals!.at(-1)!}
/** 화면마다의 기준 · 통과가 실제 판정과 같은지 */
function agree(s:GameState){
  const r=readiness(s,R)!,e=night(s),x=exam(s,R);
  expect(r.pass).toBe(e.pass);
  expect(phaseGoal(s,R)!.pass).toBe(e.pass);
  expect(e.target).toBe(x.target);
  expect(todayGoal(s,R).target).toBe(x.target);
  expect(targets(s,R)!.limit).toBe(points(x.target,R));
  expect(phaseGoal(s,R)!.detail).toContain('/ '+points(x.target,R));
  expect(e.gates).toBeUndefined();
  return {r,e};
}
const tired=(s:GameState)=>{for(const m of s.members){m.skills.vocal-=20;m.skills.dance+=20;m.state.stamina=m.state.mental=30}};
const apart=(s:GameState)=>{for(const p of Object.values(s.rel.pairs)){p.combi=10;p.crack=20}};
const green=(s:GameState)=>{for(const m of s.members)m.skills.stage=10};

describe('평가 기준', ()=>{
  it('부족분이 없으면 기준은 opening.checkpoints 그대로', ()=>{
    for(const step of [0,1,2]){
      expect(exam(at(step),R).target).toBe(C[step]!.target);
      expect(agree(at(step)).r.pass).toBe(true);
    }
  });
  it('첫 월말은 팀워크 · 라이브 · 무대를 보지 않는다', ()=>{
    const s=at(0);tired(s);apart(s);green(s);
    expect(exam(s,R).target).toBe(C[0]!.target);
    expect(agree(s).r.pass).toBe(true);
  });
  for(const [step,name,cut] of [[1,'팀워크',apart],[1,'라이브',tired],[2,'무대',green],[2,'라이브',tired]] as const)
    it(`${step+1}번째 평가는 ${name} 부족분만큼 기준이 올라 같은 본업으로도 미달`, ()=>{
      const s=at(step);cut(s);
      expect(rubric(s).extra).toBeGreaterThan(1);
      expect(exam(s,R).target).toBeCloseTo(C[step]!.target+rubric(s).extra,5);
      expect(agree(s).r).toMatchObject({pass:false,short:'skill'});
    });
  it('연장한 데뷔 평가는 부족분을 더한 기준에서 낮춘다', ()=>{
    const s=at(2);s.opening!.extensions=1;green(s);
    expect(exam(s,R).target).toBe(debutTarget(C[2]!.target+rubric(s).extra,1,R));
    agree(s);
  });
  it('옛 저장은 부족분 없이 본업 평균 그대로', ()=>{
    for(const step of [0,1,2]){
      const s=at(step);delete s.opening!.flow;green(s);apart(s);
      const core=s.members.map(m=>(m.skills.vocal+m.skills.dance+m.skills.rap)/3);
      expect(exam(s,R).target).toBe(C[step]!.target);
      expect(exam(s,R).avg).toBeCloseTo(core.reduce((a,b)=>a+b,0)/core.length,10);
    }
  });
  it('예상 · 오늘 화면도 같은 점수와 기준', ()=>{
    const s=at(2);
    expect(evalAverage(s,R)).toBe(exam(s,R).avg);
    expect(todayGoal(s,R).avg).toBeCloseTo(exam(s,R).avg,1);
    const low=structuredClone(s);green(low);
    expect(readinessAfter(s,R,snapOf(low,R))).toEqual(readiness(low,R));
    expect(readinessAfter(low,R,snapOf(s,R))).toEqual(readiness(s,R));
  });
});

it('둘째 월말 100%끼리도 편성에 따라 달라지는 기준을 반영해 여유 점수를 구한다',()=>{
  const s=at(1),after=snapOf(s,R);
  const base=C[1]!.target;
  for(const [extra,margin] of [[0,400],[2,200],[4,0],[5,-100]] as const){
    const v=readinessAfter(s,R,{...after,average:base+4,extra})!;
    expect(v.margin).toBe(margin);
    expect(v.pass).toBe(margin>=0);
  }
  expect(readinessAfter(s,R,{...after,average:base-.001,extra:0})).toMatchObject({margin:0,pass:false});
});

it('지난 날을 건너뛰고 체력 20 미만인 멤버의 최저일을 찾는다',()=>{
  const before=snapOf(at(1),R);
  const day=(stamina:number)=>({before,after:{...before,members:before.members.map((m,i)=>i===1?{...m,stamina}:m)}});
  expect(lowestStamina([null,day(20)])).toBeUndefined();
  expect(lowestStamina([null,day(19),day(6),day(6),day(30)])).toEqual({day:2,id:before.members[1]!.id,value:6});
});

it('첫 월말 2,200점 경계에서 예상과 실제 판정이 일치하며 후속 기본선은 유지한다',()=>{
  expect(C.map(c=>points(c.target,R))).toEqual([2200,2600,3000]);
  for(const score of [21.9,22]){
    const s=at(0);
    for(const m of s.members)m.skills.vocal=m.skills.dance=m.skills.rap=score;
    expect(agree(s).e.pass).toBe(score===22);
  }
});
