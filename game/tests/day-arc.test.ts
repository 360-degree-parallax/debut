// DEC-228 회사 일정 HOME의 계산: 길 · 칸 · 윗줄 · 시각 · 방식 묻기. 화면은 tests/home-day.mjs.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { ensureHand, slotPlans } from '../src/core/hand';
import { deserialize, serialize } from '../src/core/save';
import { taskDef } from '../src/core/tasks';
import { W, H, askSlots, ay, companyDay, dome, rankToday, runHour, showOf, skyOf, slotTime, topLine, tx } from '../src/ui/day-arc-view';

/** 그날 아침(컴백 준비 · 활동기). 데뷔는 지난 것으로. */
function morning(day: number, comeback = 118) {
  const s = newStoryGame(31);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
  s.calendar = { comebacks: [comeback], day0Weekday: 0 };
  s.company.debutDay = day >= comeback ? comeback : 0; s.checkpoint.done = true; s.firstWeek08 = { personal: [] } as never;
  ensureHand(s, R);
  return s;
}
const kinds = (s: ReturnType<typeof morning>) => ({ am: s.hand!.slots.am?.type ?? null, pm: s.hand!.slots.pm?.type ?? null });
const find = (from: number, to: number, ok: (s: ReturnType<typeof morning>) => boolean) => {
  for (let d = from; d < to; d++) { const s = morning(d); if (ok(s)) return s; }
  throw new Error('해당하는 날 없음');
};
const ways = (t: string) => taskDef(t)!.approaches.length;

describe('길과 칸', () => {
  it('아치는 양 끝 172, 가운데 64이고 시각은 4.6~21.8시를 길에 놓는다', () => {
    expect(ay(0)).toBeCloseTo(172); expect(ay(W)).toBeCloseTo(172); expect(ay(W / 2)).toBeCloseTo(64);
    expect(tx(4.6)).toBe(0); expect(tx(21.8)).toBeCloseTo(W); expect(tx(2)).toBe(0);
  });
  it('칸은 비스듬한 선까지 넓어지고 화면 밖으로 나가지 않는다', () => {
    const left = dome(0, 572, 96), right = dome(572, W, 96), one = dome(0, W, 96);
    expect(parseFloat(left.left)).toBe(0);
    expect(parseFloat(left.width)).toBeCloseTo(572 / W * 100, 1);
    expect(parseFloat(right.left)).toBeCloseTo((572 - 96) / W * 100, 1);
    expect(parseFloat(one.width)).toBeCloseTo(100);
    expect(left.clip.match(/%/g)!.length).toBe(27 * 2);
    expect(H).toBe(459);
  });
  it('하늘은 시각에 따라', () => {
    expect([5, 8, 13, 18, 21].map(skyOf)).toEqual(['dawn', 'morn', 'noon', 'dusk', 'night']);
  });
});

describe('회사 일정이 있는 날', () => {
  it('오후만 잠긴 준비 날: 윗줄은 쇼케이스까지, 방식이 하나라 묻지 않는다', () => {
    const s = find(76, 118, (v) => v.hand!.slots.pm?.type === 'fixed' && !v.hand!.slots.am);
    expect(companyDay(s)).toBe(true);
    expect(topLine(s, R)).toEqual({ head: '쇼케이스까지', n: String(118 - s.day), unit: '일' });
    expect(askSlots(s, ways)).toEqual([]);
    expect(slotTime(s, R, 'am')).toBe('08:00');
    expect(slotTime(s, R, 'pm')).toBe('14:00');
  });
  it('쇼케이스 날(오전 · 오후 둘 다)', () => {
    const s = morning(118);
    expect(kinds(s)).toEqual({ am: 'fixed', pm: 'fixed' });
    expect(slotTime(s, R, 'am')).toBe('09:00');
  });
  it('오전만 잠긴 날 · 활동 n주째 · 토 · 일 일정', () => {
    const s = find(119, 146, (v) => v.hand!.slots.am?.type === 'fixed' && !v.hand!.slots.pm);
    expect(topLine(s, R)).toMatchObject({ head: '활동', unit: '주째' });
    const weekend = find(119, 146, (v) => v.day % 7 >= 5 && companyDay(v));
    expect(weekend.day % 7).toBeGreaterThanOrEqual(5);
  });
  it('음악방송 날: 프로그램 이름, 지난주 순위는 있을 때만, 오늘 순위는 발표된 날만', () => {
    const s = find(119, 146, (v) => v.hand!.slots.am?.type === 'fixed' && (v.hand!.slots.am as { task: string }).task === 'act_prerec');
    expect(showOf(s, 'am')).toMatchObject({ lastRank: null });
    expect(showOf(s, 'am')!.name.length).toBeGreaterThan(1);
    const a = s.activity!;
    const row = { cycle: a.cycle, week: 1, teams: 20, top: [], nominee: false, win: false, easy: false, words: {} as never, seen: true, music: 0 };
    a.ranks.push({ ...row, day: s.day - 3, rank: 7 });
    expect(showOf(s, 'am')!.lastRank).toBe(7);
    expect(rankToday(s)).toBeNull();
    a.ranks.push({ ...row, week: 2, day: s.day, rank: 3 });
    expect(rankToday(s)).toMatchObject({ rank: 3, diff: 4 });
  });
  it('방식 묻기: 1 · 2 · 3가지, 팬사인회는 묻지 않는다', () => {
    const s = morning(118);
    const put = (task: string) => { s.hand!.slots = { am: { type: 'fixed', task, approach: taskDef(task)!.approaches[0]!.id, members: [], time: '10:00 시험', label: '시험' } as never, pm: null }; };
    for (const [task, n] of [['act_prep_record', 1], ['act_variety', 2], ['act_live', 3], ['act_prerec', 3]] as const) {
      put(task);
      expect(ways(task)).toBe(n);
      expect(askSlots(s, ways)).toEqual(n > 1 ? ['am'] : []);
    }
    put('act_fansign');
    expect(askSlots(s, ways)).toEqual([]);
  });
  it('특별 훈련 · 공백기 윗줄은 지금 쓰는 말', () => {
    const drill = morning(20, 200);
    drill.activity = undefined;
    drill.opening!.drill = { from: 18, to: 24 } as never;
    expect(topLine(drill, R).head).toBe('특별 훈련');
    const gap = morning(98, 300);
    expect(gap.activity?.phase).toBe('gap');
    expect(topLine(gap, R)).toEqual({ head: '공백기', n: '', unit: '' });
    expect(companyDay(gap)).toBe(false);
  });
  it('진행 중 해의 시각은 오전 시각에서 오후 시각으로', () => {
    const s = find(76, 118, (v) => v.hand!.slots.pm?.type === 'fixed' && !v.hand!.slots.am);
    expect(runHour(s, R, 'am', 0)).toBe(8);
    expect(runHour(s, R, 'am', 1)).toBe(14);
    expect(runHour(s, R, 'pm', .5)).toBe(16);
  });
  it('저장을 다시 열어도 같고, 시작을 두 번 눌러도 한 번만 시작한다', () => {
    const s = find(119, 146, (v) => v.hand!.slots.am?.type === 'fixed' && (v.hand!.slots.am as { task: string }).task === 'act_prerec');
    act.hand.approach(s, 'am', 'greet');
    const again = deserialize(serialize(s));
    expect(slotPlans(again, R)).toEqual(slotPlans(s, R));
    expect(companyDay(again)).toBe(true);
    act.hand.start(s); act.hand.start(again);
    expect(serialize(again)).toBe(serialize(s));
    const once = serialize(s);
    act.hand.start(s);
    expect(serialize(s)).toBe(once);
  });
});
