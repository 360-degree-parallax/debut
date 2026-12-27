import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {trainingDays} from '../src/core/debut-training';
import {bandGains} from '../src/core/gain-band';
import {exam} from '../src/core/month-exam';
import {readiness,readinessAfter} from '../src/core/readiness';
import {shapeTaskResult,trainingScale} from '../src/core/raising';
import {Rng} from '../src/core/rng';
import {deserialize,serialize} from '../src/core/save';
import {resolveTask} from '../src/core/tasks';
import {snapOf} from '../src/core/week-preview';

function team(days:number){
  const s=newStoryGame(7);
  act.nameCompany(s,'온결엔터');
  act.prologue(s,'한결','f','nerve');
  s.opening!.step=2;
  s.day=82;
  s.checkpoint={day:83,name:'데뷔 평가',done:false,result:null};
  for(let i=0;i<days;i++)s.processed.push(`d${i}:train_solo.vocal:T01:slot`);
  for(const m of s.members){
    m.skills.stage=m.skills.vocal=10;
    m.state.mental=m.state.stamina=30;
  }
  return s;
}

it('처리한 연습은 날짜별 한 번만 센다. 저장 복귀와 연장 뒤에도 첫 12주 기록만 쓴다',()=>{
  const s=team(39);
  s.processed.push('d38:train_joint.free:T01+T02:x','d39:train_solo.charm:T02:x',
    'd40:practice_group.routine::x','d41:lesson_ext.vocal:T01:x','d84:train_solo.rap:T20:x');
  expect(trainingDays(s,R)).toBe(39);
  s.processed.push('d41:train_team4.order:T01+T02+T03+T20:x','d42:train_drill.free:T01:x');
  const saved=deserialize(serialize(s));
  saved.day=90;
  expect(trainingDays(saved,R)).toBe(41);
  expect(trainingScale(saved,'train_solo','vocal',R)).toBe(1);
});

it('41일째부터 부족분만 최대 420점 줄이고 실력 기본선과 인기 조건은 남긴다',()=>{
  for(const [days,target] of [[40,35.6],[41,35.46],[70,31.4],[80,31.4]] as const){
    const s=team(days);
    expect(exam(s,R).target).toBe(target);
    expect(readinessAfter(s,R,snapOf(s,R))).toEqual(readiness(s,R));
  }
  const s=team(75);
  for(const m of s.members)m.skills.stage=m.skills.vocal=m.skills.dance=m.skills.rap=60;
  s.group.popularity=0;
  expect(exam(s,R).target).toBe(30);
  expect(readiness(s,R)).toMatchObject({pass:false,short:'pop'});
  s.group.popularity=R.opening.debutStage.popularity;
  s.members.pop();
  expect(readiness(s,R)).toMatchObject({pass:false,short:'members'});
});

it('9~12주 대표 연습 성공에만 인기를 더한다. 같은 칸 병행·실패·기준 달성은 제외한다',()=>{
  function gain(day:number,days:number,grade:'success'|'great'|'fail'|'botch',slot?:'am'|'pm',pop=0){
    const s=team(days);
    s.day=day;s.group.popularity=pop;
    const order={uid:'test',task:'train_solo',approach:'vocal',members:['T01'],slot};
    const res=resolveTask(s,order,s.minute,new Rng(s.rng),R,grade);
    shapeTaskResult(s,res,R);
    bandGains(res.event.deltas,res.def.id,R);
    return res.event.deltas.filter(d=>d.kind==='group'&&d.key==='popularity');
  }
  expect(gain(56,40,'success','am')).toHaveLength(1);
  expect(gain(83,40,'great','pm')).toHaveLength(1);
  for(const day of [55,84])expect(gain(day,40,'success','pm')).toHaveLength(0);
  expect(gain(56,39,'success','am')).toHaveLength(0);
  expect(gain(56,40,'success')).toHaveLength(0);
  expect(gain(56,40,'success','am',18)).toHaveLength(0);
  for(const grade of ['fail','botch'] as const)expect(gain(56,40,grade,'am')).toHaveLength(0);
});
