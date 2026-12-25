// 기획 #370 M1 「이번 주에 넣어 보기」: 같은 저장에서 그대로 · 빈 시간 · 옮기기를 견주고, 보기만으로는 아무것도 바뀌지 않으며, 확정은 기존 경로 한 번.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { draft, type Job } from '../src/core/studio';
import { ensureHand } from '../src/core/hand';
import { sendReply, syncPost, PT } from '../src/core/post';
import { bookOffer } from '../src/core/post-book';
import { confirmFit, declineText, fitOffer, fitOpen, offerMail, type FitOption } from '../src/core/offer-fit';
import { deserialize, serialize } from '../src/core/save';
import { WEEK_LOCKED } from '../src/core/week-plan';
import { cashFlow } from '../src/core/cash-flow';
import type { GameState } from '../src/core/model';
import { taskDef } from '../src/core/tasks';

const MON = 28;
const solo: Job = { task: 'train_solo', approach: 'vocal', members: ['T20'], half: 'am' };
const four: Job = { task: 'train_team4', approach: 'order', members: ['T01', 'T02', 'T03', 'T20'], half: 'pm' };
const four2: Job = { ...four, half: 'am' };
const card = (uid = 'o1', over: Record<string, unknown> = {}) => ({ uid, kind: 'chance', task: 'field_shoot', approach: 'breaks', members: [], reason: '화보 촬영 스튜디오가 하루 비었다.', need: null, day: MON, expires: MON + 6, title: '그룹 화보', ...over }) as never;
function game(jobs: Job[] = [solo], day = MON): GameState {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
  s.calendar ??= { comebacks: [], day0Weekday: 0 } as never;
  s.firstWeek08 = { personal: [], free: true } as never;
  ensureHand(s, R);
  s.hand!.cards = [card()];
  s.studio = { ...draft(s, R), jobs: structuredClone(jobs) };
  return s;
}
const fill4 = (s: GameState) => { for (const d of [1, 2, 3, 4]) { s.studio!.calendar[d] = { ...four2 }; (s.studio!.afternoons ??= {})[d] = { ...four }; } return s; };
const of = (s: GameState, kind: FitOption['kind']) => fitOffer(s, R, 'o1')?.options.find((x) => x.kind === kind);
const holders = (s: GameState) => [...s.studio!.jobs, ...Object.values(s.studio!.calendar), ...Object.values(s.studio!.afternoons ?? {})].filter((j) => j?.card === 'o1').length;
// 지금 그룹 촬영은 0원이라, 비용이 있는 제안은 방식의 고정 지출을 잠깐 붙여 확인한다(끝나면 되돌림).
const withCost = (won: number, f: () => void) => {
  const a = taskDef('field_shoot')!.approaches.find((x) => x.id === 'breaks')! as { always?: Record<string, number> }, old = a.always;
  a.always = { ...old, 'co.balance': -won };
  try { f(); } finally { a.always = old!; }
};

describe('기획 #370 이번 주에 넣어 보기', () => {
  it('다섯째 주부터, 첫 팀 네 명의 실제 그룹 촬영 제안에만 붙음', () => {
    expect(fitOpen(game(), R, 'o1')).toBe(true);
    const early = game([solo], 21); early.hand!.cards = [card('o1', { day: 21, expires: 27 })];
    expect(fitOffer(early, R, 'o1')).toBeNull();
    const other = game(); other.hand!.cards = [card('o1', { task: 'ad_small', approach: null })];
    expect(fitOffer(other, R, 'o1')).toBeNull();
    const three = game(); three.members = three.members.filter((m) => m.id !== 'T20');
    expect(fitOffer(three, R, 'o1')).toBeNull();
  });
  it('보기만 해서는 돈 · 난수 · 일정 · 할 일 · 기록이 그대로', () => {
    for (const s of [game([solo]), game([solo, four]), fill4(game([solo, four]))]) {
      const before = serialize(s);
      for (let i = 0; i < 3; i++) fitOffer(s, R, 'o1');
      expect(serialize(s)).toBe(before);
    }
  });
  it('같은 저장: 그대로 · 빈 시간 · 옮기기가 서로 다른 한 주를 만듦', () => {
    const save = serialize(game([solo, four]));
    const load = () => deserialize(save)!;
    const keep = load(), empty = load(), move = load();
    const e = of(empty, 'empty')!, m = of(move, 'move')!;
    expect([e.day, m.day, m.moved?.to]).toEqual([MON + 4, MON, MON + 1]);
    expect(confirmFit(empty, R, 'o1', e.key, 'DAY 33 (금)')).toEqual({ ok: true, day: MON + 4 });
    expect(confirmFit(move, R, 'o1', m.key, 'DAY 29 (월)')).toEqual({ ok: true, day: MON });
    expect(keep.studio!.jobs.map((j) => j.task)).toEqual(['train_solo', 'train_team4']);
    expect(empty.studio!.jobs.map((j) => j.task)).toEqual(['train_solo', 'train_team4']);
    expect(empty.studio!.calendar[4]?.card).toBe('o1');
    expect(move.studio!.jobs.map((j) => j.task)).toEqual(['train_solo', 'field_shoot']);
    expect(move.studio!.calendar[1]?.task).toBe('train_team4');
    // 확정은 예약만: 촬영 결과(돈 · 인기)는 그날 끝난 뒤
    for (const s of [empty, move]) expect([s.company.balance, s.group.popularity]).toEqual([keep.company.balance, keep.group.popularity]);
    for (const s of [empty, move]) expect(deserialize(serialize(s))!.post!.cases.o1!.status).toBe('booked');
  });
  it('안은 많아야 둘이고, 옮기는 일은 비용이 같으면 이른 날', () => {
    const o = fitOffer(game([solo, four]), R, 'o1')!.options;
    expect(o.map((x) => x.kind)).toEqual(['empty', 'move']);
    expect(o[1]!.after[1]!.rows.map((r) => [r.name, r.tag])).toEqual([['합동 연습(네 명)', 'in']]);
    expect(o[1]!.moved?.everyone).toBe(true);
  });
  it('두 번 눌러도 한 번만 잡히고, 잡은 제안은 다시 열리지 않음', () => {
    const s = game([solo, four]), k = of(s, 'empty')!.key;
    expect(confirmFit(s, R, 'o1', k, 'x').ok).toBe(true);
    const after = serialize(s);
    expect(confirmFit(s, R, 'o1', k, 'x').ok).toBe(false);
    expect(serialize(s)).toBe(after);
    expect(holders(s)).toBe(1);
    expect(fitOffer(s, R, 'o1')).toBeNull();
  });
  it('보는 사이 일정이 바뀌면 고치지 않고 다시 계산함', () => {
    const s = game([solo, four]), k = of(s, 'move')!.key;
    s.studio!.calendar[1] = { ...four2 };
    const before = serialize(s);
    expect(confirmFit(s, R, 'o1', k, 'x')).toEqual({ ok: false, error: PT.fit.taken });
    expect(serialize(s)).toBe(before);
    expect(of(s, 'move')!.moved?.to).toBe(MON + 2);
  });
  it('자리는 그대로고 돈만 바뀌었으면 바뀜 안내, 그 사이 이번 주가 다 찼으면 빈 시간 없음', () => {
    const s = game([solo, four]), k = of(s, 'empty')!.key;
    s.company.balance -= 10000;
    expect(confirmFit(s, R, 'o1', k, 'x')).toEqual({ ok: false, error: PT.fit.changed });
    const full = fill4(game([solo, four])), f = fitOffer(full, R, 'o1')!;
    if (!f.options.length) expect(confirmFit(full, R, 'o1', k, 'x')).toEqual({ ok: false, error: f.blocked!.text });
  });
  it('메일과 거절 글: 다섯째 주부터의 화보 제안만. 이번 주에 자리가 없었을 때와 그 밖을 나눔', () => {
    const s = game([solo, four]), why = '화보 촬영 스튜디오가 하루 비었다.';
    expect(offerMail(s, R, 'o1', why)).toBe(PT.fit.mail);
    expect(offerMail(s, R, 'o1', '자체 콘텐츠 촬영 날짜가 비었다.')).toBeNull();
    const early = game([solo], 21); early.hand!.cards = [card('o1', { day: 21, expires: 27 })];
    expect([offerMail(early, R, 'o1', why), declineText(early, R, 'o1')]).toEqual([null, undefined]);
    expect(declineText(s, R, 'o1')).toBe(PT.fit.decline);
    const full = game([solo, four]); full.studio!.plan = { daily: true, edits: [] } as never; full.studio!.calendar[4] = { ...four2 };
    const text = declineText(full, R, 'o1');
    expect(text).toBe(PT.fit.declineFull);
    sendReply(full, R, 'o1', { kind: 'decline', text });
    expect(full.post!.cases.o1!.replies.at(-1)).toMatchObject({ kind: 'decline', text: PT.fit.declineFull });
    expect(offerMail(full, R, 'o1', why)).toBe(PT.fit.mail);
  });
  it('다른 주에 이미 잡은 같은 제안은 막고, 이어서 온 다른 제안은 따로 계산', () => {
    const s = game([solo, four]);
    expect(bookOffer(s, R, 'o1', 'n1', 'breaks', '다음 주 화').ok).toBe(true);
    expect(fitOffer(s, R, 'o1')).toBeNull();
    const t = game([solo, four]); t.hand!.cards.push(card('o2'));
    expect(confirmFit(t, R, 'o1', of(t, 'empty')!.key, 'x').ok).toBe(true);
    const second = fitOffer(t, R, 'o2')!;
    expect(second.options.every((x) => x.day !== MON + 4)).toBe(true);
  });
  it('보류는 자리를 잡지 않음: 기한 날까지 열리고 다음 날 닫힘', () => {
    const s = game([solo, four]); syncPost(s);
    s.hand!.cards[0]!.expires = MON + 1;
    const plan = JSON.stringify(s.studio);
    expect(sendReply(s, R, 'o1', { kind: 'hold' }).ok).toBe(true);
    expect(JSON.stringify(s.studio)).toBe(plan);
    expect(fitOpen(s, R, 'o1')).toBe(true);
    s.day = MON + 1; expect(fitOpen(s, R, 'o1')).toBe(true);
    s.day = MON + 2; expect(fitOpen(s, R, 'o1')).toBe(false);
    expect(confirmFit(s, R, 'o1', 'x', 'x')).toEqual({ ok: false, error: PT.detail.gone });
  });
  it('거절은 그 제안 하나만 닫음', () => {
    const s = game([solo, four]); s.hand!.cards.push(card('o2'));
    sendReply(s, R, 'o1', { kind: 'decline' });
    expect([fitOpen(s, R, 'o1'), fitOpen(s, R, 'o2')]).toEqual([false, true]);
    expect(s.studio!.jobs.length).toBe(2);
  });
  it('회사 일 · 보기로 한 연습 · 휴가 · 고정한 칸은 옮기지 않음', () => {
    const co: Job = { task: 'co_report', approach: 'honest', members: [], half: 'pm' };
    for (const jobs of [[solo, { ...four, watch: true } as Job], [solo, { ...four2, half: 'pm', alongside: [co] } as Job]]) {
      expect(of(game(jobs), 'move')?.moved?.name).not.toBe('합동 연습(네 명)');
    }
    const s = game([solo, four]); s.studio!.pinned = ['0-pm'];
    expect(of(s, 'move')?.moved?.name).not.toBe('합동 연습(네 명)');
  });
  it('확정한 한 주는 금요일 여유 칸만. 그 칸도 차면 첫 이유 하나', () => {
    const s = game([solo, four]);
    s.studio!.plan = { daily: true, edits: [] } as never;
    expect(fitOffer(s, R, 'o1')!.options.map((x) => x.day)).toEqual([MON + 4]);
    s.studio!.calendar[4] = { ...four2 };
    const f = fitOffer(s, R, 'o1')!;
    expect(f.options).toEqual([]);
    expect(f.blocked).toEqual({ why: 'time', text: WEEK_LOCKED });
  });
  it('돈이 모자라면 돈 이유를 먼저 보여 줌', () => {
    const s = fill4(game([solo]));
    s.company.balance = 400000;
    withCost(500000, () => {
      const f = fitOffer(s, R, 'o1')!;
      expect(f.options).toEqual([]);
      expect(f.blocked).toEqual({ why: 'money', text: '기존 일정 비용까지 합치면 회사 잔고가 부족해요.' });
    });
  });
  it('입금 전 잔고 = 잔고 − 남은 확정 지출 − 이번 변경. 48만 − 30만 − 6만 = 12만, 그대로면 18만', () => {
    const s = game([solo]);
    s.company.balance = 0;
    const due = -cashFlow(s, R).remaining;
    s.company.balance = 180000 + due; // 남은 확정 지출을 빼면 18만
    withCost(60000, () => {
      const f = fitOffer(s, R, 'o1')!;
      expect(f.keepFloor).toBe(180000);
      expect(f.options.map((x) => x.floor)).toEqual(f.options.map(() => 120000));
      expect(f.options[0]!.cost).toBe(60000);
    });
  });
  it('비용 0원이면 잔고 예상이 그대로. 출연료는 넣지 않음', () => {
    const f = fitOffer(game([solo, four]), R, 'o1')!;
    for (const x of f.options) expect([x.fee, x.cost, x.floor]).toEqual([0, 0, f.keepFloor]);
  });
  it('멤버가 부탁한 연습을 옮기면 못 지키는 부탁으로 보여 줌', () => {
    const lesson: Job = { task: 'train_solo', approach: 'vocal', members: ['T01'], half: 'am' };
    const s = game([solo, { ...four, members: ['T02', 'T03', 'T20'], alongside: [{ task: 'train_solo', approach: 'vocal', members: ['T01'] }] } as Job]);
    s.studio!.requests = [{ id: 'T01', day: MON - 3 }] as never;
    const o = of(s, 'move')!;
    expect(o.lost).toEqual([{ who: '표승재', name: '보컬 연습' }]);
    const t = game([lesson]); t.studio!.requests = [{ id: 'T01', day: MON - 3 }] as never;
    for (const x of fitOffer(t, R, 'o1')!.options) if (!x.moved) expect(x.lost).toEqual([]);
  });
  it('옛 저장(기록 없음)도 그대로 열리고, 저장 판은 올리지 않음', () => {
    const raw = JSON.parse(serialize(game([solo, four])));
    const st = raw.state ?? raw; delete st.post;
    const s = deserialize(JSON.stringify(raw))!;
    expect(fitOffer(s, R, 'o1')!.options.length).toBe(2);
  });
});
