// 며칠 만에 다시 켰을 때의 LINK 상황 문자(07-ideation/return-screen).
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { ensureChat, threadOptions } from '../src/core/chat';
import { ensureHand } from '../src/core/hand';
import type { GameState } from '../src/core/model';
import { backCheck, deliverDm, markDelivered, newRt, planLeave } from '../src/core/realtime-dm';
import { dayAhead, returnLine, spokenTime, today, type Situation } from '../src/core/return-line';
import { draft, rest, routine, type Job } from '../src/core/studio';
import { endDay } from '../src/core/day';
import { TEST_FIXTURE } from '../src/core/config';
import { confirmWeek } from '../src/core/week-plan';
import { quickGame } from './activity-sim';
import { slotsFromJobs } from '../src/ui/home-view';
import { frontMember, frontSpeech } from '../src/ui/sun-home-view';
import { taskMinutes } from '../src/core/tasks';

const DAY = 24 * 3600000;
const T0 = 1_700_000_000_000;
const IDS = ['T01', 'T02', 'T03', 'T20'];
const KINDS: Situation[] = ['night', 'show', 'empty', 'exam', 'rest', 'amOnly', 'both'];
const plan = { leftAt: T0, dueAt: T0 + 3 * 3600000 };
const blankPlan = () => ({ original: {}, edits: [], excluded: {}, completed: [], daily: true });

/** DAY 9(화) 아침의 주간표 판. */
function studio(day = 8): GameState {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
  s.calendar ??= { comebacks: [], day0Weekday: 0 } as never;
  s.firstWeek08 ??= { personal: [], free: true } as never;
  ensureHand(s, R);
  s.checkpoint = { day: day + 30, name: '월말 평가', done: false, result: null };
  return s;
}
function jobs(s: GameState, list: Job[], confirmed = false): GameState {
  s.studio = { ...draft(s, R), jobs: list, calendar: {}, afternoons: {} };
  if (confirmed) s.studio.plan = blankPlan();
  return s;
}
const pm = (j: Job): Job => ({ ...j, half: 'pm' });

/** 상황마다 그 상황이 처음 맞는 저장. */
const STATES: Record<Situation, () => GameState> = {
  night: () => { const s = jobs(studio(), [routine()], true); s.studio!.calendar[2] = routine(); s.phase = 'night'; return s; },
  show: () => {
    const s = studio();
    const it = { task: 'act_prerec', approach: 'quick', members: [], time: '08:30', label: '사녹', show: 'none' };
    s.hand!.slots.am = { type: 'fixed', ...it };
    s.activity = { phase: 'live', comeback: s.day, sched: { [s.day]: { am: it } }, ranks: [], cycle: 0 } as never;
    return s;
  },
  empty: () => jobs(studio(14), []),
  exam: () => { const s = jobs(studio(), [routine()]); s.checkpoint.day = s.day + 3; return s; },
  rest: () => { const s = jobs(studio(), [rest()], true); s.studio!.calendar[2] = routine(); return s; },
  amOnly: () => jobs(studio(), [routine()]),
  both: () => jobs(studio(), [routine(), pm({ task: 'train_team4', approach: 'order', members: [...IDS] })]),
};
const only = (s: GameState, who: string) => { const ch = ensureChat(s); for (const id of IDS) if (id !== who) ch.closed[id] = 1; return s; };

describe('언제 상황 문자인가', () => {
  it('rules: 3일(가안)', () => expect(R.returnLoop.longAwayDays).toBe(3));
  it('2일 23시간은 일상 문자, 3일은 상황 문자', () => {
    const a = deliverDm(STATES.amOnly(), plan, R, T0 + 3 * DAY - 3600000)!;
    const b = deliverDm(STATES.amOnly(), plan, R, T0 + 3 * DAY)!;
    expect(a?.tpl.endsWith(':away') ?? false).toBe(false);
    expect(b.tpl).toBe(`rt:${b.room}:away`);
  });
  it('같은 날 · 같은 나간 시각에는 두 번 오지 않음', () => {
    const s = STATES.amOnly();
    expect(deliverDm(s, plan, R, T0 + 4 * DAY)).toBeTruthy();
    expect(deliverDm(s, plan, R, T0 + 4 * DAY)).toBeNull();
    const r = newRt(); planLeave(r, T0, R.returnLoop); markDelivered(r, '2026-12-25');
    planLeave(r, T0 - 4 * DAY, R.returnLoop);
    expect(backCheck(r, T0, '2026-12-25', s.day, R)).toBe('wait');
  });
  it('시계를 뒤로 돌리면 오지 않음', () => {
    const r = newRt(); planLeave(r, T0, R.returnLoop);
    expect(backCheck(r, T0 - 10 * DAY, '2026-12-25', 8, R)).toBe('drop');
  });
  it('하루가 돌아가는 중이면 상황 문자를 쓰지 않음', () => {
    for (const phase of ['queue', 'running'] as const) {
      const s = STATES.amOnly(); s.phase = phase;
      expect(returnLine(s, R, 'x')).toBeNull();
    }
  });
  it('채울 값이 없으면 상황 문자가 없고, 일상 문자 흐름으로 감', () => {
    const s = jobs(studio(), []); // 확정 전 빈 칸: 모르는 것
    expect(returnLine(s, R, 'x')).toBeNull();
    const night = STATES.amOnly(); night.phase = 'night'; // 확정 전: 내일을 모름
    expect(returnLine(night, R, 'x')).toBeNull();
    const t = deliverDm(night, plan, R, T0 + 9 * DAY);
    expect(t?.tpl.endsWith(':away') ?? false).toBe(false);
  });
});

describe('일곱 상황 × 네 멤버', () => {
  for (const kind of KINDS) for (const who of IDS) {
    it(`${kind} · ${who}: 말풍선 세 통 · 빈 칸 없음 · HOME 머리 위 = 세 번째 · 답해도 일정 그대로`, () => {
      const s = only(STATES[kind](), who);
      const t = deliverDm(s, plan, R, T0 + 3 * DAY)!;
      expect(returnLine(only(STATES[kind](), who), R, String(plan.leftAt))!.situation).toBe(kind);
      expect([t.room, t.tpl]).toEqual([who, `rt:${who}:away`]);
      expect(t.lines).toHaveLength(3);
      const opts = threadOptions(s, t);
      expect(opts).toHaveLength(1);
      expect(JSON.stringify([t.lines, opts])).not.toMatch(/[{}]\s*[가-힣]|\{[^"}]*\}/);
      expect(t.lines.map((l) => l.text).join('')).not.toMatch(/[{}]/);
      expect(frontMember(s, R, [])).toBe(who);
      expect(frontSpeech(s, R, who)).toEqual({ text: t.lines[2]!.text, room: who, wait: true });
      const day = () => JSON.stringify([s.day, s.phase, s.minute, s.studio, s.hand, s.activity, s.queue]);
      const before = day();
      expect(act.chat.reply(s, t.id, opts[0]!.id)).toBe(true);
      expect(day()).toBe(before);
      expect(t.status).toBe('done');
    });
  }
  it('회사 일정 판의 빈 칸은 일정이 있다고 말하지 않음', () => {
    const s = STATES.show();
    s.hand!.slots.pm = s.hand!.slots.am; s.hand!.slots.am = null;
    s.activity!.sched[s.day] = { pm: s.activity!.sched[s.day]!.am! };
    expect(today(s, R).am).toBeNull();
    expect(returnLine(s, R, 'x')!.situation).toBe('show');
    (s.hand!.slots.pm as { task: string }).task = 'act_fansign';
    s.activity!.sched[s.day] = {};
    expect(returnLine(s, R, 'x')).toBeNull();
  });
  it('오전 · 오후가 같은 일이면 두 일정 문자를 쓰지 않음(「A이고 오후에는 A」)', () => {
    for (const id of IDS) expect(returnLine(only(jobs(studio(), [routine(), pm(routine())]), id), R, 'x'), id).toBeNull();
  });
  it('확정한 주의 빈 오후는 금요일만 말함(다른 날은 못 바꾸므로 「지금 넣을게」가 틀림)', () => {
    expect(returnLine(jobs(studio(9), [routine()], true), R, 'x')).toBeNull();
    expect(returnLine(jobs(studio(11), [routine()], true), R, 'x')!.situation).toBe('amOnly');
  });
  it('답을 기다리는 대화가 있는 멤버는 건너뜀', () => {
    const s = STATES.amOnly();
    const first = returnLine(s, R, 'seed')!.who;
    ensureChat(s).threads.push({ id: 'w', kind: 'member', room: first, tpl: 'x', members: [first], at: s.day * 1440, lines: [], turn: 0, status: 'wait', read: false, chosen: [], vars: {} });
    expect(returnLine(s, R, 'seed')!.who).not.toBe(first);
  });
});

describe('일정 · 시각은 HOME과 같음', () => {
  it('주간표 판: HOME 오전 · 오후 칸의 이름 · 시각', () => {
    const s = only(STATES.both(), 'T01');
    const [am, afternoon] = slotsFromJobs(s, R, draft(s, R).jobs, taskMinutes);
    const look = today(s, R);
    expect([look.am!.title, look.pm!.title]).toEqual([am!.title, afternoon!.title]);
    expect(look.am!.minute).toBe(Number(am!.time.slice(0, 2)) * 60 + Number(am!.time.slice(3)));
    const line = returnLine(s, R, 'x')!;
    expect(line.lines[0]).toBe(`매니저님 오늘 ${spokenTime(look.am!.minute)}부터 ${am!.title}${line.lines[0]!.slice(-3)}`);
    expect(line.lines[1]).toContain(afternoon!.title!);
  });
  it('밤: 내일 아침 HOME이 보여 줄 일정', () => {
    const s = STATES.night();
    const look = dayAhead(s, R, s.day + 1);
    const t = structuredClone(s); t.day += 1; t.minute = R.dayStartMinute; t.phase = 'morning';
    const home = slotsFromJobs(t, R, draft(t, R).jobs, taskMinutes);
    expect([look.am!.title, look.pm]).toEqual([home[0]!.title, null]);
  });
  it('확정한 주: 밤에 말한 내일 = 다음 날 아침 HOME', () => {
    const s = studio(14);
    s.studio = draft(s, R);
    expect(confirmWeek(s, draft(s, R), R, { daily: true })).toBe(true);
    s.phase = 'night';
    const ahead = dayAhead(s, R, 15);
    expect(ahead.am).toBeTruthy();
    act.endDay(s);
    expect(s.day).toBe(15);
    const next = today(s, R);
    expect([next.am?.title, next.am?.minute, next.pm?.title]).toEqual([ahead.am?.title, ahead.am?.minute, ahead.pm?.title]);
  });
  it('활동기(음악방송 · 회사 일정): 미리 본 내일 = 다음 날 손패 칸, 방송 날은 「방송」 문자', () => {
    const s = quickGame(3);
    ensureHand(s, R);
    for (let i = 0; i < TEST_FIXTURE.calendar.comebacks[0]!; i++) endDay(s, R, TEST_FIXTURE);
    ensureHand(s, R);
    let shows = 0, compared = 0;
    for (let i = 0; i < 20; i++) {
      const look = today(s, R);
      if (look.am?.show || look.pm?.show) {
        const x = look.am?.show ? look.am : look.pm!;
        const line = returnLine(s, R, 'x')!;
        expect(line.situation).toBe('show');
        expect(line.lines[0]).toContain(spokenTime(x.minute));
        shows++;
      }
      const ahead = dayAhead(s, R, s.day + 1);
      endDay(s, R, TEST_FIXTURE); ensureHand(s, R);
      const next = today(s, R);
      if (ahead.am || ahead.pm) {
        expect([next.am?.title, next.am?.minute, next.pm?.title, next.pm?.minute]).toEqual([ahead.am?.title, ahead.am?.minute, ahead.pm?.title, ahead.pm?.minute]);
        compared++;
      }
    }
    expect(shows).toBeGreaterThan(0);
    expect(compared).toBeGreaterThan(0);
  });
  it('시각 말하기', () => {
    expect([spokenTime(480), spokenTime(510), spokenTime(720), spokenTime(1080)]).toEqual(['8시', '8시 30분', '12시', '6시']);
    const s = only(STATES.show(), 'T02');
    expect(returnLine(s, R, 'x')!.lines[0]).toBe('매니저님 오늘 방송 8시 30분이요');
  });
});
