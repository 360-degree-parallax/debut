// #381 녹음 · 안무에서 채택한 버전: 끝낸 업무에서만 한 번 열리고, 시간 · 성장 · 돈 · 난수를 바꾸지 않으며, 실제로 나간 것만 나갔다고 적는다
import { beforeAll, describe, expect, it } from 'vitest';
import { act, newStoryGame } from '../src/game';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { ensureActivity, prepTaskOn } from '../src/core/activity';
import { publishedScene, setAim, type AimPick } from '../src/core/album-aim';
import { registerRelease } from '../src/core/album-shelf';
import { setTrackSpots, trackSpots } from '../src/core/album-spots';
import { endTake, pickTake, TAKE_TASK, takeLine, takeOf, takeRows, takeView, type TakeKind } from '../src/core/album-take';
import { modeOn } from '../src/core/calendar';
import { closeMeeting, decideConcept, meetingBudget, openConceptMeeting, pickCenter, pickTitle } from '../src/core/concept';
import { completeOrder } from '../src/core/day';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { draft } from '../src/core/studio';
import { blankRole, ensureTeam, PART_AXES } from '../src/core/team';
import { relinkComeback } from '../src/core/teaser-plan';

const D = 83, C = D + 135, JUN = 'T20', TAE = 'T02', PAIR: AimPick = { kind: 'pair', who: [JUN, TAE] };
let BASE = '';
beforeAll(() => {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve');
  act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.firstWeek08 = { personal: [] } as never;
  s.calendar = { comebacks: [C], day0Weekday: 0 }; s.company.debutDay = D; s.checkpoint.done = true;
  s.day = C - 42; s.mode = modeOn(s.day, s.calendar, R); s.studio = draft(s, R); s.company.balance = 3e7;
  const t = ensureTeam(s);
  s.members.forEach((m, i) => {
    t.roles[m.id] = { ...blankRole(), center: i === 0, leader: i === 1 };
    for (const ax of PART_AXES) t.roles[m.id]!.parts[ax] = m.id === JUN ? '메인' : m.id === TAE ? '리드' : '서브';
  });
  t.set = true; BASE = serialize(s);
});
function planned(aim: AimPick | null = PAIR, center = 'T01') {
  const s = deserialize(BASE);
  openConceptMeeting(s, R); if (aim) expect(setAim(s, aim, R)).toBe(true);
  pickCenter(s, center, null, R); decideConcept(s, 'ceo', null, R); meetingBudget(s, 'basic', R); pickTitle(s, 'mass', R); closeMeeting(s);
  ensureActivity(s, R, F); return s;
}
/** 준비 주에 그 업무가 실제로 잡힌 날들 */
const days = (s: GameState, kind: TakeKind) => [...Array(42).keys()].map((i) => C - 42 + i).filter((d) => prepTaskOn(s, R, d) === TAKE_TASK[kind]);
function work(s: GameState, kind: TakeKind, at = 0) {
  s.day = days(s, kind)[at]!; s.minute = 18 * 60;
  completeOrder(s, { uid: 'x' + s.day, task: TAKE_TASK[kind], approach: 'go', members: [], minutes: 240 } as never, R);
  s.phase = 'night'; return s;
}
const choose = (s: GameState, id: string) => { expect(pickTake(s, R, id)).toBe(true); expect(endTake(s)).toBe(true); return s; };

describe('녹음', () => {
  it('끝낸 날 밤에만 열린다. 일정만 잡혔거나 준비 카드만 했으면 열리지 않는다', () => {
    const s = planned(); s.day = days(s, 'rec')[0]!; s.phase = 'night';
    expect(takeView(s, R)).toBeNull();
    s.processed.push(`d${s.day}:act_card_rec_coach.go:T20:x`); expect(takeView(s, R)).toBeNull();
    work(s, 'rec'); expect(takeView(s, R)).toMatchObject({ kind: 'rec', key: 'T20-T02', who: [JUN, TAE], place: '녹음실' });
    s.phase = 'running'; expect(takeView(s, R)).toBeNull();
  });
  it('조합마다 다른 장면이고, 세 답이 서로 다른 기록을 남긴다', () => {
    const lines = new Set(['join', 'turn', 'both'].map((id) => takeLine(takeOf(choose(work(planned(), 'rec'), id), C, 'rec')!)));
    expect([...lines]).toEqual(['진태건이 안준희의 숨소리부터 겹쳐 들어가요', '안준희가 끝낸 뒤 진태건이 이어받아요', '아직 정하지 않았어요']);
    const other = work(planned({ kind: 'pair', who: [TAE, JUN] }), 'rec'); expect(takeView(other, R)!.choices.map((c) => c.id)).toEqual(['sound', 'signal', 'both']);
    const pair = work(planned({ kind: 'pair', who: ['T01', 'T03'] }), 'rec'); expect(takeView(pair, R)!.key).toBe('pair'); expect(takeView(pair, R)!.lines[0]).toContain('표승재의 숨소리에 남도하의 목소리');
    const solo = planned(null); setTrackSpots(solo, C, 't1', { first: JUN, pre: [TAE] }); expect(takeView(work(solo, 'rec'), R)).toMatchObject({ key: 'solo', who: [TAE] });
  });
  it('성장 · 체력 · 돈 · 난수를 바꾸지 않는다. 바뀌는 것은 채택본과 고른 기록뿐', () => {
    const s = work(planned(), 'rec'), bare = (x: GameState) => { const y = JSON.parse(serialize(x)); const g = y.state ?? y; for (const p of Object.values(g.producing) as { takes?: unknown }[]) delete p.takes; delete g.story; delete g.path; return g; };
    const was = bare(s); takeView(s, R); expect(bare(s)).toEqual(was);
    choose(s, 'join'); expect(bare(s)).toEqual(was);
  });
  it('고르다 만 저장도, 답을 읽던 저장도 같은 장면에서 이어지고 두 번 고를 수 없다', () => {
    const s = work(planned(), 'rec'), before = takeView(s, R), t = deserialize(serialize(s)); expect(takeView(t, R)).toEqual(before);
    expect(pickTake(t, R, 'nope')).toBe(false); pickTake(t, R, 'turn'); expect(pickTake(t, R, 'join')).toBe(false);
    const u = deserialize(serialize(t)); expect(takeView(u, R)!.picked!.label).toBe('준희가 다 부른 다음에 태건이 들어오는 쪽으로 듣자.');
    expect(endTake(u)).toBe(true); expect(takeView(u, R)).toBeNull(); expect(endTake(u)).toBe(false);
  });
  it('녹음을 마치면 부른 두 사람은 바꿀 수 없고 첫 소절은 바꿀 수 있다', () => {
    const s = choose(work(planned(), 'rec'), 'both'), now = trackSpots(s, C, 't1')!;
    expect(setTrackSpots(s, C, 't1', { ...now, pre: [TAE] })).toBe('recorded'); expect(setTrackSpots(s, C, 't1', { ...now, first: 'T01' })).toBeNull();
    expect(trackSpots(s, C, 't1')).toEqual({ first: 'T01', pre: [JUN, TAE] }); expect(setTrackSpots(s, C, 'b1', { first: JUN, pre: ['T01'] })).toBeNull();
  });
  it('쉰 사람이 있으면 원래 업무만 한다', () => {
    const s = work(planned(), 'rec'); s.incidents.push({ uid: 'a', id: 'skip_practice', day: s.day, members: ['T03'], done: true } as never);
    expect(takeView(s, R)).toBeNull();
  });
});
describe('안무와 앨범', () => {
  it('승재가 앞이면 그 배치의 장면, 아니면 이름을 바꿔 넣지 않은 장면이 나온다', () => {
    expect(takeView(work(planned(), 'dance', 1), R)!.key).toBe('T01-T03');
    const s = work(planned(PAIR, TAE), 'dance', 1); expect(takeView(s, R)!.key).toBe('any'); expect(JSON.stringify(takeView(s, R))).not.toMatch(/승재|도하/);
    expect(takeView(s, R)!.choices.map((c) => c.id), '이어받은 사람이 그대로 앞에 서면 바뀌는 순간이 없다').toEqual(['four', 'keep']);
  });
  it('한 주에 하나만 열리고, 넷의 동선이 목표면 안무가 먼저다', () => {
    const run = (aim: AimPick) => { const s = planned(aim), got: string[] = []; for (const [d, k] of [...days(s, 'rec').map((d) => [d, 'rec'] as const), ...days(s, 'dance').map((d) => [d, 'dance'] as const)].sort((a, b) => a[0] - b[0])) { work(s, k, days(s, k).indexOf(d)); const v = takeView(s, R); if (v) { choose(s, v.choices[0]!.id); got.push(k + Math.floor(d / 7)); } } return got; };
    const a = run(PAIR), b = run({ kind: 'four' });
    expect(a.map((x) => x.replace(/\d+/, ''))).toEqual(['rec', 'dance']); expect(b.map((x) => x.replace(/\d+/, ''))).toEqual(['dance', 'rec']);
    for (const x of [a, b]) expect(new Set(x.map((y) => y.replace(/\D+/, ''))).size).toBe(2);
  });
  it('데뷔 앨범 · 발매한 앨범에서는 열리지 않는다', () => {
    const s = work(planned(), 'rec'); s.company.debutDay = C; expect(takeView(s, R)).toBeNull();
    const t = work(planned(), 'rec'); t.producing![String(C)]!.locked = true; expect(takeView(t, R)).toBeNull();
  });
  it('발매 때 기록에 옮기고, 같은 구간이 실제로 나갔을 때만 나갔다고 적는다', () => {
    const s = choose(work(choose(work(planned(), 'rec'), 'join'), 'dance', 1), 'four');
    const shown = { kind: 'pair' as const, who: [JUN, TAE], names: ['안준희', '진태건'] };
    s.day = C; registerRelease(s, 7, C, R); const e = s.albumShelf!.at(-1)!;
    expect(publishedScene(s, C)).toBeNull(); expect(takeRows(e.takes, e.shown).map((x) => x.used)).toEqual([false, false]);
    expect(takeRows(e.takes, shown).map((x) => x.used)).toEqual([true, false]); expect(takeRows(e.takes, { ...shown, who: [TAE, JUN] }).map((x) => x.used)).toEqual([false, false]);
    s.producing![String(C)]!.takes!.rec!.pick = 'turn'; expect(e.takes!.rec!.pick).toBe('join');
  });
  it('컴백 날이 바뀌면 함께 옮기고, 타이틀이 바뀌면 옛 곡의 채택본은 읽지 않는다', () => {
    const s = choose(work(planned(), 'rec'), 'join'); s.calendar!.comebacks = [C + 7];
    expect(relinkComeback(s, C, C + 7, R)).toBeNull(); expect(takeOf(s, C + 7, 'rec')?.pick).toBe('join');
    s.team!.plans.find((p) => p.comeback === C + 7)!.title = 'other' as never; expect(takeOf(s, C + 7, 'rec')).toBeUndefined();
  });
  it('기록이 없는 옛 저장은 그대로 열린다', () => { const s = deserialize(BASE); expect(takeView(s, R)).toBeNull(); expect(takeRows(undefined, null)).toEqual([]); });
});
