import {secondPracticeLog,afternoonLog} from "../src/core/day2-practice";
import {it,expect} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {placeJoint} from '../src/core/first-week08';
import {draft,firstJoint,issue,launch,answerCheckIn} from '../src/core/studio';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
import {tutPick} from '../src/core/tutscene';

function story(){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);
 act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);
 ensureHand(s,R);return s;
}

it.each([
 ['train_solo','vocal',['T20'],true],
 ['rest_dorm','dorm',[],false],
 ['care_talk','listen',['T01'],true],
 ['co_report','plain',[],false]
] as [string,string,string[],boolean][])('화요일 합동 연습과 오후 %s', (task,approach,members,answer)=>{
 let s=story();
 const j=firstJoint(s,R)!.job;
 launch(s,placeJoint(s,placeJoint(s,draft(s,R),j,'am'),j,'pm'),R,true);
 act.start(s);act.finishAll(s);answerCheckIn(s,R,answer);act.finishAll(s);
 act.tut.done(s,'d1.night');act.t4.nameGroup(s,'온새미');act.tut.done(s,'d1.named');act.tut.done(s,'d1.leave');
 act.tut.choose(s,'d1.dm','heart');act.tut.done(s,'d1.dm');act.tut.done(s,'d1.group');act.endDay(s);
 act.tut.done(s,'d2.morning');act.tut.done(s,'d2.office');
 const morning=placeJoint(s,draft(s,R),firstJoint(s,R)!.job,'am');
 expect(issue(s,morning,R)).toBe('');
 expect(launch(s,morning,R,true)).toBe(true);
 act.start(s);act.finishAll(s);act.endDay(s);
 s=deserialize(serialize(s));
 expect(s.firstWeek08?.day2).toBe('result');
 expect(s.minute).toBe(660);
 expect(s.studio?.receipts.filter(r=>r.day===1)).toHaveLength(1);
 const log=secondPracticeLog(s,480);
 expect(log.every((l,i)=>l.at>=(log[i-1]?.at??480)&&l.at<660)).toBe(true);
 expect(log.some(l=>l.text.includes('보내 주신 거'))).toBe(answer);
 expect(log.some(l=>l.text.includes('오른발로도'))).toBe(!answer);
 expect(log.at(-1)?.text).toBe('어제도 들었던 소리였다.');
 expect(act.tut.done(s,'d2.practice')).toBe(false);
 s.firstWeek08!.day2='junhee';
 expect(tutPick(s,R,'morning')?.lines).toHaveLength(16);
 act.tut.done(s,'d2.practice');
 s=deserialize(serialize(s));
 expect(s.minute).toBe(720);
 expect(act.tut.done(s,'d2.practice')).toBe(false);
 expect(issue(s,draft(s,R),R)).toBeTruthy();
 const job={task,approach,members,half:'pm' as const};
 const afternoon={...draft(s,R),jobs:[job]};
 expect(issue(s,afternoon,R)).toBe('');
 expect(afternoonLog(s,job,720).length).toBeGreaterThan(0);
 expect(launch(s,afternoon,R,true)).toBe(true);
 if(members.length)expect(afternoonLog(s,{...job,members:['T03']},720)).toHaveLength(0);
 act.start(s);
 s=deserialize(serialize(s));
 expect(s.running?.startedAt).toBe(720);
 act.finishAll(s);
 expect(s.phase).toBe('night');
 expect(s.studio?.receipts.filter(r=>r.day===1)).toHaveLength(2);
 expect(s.studio?.actual?.[1]).toHaveLength(2);
 expect(tutPick(s,R,'night')?.id).toBe('d2.junhee');
});
