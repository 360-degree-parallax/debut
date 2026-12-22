// 표승재(T01) 확정 이벤트 연결(seungjae.ts · data/seungjae-events.json · rules.seungjae).
// 조건 전엔 안 나옴 · 한 번만 · 답 효과 · 후속은 나중에 · 옛 저장.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { absNow, ensureChat, threadOptions } from '../src/core/chat';
import type { ChatThread } from '../src/core/chat-model';
import { SAVE_VERSION, type GameState, type HandCard } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { CENTER_EVENT, SHOOT_EVENT, SJ, sjDef, sjSync } from '../src/core/seungjae';
import { fixedIntroView } from '../src/core/fixed4';
import { act, newStoryGame } from '../src/game';

const started = (seed = 7): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  act.t4.next(st);
  act.t4.done(st, false);
  expect(fixedIntroView(st)!.step).toBe('name');
  act.t4.nameGroup(st, '온새미');
  act.t4.done(st, false);
  return st;
};
const clear = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };
/** 촬영 칸 카드를 한 장 만들어 일정 칸에 놓음. day를 맞춰 둠(손패 날도 같이). */
function placeShoot(st: GameState, day = R.seungjae.shoot.minDay, slot: 'am' | 'pm' = 'pm'): boolean {
  clear(st);
  st.day = day;
  st.hand!.day = day;
  st.phase = 'morning';
  const c: HandCard = { uid: `t.shoot.${st.hand!.cards.length}`, kind: 'chance', task: R.seungjae.shoot.task, approach: null, members: [], reason: '시험', need: null, day, expires: day + 3 };
  st.hand!.cards.push(c);
  return act.hand.place(st, slot, c.uid);
}
const thread = (st: GameState, id: string): ChatThread | undefined => st.chat?.threads.find((t) => t.id === id);
const shootT = (st: GameState) => thread(st, `sj:${SHOOT_EVENT}`);
const later = (st: GameState, days: number) => { st.day += days; if (st.hand) st.hand.day = st.day; };

describe('표승재 이벤트 데이터', () => {
  it('두 이벤트 · 모든 답에 글이 있고 자리글이 없다', () => {
    expect(SJ.events.map((e) => e.id)).toEqual([SHOOT_EVENT, CENTER_EVENT]);
    for (const e of SJ.events) for (const o of e.options) {
      expect(R.seungjae.options[o.id], `rules.seungjae.options.${o.id}`).toBeTruthy();
      expect(o.label).not.toContain('(자리글)');
      expect(o.immediate).not.toContain('(자리글)');
    }
  });
});

describe('seungjae_shoot_role', () => {
  it('조건 날 전에는 촬영 칸을 놓아도 안 나온다', () => {
    const st = started();
    expect(placeShoot(st, R.seungjae.shoot.minDay - 1)).toBe(true);
    expect(shootT(st)).toBeUndefined();
    expect(st.seungjae?.events[SHOOT_EVENT]).toBeUndefined();
  });
  it('T01 · T02 · T03가 팀에 없으면 안 나온다', () => {
    const st = started();
    st.members = st.members.filter((m) => m.id !== 'T03');
    expect(placeShoot(st)).toBe(true);
    expect(shootT(st)).toBeUndefined();
  });
  it('촬영이 아닌 카드를 놓으면 안 나온다', () => {
    const st = started();
    clear(st);
    st.day = R.seungjae.shoot.minDay; st.hand!.day = st.day; st.phase = 'morning';
    const c: HandCard = { uid: 't.other', kind: 'chance', task: 'ext_meeting', approach: null, members: [], reason: '시험', need: null, day: st.day, expires: st.day + 3 };
    st.hand!.cards.push(c);
    expect(act.hand.place(st, 'pm', c.uid)).toBe(true);
    expect(shootT(st)).toBeUndefined();
  });
  it('조건이 맞으면 단톡에 장면이 들어오고, 다시 놓아도 한 번뿐이다', () => {
    const st = started();
    expect(placeShoot(st)).toBe(true);
    const t = shootT(st)!;
    expect(t.room).toBe('group');
    expect(t.status).toBe('wait');
    expect(t.lines.map((l) => l.from)).toEqual(['T02', 'T01', 'T03', 'T01']); // 태건 · 승재 · 도하 · 승재
    expect(threadOptions(st, t).map((o) => o.id)).toEqual(expect.arrayContaining(['shoot', 'consider_cast', 'defer']));
    expect(placeShoot(st, st.day + 1)).toBe(true);
    expect(st.chat!.threads.filter((x) => x.id === t.id)).toHaveLength(1);
    expect(st.seungjae!.events[SHOOT_EVENT]!.day).toBe(R.seungjae.shoot.minDay);
  });
  it('답: 즉답이 승재 말로 붙고 효과가 반영되며 역할만 기록된다(출연 · 크레딧 자동 확정 없음)', () => {
    const st = started();
    placeShoot(st);
    const t = shootT(st)!;
    const mo = st.members.find((m) => m.id === 'T01')!.state.motivation;
    expect(act.chat.reply(st, t.id, 'shoot')).toBe(true);
    expect(t.lines.filter((l) => l.kind !== 'result').at(-1)).toMatchObject({ from: 'T01', text: sjDef(SHOOT_EVENT)!.options[0]!.immediate });
    expect(st.members.find((m) => m.id === 'T01')!.state.motivation).toBeGreaterThan(mo);
    expect(st.seungjae!.events[SHOOT_EVENT]!.option).toBe('shoot');
    expect(st.seungjae!.shootRole).toBe('produce');
    expect(JSON.stringify(st.seungjae)).not.toMatch(/credit|크레딧/);
  });
  it('보류를 고르면 대기 기록만 남고 후속은 없다', () => {
    const st = started();
    placeShoot(st);
    act.chat.reply(st, shootT(st)!.id, 'defer');
    expect(st.seungjae!.shootRole).toBe('deferred');
    later(st, 3);
    placeShoot(st, st.day);
    expect(thread(st, `sj:fu:${SHOOT_EVENT}`)).toBeUndefined();
  });
  it('후속(shoot): 즉답 직후엔 없고, 다음 촬영 칸에서 한 번만 승재 방에 온다', () => {
    const st = started();
    placeShoot(st);
    act.chat.reply(st, shootT(st)!.id, 'shoot');
    expect(thread(st, `sj:fu:${SHOOT_EVENT}`)).toBeUndefined();
    act.hand.ensure(st); // 아침 동기화로는 아직 안 옴(다음 촬영이 없음)
    expect(thread(st, `sj:fu:${SHOOT_EVENT}`)).toBeUndefined();
    placeShoot(st, st.day); // 같은 날 다음 촬영 → 아직 날수 전
    expect(thread(st, `sj:fu:${SHOOT_EVENT}`)).toBeUndefined();
    placeShoot(st, st.day + R.seungjae.followMinDays);
    const f = thread(st, `sj:fu:${SHOOT_EVENT}`)!;
    expect(f.room).toBe('T01');
    expect(f.status).toBe('read');
    expect(f.lines[0]!.text).toBe(sjDef(SHOOT_EVENT)!.options[0]!.followup);
    placeShoot(st, st.day + 2);
    expect(st.chat!.threads.filter((x) => x.id === f.id)).toHaveLength(1);
  });
  it('후속(consider_cast): 출연 확정 + 찍힌 테이크 사실이 알려지기 전엔 안 오고, 알려지면 한 번', () => {
    const st = started();
    placeShoot(st);
    act.chat.reply(st, shootT(st)!.id, 'consider_cast');
    expect(st.seungjae!.shootRole).toBe('cast_candidate');
    later(st, 2);
    sjSync(st, R);
    expect(thread(st, `sj:fu:${SHOOT_EVENT}`)).toBeUndefined();
    st.seungjae!.facts['castTake'] = true;
    sjSync(st, R);
    sjSync(st, R);
    expect(st.chat!.threads.filter((x) => x.id === `sj:fu:${SHOOT_EVENT}`)).toHaveLength(1);
  });
});

describe('seungjae_center_take', () => {
  it('센터 테스트 호출이 없으면 어떤 진행에서도 안 나온다(촬영 제안과 무관)', () => {
    const st = started();
    placeShoot(st);
    expect(thread(st, `sj:${CENTER_EVENT}`)).toBeUndefined();
  });
  it('촬영 제안을 거절하거나 보지 않았어도 센터 테스트에서 독립적으로 나오고, 한 번뿐이다', () => {
    const st = started();
    expect(act.seungjae.centerTake(st, { canRetake: true })).toBe(true);
    const t = thread(st, `sj:${CENTER_EVENT}`)!;
    expect(t.lines.map((l) => l.from)).toEqual(['system', 'T01']);
    expect(t.lines[0]!.kind).toBe('note');
    expect(threadOptions(st, t).map((o) => o.id)).toEqual(expect.arrayContaining(['one_more', 'review']));
    expect(act.seungjae.centerTake(st, { canRetake: true })).toBe(false);
    expect(st.chat!.threads.filter((x) => x.id === t.id)).toHaveLength(1);
  });
  it('새 테이크 시간이 없거나 도하가 없으면 「한 번 더」 버튼이 숨고 「같이 본다」는 남는다', () => {
    const a = started();
    act.seungjae.centerTake(a); // canRetake 기본 false
    expect(threadOptions(a, thread(a, `sj:${CENTER_EVENT}`)!).map((o) => o.id)).not.toContain('one_more');
    expect(threadOptions(a, thread(a, `sj:${CENTER_EVENT}`)!).map((o) => o.id)).toContain('review');
    const b = started(9);
    b.members = b.members.filter((m) => m.id !== 'T03');
    act.seungjae.centerTake(b, { canRetake: true });
    expect(threadOptions(b, thread(b, `sj:${CENTER_EVENT}`)!).map((o) => o.id)).not.toContain('one_more');
  });
  it('한 번 더: 효과 반영 · 추가 테이크 기록 · 센터는 건드리지 않음 · 후속은 도하 사실이 생긴 뒤 한 번', () => {
    const st = started();
    act.seungjae.centerTake(st, { canRetake: true });
    const t = thread(st, `sj:${CENTER_EVENT}`)!;
    const stam = st.members.find((m) => m.id === 'T01')!.state.stamina;
    expect(act.chat.reply(st, t.id, 'one_more')).toBe(true);
    expect(st.members.find((m) => m.id === 'T01')!.state.stamina).toBeLessThan(stam);
    expect(st.seungjae!.extraTake).toBe(true);
    expect(st.team?.roles ?? {}).toEqual({}); // 센터 자동 확정 없음
    later(st, 2);
    sjSync(st, R);
    expect(thread(st, `sj:fu:${CENTER_EVENT}`)).toBeUndefined();
    st.seungjae!.facts['dohaReview'] = true;
    sjSync(st, R);
    sjSync(st, R);
    expect(st.chat!.threads.filter((x) => x.id === `sj:fu:${CENTER_EVENT}`)).toHaveLength(1);
  });
  it('같이 보기: 추가 테이크 없음 · 후속은 다음 센터 테스트에서', () => {
    const st = started();
    act.seungjae.centerTake(st, { canRetake: true });
    act.chat.reply(st, thread(st, `sj:${CENTER_EVENT}`)!.id, 'review');
    expect(st.seungjae!.extraTake).toBe(false);
    later(st, 2);
    sjSync(st, R);
    expect(thread(st, `sj:fu:${CENTER_EVENT}`)).toBeUndefined();
    act.seungjae.centerTake(st, { canRetake: true });
    expect(thread(st, `sj:fu:${CENTER_EVENT}`)!.lines[0]!.text).toBe(sjDef(CENTER_EVENT)!.options[1]!.followup);
  });
});

describe('저장', () => {
  it('판 번호 7(DEC-138) · seungjae 칸이 없는 옛 저장도 불러와져 이벤트가 정상으로 나온다', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(25);
    const st = started();
    expect(st.seungjae ?? null).toBeNull();
    const old = deserialize(serialize(st));
    expect(old.seungjae ?? null).toBeNull();
    expect(placeShoot(old)).toBe(true);
    expect(shootT(old)).toBeTruthy();
  });
  it('이벤트 직후 저장 → 다시 불러와도 한 번뿐이고 답 · 후속이 이어진다', () => {
    const st = started();
    placeShoot(st);
    const re = deserialize(serialize(st));
    expect(re.seungjae!.events[SHOOT_EVENT]).toBeTruthy();
    expect(placeShoot(re, re.day + 1)).toBe(true);
    expect(re.chat!.threads.filter((x) => x.id === `sj:${SHOOT_EVENT}`)).toHaveLength(1);
    act.chat.reply(re, `sj:${SHOOT_EVENT}`, 'shoot');
    const re2 = deserialize(serialize(re));
    expect(re2.seungjae!.shootRole).toBe('produce');
    expect(absNow(re2)).toBeGreaterThan(0);
    expect(ensureChat(re2).threads.length).toBeGreaterThan(0);
  });
});
