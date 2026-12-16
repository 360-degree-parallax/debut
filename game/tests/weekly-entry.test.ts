import {expect,it} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginWeek08,placeJoint} from '../src/core/first-week08';
import {draft,firstJoint,routine} from '../src/core/studio';
import {replaceJob,dayJobs} from '../src/core/week-grid';
import {ensureHand} from '../src/core/hand';
import {saveEdit} from '../src/core/week-plan';
import {serialize,deserialize} from '../src/core/save';

it('첫 편성부터 금요일 예약을 저장하고 월요일 합동 연습을 넣어도 유지한다',()=>{
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginWeek08(s,F,'B');
 act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'온새미');
 act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false);
 ensureHand(s,R);
 const w=draft(s,R);
 const fri=replaceJob(w,4,'pm',-1,routine(),R);
 expect(saveEdit(s,w,fri,R)).toBeFalsy();
 const resumed=deserialize(serialize(s)),plan=draft(resumed,R);
 expect(plan.jobs).toHaveLength(0);
 const joint=firstJoint(resumed,R)!.job;
 const filled=placeJoint(resumed,placeJoint(resumed,plan,joint,'am'),joint,'pm');
 expect(saveEdit(resumed,plan,filled,R)).toBeFalsy();
 expect(dayJobs(draft(resumed,R),4)).toContainEqual({...routine(),half:'pm'});
 expect(resumed.day).toBe(0);
});
