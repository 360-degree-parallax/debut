import { expect, it } from 'vitest';
import { check } from '../src/core/story-mark';
import { weekRow, reach } from '../src/core/reach';
import { monday } from './week1';
import { DB } from '../src/core/stat';
import days from '../data/event-days.json';
// @ts-ignore 툴과 게임에서 같은 자료 검사
import { check as validate } from '../tools/event-tool/check-db.mjs';
// @ts-ignore 분석 도구
import { thresholds, summarize } from '../tools/event-tool/grades.mjs';
// @ts-ignore 상황 넣어 보기
import { possible } from '../tools/event-tool/app/time.mjs';

const c = { who:'T20', stat:'rapport', grade:'A', fallback:49 } as const;
it('주차 경계와 대체값, 미세한 차이, 고정 조건의 반올림을 구분한다', () => {
  const s = monday();
  const r = s.rel.mgr.T20!;
  s.day = 55;
  const n = reach(s.day, c);
  const threshold=weekRow(49,c.who,c.stat)?.[2];
  expect(n).toBe(Array.isArray(threshold) ? threshold[0] : c.fallback);
  r.rapport = n - 0.1;
  expect(check(s, c)).toBe(false);
  expect(check(s, { who:c.who, stat:c.stat, min:n })).toBe(true);
  r.rapport = n;
  expect(check(s, { all:[c,{during:{day:49,until:55}}] })).toBe(true);
  expect(possible(c, { stat:{'T20.rapport':n}, gradeMin:()=>n }).ok).toBe(true);
  s.day = 56;
  expect(check(s,c)).toBe(r.rapport >= reach(56,c));
  expect(reach(0,{...c,grade:'S'})).toBe(49);
  s.day = 168;
  expect(reach(s.day,c)).toBe(49);
  r.rapport = 49;
  expect(check(s,c)).toBe(true);
  s.members = s.members.filter(x => x.id !== 'T20');
  expect(check(s,c)).toBe(false);
});

it('동점, 빈 표본, 수치 변경과 도달률 경계를 처리한다', () => {
  const xs = Array.from({length:100},(_,i)=>i);
  expect(thresholds(xs)).toEqual([100,[95,5],[80,20],[50,50],[20,80],[19,81]]);
  expect(thresholds([30,30])).toEqual([2,null,null,null,null,[30,2]]);
  expect(thresholds([])).toEqual([0,null,null,null,null,null]);
  expect(thresholds(xs.map(x=>x+1))[1]).toEqual([96,5]);
  expect(()=>summarize([])).toThrow();
});
it('기존 이벤트에 넣은 등급 조건을 검사한다', () => {
  const errors = (x:unknown) => validate({...DB,marks:{...DB.marks,'TALK/cough#main':{if:x}}},days.scenes);
  expect(errors(c)).toEqual([]);
  for (const bad of [{grade:'X'}, {min:2}, {fallback:101}, {fallback:-1}, {fallback:5.5}, {stat:'balance',who:'company'}])
    expect(errors({...c,...bad}).length).toBeGreaterThan(0);
});

// @ts-ignore 공용 판정 도구
import { validLimits } from '../tools/event-tool/grades.mjs';
import { closest } from '../src/core/nearest.mjs';
import { originalMin } from '../src/core/original-min';
import { newStoryGame, act } from '../src/game';
import { ensureChat } from '../src/core/chat';
import { dailyChoices } from '../src/core/link-daily';

it('동점과 3점 초과는 제외하고, 원래 조건이 있는 이벤트만 연결한다', () => {
  const row = [96, [63,3], [59,7], null, null, null];
  expect(closest(row,61)).toBeNull();
  expect(closest(row,67)).toBeNull();
  expect(closest(row,66)?.grade).toBe('S');
  expect(validLimits('TALK/cough#main',{rapport:{min:50}})).toBe(false);
  expect(validLimits('DAILY/last#last',{rapport:{min:48,weeks:{25:'S'}}})).toBe(false);
  expect(validLimits('DAILY/last#last',{rapport:{min:48,weeks:{4:'A'}}})).toBe(true);
});
it('기존 대화에서 해당 주차만 기준을 바꾸고 새 조건을 겹쳐 걸지 않는다', () => {
  const id='DAILY/secret', key=id+'#secret', saved=DB.marks[key];
  const s=newStoryGame(7);
  act.nameCompany(s,'온결엔터'); act.prologue(s,'한결','f','nerve');
  act.t4.next(s); act.t4.done(s,false); act.t4.nameGroup(s,'온새미'); act.t4.done(s,false);
  s.day=21; s.minute=1100; s.phase='night';
  const chat=ensureChat(s); chat.day=21; chat.firstLeft=2;
  for (const t of chat.threads) t.status='done';
  for (const i of s.incidents) i.status='done';
  s.rel.mgr.T01!.chemi=20;
  s.rel.mgr.T01!.rapport=51;
  const offered=()=>dailyChoices(s,'T01').some(o=>o.id.endsWith('secret'));
  try {
    delete DB.marks[key];
    expect(offered()).toBe(false);
    DB.marks[key]={limits:{rapport:{min:52,grade:'D'}}};
    expect(originalMin(s,id,'T01','rapport',52)).toBe(reach(21,{...c,who:'T01',grade:'D',fallback:52}));
    expect(offered()).toBe(true);
    const active=weekRow(21,'T01','rapport')!;
    const chosen=active[3];
    if (Array.isArray(chosen)) {
      const value=chosen[0]!;
      DB.marks[key]={limits:{rapport:{min:value+1,weeks:{4:'S'}}}};
      const expected=closest(active,value+1);
      expect(originalMin(s,id,'T01','rapport',52)).toBe(expected?.value ?? value+1);
    }
    DB.marks[key]={limits:{rapport:{min:99,weeks:{4:'D'}}}};
    expect(originalMin(s,id,'T01','rapport',52)).toBe(99);
    DB.marks[key]={limits:{rapport:{min:52,weeks:{4:'D'}}}};
    s.day=28;
    expect(originalMin(s,id,'T01','rapport',52)).toBe(52);
    expect(offered()).toBe(false);
  } finally {
    if (saved) DB.marks[key]=saved;
    else delete DB.marks[key];
  }
});
