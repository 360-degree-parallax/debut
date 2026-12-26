// DEC-415 평가 점수 · 조건: 한 곳에서 계산하고, 준비도 = 판정.
import {describe,expect,it} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {exam,type GateId} from '../src/core/month-exam';
import type {GameState} from '../src/core/model';
import {openingNight} from '../src/core/opening';
import {readiness,readinessAfter} from '../src/core/readiness';
import {evalAverage,snapOf} from '../src/core/week-preview';
import {todayGoal} from '../src/core/today';
import {act,newStoryGame} from '../src/game';

const C=R.opening.checkpoints;
/** 차례 step의 평가 사흘 전, 모든 조건을 넉넉히 채운 새 저장 */
function at(step:number):GameState{
  const s=newStoryGame(7);
  act.nameCompany(s,'온결엔터');
  expect(act.prologue(s,'한결','f','nerve')).toBe(true);
  s.opening!.step=step;
  s.checkpoint={day:C[step]!.day,name:C[step]!.name,done:false,result:null};
  s.day=C[step]!.day-3;
  for(const m of s.members){for(const k of ['vocal','dance','rap','stage'] as const){m.skills[k]=40;m.potential.ceiling[k]=90}m.state.stamina=80}
  for(const p of Object.values(s.rel.pairs))p.combi=50;
  s.group.popularity=90;
  return s;
}
function night(s:GameState){const c=structuredClone(s);c.day=c.checkpoint.day;openingNight(c,R,F);return c.opening!.evals!.at(-1)!}
const gateIds=(s:GameState)=>exam(s,R).gates.map(g=>g.id);
function agree(s:GameState){
  const r=readiness(s,R)!,e=night(s);
  expect(r.pass).toBe(e.pass);
  expect(r.percent===100).toBe(r.pass);
  return {r,e};
}
/** 조건 하나만 모자라게 만드는 법 */
const short:Record<GateId,(s:GameState)=>void>={
  low:s=>{const m=s.members[0]!;m.skills.vocal=m.skills.dance=m.skills.rap=10},
  live:s=>{for(const m of s.members){m.skills.vocal=10;m.skills.stage=20;m.skills.dance=m.skills.rap=60}},
  sync:s=>{for(const m of s.members){m.skills.dance=15;m.skills.vocal=m.skills.rap=50}for(const p of Object.values(s.rel.pairs))p.combi=10},
  stage:s=>{for(const m of s.members)m.skills.stage=19},
  stamina:s=>{s.members[1]!.state.stamina=20},
};

describe('평가 조건', ()=>{
  it('차례마다 식과 조건이 다르고 기준은 opening.checkpoints를 읽는다', ()=>{
    expect(gateIds(at(0))).toEqual(['low','stamina']);
    expect(gateIds(at(1))).toEqual(['live','sync','stamina']);
    expect(gateIds(at(2))).toEqual(['stage','live','sync','stamina']);
    for(const step of [0,1,2]){
      expect(exam(at(step),R).target).toBe(C[step]!.target);
      expect(agree(at(step)).r.pass).toBe(true);
    }
    const s=at(1);for(const m of s.members)m.skills.vocal=60;
    expect(exam(s,R).avg).toBeGreaterThan(exam(at(1),R).avg);
  });
  for(const [step,id] of [[0,'low'],[0,'stamina'],[1,'live'],[1,'sync'],[2,'stage'],[2,'live'],[2,'sync'],[2,'stamina']] as [number,GateId][]){
    it(`점수가 넉넉해도 ${step+1}번째 평가의 ${id} 하나가 모자라면 미달, 준비도는 그것을 가리킴`, ()=>{
      const s=at(step);short[id](s);
      const test=exam(s,R);
      expect(test.gates.filter(g=>!g.ok).map(g=>g.id)).toEqual([id]);
      expect(test.avg).toBeGreaterThanOrEqual(test.target);
      const {r,e}=agree(s);
      expect(r).toMatchObject({pass:false,short:id});
      expect(r.percent).toBeLessThan(100);
      expect(e.reason).toContain('↓');
      expect(e.gates).toEqual(test.gates);
    });
  }
  it('시작 실력 그대로인 무대는 데뷔 조건에 걸린다', ()=>{
    const start=R.opening.fixed4Start;
    const avg=Object.values(start).reduce((a,v)=>a+v.stage!,0)/Object.keys(start).length;
    expect(avg).toBeLessThan(R.monthExam.gates[2]!.stage!);
  });
  it('연장한 데뷔 평가는 조건을 보지 않는다', ()=>{
    const s=at(2);s.opening!.extensions=1;short.stage(s);
    expect(exam(s,R).gates).toEqual([]);
    expect(agree(s).r.pass).toBe(true);
  });
  it('옛 저장은 본업 평균 그대로, 조건 없음', ()=>{
    for(const step of [0,1,2]){
      const s=at(step);delete s.opening!.flow;short.stamina(s);
      const core=s.members.map(m=>(m.skills.vocal+m.skills.dance+m.skills.rap)/3).sort((a,b)=>b-a);
      const n=C[step]!.debut?R.opening.debutTeamSize:s.members.length,top=core.slice(0,n);
      const test=exam(s,R);
      expect(test.gates).toEqual([]);
      expect(test.avg).toBeCloseTo(top.reduce((a,b)=>a+b,0)/top.length,10);
    }
  });
  it('예상 · 오늘 화면도 같은 점수와 조건', ()=>{
    const s=at(2);
    expect(evalAverage(s,R)).toBe(exam(s,R).avg);
    expect(todayGoal(s,R).avg).toBeCloseTo(exam(s,R).avg,1);
    const low=structuredClone(s);short.stage(low);
    expect(readinessAfter(s,R,snapOf(low,R))).toEqual(readiness(low,R));
    expect(readinessAfter(s,R,snapOf(s,R))).toEqual(readiness(s,R));
  });
});
