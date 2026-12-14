import {it,expect} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginTutorialB,firstContact,editScene,sideScene} from '../src/core/tutorial-b';
import {placeJoint,beginWeek08} from '../src/core/first-week08';
import {draft,firstJoint,issue,launch,pendingCheckIn,answerCheckIn} from '../src/core/studio';
import {ensureHand} from '../src/core/hand';
import {linkOpen} from '../src/core/chat';
import {serialize,deserialize} from '../src/core/save';
import {tutGet,tutPick,tutFlags,tutScene,takeDohaStory} from '../src/core/tutscene';

function story(begin=beginTutorialB){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 begin(s,F);
 act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);
 ensureHand(s,R);return s;
}
it.each([true,false])('첫 합동 두 칸 · 자리 조정 %s · 결과 뒤 작명과 초대',answer=>{
 let s=story();
 expect(s.naming?.group).toBeFalsy();
 expect(s.opening?.t4?.intro).toBe('done');
 expect(linkOpen(s,R)).toBe(false);
 const j=firstJoint(s,R)!.job;
 const am=placeJoint(s,draft(s,R),j,'am');
 expect(launch(s,am,R,true)).toBe(false);
 const w=placeJoint(s,am,{...j,approach:'free'},'pm');
 expect(issue(s,w,R)).toBe('');
 expect(launch(s,w,R,true)).toBe(true);
 act.start(s);act.finishAll(s);
 s=deserialize(serialize(s));
 expect(pendingCheckIn(s)?.formation).toBe(true);
 const at=s.minute;
 act.tick(s,1440);expect(s.minute).toBe(at);
 expect(answerCheckIn(s,R,'special')).toBe(false);
 expect(answerCheckIn(s,R,answer)).toBe(true);
 expect(answerCheckIn(s,R,!answer)).toBe(false);
 act.finishAll(s);
 expect(s.studio!.receipts).toHaveLength(2);
 expect(tutPick(s,R,'night')?.id).toBe('d1.night');
 act.endDay(s);expect(s.day).toBe(0);
 act.tut.done(s,'d1.night');
 s=deserialize(serialize(s));
 expect(s.opening?.t4?.intro).toBe('name');
 expect(act.tut.done(s,'d1.named')).toBe(false);
 act.t4.nameGroup(s,'온새미');act.tut.done(s,'d1.named');
 expect(tutPick(s,R,'night')?.id).toBe('d1.leave');
 expect(linkOpen(s,R)).toBe(false);
 act.tut.done(s,'d1.leave');
 expect(firstContact(s)).toBe(true);expect(linkOpen(s,R)).toBe(true);
 act.tut.choose(s,'d1.dm','heart');act.tut.done(s,'d1.dm');
 s=deserialize(serialize(s));
 expect(tutPick(s,R,'night')?.id).toBe('d1.group');
 act.tut.done(s,'d1.group');expect(firstContact(s)).toBe(false);
 expect(s.group.name).toBe('온새미');
 act.endDay(s);expect(s.day).toBe(1);
});
it('기존 저장은 원래 작명 순서, 편집본은 장면 단위로 원문 분리',()=>{
 const old=story(beginWeek08);
 expect(old.opening?.t4?.intro).toBe('name');
 expect(tutGet(old,R,'d1.rehearsal')).toBeTruthy();
 for(const [id,size,parts] of [['d1.meet',26,['b.drama','b.age']],['d2.office',40,['b.handover']],['d2.practice',49,['b.ticket']]] as const){
   const sc=tutScene(id)!;
   expect(editScene(sc,[sc]).lines.length).toBe(size);
   expect(parts.reduce<number>((n,p)=>n+sideScene(p,[sc])!.lines.length,size)).toBe(sc.lines.length);
 }
});
it('수요일 파일 뒤 인사, 목요일 선택 시 도하의 질문은 한 번만',()=>{
 const s=story();
 s.day=2;ensureHand(s,R);
 act.tut.done(s,'d3.none');act.tut.choose(s,'d3.files','1');act.tut.done(s,'d3.files');
 expect(tutPick(s,R,'morning')?.id).toBe('d1.greet');
 act.tut.choose(s,'d1.greet','B');
 expect(tutGet(s,R,'d1.greet')?.after.some(l=>l.text.includes('팔도요'))).toBe(true);
 act.tut.done(s,'d1.greet');
 expect(tutFlags(s)['d1.greet']).toBe('B');
 s.day=3;ensureHand(s,R);
 expect(tutPick(s,R,'morning')?.id).toBe('d4.morning');
 takeDohaStory(s,R);
 expect(tutPick(s,R,'morning')?.id).toBe('b.drama');
 act.tut.done(s,'b.drama');
 expect(tutPick(s,R,'morning')?.choice?.options).toHaveLength(3);
 expect(act.tut.choose(s,'d2.doha','pool')).toBe(true);
 expect(act.tut.choose(s,'d2.doha','pool')).toBe(false);
});
