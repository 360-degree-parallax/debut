import {it,expect} from 'vitest';
import {RULES as R,TEST_FIXTURE as F} from '../src/core/config';
import {newGame} from '../src/core/setup';
import {deserialize,serialize} from '../src/core/save';
import {availableSong,recordedVenue,newReading,bookmark,songLines} from '../src/core/one-song';
import {draft} from '../src/core/studio';
import script from '../data/one-song.json';

function sample(){
  const s=newGame(12345,['T02','T01','T03','T20'],R,F);
  s.day=24*R.idol.monthDays;
  return s;
}
it('데뷔일을 기준으로 첫 팀만 열고, 기념일을 지나도 보존한다',()=>{
  const s=sample();
  expect(availableSong(s,R)).toBe(true);
  s.company.debutDay=null;
  expect(availableSong(s,R)).toBe(false);
  s.company.debutDay=1;
  expect(availableSong(s,R)).toBe(false);
  s.day+=7;
  expect(availableSong(s,R)).toBe(true);
  s.members.pop();
  expect(availableSong(s,R)).toBe(false);
});
it('공연 당일 기록만 읽고 확정된 공연장을 우선한다',()=>{
  const s=sample();
  expect(recordedVenue(s,R)).toBeUndefined();
  s.studio=draft(s,R);
  const row={id:'test',task:'concert_door',approach:'arena',title:'공연',day:s.day-1,minutes:360,grade:'success' as const,members:[],note:'',parallel:{}};
  s.studio.receipts.push(row);
  expect(recordedVenue(s,R)).toBeUndefined();
  row.day++;
  expect(recordedVenue(s,R)).toBe('large');
  Object.assign(s,{groupLevel:{graduation:{day:s.day,venue:'small'}}});
  const before=serialize(s);
  expect(recordedVenue(s,R)).toBe('small');
  expect(serialize(s)).toBe(before);
});
for(const memory of ['yes','no',undefined] as const)
for(const venue of ['small','large'] as const)
for(const seat of ['seat','wing'] as const)
it([memory??'unknown',venue,seat].join(' · ')+' 원문 순서와 저장 복원',()=>{
  const s=sample();
  if(memory)s.firstWeek08={practiceAnswer:memory,personal:[]};
  const before=serialize(s);
  const start=newReading(s,venue);
  const opening=songLines(start);
  const m=memory??'unknown',route=script.routes.find(r=>r.id===seat)!;
  expect(opening.map(l=>[l.name,l.text])).toEqual([...script.pre,...script.opening,...script[venue],...script.before,...script[m],...script.cue,...script.turn]);
  s.oneSong={...start,page:opening.length-1};
  expect(bookmark(deserialize(serialize(s)))).toEqual(s.oneSong);
  s.oneSong={...start,seat,page:3};
  const resume=bookmark(deserialize(serialize(s)))!;
  expect(resume).toEqual(s.oneSong);
  const after=songLines(resume);
  expect(after.map(l=>[l.name,l.text])).toEqual([...route.body,...script.cross[m],...script.post[seat],...route.after,...script.memoryAfter[m],...script.reveal[seat],...script.ending]);
  expect(after.at(-1)?.text).toBe('거기 한 번만 더 해 주면 안 돼?');
  delete s.oneSong;
  expect(serialize(s)).toBe(before);
});
it('잘못된 저장 위치는 처음부터 읽을 수 있다',()=>{
 const s=sample();
 s.oneSong={...newReading(s,'large'),page:999};
 expect(bookmark(s)).toBeUndefined();
});
