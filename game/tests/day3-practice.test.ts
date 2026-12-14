import {Rng} from "../src/core/rng";
import {it,expect} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {beginCameraDay,cameraBonus,tutPick,tutFlags,answerRetake,tutCond} from '../src/core/tutscene';
import {cameraLog,thirdAfternoon} from '../src/core/day3-practice';
import {draft,launch,routine,rest,pendingCheckIn,answerCheckIn,recordStudio} from '../src/core/studio';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
import {slotsFromJobs} from '../src/ui/home-view';
import {taskMinutes,resolveTask} from '../src/core/tasks';

function wednesday(early:boolean){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);
 s.day=2;ensureHand(s,R);
 Object.assign(tutFlags(s),{'junhee.ans':early?'time':'front','junhee.ansday':'1'});
 beginCameraDay(s,R);beginCameraDay(s,R);
 return s;
}
it.each([true,false])('수요일 요청 → 실행 중 카메라 선택 %s → 퇴근 6줄',film=>{
 let s=wednesday(film);
 expect(tutPick(s,R,'morning')).toBeNull();
 const links=s.chat?.threads.filter(t=>t.id==='intro:d3.time-a')??[];
 expect(links).toHaveLength(film?1:0);
 if(film){
   expect(links[0]?.lines).toHaveLength(5);
   expect(links[0]?.read).toBe(false);
   expect(links[0]?.at).toBe(2*1440+462);
 }
 expect(launch(s,draft(s,R),R,true)).toBe(false);
 s.firstWeek08!.day3='files';
 s=deserialize(serialize(s));
 const v=tutPick(s,R,'morning')!;
 expect(v.lines).toHaveLength(8);expect(v.lines.at(-1)?.text).toBe('누가요?');expect(v.choice).toBeNull();
 act.tut.done(s,v.id);
 expect(cameraBonus(s,R).choice?.options).toHaveLength(2);
 expect(tutPick(s,R,'morning')).toBeNull();
 const w=draft(s,R);
 w.jobs=[routine(),{...rest(),half:'pm'}];
 expect(launch(s,w,R,true)).toBe(true);
 act.start(s);act.finishAll(s);
 expect(s.minute).toBe(509);
 s=deserialize(serialize(s));
 expect(pendingCheckIn(s)?.cameraRow).toBe(0);
 const before=cameraLog(s,480);
 expect(before.at(-1)?.text).toBe('보통 제가 찍는데요.');
 expect(before.some(l=>l.text.includes('양말 바람'))).toBe(film);
 expect(answerCheckIn(s,R,'special')).toBe(false);
 expect(answerCheckIn(s,R,film)).toBe(true);
 expect(answerCheckIn(s,R,!film)).toBe(false);
 s=deserialize(serialize(s));
 const log=cameraLog(s,480,s.studio!.checkIn!.answer);
 expect(log.slice(0,before.length)).toEqual(before);
 expect(log.some(l=>l.text.includes('운동화 여덟 짝'))).toBe(film);
 expect(log.some(l=>l.text.includes('어깨를 다닥다닥'))).toBe(!film);
 expect(thirdAfternoon(s,rest(),720).length>0).toBe(film);
 expect(tutFlags(s)['d1.greet']).toBe(film?'B':'A');
 act.finishAll(s);
 expect(s.phase).toBe('night');
 expect(tutPick(s,R,'night')?.lines).toHaveLength(6);
 act.tut.done(s,'d3.night');
 expect(tutPick(s,R,'night')).toBeNull();
});
it('일정이 개인 업무뿐이면 단체 인사나 촬영 결과가 생기지 않는다',()=>{
 const s=wednesday(false);
 act.tut.done(s,'d3.files');
 expect(launch(s,{...draft(s,R),jobs:[rest()]},R,true)).toBe(true);
 act.start(s);act.finishAll(s);
 expect(s.phase).toBe('night');
 expect(tutFlags(s)['d1.greet']).toBeUndefined();
 expect(s.firstWeek08?.video).toBeFalsy();
});
it('HOME 두 칸 안에 같은 시간대의 후속 업무도 시간순으로 모두 표시',()=>{
 const s=wednesday(true);
 const jobs=[routine(),{task:'care_talk',approach:'listen',members:['T01']},{task:'co_report',approach:'plain',members:[]}];
 const slots=slotsFromJobs(s,R,jobs,taskMinutes);
 expect(slots).toHaveLength(2);
 expect(slots[0]?.entries).toHaveLength(1);
 expect(slots[1]?.entries).toEqual([
   {time:'12:00 – 13:00',title:'면담',who:'표승재'},
   expect.objectContaining({title:'보고서 작성',who:'매니저'})
 ]);
});

it.each(['yes','no'])('조기 입실 후 촬영 실패 시 재촬영 %s, 중복 선택 방지',id=>{
 let s=wednesday(true);
 act.tut.done(s,'d3.files');
 expect(launch(s,{...draft(s,R),jobs:[routine()]},R,true)).toBe(true);
 act.start(s);act.finishAll(s);answerCheckIn(s,R,true);
 const r=resolveTask(s,s.running!.order,s.running!.endsAt,new Rng(1),R);
 r.roll.grade='fail';
 recordStudio(s,r,R);
 s=deserialize(serialize(s));
 expect(s.firstWeek08?.day3).toBe('retry');
 expect(s.studio?.paused).toBe(true);
 expect(answerRetake(s,R,id)).toBe(true);
 expect(s.firstWeek08?.video).toBe(id==='yes');
 expect(tutCond(s,R,'take:full')).toBe(id==='yes');
 expect(tutCond(s,R,'take:cut')).toBe(id==='no');
 expect(s.studio?.paused).toBe(false);
 expect(answerRetake(s,R,id)).toBe(false);
});
