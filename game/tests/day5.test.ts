import {introRole,introCopy} from '../src/core/first-week08';
import {it,expect} from 'vitest';
import {act,newStoryGame,enterMain,F,R} from '../src/game';
import {beginTutorialB} from '../src/core/tutorial-b';
import {tutPick,editIntro} from '../src/core/tutscene';
import {ensureHand} from '../src/core/hand';
import {feedRelease,visibleLines} from '../src/core/feed';
import {advanceFriday,fridayThread,friday} from '../src/core/day5';
import {serialize,deserialize} from '../src/core/save';

function fridayGame(){
 const s=newStoryGame(12345);
 act.tut.gender(s,'f');act.tut.choose(s,'d1.pro-b','nerve');act.tut.finishPrologue(s);
 beginTutorialB(s,F);act.t4.next(s);act.tut.nameManager(s,'한결');act.t4.done(s,false);act.t4.nameGroup(s,'온새미');
 act.tut.done(s,'d1.named');act.tut.choose(s,'d1.greet','B');act.t4.done(s,false);
 s.day=4;ensureHand(s,R);
 const v=tutPick(s,R,'morning')!;
 expect(v.lines).toHaveLength(35);expect(v.lines.some(l=>l.text.includes('배를 긁고'))).toBe(true);expect(v.lines.at(-1)?.text).toBe('거기 전화하셨어요.');
 act.tut.done(s,v.id);
 expect(tutPick(s,R,'morning')).toBeNull();
 editIntro(s,'profile');editIntro(s,'ask');editIntro(s,'group');
 return s;
}
it('보관한 금요일은 사진과 현수막집 후속을 한 번씩',()=>{
 const s=fridayGame();editIntro(s,'keep');s.phase='night';
 const v=tutPick(s,R,'night')!;
 expect(v.id).toBe('d5.held');expect(v.lines).toHaveLength(10);
 expect(v.lines.at(-1)?.text).toContain('사장님');
 act.tut.done(s,v.id);
 expect(tutPick(s,R,'night')?.id).toBe('d5.internal');
 act.tut.done(s,'d5.internal');
 expect(tutPick(s,R,'night')).toBeNull();expect(fridayThread(s)).toBeUndefined();
});
it.each(['morning','evening'] as const)('첫 인사 %s · 실시간 댓글과 태건의 캡처',time=>{
 let s=fridayGame();
 if(time==='evening'){
  s.firstWeek08!.video=true;editIntro(s,'team');editIntro(s,'ask');editIntro(s,'name');
 }
 expect(act.feed.post(s,'intro08','plain',time)).toBeNull();
 s=deserialize(serialize(s));
 const post=s.feed!.posts.find(p=>p.kind==='official')!;
 expect(fridayThread(s)).toBeUndefined();
 if(time==='evening'){s.minute=1139;feedRelease(s,R);expect(post.rx?.pending).toBe(true)}
 s.minute=post.at%1440;feedRelease(s,R);
 expect(visibleLines(post,post.at,R)).toEqual([]);expect(fridayThread(s)).toBeUndefined();
 const count=post.comments;
 for(let m=1;m<=1440;m+=15){
   const now=post.at+m;s.day=Math.floor(now/1440);s.minute=now%1440;
   feedRelease(s,R);
   if(visibleLines(post,now,R).length>=2)break;
   expect(fridayThread(s)).toBeUndefined();
 }
 expect(post.comments).toBe(count);
 expect(fridayThread(s)?.lines).toHaveLength(1);
 advanceFriday(s,0);advanceFriday(s,1);advanceFriday(s,1);
 s=deserialize(serialize(s));
 for(let i=2;i<=friday.pages.length;i++)advanceFriday(s,i);
 feedRelease(s,R);
 const t=fridayThread(s)!;
 expect(t.read).toBe(true);expect(t.lines.at(-1)?.text).toBe('저도 아까 캡처했어요');
 expect(t.lines.filter(l=>l.kind==='photo').map(l=>l.text)).toEqual([friday.comments[0]]);
 expect(t.lines.some(l=>l.text.includes('아이고'))).toBe(false);
 expect(s.chat!.threads.filter(x=>x.id===t.id)).toHaveLength(1);
});

it('저녁 예약 후 바로 퇴근해도 다음 날 한 번만 도착',()=>{
 const s=fridayGame();
 expect(act.feed.post(s,'intro08','plain','evening')).toBeNull();
 s.phase='night';s.minute=1080;
 expect(fridayThread(s)).toBeUndefined();
 expect(tutPick(s,R,'night')?.id).toBe('d5.posted');
 act.tut.done(s,'d5.posted');
 expect(tutPick(s,R,'night')?.id).toBe('d5.internal');
 act.tut.done(s,'d5.internal');
 act.endDay(s);
 expect(s.day).toBe(5);
 const t=fridayThread(s)!;
 expect(t.read).toBe(false);
 expect(t.at).toBeGreaterThan(4*1440+1140);
 expect(tutPick(s,R,'morning')).toBeNull();
 feedRelease(s,R);expect(s.chat!.threads.filter(x=>x.id===t.id)).toHaveLength(1);
});

it.each(['few','order'] as const)('댓글이 모자라거나 순서가 바뀌면 선톡 없음 · %s',reason=>{
 const s=fridayGame();
 expect(act.feed.post(s,'intro08','plain','morning')).toBeNull();
 const p=s.feed!.posts.find(x=>x.kind==='official')!;
 if(reason==='few')p.comments=1;else p.lines.reverse();
 s.day=5;feedRelease(s,R);
 expect(fridayThread(s)).toBeUndefined();
});

it('튜토리얼을 건너뛰면 첫 인사에 일반 댓글 유지',()=>{
 const s=fridayGame();s.opening!.skipTips=true;
 expect(act.feed.post(s,'intro08','plain','morning')).toBeNull();
 expect(s.feed!.posts.find(x=>x.kind==='official')!.lines).not.toContain(friday.comments[0]);
});

it.each(['group','name'] as const)('도하가 지적한 배역명은 검수 뒤 사라진다 · %s',answer=>{
 const s=fridayGame(),w=s.firstWeek08!;
 w.video=true;
 editIntro(s,'team');
 expect(introRole(w,'T03')).toBe('임재하');
 editIntro(s,'ask');
 expect(introRole(w,'T03')).toBe('임재하');
 expect(introRole(w,'T02')).toBeNull();
 editIntro(s,answer);
 expect(introRole(w,'T03')).toBeNull();
 expect(introCopy(s)).toBe(answer==='group'?`안녕하세요, ${s.group.name}입니다!`:`${s.group.name} 남도하입니다.`);
});

import {deliverStory} from '../src/core/story-channels';
import {scoopList} from '../src/core/scoop';
import {needsChoice} from '../src/core/week-auto';
it.each(['keep','morning','evening','video'] as const)('본편 자유 편성 · 5주차 금요일 복원 %s',variant=>{
 const mode=variant==='video'?'morning':variant;
 const start=newStoryGame(12345);
 act.tut.nameManager(start,'한결');act.tut.gender(start,'m');
 act.tut.choose(start,'d1.pro-b','nerve');act.tut.finishPrologue(start);
 beginTutorialB(start,F);act.t4.next(start);act.t4.done(start,false);
 enterMain(start);act.nameGroup(start,'여름소년');
 start.day=32;ensureHand(start,R);
 const s=enterMain(deserialize(serialize(start)));
 expect(s.opening?.skipTips).toBe(true);
 const v=tutPick(s,R,'morning')!;
 expect(v.lines.length).toBeLessThan(12);
 expect(s.chat?.threads.find(t=>t.id==='intro:photo.time')?.lines.at(-1)?.text).toBe('거기 전화하셨어요.');
 expect(needsChoice(s,R)).toBeTruthy();
 act.tut.done(s,v.id);
 expect(tutPick(s,R,'morning')).toBeNull();
 if(variant==='video')s.firstWeek08!.video=true;
 editIntro(s,variant==='video'?'team':'profile');editIntro(s,'ask');editIntro(s,'group');
 if(mode==='keep'){
  editIntro(s,'keep');s.phase='night';
  deliverStory(s,R);
  expect(tutPick(s,R,'night')).toBeNull();
  expect(s.chat?.threads.find(t=>t.id==='intro:d5.held.time')?.lines.at(-1)?.text).toContain('사장님');
  expect(scoopList(s).some(a=>a.message.id==='story:debut-photo')).toBe(false);
  expect(fridayThread(s)).toBeUndefined();
  return;
 }
 expect(act.feed.post(s,'intro08','plain',mode)).toBeNull();
 const post=s.feed!.posts.find(p=>p.kind==='official')!;
 expect(post.lines.slice(0,2)).toEqual(friday.comments);
 expect(fridayThread(s)).toBeUndefined();
 s.phase='night';
 if(mode==='evening'){
   deliverStory(s,R);
   expect(scoopList(s).some(a=>a.message.id==='story:debut-photo')).toBe(false);
 }
 s.minute=post.at%1440;feedRelease(s,R);deliverStory(s,R);deliverStory(s,R);
 expect(scoopList(s).filter(a=>a.message.id==='story:debut-photo')).toHaveLength(1);
 const article=scoopList(s).find(a=>a.message.id==='story:debut-photo')!;
 const material=variant==='video'?'연습 영상':'프로필';
 expect(post.text).toBe(introCopy(s));
 expect(post.text).toContain(material);
 expect(article.title).toContain(material);
 expect(article.body).toContain(material);
 s.day=33;s.minute=1000;feedRelease(s,R);
 const resumed=enterMain(deserialize(serialize(s)));
 feedRelease(resumed,R);
 expect(resumed.chat?.threads.filter(t=>t.id==='intro:d5.taegun')).toHaveLength(1);
});
