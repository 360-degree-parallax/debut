import {it,expect} from 'vitest';
import {note} from '../src/core/story-mark';
import {act,newStoryGame,F,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {editIntro} from '../src/core/tutscene';
import {ensureHand} from '../src/core/hand';
import {fridayThread} from '../src/core/day5';
import {lunchThread,pollId,saturdayMorning,startLunch,voteLunch} from '../src/core/day6';
import {answerWeekend,doActivity,selectActivity,meeting,weekendInfo} from '../src/core/weekend';
import {serialize,deserialize} from '../src/core/save';
import {linkLists} from '../src/ui/link-rooms';
import {waitingCount} from '../src/core/chat';

function saturdayGame(post=false,appointment=false){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'온새미');
 act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false);
 s.day=4;ensureHand(s,R);
 if(appointment)expect(answerWeekend(s,R,4,true)).toBe(true);
 editIntro(s,'profile');editIntro(s,'ask');editIntro(s,'group');
 if(post)expect(act.feed.post(s,'intro08','plain','evening')).toBeNull();
 else editIntro(s,'keep');
 s.phase='night';s.minute=1080;
 act.endDay(s);
 return s;
}
it.each(['cutlet','kimchi'])('첫 토요일 %s · 한 표만 기록하고 원고와 개인 시간을 보존',id=>{
 const s=saturdayGame(id==='kimchi',true);
 expect(saturdayMorning(s)).toBe(true);
 expect(s.story?.seen['STORY/first-post#답=group']).toBe(4);
 expect(lunchThread(s)?.read).toBe(false);
 expect(linkLists(s).chats.some(r=>r.id==='group'&&r.unread>0)).toBe(true);
 expect(lunchThread(s)?.lines.map(l=>l.text)).toEqual(['다시 해 봐','여기다요?','어','점심 뭐 먹을래','똑같잖아']);
 expect(selectActivity(s,5,'am','free')).toBe(true);
 const expected=structuredClone(s);
 note(expected,R,'FIRST/day6',id);
 const {chat,...rest}=expected;
 const pending=waitingCount(s);
 expect(voteLunch(s,'pizza')).toBe(false);
 expect(voteLunch(s,id)).toBe(true);
 expect(voteLunch(s,'kimchi')).toBe(false);
 expect(waitingCount(s)).toBe(pending);
 const {chat:updated,...actual}=s;
 expect(actual).toEqual(rest);
 expect(s.story?.seen['FIRST/day6#main='+id]).toBe(s.day);
 expect(fridayThread(s)?.read).toBe(id==='kimchi'?false:undefined);
 const saved=deserialize(serialize(s));
 startLunch(saved);
 expect(voteLunch(saved,'cutlet')).toBe(false);
 expect(saved.chat!.threads.filter(t=>t.id===pollId)).toHaveLength(1);
 expect(lunchThread(saved)?.chosen).toEqual([id]);
 expect(lunchThread(saved)?.lines.at(-1)?.text).toBe(id==='kimchi'?'저희는 안 먹었는데요':'야 그럼 내가 이걸 왜 여기다 또 올려');
 expect(weekendInfo(saved).selected).toBe('free');
 expect(doActivity(saved,R,5,'am','free')).toBe(true);
 expect(meeting(saved,5,'pm')?.name).toBe('최현우');
 expect(doActivity(saved,R,5,'pm','meet-3')).toBe(true);
 expect(lunchThread(saved)?.chosen).toEqual([id]);
});
it.each([true,false])('오전 활동 완료로만 마감 · 읽음 %s',read=>{
 const s=saturdayGame();
 if(read)act.chat.read(s,'group');
 expect(doActivity(s,R,5,'am','wrong')).toBe(false);
 expect(saturdayMorning(s)).toBe(true);
 const control=structuredClone(s);
 control.chat!.threads=control.chat!.threads.filter(t=>t.id!==pollId);
 for(const state of [s,control]){
  selectActivity(state,5,'am','out-3');
  expect(doActivity(state,R,5,'am','out-3')).toBe(true);
 }
 expect(lunchThread(s)?.read).toBe(true);
 expect(saturdayMorning(s)).toBe(false);
 expect(voteLunch(s,'kimchi')).toBe(false);
 expect(lunchThread(s)?.chosen).toEqual([]);
 expect(s.manager).toEqual(control.manager);
 expect(s.members).toEqual(control.members);
 expect(weekendInfo(s)).toEqual(weekendInfo(control));
 selectActivity(s,5,'pm','free');doActivity(s,R,5,'pm','free');
 act.endDay(s);expect(s.day).toBe(6);
 expect(saturdayMorning(s)).toBe(false);
 expect(voteLunch(s,'cutlet')).toBe(false);
});
it('건너뛴 튜토리얼과 다음 주 토요일에는 투표가 열리지 않는다',()=>{
 const s=saturdayGame();s.chat!.threads=s.chat!.threads.filter(t=>t.id!==pollId);
 s.opening!.skipTips=true;startLunch(s);expect(lunchThread(s)).toBeUndefined();
 s.opening!.skipTips=false;s.day=12;startLunch(s);expect(lunchThread(s)).toBeUndefined();
});
