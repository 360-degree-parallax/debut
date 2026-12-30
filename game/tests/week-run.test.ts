import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft,launch,issue,solo,routine,pendingCheckIn,answerCheckIn} from '../src/core/studio';
import {timetable,dayJobs,replaceJob,endOfDay} from '../src/core/week-grid';
import {serialize,deserialize} from '../src/core/save';

function setup(){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);
  act.t4.nameGroup(s,'테스트');
  act.t4.done(s,false);
  s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
  return s;
}

it('오전 교체와 삭제는 오후 예약을 유지하고 저장 뒤에도 두 칸이 구별된다',()=>{
  const s=setup();
  const first=draft(s,R);
  const am=replaceJob(first,1,'am',-1,routine(),R);
  const both=replaceJob(am,1,'pm',-1,solo('T02'),R);
  expect(first.calendar[1]).toBeUndefined();
  expect(dayJobs(both,1)).toHaveLength(2);
  const changed=replaceJob(both,1,'am',0,solo('T01'),R);
  expect(timetable(dayJobs(changed,1),R).map(x=>x.start)).toEqual([0,240]);
  const only=replaceJob(changed,1,'am',0,null,R);
  s.studio=only;
  const next=deserialize(serialize(s));
  next.day++;next.hand=null;ensureHand(next,R);
  const w=draft(next,R);
  expect(w.jobs).toEqual([{...solo('T02'),half:'pm'}]);
  expect(launch(next,w,R,true)).toBe(true);
  act.start(next);
  expect(next.running?.startedAt).toBe(720);
  expect(next.running?.endsAt).toBe(840);
});
it('같은 날 오전만 지워도 오후가 오전으로 당겨지지 않는다',()=>{
  const s=setup(),w=draft(s,R);
  w.jobs=[routine(),solo('T02')];
  const next=replaceJob(w,0,'am',0,null,R);
  expect(timetable(next.jobs,R)[0]?.half).toBe('pm');
  expect(w.jobs).toHaveLength(2);
});
for(const yes of [true,false])it('A2 08:30 정지, 저장과 이중 탭, 종료 '+(yes?'18:00':'14:00'),()=>{
  let s=setup();
  const w=draft(s,R);
  w.jobs=[routine(),solo('T02')];
  expect(launch(s,w,R,true)).toBe(true);act.start(s);
  s.studio!.paused=true;act.tick(s,90);expect(s.minute).toBe(480);
  s.studio!.paused=false;act.tick(s,240);
  expect(s.minute).toBe(510);
  expect(pendingCheckIn(s)).toBeTruthy();
  s.studio!.selectedReply=yes;
  expect(endOfDay(s,R)).toBe(840);
  s=deserialize(serialize(s));
  expect(s.studio!.selectedReply).toBe(yes);
  act.tick(s,1000);expect(s.minute).toBe(510);
  expect(answerCheckIn(s,R,yes)).toBe(true);
  expect(answerCheckIn(s,R,yes)).toBe(false);
  expect(s.running!.order.task).toBe('practice_group');
  expect(s.queue).toHaveLength(yes?2:1);
  expect(endOfDay(s,R)).toBe(yes?1080:840);
  for(let i=0;i<12&&s.phase==='running';i++){
    for(const x of s.incidents)x.status='done';
    if(s.chat)s.chat.call=null;
    act.finishAll(s);
  }
  expect(s.phase).toBe('night');
  expect(s.minute).toBe(yes?1080:840);
});
it('일반 편성은 최대 12시간, 휴가 충돌은 저장 전 차단',()=>{
  const s=setup(),w=draft(s,R);
  expect(issue(s,{...w,jobs:[routine(),solo('T02'),routine()]},R)).toBe('');
  expect(issue(s,{...w,jobs:[routine(),solo('T02'),routine(),routine()]},R)).toContain('오늘 안에');
  expect(issue(s,{...w,jobs:[routine(),{task:'care_leave',approach:'short',members:['T02']} ]},R)).toContain('휴가');
});
