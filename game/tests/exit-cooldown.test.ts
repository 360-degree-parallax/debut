// 탈퇴 상담 반복 막기(2026-12-18): 붙잡은 뒤 쉬는 기간 · 팀 간격 · 계약 조건 한 사람에 하나 · 배경(아침 = 연습실).
import { describe, expect, it } from 'vitest';
import { RULES, TEST_FIXTURE as F, type Rules } from '../src/core/config';
import { closeExit, devOpenExit, exitMoney, exitTalk } from '../src/core/exit';
import { type LifeRules } from '../src/core/life';
import { lifeNight } from '../src/core/life-night';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { ensureChat, ringing } from '../src/core/chat';
import { morningKinds } from '../src/core/morning';
import { newGame } from '../src/core/setup';
import { exitArt, exitLines } from '../src/ui/Life';
import { LIFE_TEXT } from '../src/core/life';
import { render } from '../src/text/josa';
import art from '../data/vn-art.json';

const R = RULES;
function withLife(patch: (l: LifeRules) => void): Rules {
  const life = JSON.parse(JSON.stringify(R.life)) as LifeRules;
  patch(life);
  return { ...R, life };
}
function game(seed = 7): GameState {
  const st = newGame(seed, F.memberIds, R, F);
  st.company.debutDay = 0;
  return st;
}
/** 고른 멤버들을 바닥 + 라포 낮음으로 붙잡아 두고 밤을 n번(대화가 열리면 rr 답으로 바로 처리). */
function nights(st: GameState, ids: string[], n: number, RR: Rules, answer: (st: GameState) => void = () => {}) {
  const opened: { day: number; member: string }[] = [];
  for (let i = 0; i < n; i++) {
    for (const id of ids) { const m = st.members.find((x) => x.id === id); if (m) { m.state.motivation = 10; m.state.mental = 15; st.rel.mgr[id]!.rapport = 30; } }
    lifeNight(st, RR);
    st.day++;
    const ex = st.life?.exit;
    if (ex && ex.step === 'talk') { opened.push({ day: st.day, member: ex.member }); answer(st); }
  }
  return opened;
}
const win = withLife((l) => { l.exit.talk = { ...l.exit.talk, fit: 1, near: 1, wrong: 1, max: 1 }; });
const talkAndClose = (st: GameState) => { exitTalk(st, 'rest', win); closeExit(st); };

describe('탈퇴 상담: 붙잡은 뒤 바로 또 오지 않음', () => {
  it('값이 있음(가안)', () => {
    expect(R.life.exit.cooldown).toBeGreaterThan(0);
    expect(R.life.exit.teamGap).toBeGreaterThan(0);
  });

  it('대화로 붙잡은 멤버는 계속 바닥이어도 쉬는 기간 안엔 신호 · 대화가 없음', () => {
    const st = game();
    const id = st.members[0]!.id;
    const opened = nights(st, [id], 120, win, talkAndClose);
    expect(opened.length).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < opened.length; i++) expect(opened[i]!.day - opened[i - 1]!.day).toBeGreaterThan(R.life.exit.cooldown!);
  });

  it('쉬는 기간 0이면 예전처럼 바로 다시 셈(값으로 끌 수 있음)', () => {
    const RR = withLife((l) => { l.exit.talk = { ...l.exit.talk, fit: 1, near: 1, wrong: 1, max: 1 }; l.exit.cooldown = 0; l.exit.teamGap = 0; });
    const st = game();
    const id = st.members[0]!.id;
    const opened = nights(st, [id], 60, RR, (s) => { exitTalk(s, 'rest', RR); closeExit(s); });
    expect(opened[1]!.day - opened[0]!.day).toBeLessThanOrEqual(R.life.exit.days + 1);
  });

  it('여럿이 바닥이어도 「할 얘기 있어요」 사이는 팀 간격 이상', () => {
    const st = game();
    const ids = st.members.map((m) => m.id);
    const opened = nights(st, ids, 120, win, talkAndClose);
    expect(new Set(opened.map((o) => o.member)).size).toBeGreaterThan(1);
    for (let i = 1; i < opened.length; i++) expect(opened[i]!.day - opened[i - 1]!.day).toBeGreaterThanOrEqual(R.life.exit.teamGap!);
  });

  it('쉬는 기간 · 팀 간격은 저장 → 불러오기 뒤에도 그대로', () => {
    const st = game();
    const id = st.members[0]!.id;
    nights(st, [id], R.life.exit.days + 2, win, talkAndClose);
    const back = deserialize(serialize(st));
    expect(back.life!.calm![id]).toBe(st.life!.calm![id]);
    expect(back.life!.lastExit).toBe(st.life!.lastExit);
  });
});

describe('계약 조건은 한 사람에 하나', () => {
  it('같은 멤버를 돈으로 두 번 잡으면 앞 계약은 그날 끝나고 장부에서 한 번만 빠짐', () => {
    const RR = withLife((l) => { l.exit.talk = { ...l.exit.talk, fit: 0, near: 0, wrong: 0, perAptPoint: 0, perMindLevel: 0 }; l.exit.money.chance = 1; l.exit.money.perHold = 0; l.exit.cooldown = 0; l.exit.teamGap = 0; });
    const st = game();
    st.company.balance = 50_000_000;
    const id = st.members[0]!.id;
    const pay = (s: GameState) => { exitTalk(s, 'endure', RR); exitMoney(s, 'rest', RR); closeExit(s); };
    nights(st, [id], 40, RR, pay);
    const mine = st.life!.contracts.filter((c) => c.member === id);
    expect(mine.length).toBeGreaterThanOrEqual(2);
    const live = mine.filter((c) => st.day >= c.from && st.day < c.until);
    expect(live.length).toBe(1);
    for (let i = 1; i < mine.length; i++) expect(mine[i - 1]!.until).toBeLessThanOrEqual(mine[i]!.from);
  });
});

describe('탈퇴 대화 배경', () => {
  it('아침(08:00)엔 대관 연습실, 밤엔 숙소 옥상', () => {
    const scenes = art.scenes as Record<string, { bg?: string }>;
    expect(scenes[exitArt('talk', 8 * 60)]?.bg).toBe('practice-small');
    expect(scenes[exitArt('money', 13 * 60)]?.bg).toBe('practice-small');
    expect(scenes[exitArt('talk', 22 * 60)]?.bg).toBe('dorm-rooftop');
    expect(scenes[exitArt('done', 3 * 60 + 1440 * 5)]?.bg).toBe('dorm-rooftop');
  });
});

describe('탈퇴 대화 줄: 서술은 이름표 아래로 가지 않음', () => {
  it('첫 마디 · 이유는 멤버 말, 「…은 고개를 저었다」 같은 결과 줄은 서술', () => {
    const X = LIFE_TEXT.exit;
    const fill = (t: string) => render(t, { 이름: '남도하' }) ?? t;
    const out = exitLines([fill(X.open), X.reasons.empty!.text, fill(X.talkLose), fill(X.leave)], 'T03', '남도하');
    expect(out.map((l) => l.who)).toEqual(['T03', 'T03', '', '']);
    expect(out[2]!.focus).toBe('T03');
  });
});

describe('떠난 멤버의 전화', () => {
  const calling = (who: number) => {
    const st = game(), id = st.members[0]!.id, ch = ensureChat(st);
    st.day = 60; st.phase = 'morning';
    const c = { id: 'call60', member: st.members[who]!.id, script: 'call_urgent', at: 0, status: 'ring', urgent: true, thread: null } as unknown as NonNullable<typeof ch.call>;
    ch.call = c; ch.callbacks = [{ ...c, id: 'old', status: 'missed' }];
    devOpenExit(st, R);
    st.life!.exit!.member = id; st.life!.exit!.step = 'money';
    expect(ringing(st)).not.toBeNull();
    expect(exitMoney(st, 'let', R)).toBeNull();
    expect(st.members.some((m) => m.id === id)).toBe(false);
    return st;
  };
  it('걸려 오는 중에 떠나면 전화도 끝나 다음으로 넘어간다', () => {
    const st = calling(0);
    expect(ringing(st)).toBeNull(); expect(st.chat!.call!.status).toBe('missed'); expect(st.chat!.callbacks).toEqual([]);
    expect(morningKinds(st, true)).not.toContain('call');
  });
  it('남은 멤버의 전화는 그대로 울린다', () => {
    const st = calling(1);
    expect(ringing(st)?.id).toBe('call60'); expect(st.chat!.callbacks).toHaveLength(1);
  });
});
