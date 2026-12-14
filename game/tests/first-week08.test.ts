import {recordSource,matches} from '../src/core/wordReview';
import {expect,it} from 'vitest';
import {act,newStoryGame,F,R} from '../src/game';
import {beginWeek08,placeJoint,firstWeekend} from '../src/core/first-week08';
import {draft,firstJoint,issue,launch} from '../src/core/studio';
import {ensureChat,linkOpen,settleOverdue,waitingCount,ringing} from '../src/core/chat';
import {waitingRoom} from '../src/core/firstweek';
import {feedNight,openTasks,reviewOpen,pulseReadable,ensureFeed,officialLeft,reviewMail} from '../src/core/feed';
import {editIntro,tutFlags,tutGet,tutPick} from '../src/core/tutscene';
import {ensureHand,startHandDay} from '../src/core/hand';
import {weekday} from '../src/core/calendar';
import {serialize,deserialize} from '../src/core/save';
import {linkTabBadge,rooms} from '../src/ui/link-rooms';

function story(){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginWeek08(s,F);
 act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'온새미');
 act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false);
 ensureHand(s,R);return s;
}
it('월요일 합동 두 칸은 각각 한 번 저장되고 한 칸으로 시작할 수 없다',()=>{
 const s=story(),j=firstJoint(s,R)!.job;
 expect(weekday(s.day,s.calendar!)).toBe(0);
 s.studio=placeJoint(s,draft(s,R),j,'am');
 expect(issue(s,s.studio,R)).toContain('오후');
 expect(launch(s,s.studio,R)).toBe(false);
 const b=deserialize(serialize(s));
 b.studio=placeJoint(b,draft(b,R),j,'pm');
 const c=deserialize(serialize(b)),w=draft(c,R);
 expect(placeJoint(c,w,j,'pm').jobs.map(x=>x.half)).toEqual(['am','pm']);
 expect(launch(c,w,R)).toBe(true);
 expect(launch(c,w,R)).toBe(false);
});
it('초대 전에는 보류, 초대 완료와 재접속 뒤에는 한 번만 전달',()=>{
 const s=story(),ch=ensureChat(s);
 ch.threads.push({id:'pending',tpl:'pending',room:'T20',members:['T20'],kind:'member',at:1,
 lines:[{from:'T20',at:1,text:'매니저님'}],turn:0,status:'wait',read:false,chosen:[],vars:{}});
 ch.call={id:'queued',script:'queued',member:'T20',at:1,status:'ring',urgent:false,thread:null};
 s.phase='night';s.minute=1300;
 expect(linkOpen(s,R)).toBe(false);
 expect(waitingRoom(s)).toBeNull();expect(ringing(s)).toBeNull();
 expect(linkTabBadge(s)).toBeNull();expect(settleOverdue(s,R)).toBe(0);
 expect(rooms(s).every(r=>!r.preview)).toBe(true);
 const option=tutGet(s,R,'d1.dm')!.choice!.options[0]!.id;
 act.tut.choose(s,'d1.dm',option);act.tut.done(s,'d1.dm');
 expect(linkOpen(s,R)).toBe(false);
 expect(act.tut.done(s,'d1.group')).toBe(true);
 const b=deserialize(serialize(s));
 expect(act.tut.done(b,'d1.group')).toBe(false);
 expect(linkOpen(b,R)).toBe(true);
 expect(waitingCount(b)).toBe(1);expect(waitingRoom(b)).toBe('T20');
 expect(ringing(b)?.member).toBe('T20');
 expect(b.chat!.threads.find(t=>t.id==='pending')?.at).toBe(b.minute);
 expect(settleOverdue(b,R)).toBe(0);
 expect(b.chat!.threads.filter(t=>t.id==='intro:d1.group')).toHaveLength(1);
});
it('수요일 조기 입실은 무료이며 거절 분기가 남지 않는다',()=>{
 const s=story();s.day=2;ensureHand(s,R);
 Object.assign(tutFlags(s),{'junhee.ans':'time','junhee.ansday':'1'});
 const v=tutPick(s,R,'morning')!;
 expect(v.id).toBe('d3.time-a');
 const before=[s.minute,s.company.balance,s.queue.length];
 expect(act.tut.done(s,v.id)).toBe(true);
 expect(tutFlags(s)['junhee.in']).toBe('1');
 expect([s.minute,s.company.balance,s.queue.length]).toEqual(before);
 expect(tutPick(s,R,'morning')?.id).not.toBe('d3.time-b');
});
it('읽기 기간과 주말에 마감 검수 없음, 월요일 같은 uid로 한 번 개방',()=>{
 const s=story();
 for(s.day=0;s.day<4;s.day++){
  expect(pulseReadable(s,R)).toBe(true);
  expect(reviewOpen(s,R)).toBe(false);feedNight(s,R);expect(openTasks(s)).toHaveLength(0);
 }
 expect(reviewOpen(s,R)).toBe(true);
 feedNight(s,R);expect(ensureFeed(s,R).tasks).toHaveLength(0);
 s.day=5;expect(firstWeekend(s)).toBe(true);expect(startHandDay(s,R)).toBe(false);
 expect(officialLeft(s,R)).toBe(0);
 s.firstWeek08!.personal[0]='빵집';
 act.endDay(s);expect(s.day).toBe(6);expect(firstWeekend(s)).toBe(true);
 expect(openTasks(s)).toHaveLength(0);
 act.endDay(s);expect(s.day).toBe(7);expect(firstWeekend(s)).toBe(false);
 expect(reviewOpen(s,R)).toBe(true);expect(s.hand?.day).toBe(7);
 const tasks=openTasks(s).filter(t=>t.kind==='draft');
 expect(tasks).toHaveLength(1);
 const mail=s.inbox.filter(m=>m.id==='feed:'+tasks[0]!.uid);
 expect(mail).toHaveLength(1);expect(reviewMail(s,mail[0]!)?.uid).toBe(tasks[0]!.uid);
 expect(s.firstWeek08!.personal[0]).toBe('빵집');
 expect(tutPick(s,R,'morning')).toBeNull();
});
it('팀 소개는 승인한 소재만 한 번 공개하고 소재 교체 시 재확인한다',()=>{
 const s=story();s.day=2;
 editIntro(s,'team');expect(s.firstWeek08?.draft).toBeUndefined();
 editIntro(s,'profile');editIntro(s,'ask');expect(s.firstWeek08?.review).toBeUndefined();
 s.day=3;editIntro(s,'ask');editIntro(s,'ask');
 expect(s.chat?.threads.filter(t=>t.id==='intro:check:profile')).toHaveLength(1);
 editIntro(s,'name');
 s.firstWeek08!.video=true;editIntro(s,'team');
 expect(s.firstWeek08?.review).toBeUndefined();
 expect(s.feed?.officialDay??null).toBeNull();
 s.day=4;
 expect(act.feed.post(s,'intro08','plain','morning')).toBeTruthy();
 editIntro(s,'ask');editIntro(s,'name');
 expect(act.feed.post(s,'intro08','plain','morning')).toBeNull();
 expect(act.feed.post(s,'intro08','plain','morning')).toBeTruthy();
 const posts=s.feed!.posts.filter(p=>p.kind==='official');
 expect(posts).toHaveLength(1);expect(posts[0]!.text).toContain('온새미 남도하입니다.');
});
it('토요일 기록은 재접속 후 월요일 두 번째 원고에서만 대응하는 단서로 인정한다',()=>{
 const s=story();s.day=5;
 expect(recordSource(s,'video',2)).toBe(true);
 const b=deserialize(serialize(s));
 act.endDay(b);act.endDay(b);
 expect(b.day).toBe(7);
 const uid='draft:second';
 ensureFeed(b,R).tasks.push({uid,day:b.day,member:'T02',kind:'draft',item:40,status:'open',chosen:null});
 expect(openTasks(b)[1]?.uid).toBe(uid);
 expect(matches(b,uid,{source:'video',index:6})).toBe(true);
 expect(matches(b,uid,{source:'schedule',index:6})).toBe(false);
});
