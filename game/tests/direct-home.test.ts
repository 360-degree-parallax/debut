import {describe,expect,it} from 'vitest';
import {act,enterMain,newStoryGame,R} from '../src/game';
import {arrange,board} from '../src/core/week-ac';
import {draft,launch,firstJoint} from '../src/core/studio';
import {postLock,pulseLock} from '../src/core/first-week08';
import {featureOpen} from '../src/core/opening';
import {serialize,deserialize} from '../src/core/save';
import {tutPick} from '../src/core/tutscene';

function fresh(){
 const s=newStoryGame(12345);
 act.tut.nameManager(s,'한결');
 act.tut.gender(s,'m');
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
   expect(tutPick(s,R,'morning')).toBeNull();
   const w=draft(s,R);
   const plan=arrange(s,w,R,[i],'T01','vocal');
   expect(plan.error).toBe('');
   expect(launch(s,plan.next!,R,true)).toBe(true);
   act.start(s);act.finishAll(s);
   expect(s.phase).toBe('night');
   act.endDay(s);
  }
  expect(s.day).toBe(5);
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
