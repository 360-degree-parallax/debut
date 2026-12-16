import { expect, it } from 'vitest';
import { teamGame, R, F } from './helpers-a1216';
import { newGame } from '../src/core/setup';
import { startProduction, setPartShares } from '../src/core/album-producing';
import { ensureActivity, activityMorning } from '../src/core/activity';
import { feedRelease, publishTeasers } from '../src/core/feed';
import { markPublished, setTeaserDay, startTeaserPlan } from '../src/core/teaser-plan';
import { deserialize, serialize } from '../src/core/save';
import { autoSubmit } from '../src/core/month-report';
import { buildMonthReport, chooseSettle } from '../src/core/notebook';
import { assignmentAt, bookProject, projectAvailability } from '../src/core/personal-settlement';

function plan(){
  const s=teamGame(8,60);
  s.day=10;
  startProduction(s,60,R);
  startTeaserPlan(s,60,R);
  markPublished(s,60,'concept_photo',10);
  return s;
}

it('공식 계정에서 트랙리스트와 영상 티저를 각각 한 번만 공개한다',()=>{
  const s=plan();
  const [,list,video]=s.teasers!['60']!.items;
  s.day=list!.day-1;
  expect(publishTeasers(s,R)).toBe(0);
  s.day++;
  activityMorning(s,R);
  feedRelease(s,R);
  const first=s.feed!.posts.filter(p=>p.kind==='official');
  expect(first).toHaveLength(1);
  expect(first[0]!.text).toContain('수록곡 2');
  expect(first[0]!.text).not.toContain('영상 티저');
  const restored=deserialize(serialize(s));
  restored.day=video!.day;
  feedRelease(restored,R);
  feedRelease(restored,R);
  const posts=restored.feed!.posts.filter(p=>p.kind==='official');
  expect(posts).toHaveLength(2);
  expect(posts[1]!.text).toContain('영상 티저');
  expect(posts[1]!.photo).toBeNull();
});
it('통합 공개는 한 건으로 남고, 재로드·지연 진입에도 재발행하지 않는다',()=>{
  const s=plan();
  expect(setTeaserDay(s,60,'teaser',59,R)).toBeNull();
  expect(setTeaserDay(s,60,'tracklist',59,R)).toBeNull();
  s.day=60;
  expect(publishTeasers(s,R)).toBe(1);
  expect(s.feed!.posts.at(-1)!.text).toContain('트랙리스트 · 영상 티저');
  expect(s.teasers!['60']!.items.every(i=>i.published)).toBe(true);
  expect(publishTeasers(deserialize(serialize(s)),R)).toBe(0);
});
it('미개방 계정은 발행하지 않고 예정일이 지나도 공개 이력을 조작하지 않는다',()=>{
  const s=plan();
  s.day=60;s.members=[];
  expect(publishTeasers(s,R)).toBe(0);
  expect(s.teasers!['60']!.items[1]!.published).toBe(false);
});
it('파트 편집은 한 곡에만 적용하고 잘못된 합계는 저장하지 않는다',()=>{
  const s=plan(),p=s.producing!['60']!;
  const before=structuredClone(p.tracks);
  const values={...p.tracks[0]!.parts};
  const ids=Object.keys(values);
  values[ids[0]!]!++;
  expect(setPartShares(s,60,values,R,'b1')).toBe('sum');
  expect(p.tracks).toEqual(before);
  const from=ids.find(id=>id!==ids[0]&&values[id]!>R.producing.minShare)!;
  values[from]!--;
  expect(setPartShares(s,60,values,R,'b1')).toBeNull();
  expect(p.tracks[0]).toEqual(before[0]);
  expect(p.tracks[1]!.parts).toEqual(values);
  expect(p.tracks[2]).toEqual(before[2]);
});
function settlement(){
  const s=newGame(9,['T01','T02','T03','T20'],R,F);
  s.company.debutDay=0;
  s.day=R.idol.monthDays-1;
  s.calendar={comebacks:[],day0Weekday:0};
  ensureActivity(s,R,F);
  const report=buildMonthReport(s,R,[])!;
  autoSubmit(s,R);
  for(const row of report.sheets!) if(!row.done) chooseSettle(s,row.member,'fix',R);
  return s;
}
it('고정 방송을 취소하지 않고 대체일만 계약할 수 있다',()=>{
  const s=settlement(),d=R.idol.monthDays+2;
  s.activity!.sched[d]={am:{task:'act_live',approach:'quick',members:[],time:'10:00',label:'생방송'}};
  const before=serialize(s);
  expect(projectAvailability(s,1,'T01',3).hard).toBe('fixed');
  expect(bookProject(s,1,'T01',3)).toBe(false);
  expect(serialize(s)).toBe(before);
  expect(bookProject(s,1,'T01',10)).toBe(true);
  expect(assignmentAt(s,d+7)?.member).toBe('T01');
});
it('컴백 기간에는 두 날짜 모두 계약할 수 없다',()=>{
  const s=settlement();
  s.calendar!.comebacks=[R.idol.monthDays+5];
  for(const d of [3,10]) expect(bookProject(s,1,'T01',d)).toBe(false);
});
