import {it,expect} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {beginCameraDay,tutPick,tutFlags} from '../src/core/tutscene';
import {cameraLog} from '../src/core/day3-practice';
import {practiceLog} from '../src/core/day1-practice';
import {secondPracticeLog} from '../src/core/day2-practice';
import {spread,firstHighlights,secondHighlights,cameraHighlights} from '../src/core/practice-highlights';
import {draft,launch,routine,rest,pendingCheckIn,answerCheckIn} from '../src/core/studio';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
function wednesday(early:boolean){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);
 s.day=2;ensureHand(s,R);
 Object.assign(tutFlags(s),{'junhee.ans':early?'time':'front','junhee.ansday':'1'});
 beginCameraDay(s,R);beginCameraDay(s,R);
 return s;
}
it.each([true,false])('첫날 영상 경로 %s와 이튿날 회수',film=>{
 const s=wednesday(false),answer=film?'yes':'no';
 const opening=firstHighlights(practiceLog(480,'나'),480);
 expect(opening.map(l=>l.at)).toEqual([484,510,542]);
 expect(opening.at(-1)?.text).toBe('어땠어요?');
 const raw=practiceLog(480,'나',answer),copy=structuredClone(raw);
 const lines=firstHighlights(raw,480,answer);
 expect(lines.slice(-5).map(l=>l.at)).toEqual([732,766,790,818,846]);
 expect(lines.slice(-5).map(l=>l.text)).toEqual(['저 나와요?','응.','발도요?','발도.','안준희가 만족스럽게 고개를 끄덕였다.']);
 expect(lines[5]?.text).toBe(film?'한 번만 더요.':'잘했다고 한번 해 주시라고요.');
 expect(raw).toEqual(copy);
 s.firstWeek08!.practiceAnswer=answer;
 const next=secondHighlights(secondPracticeLog(s,480),480,answer);
 expect(next[0]?.text).toContain(film?"어제 보내 주신":"오른발");
 expect(next.map(l=>l.text).join('')).toContain(film?'열세 번째':'오른발');
 expect(next.at(-1)!.at).toBeLessThan(660);
});
it.each([true,false])('편성에서 고른 촬영 %s 저장 복원 후 원래 시각에 한 번만 처리',film=>{
 let s=wednesday(false);
 s.firstWeek08!.day3='files';
 const v=tutPick(s,R,'morning')!;
 act.tut.choose(s,v.id,'1');act.tut.done(s,v.id);
 const w=draft(s,R);
 w.jobs=[routine(),{...rest(),half:'pm'}];
 expect(launch(s,w,R,true,film)).toBe(true);
 act.start(s);act.tick(s,28);
 expect(s.studio?.checkIn?.answer).toBeUndefined();
 s=deserialize(serialize(s));
 act.tick(s,1);
 expect(s.minute).toBe(509);
 expect(tutFlags(s)['d1.greet']).toBe(film?'B':'A');
 expect(pendingCheckIn(s)).toBeUndefined();
 expect(answerCheckIn(s,R,!film)).toBe(false);
 const answer=film?'yes':'no';
 const lines=cameraHighlights(cameraLog(s,480,answer),480,660,answer);
 expect(lines.every(l=>l.at>509&&l.at<660)).toBe(true);
 expect(lines.some(l=>l.text.includes('발끝'))).toBe(film);
 act.finishAll(s);
 expect(s.studio?.checkIn?.answer).toBe(answer);
});

it('다섯 줄 모두 발화일 때도 질문과 대답 사이의 한 줄을 보존한다',()=>{
 const rows=practiceLog(480,'한결','no');
 const i=rows.findIndex(l=>l.kind==='receipt');
 const block=rows.slice(i+5,i+10);
 expect(block.every(l=>l.who)).toBe(true);
 expect(spread(block,480,660).map(l=>l.text)).toEqual(block.map(l=>l.text));
 expect(firstHighlights(rows,480,'no').slice(1,6).map(l=>l.text)).toEqual(block.map(l=>l.text));
});
