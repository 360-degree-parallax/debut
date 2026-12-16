import {expect,it} from 'vitest';
import {act,newStoryGame,R,F} from '../src/game';
import {answerWeekend,weekendInvite,activities,doActivity,selectActivity,weekendInfo,meeting} from '../src/core/weekend';
import {editCost,confirmWeek,planScore,finishPersonalDay} from '../src/core/week-plan';
import {draft} from '../src/core/studio';
import {serialize,deserialize} from '../src/core/save';
import {availableSources,recorded} from '../src/core/wordReview';
function setup(day=12){
  const s=newStoryGame(5);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
  s.calendar={...structuredClone(F.calendar),day0Weekday:0};
  s.firstWeek08={personal:[]};s.day=day;s.phase='morning';
  s.studio=draft(s,R);
  return s;
}
it('평일 업무 10칸만 평가하고 주말 약속 변경은 무료',()=>{
  const s=setup(7),w=s.studio!;
  const job={task:'practice_group',approach:'routine',members:[]};
  w.jobs=[job,{...job,half:'pm'}];w.afternoons={};
  for(let i=1;i<5;i++){w.calendar[i]=job;w.afternoons[i]=job}
  const xp=s.manager.xp.route??0;
  expect(confirmWeek(s,w,R)).toBe(true);
  expect(s.manager.xp.route).toBe(xp+R.weekPlan.routeXp);
  const p=s.studio!.plan!;
  p.completed=[...Object.keys(p.original),'5-am'];
  expect(planScore(p)).toEqual({done:10,total:10,ratio:1});
  s.day=11;
  const old=draft(s,R);old.personal={'5-am':'한유리'};
  expect(editCost(s,old,{...old,personal:{}},R).energy).toBe(0);
});
it('약속 보존, 오전 외출과 오후 약속의 중복 지급 방지',()=>{
  const s=setup(),plan=s.manager.xp.plan??0,n=s.manager.xp.network??0;
  s.studio!.personal={'5-pm':'한유리'};
  expect(activities(s).some(a=>a.id==='meet-0')).toBe(false);
  expect(selectActivity(s,12,'am','out-0')).toBe(true);
  expect(doActivity(s,R,12,'am','out-0')).toBe(true);
  const x=deserialize(serialize(s));
  expect(weekendInfo(x).am).toBe('음반점');
  expect(meeting(x,12,'pm')?.name).toBe('한유리');
  expect(doActivity(x,R,12,'am','out-0')).toBe(false);
  expect(selectActivity(x,12,'pm','rest-0')).toBe(false);
  expect(doActivity(x,R,12,'pm','meet-0')).toBe(true);
  expect(doActivity(x,R,12,'pm','meet-0')).toBe(false);
  expect(finishPersonalDay(x,R,12)).toBe(true);
  expect(x.manager.xp.plan).toBeCloseTo(plan+0.2);
  expect(x.manager.xp.network).toBeCloseTo(n+0.3);
});
it.each([5,12])('첫 주 및 이후 학습은 한 번, 회복은 최대 100 (day %i)',day=>{
  const s=setup(day),old=s.manager.xp.coach??0;
  s.manager.energy=99;
  expect(selectActivity(s,day,'am','coach')).toBe(true);
  expect(doActivity(s,R,day,'am','coach')).toBe(true);
  expect(selectActivity(s,day,'pm','rest-2')).toBe(true);
  expect(doActivity(s,R,day,'pm','rest-2')).toBe(true);
  expect(s.manager.energy).toBe(100);
  if(day===5)act.endDay(s);else finishPersonalDay(s,R,day);
  expect(s.manager.xp.coach).toBeCloseTo(old+0.5);
});
it('자료 조사에서 근거를 찾기 전까지 시간을 소모하지 않고 기록 후 목록에서 제외',()=>{
  const s=setup(),a=availableSources(s)[0]!,id='file-'+a.id;
  expect(selectActivity(s,12,'am',id)).toBe(true);
  expect(doActivity(s,R,12,'am',id,-1)).toBe(false);
  expect(weekendInfo(s).am).toBeUndefined();
  expect(doActivity(s,R,12,'am',id,a.key)).toBe(true);
  expect(recorded(s,a.id)).toBe(true);
  expect(activities(s).some(x=>x.id===id)).toBe(false);
});
it('금요일 LINK 응답은 토요일 오후 한 칸에만 반영되고 이미 잡힌 약속은 보존',()=>{
  const s=setup(11);
  expect(weekendInvite(s,R)?.name).toBe('한유리');
  expect(answerWeekend(s,R,10,true)).toBe(false);
  expect(answerWeekend(s,R,11,true)).toBe(true);
  expect(answerWeekend(s,R,11,true)).toBe(false);
  expect(meeting(deserialize(serialize(s)),12,'pm')?.name).toBe('한유리');
  const x=setup(11);
  x.studio!.personal={'5-pm':'강재욱'};
  expect(answerWeekend(x,R,11,true)).toBe(false);
  expect(meeting(x,12,'pm')?.name).toBe('강재욱');
  const y=setup(11);
  expect(answerWeekend(y,R,11,false)).toBe(true);
  expect(meeting(y,12,'pm')).toBeUndefined();
});

it('휴식 미리보기 · 음악 듣기 한 번만 실행하고 오후 약속과 기력 상한을 유지한다',()=>{
  const s=setup();
  s.manager.energy=99;
  s.studio!.personal={'5-pm':'한유리'};
  expect(activities(s).find(a=>a.id==='rest-2')?.name).toBe('음악 듣기');
  expect(weekendInfo(s).am).toBeUndefined();
  expect(selectActivity(s,12,'am','rest-2')).toBe(true);
  expect(s.manager.energy).toBe(99);
  expect(doActivity(s,R,12,'am','rest-2')).toBe(true);
  expect(s.manager.energy).toBe(100);
  expect(doActivity(s,R,12,'am','rest-2')).toBe(false);
  expect(selectActivity(s,12,'pm','rest-2')).toBe(false);
  expect(meeting(s,12,'pm')?.name).toBe('한유리');
});
