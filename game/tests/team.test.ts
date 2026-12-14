import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {goalViews,areaViews} from '../src/ui/notebook-view';
import {GOALS,goalMet} from '../src/core/notebook';
import {teamSize} from '../src/core/opening';

it('TEAM 목표 장부와 실제 판정은 현재 데뷔조 정원을 공유한다',()=>{
  const s=newStoryGame(12345);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
  const def=GOALS.find(g=>g.kind==='trainees')!;
  const goal=goalViews(s,R).find(g=>g.id===def.id)!;
  expect(teamSize(s,R)).toBe(4);
  expect(goal.label).toContain('4명 꾸리기');
  expect(goal.done).toBe(true);
  expect(goalMet(s,def,R)).toBe(true);
  s.members.pop();
  expect(goalMet(s,def,R)).toBe(false);
});
it('매니저 역량은 공개 기술 15개와 다음 경험치 기준을 사용한다',()=>{
  const s=newStoryGame(15);
  const areas=areaViews(s,R);
  expect(areas).toHaveLength(5);
  expect(areas.flatMap(a=>a.skills)).toHaveLength(15);
  for(const k of areas[0]!.skills)s.manager.xp[k.id]=R.skillLevels.at(-1)!;
  expect(areaViews(s,R)[0]!.level).toBe(5);
  expect(areaViews(s,R)[0]!.skills.every(k=>k.next===null)).toBe(true);
});

import {studies,completeStudy,finishPersonalDay} from '../src/core/week-plan';
import {draft} from '../src/core/studio';
import {F} from '../src/game';
it('첫 주말과 다음 주말 모두 학습 완료 슬롯당 경험치를 한 번만 준다',()=>{
  const s=newStoryGame(8);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'연습');act.t4.done(s,false);
  const lesson=studies[0]!;
  const before=s.manager.xp[lesson.skill]??0;
  s.firstWeek08={personal:[lesson.label,'휴식']};
  s.calendar={...structuredClone(F.calendar), day0Weekday:0};
  s.day=5;s.phase='morning';
  expect(s.manager.xp[lesson.skill]??0).toBe(before);
  act.endDay(s);
  expect(s.manager.xp[lesson.skill]).toBe(before+lesson.xp);
  s.day=12;s.phase='morning';
  s.studio={...draft(s,R),personal:{'5-pm':lesson.label}};
  expect(finishPersonalDay(s,R,12)).toBe(true);
  expect(completeStudy(s,R,'pm')).toBe(false);
  expect(s.manager.xp[lesson.skill]).toBe(before+2*lesson.xp);
});
