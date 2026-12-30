import { expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { DB, read } from '../src/core/stat';
import { weeklyScenes } from '../src/core/weekly-prologue';
import { eventStart, eventChoose, eventDone, eventView } from '../src/core/event-run';
import { candidates, firstDeposit, faceVisit, workFee, payBand, sceneText } from '../src/core/six-stories';
import type { MonthReport } from '../src/core/model';

function dueScenes(s: ReturnType<typeof team>) {
  return weeklyScenes(s,'night').filter(id => id.startsWith('e.six'));
}

function team() {
  const s = newGame(2,['T01','T02','T03','T20'],R,F);
  s.company.debutDay = 10;
  s.day = 60;
  s.phase = 'night';
  s.mode = 'active';
  s.firstWeek08 = {free:true} as NonNullable<typeof s.firstWeek08>;
  return s;
}

it('모든 분기에서 실제 지표를 한 번씩만 변경하고 재선택을 막는다', () => {
  let count = 0;
  for (const [id,ev] of Object.entries(DB.events)) {
    if (!id.startsWith('e.six')) continue;
    for (const cmd of ev.cmds) if (cmd.c === 'ask') for (const o of cmd.opts) {
      count++;
      const s = team();
      for (const m of s.members) m.state.stamina = m.state.mental = 50;
      eventStart(s,R,id);
      const fx = o.fx ?? [];
      expect(fx.length).toBeGreaterThan(0);
      const before = fx.map(f => read(s,f.who,f.stat));
      expect(eventChoose(s,R,id,o.id)).toBe(true);
      expect(eventChoose(s,R,id,o.id)).toBe(false);
      fx.forEach((f,i) => expect(read(s,f.who,f.stat)).toBeCloseTo(before[i]! + Number(f.a)));
      expect(eventDone(s,R,id)).toBe(true);
      expect(candidates(s)).not.toContain(id);
    }
  }
  expect(count).toBe(25);
});

it('47일과 인지도, 대면 팬사인회 일수, 선택한 후속만 연다', () => {
  const s = team();
  s.day = 56;
  s.group.popularity = 54;
  expect(candidates(s)).toEqual([]);
  s.day++;
  s.mode = 'offseason';
  expect(dueScenes(s)).not.toContain('e.sixPhoto');
  s.mode = 'active';
  expect(dueScenes(s)).toEqual(['e.sixPhoto']);
  eventStart(s,R,'e.sixPhoto');
  expect(eventView(s,R,'e.sixPhoto')?.choice?.options).toHaveLength(3);
  eventChoose(s,R,'e.sixPhoto','b');
  eventDone(s,R,'e.sixPhoto');
  s.day++;
  expect(dueScenes(s)).toEqual([]);
  s.day++;
  expect(dueScenes(s)).toEqual(['e.sixPhotob']);
  s.group.popularity++;
  expect(candidates(s)).toContain('e.sixPractice');
  faceVisit(s); faceVisit(s);
  expect(candidates(s)).not.toContain('e.sixFan');
  s.day++;
  faceVisit(s);
  expect(candidates(s)).toContain('e.sixFan');
});

it('첫 입금만 보존하고 동료의 지급 상태와 금액을 고정한다', () => {
  expect([99999,100000,500000,1000000,3000000,10000000].map(payBand)).toEqual([0,1,2,3,4,5]);
  const s = team();
  const rep = {month:3,closed:true,sheets:[{member:'T20',paid:123456,done:true},{member:'T02',paid:0,done:true}]} as MonthReport;
  firstDeposit(s,rep);
  expect(s.six?.first).toBeUndefined();
  s.processed.push('m3:settle:T20:black');
  firstDeposit(s,rep);
  rep.sheets![0]!.paid = 900000;
  firstDeposit(s,rep);
  expect(sceneText(s,'〔금액〕 〔동료〕')).toContain('123,456 진태건');
  expect(dueScenes(s).filter(id => id.startsWith('e.sixPay'))).toEqual(['e.sixPay1']);
});

it('판매만 회사 장부에 한 번 반영한다', () => {
  for (const c of ['a','b']) {
    const s = team(), before = s.company.balance;
    eventStart(s,R,'e.sixSong');
    eventChoose(s,R,'e.sixSong',c);
    eventChoose(s,R,'e.sixSong',c);
    expect(s.company.balance - before).toBe(c === 'a' ? 3000000 : 0);
    expect(s.six?.song?.sold).toBe(c === 'a');
  }
});

it('가이드 작업비와 코러스는 양쪽에 지급하고 추가 수당은 팀 정책일 때만 지급한다', () => {
  for (const c of ['a','b']) {
    const s = team(), before = s.company.balance;
    eventStart(s,R,'e.sixGuide');
    eventChoose(s,R,'e.sixGuide','b');
    eventDone(s,R,'e.sixGuide');
    s.day += 2;
    expect(candidates(s)).toContain('e.sixGuideb');
    eventStart(s,R,'e.sixGuideb');
    eventChoose(s,R,'e.sixGuideb',c);
    workFee(s,R,'cut1','editing','T20');
    workFee(s,R,'cut1','editing','T20');
    expect(before - s.company.balance).toBe(c === 'a' ? 300000 : 250000);
  }
});
