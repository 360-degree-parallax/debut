import {practiceLog,practiceQuestion} from '../src/core/day1-practice';
import {it,expect} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginTutorialB,firstContact,editScene,sideScene} from '../src/core/tutorial-b';
import {placeJoint,beginWeek08} from '../src/core/first-week08';
import {draft,firstJoint,issue,launch,pendingCheckIn,answerCheckIn} from '../src/core/studio';
import {ensureHand} from '../src/core/hand';
import {linkOpen} from '../src/core/chat';
import {serialize,deserialize} from '../src/core/save';
import {tutGet,tutPick,tutFlags,tutScene,tutView,takeDohaStory} from '../src/core/tutscene';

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
 expect(at).toBe(9*60+2);
 expect(pendingCheckIn(s)?.practiceV2).toBe(true);
 const before=practiceLog(R.dayStartMinute,s.manager.name);
 expect(before.at(-1)?.text).toBe('어땠어요?');
 expect(before.at(-1)?.at).toBe(at);
 expect(before.every(l=>l.at<=at)).toBe(true);
 act.tick(s,1440);expect(s.minute).toBe(at);
 expect(answerCheckIn(s,R,'special')).toBe(false);
 expect(answerCheckIn(s,R,answer)).toBe(true);
 expect(answerCheckIn(s,R,!answer)).toBe(false);
 s=deserialize(serialize(s));
 const branch=answer?'yes':'no';
 expect(s.firstWeek08?.practiceAnswer).toBe(branch);
 expect(s.studio?.checkIn?.answer).toBe(branch);
 const rows=practiceLog(R.dayStartMinute,s.manager.name,s.firstWeek08?.practiceAnswer);
 expect(rows.slice(0,before.length)).toEqual(before);
 expect(rows[before.length]).toMatchObject({text:practiceQuestion[branch],who:'한결',kind:'receipt'});
 expect(rows.every((l,i)=>l.at>=(rows[i-1]?.at??480)&&l.at<900&&(l.at<660||l.at>=720))).toBe(true);
 const text=rows.map(r=>r.text);
 expect(text).toHaveLength(answer?329:318);
 expect(text.some(t=>t.includes('세 개면 돼요'))).toBe(answer);
 expect(text.some(t=>t.includes('저 그 바로 뒤에'))).toBe(!answer);
 expect(text.at(-1)).toBe('매니저님도 보실래요?');
 expect(rows.filter(l=>l.kind==='receipt')).toHaveLength(1);
 act.finishAll(s);
 expect(s.studio!.receipts).toHaveLength(2);
 expect(tutPick(s,R,'night')?.id).toBe('d1.night');
 expect(tutPick(s,R,'night')?.lines[0]?.text).toContain('휴대폰을 기울였다');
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
 for(const [id,size,parts] of [['d1.meet',40,['b.drama']],['d2.office',40,['b.handover']],['d2.practice',49,['b.ticket']]] as const){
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
 const morning=tutPick(s,R,'morning')!;
 expect(morning.id).toBe('d4.morning');
 const lines=morning.lines.map(l=>l.text);
 expect(lines[0]).toMatch(/아니라,$/);
 expect(lines[1]).toMatch(/^얘가 흉내 내는/);
 expect(lines).toContain('그때 단톡방에 두 줄이 올라왔다. 방 이름을 먼저 확인했다.');
 expect(lines.some(t=>t.includes('다섯 명이었다.'))).toBe(true);
 takeDohaStory(s,R);
 expect(tutPick(s,R,'morning')?.id).toBe('b.drama');
 act.tut.done(s,'b.drama');
 expect(tutPick(s,R,'morning')?.choice?.options).toHaveLength(3);
 expect(act.tut.choose(s,'d2.doha','pool')).toBe(true);
 expect(act.tut.choose(s,'d2.doha','pool')).toBe(false);
});

it('장면 속 시점과 대상을 따라 말높이가 바뀐다',()=>{
 const short=story(), old=story(beginWeek08);
 function read(id:string,s=short){
   return tutView(s,R,tutScene(id)!).lines.map(l=>l.text).join(' ');
 }
 for(const s of [short,old]){
   expect(read('d1.meet',s)).toMatch(/도하 씨.*말씀 편하게.*오늘 처음 봤는데/);
   expect(read('d3.files',s)).toMatch(/어떤 거요.*형도 와요.*승재야.*한 명이 없는데\./);
   expect(read('d1.call',s)).toContain('아, 근데 매니저님. 네?');
 }
 expect(read('d1.meet',old)).toContain('드라마 잘 봤어요.');
 expect(read('d1.meet')).not.toContain('드라마 잘 봤');
 expect(read('b.drama')).toMatch(/드라마 잘 봤어\. .*난 재하\./);
 expect(read('d4.morning')).toMatch(/승재 형.*잠깐만.*감사합니다/);
 expect(read('d4.group')).toContain('아무것도 아니에요');
 expect(practiceLog(0,'나','yes').some(l=>l.text.endsWith('키워 주세요.'))).toBe(true);
});
