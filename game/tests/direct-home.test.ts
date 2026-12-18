import {trainingChoices} from '../src/core/team-growth';
import {saveEdit} from '../src/core/week-plan';
import {feedView,buzzBoard,officialLeft} from '../src/core/feed';
import {scoopList,readScoop} from '../src/core/scoop';
import {describe,expect,it} from 'vitest';
import {act,enterMain,newStoryGame,R} from '../src/game';
import {arrange,board} from '../src/core/week-ac';
import {draft,launch,firstJoint} from '../src/core/studio';
import {postLock,pulseLock} from '../src/core/first-week08';
import {featureOpen} from '../src/core/opening';
import {serialize,deserialize} from '../src/core/save';
import {beginTutorialB,firstContact} from '../src/core/tutorial-b';
import {F} from '../src/game';
import {tutPick} from '../src/core/tutscene';
import {linkOpen} from '../src/core/chat';

function fresh(){
 const s=newStoryGame(12345);
 act.tut.nameManager(s,'한결');
 act.tut.gender(s,'m');
 expect(enterMain(s).opening?.stage).toBe('prologue');
 act.tut.choose(s,'d1.pro-b','nerve');
 expect(act.tut.finishPrologue(s)).toBe(true);
 beginTutorialB(s,F);
 expect(enterMain(s).opening?.t4?.intro).toBe('door');
 act.t4.next(s);
 expect(enterMain(s).opening?.t4?.intro).toBe('greet');
 act.t4.done(s,false);
 enterMain(s);
 expect(act.nameGroup(s,'여름소년')).toBeNull();
 return s;
}
describe('첫날부터 본편',()=>{
 it('첫 월요일 10칸과 탭이 열리고 다시 불러와도 같은 상태',()=>{
  const s=fresh();
  expect(s.day).toBe(0);
  expect(s.manager.gender).toBe('m');
  expect(s.members).toHaveLength(4);
  expect(s.group.name).toBe('여름소년');
  expect(s.calendar?.day0Weekday).toBe(0);
  expect([pulseLock(s),postLock(s)]).toEqual([null,null]);
  expect(featureOpen(s,'link',R)).toBe(true);
  const cells=board(s,draft(s,R),R);
  expect(cells.filter(c=>!c.fixed)).toHaveLength(10);
  const saved=serialize(s);
  expect(serialize(enterMain(deserialize(saved)))).toBe(saved);
 });
 it('합동 연습 없이 평일 5일 진행',()=>{
  const s=fresh();
  for(let i=0;i<5;i++){
   expect(s.day).toBe(i);
   expect(firstJoint(s,R)).toBeUndefined();
   if(!i)expect(tutPick(s,R,'morning')).toBeNull();
   const w=draft(s,R);
   const plan=arrange(s,w,R,[i],'T01','vocal');
   expect(plan.error).toBe('');
   expect(launch(s,plan.next!,R,true)).toBe(true);
   act.start(s);act.finishAll(s);
   // 라이브 제안이 남아 있는 시드의 금요일에는 모니터링 사건이 실제로 끼어든다.
   // 급한 사건을 건너뛰지 않고 회신한 후에도 합동 연습 없이 같은 날을 끝낼 수 있어야 한다.
   const blocked=s.incidents.find(x=>x.blocking&&x.status==='open');
   if(blocked){
    expect(blocked.id).toBe('opinion_drop');
    expect(s.day).toBe(4);
    expect(s.phase).toBe('running');
    const stopped=s.minute;
    act.finishAll(s);expect(s.minute).toBe(stopped);
    expect(act.choose(s,blocked.uid,'wait')).toBeTruthy();
    act.finishAll(s);
   }
   expect(s.phase).toBe('night');
   act.endDay(s);
  }
  expect(s.day).toBe(5);
 });
 it('자유 편성 첫날 퇴근 장면은 한 번만 뜨고 옛 저장에서도 다음 대화가 열린다',()=>{
  const s=fresh();
  const plan=arrange(s,draft(s,R),R,[0],'T01','vocal');
  launch(s,plan.next!,R,true);
  act.start(s);act.finishAll(s);
  expect(tutPick(s,R,'night')?.id).toBe('d1.leave');
  expect(act.tut.done(s,'d1.leave')).toBe(true);
  s.opening!.t4!.skipped=true;
  const resumed=enterMain(deserialize(serialize(s)));
  expect(tutPick(resumed,R,'night')?.id).toBe('d1.dm');
  expect(act.tut.done(resumed,'d1.leave')).toBe(false);
 });
 it('자유 편성 첫날 밤 준희 첫 연락과 단톡 초대는 LINK 안에서 읽고, 읽기 전에는 날을 넘기지 않는다',()=>{
  const s=fresh();
  const plan=arrange(s,draft(s,R),R,[0],'T01','vocal');
  launch(s,plan.next!,R,true);
  act.start(s);act.finishAll(s);
  expect(firstContact(s)).toBe(false);
  expect(act.tut.done(s,'d1.leave')).toBe(true);
  expect(firstContact(s)).toBe(true);
  expect(linkOpen(s,R)).toBe(true);
  expect(tutPick(s,R,'night')?.id).toBe('d1.dm');
  act.endDay(s);
  expect(s.day).toBe(0);
  act.tut.choose(s,'d1.dm','heart');act.tut.done(s,'d1.dm');
  const b=deserialize(serialize(s));
  expect(firstContact(b)).toBe(true);
  expect(tutPick(b,R,'night')?.id).toBe('d1.group');
  expect(b.chat!.threads.find(t=>t.id==='intro:d1.dm')?.chosen).toEqual(['heart']);
  expect(act.tut.done(b,'d1.group')).toBe(true);
  expect(firstContact(b)).toBe(false);
  expect(b.chat!.threads.filter(t=>t.id==='intro:d1.group')).toHaveLength(1);
  act.endDay(b);
  expect(b.day).toBe(1);
 });
 it('기존 오전 완료와 재촬영 저장 전환 시 멤버와 기록 보존',()=>{
  for(const day of [1,2]){
   const s=fresh();
   s.day=day;
   s.firstWeek08=day===1?{personal:[],edition:'B',day2:'junhee'}:{personal:[],edition:'B',day3:'retry'};
   s.opening!.skipTips=false;
   const before=structuredClone(s.members);
   enterMain(s);
   expect(s.day).toBe(day);
   expect(s.members).toEqual(before);
   expect(s.firstWeek08.day2).toBe(day===1?'plan':undefined);
   expect(s.firstWeek08.day3).toBeUndefined();
  }
 });
});

describe('첫 주 공개 채널',()=>{
 it('이름 확정 후 실제 명단을 공개하고 저장 복귀 때 읽음을 유지한다',()=>{
  const s=fresh();
  expect(feedView(s,R).length).toBeGreaterThan(0);
  expect(buzzBoard(s,R).some(b=>b.title.includes(s.group.name)&&b.body)).toBe(true);
  const article=scoopList(s)[0]!;
  expect(article.title).toContain(s.group.name);
  for(const m of s.members)expect(article.body).toContain(m.name);
  readScoop(s,article.message.id);
  const saved=serialize(s);
  expect(serialize(enterMain(deserialize(saved)))).toBe(saved);
 });
 it('기존 첫 주 빈 채널만 보충하고 공식 발행 횟수와 자원, 난수는 보존한다',()=>{
  const s=fresh();
  s.day=1;
  delete s.feed!.openingCovered;
  s.feed!.buzz=[];
  s.inbox=s.inbox.filter(m=>m.channel!=='news');
  const snapshot=()=>JSON.stringify([s.feed!.posts,s.group,s.company,s.manager,s.rng,officialLeft(s,R)]);
  const before=snapshot();
  enterMain(s);
  expect(snapshot()).toBe(before);
  expect(buzzBoard(s,R)).toHaveLength(2);
  expect(scoopList(s)).toHaveLength(1);
  s.feed!.buzz=[];
  enterMain(s);
  expect(buzzBoard(s,R)).toHaveLength(0);
 });
});

it('TEAM 첫 주 개인 연습은 선택 전까지 비어 있고 확정한 칸은 다시 제안하지 않는다',()=>{
 const s=fresh(),id=s.members[2]!.id;
 const before=serialize(s);
 const options=trainingChoices(s,id,'dance',R);
 expect(options.length).toBeGreaterThan(0);
 expect(serialize(s)).toBe(before);
 const o=options[0]!;
 expect(saveEdit(s,o.w,o.next,R)).toBeFalsy();
 expect(trainingChoices(s,id,'dance',R).some(a=>a.label===o.label)).toBe(false);
});
