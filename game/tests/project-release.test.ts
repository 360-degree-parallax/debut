import { it, expect } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { ensureActivity, fansOf } from '../src/core/activity';
import { serialize, deserialize } from '../src/core/save';
import { chooseField, completeAssignment, currentField } from '../src/core/personal-settlement';
import { ensureFeed, hotView, pulseView } from '../src/core/feed';
import { openWeek, startWeek, continueWeek } from '../src/core/week';
import scripts from '../data/project-release.json';

function setup(month = 1, score = 60) {
  const s = newGame(9, ['T01','T02','T03','T20'], R, F);
  s.calendar = { day0Weekday: 0, comebacks: [] };
  s.company.debutDay = 0;
  s.day = 28 * month + 2;
  s.processed.push('personal:book:'+month+':T01','personal:date:'+month+':3');
  const a = ensureActivity(s, R)!;
  a.pub.T01 = a.core.T01 = score;
  s.members.find(m => m.id === 'T01')!.skills[currentField(s)!.skill] = score;
  return s;
}
const news = (s: ReturnType<typeof setup>) => s.inbox.filter(m => m.id.startsWith('life:personal:release:'));

for (const [index,job] of (['advert','acting','editing','lyrics','music'] as const).entries()) {
  for (const [score,tier,gain] of [[39,'quiet',1],[40,'solid',3],[60,'hit',6]] as const) {
    it(job+' '+tier+' · 공개 전후와 복원', () => {
      const s = setup(index+1,score);
      const name = s.members.find(m => m.id === 'T01')!.name;
      completeAssignment(s);
      s.day += [2,5,3,6,7][index]! - 1;
      completeAssignment(s);
      expect(news(s)).toHaveLength(0);
      expect(pulseView(s,R)).toHaveLength(0);
      expect(s.activity!.pub.T01).toBe(score);
      const back = deserialize(serialize(s));
      back.day++;
      const a = back.activity!;
      a.pub.T01 = a.core.T01 = 20;
      const before = fansOf(a,back,R);
      const peer = a.core.T02;
      completeAssignment(back);
      expect(a.pub.T01! + a.core.T01!).toBeCloseTo(40 + gain);
      expect(a.core.T02).toBe(peer);
      expect(fansOf(a,back,R).core).toBeGreaterThan(before.core);
      const saved = deserialize(serialize(back));
      completeAssignment(saved);
      expect(saved.activity!.pub).toEqual(a.pub);
      expect(saved.activity!.core).toEqual(a.core);
      const row = scripts[job][tier];
      const fill = (t:string) => t.replaceAll('{이름}',name);
      expect(news(saved).map(m => m.text)).toEqual([fill(row.news)]);
      saved.day++;
      expect(hotView(saved,R).map(b => b.title)).toEqual([fill(row.buzz)]);
      const posts = pulseView(saved,R);
      expect(posts).toHaveLength(1);
      expect(posts[0]).toMatchObject({text:fill(row.text),authorId:row.author,members:[name]});
      expect(posts[0]!.likes).toBeGreaterThan(0);
      expect(JSON.stringify(row)).not.toMatch(/매니저|출연료|화이트보드|재섭외|신뢰도|정산|LINK/);
    });
  }
}
it('현장 선택으로 흥행 기준 도달 · 상한과 쉬는 계정 보호', () => {
  const s = setup(1,52);
  expect(chooseField(s,s.day,'take')).toBe(true);
  completeAssignment(s);
  s.day += 2;
  s.activity!.pub.T01 = 99;
  ensureFeed(s,R).fans.find(f => f.id === 'fan_light')!.busyUntil = s.day;
  completeAssignment(s);
  expect(s.activity!.pub.T01).toBe(100);
  expect(s.activity!.core.T01).toBe(53.5);
  expect(pulseView(s,R)).toHaveLength(0);
  expect(news(s)).toHaveLength(1);
  expect(hotView(s,R)).toHaveLength(1);
});
it('공백기 주간 진행 중 기본과 추가 계약의 공개일 분리', () => {
  const s = setup();
  s.processed.push('personal:second:1:music','personal:extra:1:T02','personal:extraDate:1:10');
  s.day = 28;
  s.mode = 'offseason';
  const quiet = {...R,offseason:{...R.offseason,incidents:{...R.offseason.incidents,rateScale:0}}};
  for(let i=0;i<3;i++) {
    openWeek(s,quiet,F);
    startWeek(s,quiet,true);
    continueWeek(s,quiet,F);
    expect(s.week?.phase).toBe('summary');
  }
  expect(news(s).map(m => m.day)).toEqual([32,44]);
});
