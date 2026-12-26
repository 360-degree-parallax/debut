// 기획 #371 M2: 같은 저장에서 세 선택을 견줌 · 연장 검사 · 한 번만 지불 · 납품 기록과 다음 의뢰의 준비 · 옛 저장
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { draft, launch, type Job } from '../src/core/studio';
import { ensureHand } from '../src/core/hand';
import { advance, startRun } from '../src/core/day';
import { postRows, sendReply, syncPost } from '../src/core/post';
import { incidentDef, optionOpen } from '../src/core/incidents';
import { extendBlock, followOf, partnerFor, prepCost, prepPicks, setPrep, shootView, SHOOT_ID, SP } from '../src/core/shoot-partner';
import { deserialize, serialize } from '../src/core/save';
import handJson from '../data/hand.json';
import type { GameState, HandCard } from '../src/core/model';

const MON = 28;
const solo: Job = { task: 'train_solo', approach: 'vocal', members: ['T20'], half: 'am' };
const card = (uid: string, day: number, over: Partial<HandCard> = {}) => ({ uid, kind: 'chance', task: 'field_shoot', approach: 'breaks', members: [], reason: SP.reason, need: null, day, expires: day + 11, partner: SP.partner, ...over }) as unknown as HandCard;
function morning(s: GameState, day: number, cards: HandCard[], jobs: Job[]): GameState {
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; s.queue = []; s.running = null;
  s.firstWeek08 = { personal: [], free: true } as never;
  ensureHand(s, R);
  s.hand!.cards = cards;
  s.studio = undefined as never;
  s.studio = { ...draft(s, R), jobs: structuredClone(jobs) };
  syncPost(s);
  return s;
}
function game(cards = [card('o1', MON)], jobs: Job[] = [solo]): GameState {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.calendar ??= { comebacks: [], day0Weekday: 0 } as never;
  return morning(s, MON, cards, jobs);
}
/** 촬영을 오늘 일정에 넣고 시작 */
function begin(s: GameState, uid = 'o1'): GameState {
  const r = sendReply(s, R, uid, { kind: 'accept' });
  if (!r.ok) throw new Error(r.error);
  const w = s.studio!;
  delete w.checkIn;
  expect(launch(s, w, R)).toBe(true);
  startRun(s, R);
  return s;
}
const run = (s: GameState) => { advance(s, 1440, R); return s; };
const incOf = (s: GameState) => s.incidents.find((i) => i.id === SHOOT_ID);
const pick = (s: GameState, opt: string) => act.choose(s, incOf(s)!.uid, opt);
const opt = (id: string) => incidentDef(SHOOT_ID)!.options.find((o) => o.id === id)!;
/** 첫 촬영을 끝낸 저장 */
const delivered = (o: string) => { const s = run(begin(game())); pick(s, o); return run(s); };

describe('기획 #371 촬영이 끝나기 20분 전', () => {
  it('제작팀 표는 다섯째 주부터 첫 팀의 화보 제안 한 줄에만, 카드가 만들어질 때 붙음', () => {
    const s = game();
    expect(handJson.chance.find((c) => c.task === SP.task)!.reason).toContain(SP.reason);
    expect(partnerFor(s, R, 'field_shoot', SP.reason)).toBe(SP.partner);
    expect(partnerFor(s, R, 'field_shoot', '자체 콘텐츠 촬영 날짜가 비었다.')).toBeUndefined();
    expect(partnerFor(s, R, 'ad_small', SP.reason)).toBeUndefined();
    s.day = 27;
    expect(partnerFor(s, R, 'field_shoot', SP.reason)).toBeUndefined();
  });
  it('메일로 잡은 촬영이 끝나기 20분 전에 한 번 멈추고, 고르기 전에는 돈 · 기록이 그대로', () => {
    const s = begin(game());
    const cash = s.company.balance;
    run(s);
    expect(incOf(s)).toMatchObject({ status: 'open', blocking: true, offer: 'o1' });
    expect(s.running!.endsAt - s.minute).toBe(20);
    expect(s.company.balance).toBe(cash);
    expect(s.post!.cases.o1!.shoot).toBeUndefined();
    const again = deserialize(serialize(s))!;
    run(again);
    expect(again.incidents.filter((i) => i.id === SHOOT_ID)).toHaveLength(1);
    expect(again.minute).toBe(s.minute);
  });
  it('표가 없는 옛 카드 · 다른 화보 · 다른 업체의 같은 일에는 열리지 않고, 기록도 남지 않음', () => {
    for (const over of [{ partner: undefined }, { partner: 'other' }, { partner: undefined, reason: '자체 콘텐츠 촬영 날짜가 비었다.' }]) {
      const s = run(begin(game([card('o1', MON, over)])));
      expect(incOf(s)).toBeUndefined();
      expect(s.phase).toBe('night');
      expect(s.post!.cases.o1!.shoot?.format).not.toBe('pair');
      expect(shootView(s, R, 'o1')?.follow ?? null).toBeNull();
    }
  });
  it('같은 저장에서 세 선택: 판정 · 성장 · 관계 · 단골 횟수는 같고 시간과 돈, 보낸 사진만 다름', () => {
    const save = serialize(run(begin(game())));
    const out = ['pair', 'solo', 'group'].map((o) => { const s = deserialize(save)!; pick(s, o); run(s); return s; });
    const [pair, extended, group] = out as [GameState, GameState, GameState];
    const base = (s: GameState) => ({ members: s.members.map((m) => [m.id, m.skills, m.state, m.potential]), rel: s.rel, group: s.group, clients: s.recog?.clients, grade: s.studio!.receipts.map((r) => r.grade) });
    expect(base(extended)).toEqual(base(pair));
    expect(base(group)).toEqual(base(pair));
    expect(pair.company.balance - extended.company.balance).toBe(50000);
    expect(group.company.balance).toBe(pair.company.balance);
    expect(out.map((s) => s.post!.cases.o1!.shoot)).toEqual([
      { format: 'pair', by: 'manager', done: MON }, { format: 'solo', by: 'manager', fee: 50000, done: MON }, { format: 'group', by: 'manager', done: MON }]);
    expect(new Set(out.map((s) => shootView(s, R, 'o1')!.done)).size).toBe(3);
    for (const s of out) expect(postRows(s, R).find((r) => r.id === 'o1')?.state).toBe('booked'); // 다음 의뢰가 없어도 POST에 남음
    expect(extended.minute - pair.minute).toBe(20);
  });
  it('연장: 누른 직후 저장하고 다시 열어도 돈은 한 번, 같은 선택은 두 번 먹지 않음', () => {
    const s = run(begin(game()));
    const cash = s.company.balance, end = s.running!.endsAt;
    pick(s, 'solo');
    const t = deserialize(serialize(s))!;
    expect(act.choose(t, incOf(t)!.uid, 'solo')).toBeNull();
    expect([t.company.balance, t.running!.endsAt]).toEqual([cash - 50000, end + 20]);
    run(t);
    expect(t.post!.cases.o1!.shoot).toMatchObject({ format: 'solo', done: MON });
  });
  it('연장은 뒤 일정 · 스튜디오 마감 · 회사 돈이 다 될 때만, 막히면 이유가 나오거나 숨음', () => {
    const s = run(begin(game()));
    expect(extendBlock(s, R)).toBeNull();
    const poor = deserialize(serialize(s))!;
    poor.company.balance = R.support.minBalance + 49999;
    expect(extendBlock(poor, R)).toEqual({ hide: false, why: SP.block.money });
    expect(optionOpen(poor, opt('solo'), R)).toBe(false);
    expect(pick(poor, 'solo')).toBeNull();
    expect(optionOpen(poor, opt('pair'), R) && optionOpen(poor, opt('group'), R)).toBe(true);
    const next = deserialize(serialize(s))!;
    next.queue = [{ uid: 'n1', task: 'train_solo', approach: 'vocal', members: ['T20'] }];
    expect(extendBlock(next, R)?.hide).toBe(true);
    next.studio!.starts = { ...next.studio!.starts, n1: next.running!.endsAt + 10 };
    expect(extendBlock(next, R)).toEqual({ hide: false, why: '다음 일정까지 10분밖에 없어요' });
    next.studio!.starts.n1 = next.running!.endsAt + 20;
    expect(extendBlock(next, R)).toBeNull();
    const late = deserialize(serialize(s))!;
    late.running!.endsAt = R.post.partner.closes - 10;
    expect(extendBlock(late, R)?.hide).toBe(true);
  });
  it('그날 급한 일이 열려 있거나 한 시즌 안에 이미 있었으면 건너뛰고, 계약에 있는 단체 한 장으로 끝남', () => {
    const s = begin(game());
    s.cooldown[SHOOT_ID + ':'] = MON + 10;
    run(s);
    expect(incOf(s)).toBeUndefined();
    expect(s.post!.cases.o1!.shoot).toEqual({ format: 'group', by: 'auto', done: MON });
    expect(shootView(s, R, 'o1')!.done).toBe(SP.done.auto);
  });
});

describe('기획 #371 같은 제작팀의 다음 의뢰', () => {
  const later = (s: GameState, cards = [card('o2', MON + 14)], jobs: Job[] = [solo]) => {
    for (const id of ['sick']) s.cooldown[id + ':'] = MON + 60; // 우연히 온 아픈 날이 촬영을 멈추지 않게(이 검사와 무관)
    for (const m of s.members) { m.state.stamina = 90; s.cooldown['sick:' + m.id] = MON + 60; }
    return morning(s, MON + 14, cards, jobs);
  };
  it('세 납품이 서로 다른 메일과 준비로 이어지고, 고르거나 보류만 해서는 쓰지 않음', () => {
    const mails = (['pair', 'solo', 'group'] as const).map((f) => {
      const s = later(delivered(f)), v = shootView(s, R, 'o2')!;
      expect([v.follow, v.mail]).toEqual([f, SP.mail[f]]);
      expect(setPrep(s, 'o2', prepPicks(f)[0]!)).toBe(true);
      expect(sendReply(s, R, 'o2', { kind: 'hold' }).ok).toBe(true);
      expect(s.post!.cases.o1!.shoot!.usedBy).toBeUndefined();
      return v.mail;
    });
    expect(new Set(mails).size).toBe(3);
  });
  it('촬영이 시작될 때 한 번 쓰고, 그 준비대로 보낸 기록이 남음', () => {
    const s = later(delivered('pair'));
    setPrep(s, 'o2', 'T01+T02');
    setPrep(s, 'o2', 'T03+T20');
    begin(s, 'o2');
    expect(s.post!.cases.o1!.shoot!.usedBy).toBeUndefined(); // 오전 연습 중: 촬영은 아직
    while (s.running?.order.card !== 'o2') advance(s, 30, R);
    expect(s.post!.cases.o1!.shoot!.usedBy).toBe('o2');
    expect(setPrep(s, 'o2', 'T01+T02')).toBe(false);
    run(s);
    expect(s.post!.cases.o2!.shoot).toEqual({ format: 'pair', by: 'manager', done: MON + 14 });
    expect(shootView(s, R, 'o2')).toMatchObject({ done: SP.done.pairPrep, first: ['T03', 'T20'] });
  });
  it('짝 배치는 호흡 · 관계 · 성장에 아무 차이도 만들지 않음', () => {
    const save = serialize(later(delivered('pair')));
    const [a, b] = ['T01+T02', 'T03+T20'].map((p) => { const s = deserialize(save)!; setPrep(s, 'o2', p); return run(begin(s, 'o2')); }) as [GameState, GameState];
    expect(a.members).toEqual(b.members);
    expect(a.rel).toEqual(b.rel);
    expect(a.company.balance).toBe(b.company.balance);
  });
  it('개인 지면: 견적이 잔고 검사에 들어가고, 시작할 때 20분과 5만 원이 한 번 나감', () => {
    const s = later(delivered('solo')), plain = deserialize(serialize(s))!;
    expect(prepCost(s, 'o2')).toBe(0);
    setPrep(s, 'o2', 'on');
    expect(prepCost(s, 'o2')).toBe(50000);
    run(begin(s, 'o2')); run(begin(plain, 'o2'));
    expect(s.company.balance).toBe(plain.company.balance - 50000);
    expect(s.minute - plain.minute).toBe(20);
    expect(prepCost(s, 'o2')).toBe(0);
  });
  it('두 제안이 같은 기록을 노리면 먼저 온 쪽만, 그쪽을 거절하면 다음 제안으로 넘어감', () => {
    const s = later(delivered('group'), [card('o2', MON + 13), card('o3', MON + 14)]);
    expect([followOf(s, 'o2')?.uid, followOf(s, 'o3')?.uid]).toEqual(['o1', undefined]);
    expect(shootView(s, R, 'o3')!.mail).toBeNull();
    sendReply(s, R, 'o2', { kind: 'decline' });
    expect(followOf(s, 'o3')?.uid).toBe('o1');
    expect(shootView(s, R, 'o2')).toMatchObject({ follow: null, mail: SP.mail.group }); // 거절한 메일의 글은 그대로
  });
  it('끝나지 않은 촬영 · 고르지 않은 납품 · 표가 없는 제안에는 이어지지 않음', () => {
    const cancelled = run(begin(game()));
    pick(cancelled, 'pair');
    later(cancelled);
    expect(shootView(cancelled, R, 'o2')).toMatchObject({ follow: null, mail: null });
    const auto = begin(game()); auto.cooldown[SHOOT_ID + ':'] = MON + 10; run(auto); later(auto);
    expect(shootView(auto, R, 'o2')!.follow).toBeNull();
    const other = later(delivered('pair'), [card('o2', MON + 14, { partner: undefined })]);
    expect(shootView(other, R, 'o2')).toBeNull();
    expect(setPrep(other, 'o2', 'T01+T02')).toBe(false);
  });
  it('기록이 없던 옛 저장은 그대로 열리고 빈 값으로 시작', () => {
    const s = game([card('o1', MON, { partner: undefined })]);
    const t = deserialize(serialize(s))!;
    expect(t.post!.cases.o1).not.toHaveProperty('partner');
    expect(shootView(t, R, 'o1')).toBeNull();
    expect(prepCost(t, 'o1')).toBe(0);
  });
});
