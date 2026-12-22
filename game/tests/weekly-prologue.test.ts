import {expect,it} from 'vitest';
import {act,enterMain,F,newStoryGame,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {tutPick,tutView,tutScene,editIntro,takeDohaStory,tutFirst} from '../src/core/tutscene';
import {weeklyScenes,weekLabel} from '../src/core/weekly-prologue';
import {needsChoice} from '../src/core/week-auto';
import {ensureChat} from '../src/core/chat';
import {saturday,startLunch,voteLunch,lunchThread} from '../src/core/day6';
import {ticketNarration,answerTicket,deliverTicket,openTicket,ticketThread} from '../src/core/day7';
import {skipDay} from '../src/core/weekend';
import {serialize,deserialize} from '../src/core/save';
import {sceneHeader} from '../src/ui/script-log';

function main(){
 const s=newStoryGame(12345);
 act.tut.nameManager(s,'한결');act.tut.gender(s,'m');
 act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);act.t4.next(s);act.t4.done(s,false);
 enterMain(s);act.nameGroup(s,'여름소년');ensureChat(s);
 return s;
}

it('첫 주에 후속 원고·첫 인사·점심·정기권이 새지 않는다',()=>{
 const s=main();
 expect(tutView(s,R,tutScene('d1.meet')!).chapter).toContain('WEEK 01');
 for(let i=1;i<7;i++){
  s.day=i;
  for(const phase of ['morning','night'] as const){
   s.phase=phase;
   expect(tutPick(s,R,phase)).toBeNull();
   editIntro(s,'profile');startLunch(s);deliverTicket(s);
  }
 }
 expect(s.firstWeek08?.draft).toBeUndefined();
 expect(lunchThread(s)).toBeUndefined();expect(ticketThread(s)).toBeUndefined();
});
it.each(['team','history','later'])('본편 49일 회차·선택·저장 복귀 · %s',path=>{
 let s=main();
 const log:string[]=[];
 const a=path==='team';
 const selections:Record<string,string>={'d2.junhee':a?'time':'front','d1.greet':a?'A':'B','d3.files':a?'1':'2','d6.doha':path==='history'?'ask':'later','d6.pick':path};
 for(let day=1;day<49;day++){
  s.day=day;
  for(const phase of ['morning','night'] as const){
   s.phase=phase;
   if(day===21&&phase==='night')tutFirst(s,a?'T01':'T03');
   for(let i=0;i<20;i++){
    const v=tutPick(s,R,phase);
    if(!v)break;
    expect(log).not.toContain(v.id);
    expect(sceneHeader('DAY '+(day+1),v.chapter)[0],v.id).toBe(weekLabel(1+Math.floor(day/7)));
    if(day%7<5)expect(needsChoice(s,R)).toBeTruthy();
    log.push(v.id);
    if(v.id==='d4.morning'&&a){takeDohaStory(s,R);continue;}
    if(v.choice){
     const opt=selections[v.id]??v.choice.options[0]!.id;
     expect(v.choice.options.map(o=>o.id),v.id).toContain(opt);
     expect(act.tut.choose(s,v.id,opt)).toBe(true);
     s=enterMain(deserialize(serialize(s)));
     expect(tutPick(s,R,phase)?.choice?.picked).toBe(opt);
    }
    if(v.id==='d7.exit')expect(v.after.some(l=>l.text.includes('지난달 것도'))).toBe(true);
    expect(act.tut.done(s,v.id),v.id).toBe(true);
   }
   expect(tutPick(s,R,phase)).toBeNull();
   if(day===40&&phase==='morning'){
    startLunch(s);expect(voteLunch(s,saturday.options[Number(a)]!.id)).toBe(true);
    expect(lunchThread(s)?.chosen.length).toBe(1);
   }
   if(day===48&&phase==='morning'){
    expect(ticketThread(s)).toBeUndefined();
    expect(skipDay(s,R,day)).toBe(true);
    expect(ticketThread(s)?.lines[0]?.text).toContain('다음 주에도');
    expect(ticketNarration(s).thought).toContain('유리문');
    openTicket(s);s=deserialize(serialize(s));
    expect(answerTicket(s,a?'seat':'check')).toBe(true);
    expect(answerTicket(s,'seat')).toBe(false);
   }
  }
 }
 for(const id of ['d2.office','d2.junhee',a?'d3.time-a':'d3.front','d1.greet','d3.files','d3.night','d4.morning','d4.group','d5.office','d5.held','d6.visit','d6.pick','d7.report','d7.exit'])expect(log).toContain(id);
 expect(log.includes('b.drama')).toBe(a);
 s.day=49;expect(weeklyScenes(s,'morning')).toEqual([]);
});

it.each(['yes','no'])('첫 출근 이름과 연습 선택 %s를 작명 전후 복원한다', answer=>{
 let s=newStoryGame(12345);
 act.tut.gender(s,'f');
 act.tut.choose(s,'d1.pro-b','nerve');
 expect(act.tut.finishPrologue(s)).toBe(true);
 beginTutorialB(s,F);
 const view=(id:string)=>tutView(s,R,tutScene(id)!);
 expect(view('d1.call').lines.at(-1)?.text).toContain('성함');
 expect(act.tut.nameManager(s,'한결')).toBeNull();
 expect(view('d1.call-b').lines[0]?.text).toContain('한결');
 act.t4.next(s);
 act.tut.done(s,'d1.meet');
 act.tut.choose(s,'d1.first-practice',answer);
 s=enterMain(deserialize(serialize(s)));
 expect(view('d1.first-practice').choice?.picked).toBe(answer);
 expect(s.firstWeek08?.practiceAnswer).toBe(answer);
 act.tut.done(s,'d1.first-practice');
 expect(view('d1.night').lines[0]?.text).toContain('휴대폰');
 act.tut.done(s,'d1.night');
 s=enterMain(deserialize(serialize(s)));
 expect(s.opening?.t4?.intro).toBe('name');
 expect(view('d1.name').lines.at(-1)?.text).toContain('와이파이');
 expect(act.t4.nameGroup(s,'여름소년')).toBeNull();
 s=enterMain(deserialize(serialize(s)));
 expect(view('d1.named').lines[0]?.text).toContain('여름소년');
 expect(s.opening?.t4?.intro).toBe('name');
 act.tut.done(s,'d1.named');
 enterMain(s);
 expect(s.firstWeek08?.free).toBe(true);
 expect(s.manager.name).toBe('한결');
});
