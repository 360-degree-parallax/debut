import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {bandGains} from '../src/core/gain-band';
import {growRange} from '../src/core/homeview';
import {shapeTaskResult,trainingScale} from '../src/core/raising';
import {Rng} from '../src/core/rng';
import {resolveTask} from '../src/core/tasks';

function team(day:number){
  const s=newStoryGame(7);
  act.nameCompany(s,'온결엔터');
  act.prologue(s,'한결','f','nerve');
  s.day=day;
  return s;
}

it('추가 연습 기록이 없으면 둘째 월말까지만 개인·합동·보충 연습에 적용한다',()=>{
  const end=R.opening.checkpoints[1]!.day;
  const s=team(end);
  for(const task of ['train_solo','train_joint','train_team4','train_drill']){
    const approach=task==='train_solo'?'vocal':'order';
    expect(trainingScale(s,task,approach,R)).toBeGreaterThan(1);
    expect(trainingScale(team(end+1),task,approach,R)).toBe(1);
  }
  expect(trainingScale(team(1),'train_team4','order',R)).toBe(1);
  expect(trainingScale(s,'practice_group','routine',R)).toBe(1);
  expect(trainingScale(s,'train_solo','charm',R)).toBe(1);
  expect(trainingScale(s,'lesson_ext','vocal',R)).toBe(1);
  s.company.debutDay=0;
  expect(trainingScale(s,'train_solo','vocal',R)).toBe(1);
});

it('성공한 연습의 성장만 높이고 기존 점수 범위와 실패 시 성장량을 지킨다',()=>{
  const s=team(14);
  const normal=team(56);
  const preview=growRange('train_solo','dance',R,s)!;
  const old=growRange('train_solo','dance',R,normal)!;
  expect(preview[0]).toBe(old[0]);
  expect(preview[1]).toBeGreaterThan(old[1]);
  for(const grade of ['great','success','fail','botch'] as const){
    const order={uid:'test',task:'train_solo',approach:'dance',members:[s.members[0]!.id]};
    const raw=resolveTask(s,order,s.minute,new Rng(s.rng),R,grade);
    function gain(st:typeof s){
      const res=structuredClone(raw);
      shapeTaskResult(st,res,R);
      bandGains(res.event.deltas,order.task,R);
      return res.event.deltas.reduce((n,d)=>n+(d.kind==='skill'?d.by:0),0)*R.studio.pointScale;
    }
    const points=gain(s);
    if(grade==='great'||grade==='success')expect(points).toBeGreaterThan(gain(normal));
    else expect(points).toBe(gain(normal));
    expect(points).toBeLessThanOrEqual(R.growth.band!.main[1]);
  }
});
