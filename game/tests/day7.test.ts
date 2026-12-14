import {it,expect} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
import {openWeekReport} from '../src/core/opening';
import {selectActivity,doActivity} from '../src/core/weekend';
import {voteLunch} from '../src/core/day6';
import {ticketThread,openTicket,answerTicket,sunday,deliverTicket,ticketId} from '../src/core/day7';
import {waitingCount} from '../src/core/chat';

function sundayGame(vote=false){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'온새미');
 act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false);
 s.day=4;ensureHand(s,R);s.phase='night';s.minute=1080;
 act.endDay(s);
 if(vote)voteLunch(s,'kimchi');
 selectActivity(s,5,'am','out-1');doActivity(s,R,5,'am','out-1');
 selectActivity(s,5,'pm','rest-1');doActivity(s,R,5,'pm','rest-1');
 act.endDay(s);
 return s;
}
function evening(vote=false){
 const s=sundayGame(vote);
 expect(s.day).toBe(6);
 expect(ticketThread(s)).toBeUndefined();
 expect(selectActivity(s,6,'am','rest-0')).toBe(true);
 expect(doActivity(s,R,6,'am','rest-0')).toBe(true);
 expect(selectActivity(s,6,'pm','out-3')).toBe(true);
 expect(ticketThread(s)).toBeUndefined();
 expect(doActivity(s,R,6,'pm','out-3')).toBe(true);
 expect(ticketThread(s)?.read).toBe(false);
 expect(ticketThread(s)?.lines.map(l=>l.text)).toEqual([sunday.question]);
 return s;
}

it.each(['seat','check'])('일요일 정기권 · %s 답장과 월요일 기록',id=>{
 let s=evening(id==='seat');
 const before=serialize(s), pending=waitingCount(s);
 expect(answerTicket(s,id)).toBe(false);
 deliverTicket(s);openTicket(s);openTicket(s);
 expect(ticketThread(s)?.lines.at(-1)?.kind).toBe('photo');
 s=deserialize(serialize(s));
 expect(answerTicket(s,'other')).toBe(false);
 expect(answerTicket(s,id)).toBe(true);
 expect(answerTicket(s,'seat')).toBe(false);
 expect(waitingCount(s)).toBe(pending);
 const control=deserialize(before);
 expect([s.manager,s.members,s.company,s.firstWeek08,s.minute]).toEqual([control.manager,control.members,control.company,control.firstWeek08,control.minute]);
 act.endDay(s);act.endDay(control);
 s=deserialize(serialize(s));
 expect(s.day).toBe(7);
 expect(openWeekReport(s)).toBeTruthy();
 expect(openWeekReport(s)).toEqual(openWeekReport(control));
 expect(s.chat!.threads.filter(t=>t.id===ticketId)).toHaveLength(1);
 const t=ticketThread(s)!;
 expect(t.chosen).toEqual([id]);
 expect(t.lines.filter(l=>l.kind==='photo')).toHaveLength(1);
 expect(t.lines.at(-1)?.text).toBe(id==='seat'?'제가 앉아 있을 건데요':'저 매니저님 알아요');
 expect(t.lines.some(l=>[sunday.thought,...sunday.after].includes(l.text))).toBe(false);
});

it.each([true,false])('미응답으로 출근 가능 · 열람 %s',read=>{
 const s=evening();
 if(read)openTicket(s);
 const lines=structuredClone(ticketThread(s)!.lines);
 act.endDay(s);
 expect(s.day).toBe(7);
 expect(openWeekReport(s)).toBeTruthy();
 openTicket(s);deliverTicket(s);
 expect(answerTicket(s,'check')).toBe(false);
 expect(ticketThread(s)?.read).toBe(true);
 expect(ticketThread(s)?.lines).toEqual(lines);
});

it('튜토리얼 건너뛰기에는 일요일 연락을 추가하지 않는다',()=>{
 const s=sundayGame();s.opening!.skipTips=true;
 selectActivity(s,6,'am','rest-0');doActivity(s,R,6,'am','rest-0');
 selectActivity(s,6,'pm','out-0');doActivity(s,R,6,'pm','out-0');
 expect(ticketThread(s)).toBeUndefined();
});
