import {it,expect} from 'vitest';
import {act,F,R,newStoryGame} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {tutPick,tutFlags} from '../src/core/tutscene';
import {selectActivity,doActivity} from '../src/core/weekend';
import {ensureHand} from '../src/core/hand';
import {openTicket,answerTicket,ticketThread,sunday} from '../src/core/day7';
import {serialize,deserialize} from '../src/core/save';
import {openWeekReport} from '../src/core/opening';

function saturday(){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'온새미');
 act.tut.done(s,'d1.named');act.t4.done(s,false);
 Object.assign(tutFlags(s),{'s:d1.pro-a':'1','s:d1.leave':'1','s:d3.night':'1'});
 s.day=4;ensureHand(s,R);s.phase='night';s.minute=1080;act.endDay(s);
 return s;
}
function rest(s:ReturnType<typeof saturday>,half:'am'|'pm'){
 expect(selectActivity(s,s.day,half,'rest-0')).toBe(true);
 expect(doActivity(s,R,s.day,half,'rest-0')).toBe(true);
}
for(const path of ['team','history','later'])it('토요일 자료 '+path+' → 일요일 보고와 대관 → 월요일 실제 정산',()=>{
 let s=saturday();
 const read=(id:string,answer?:string,slot:'morning'|'night'='morning')=>{
   const v=tutPick(s,R,slot)!;
   expect(v?.id).toBe(id);
   if(answer){
     expect(v.choice?.options.some(o=>o.id===answer)).toBe(true);
     expect(act.tut.choose(s,id,answer)).toBe(true);
     s=deserialize(serialize(s));
     expect(tutPick(s,R,slot)?.choice?.picked).toBe(answer);
     expect(act.tut.choose(s,id,answer)).toBe(false);
   }
   expect(act.tut.done(s,id)).toBe(true);
   expect(act.tut.done(s,id)).toBe(false);
 };
 rest(s,'am');read('d6.visit');read('d6.doha',path==='history'?'ask':'later');
 expect(tutPick(s,R,'morning')?.choice?.options.some(o=>o.id==='history')).toBe(path==='history');
 read('d6.pick',path);rest(s,'pm');
 if(path!=='team')read(path==='history'?'d6.ask':'d6.chair',undefined,'night');
 expect(tutPick(s,R,'night')).toBeNull();
 act.endDay(s);
 expect(openWeekReport(s)).toBeNull();
 read('d7.report');rest(s,'am');
 read('d7.rental-pre','1');
 if(path==='later')s.chat!.callDay=s.day;
 if(path==='later')read('d7.link');
 else read('d7.call',path==='team'?'1':'2');
 rest(s,'pm');
 read('d7.exit',undefined,'night');
 openTicket(s);
 expect(ticketThread(s)?.lines.map(l=>l.text)).toEqual([sunday.intro.at(-1)!.text,sunday.photo]);
 expect(answerTicket(s,'seat')).toBe(true);
 act.endDay(s);expect(s.day).toBe(7);
 expect(openWeekReport(s)).toBeTruthy();expect(tutPick(s,R,'report')).toBeNull();
 expect(tutPick(s,R,'morning')).toBeNull();
});
