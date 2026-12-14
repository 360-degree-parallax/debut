// 표승재 이벤트 연결 — 스튜디오(주간표) 경로: 촬영 칸 업무 정산 때 열림 · 한 번만 · sjrole 기록 → LINK 조건 · 승재 없으면 안 열림.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { ensureHand } from '../src/core/hand';
import { draft, issue, launch, type Job } from '../src/core/studio';
import { SHOOT_EVENT, sjOnShootPlaced } from '../src/core/seungjae';
import { test as lkTest } from '../src/core/link-events';
import type { GameState } from '../src/core/model';

function setup(day: number, seed = 3): GameState {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
  return s;
}
function playShoot(s: GameState, task = R.seungjae.shoot.task): void {
  const uid = `t.card.${s.day}.${task}`;
  s.hand!.cards.push({ uid, kind: 'chance', task, approach: null, members: [], reason: '', need: null, day: s.day, expires: s.day + 3 } as never);
  const w = draft(s, R);
  w.jobs = [{ task, approach: task === R.seungjae.shoot.task ? 'tight' : 'routine', members: [], card: uid } as Job];
  expect(issue(s, w, R)).toBe('');
  expect(launch(s, w, R)).toBe(true);
  act.start(s);
  for (let n = 0; n < 20 && s.phase === 'running'; n++) { for (const i of s.incidents) i.status = 'done'; if (s.chat) s.chat.call = null; act.finishAll(s); }
}
/** 첫 주 · 둘째 주 흐름(승재 질문 · 주말 개인 일정)을 지난 날 중 minDay 이상. */
const DAY0 = Math.max(R.seungjae.shoot.minDay, 15);
const thread = (s: GameState) => s.chat?.threads.filter((t) => t.id === `sj:${SHOOT_EVENT}`) ?? [];

describe('표승재 촬영 이벤트 — 스튜디오 경로', () => {
  it('촬영 칸 업무를 정산하면 열리고, 같은 판에서 다시 해도 한 번뿐이다', () => {
    const s = setup(DAY0);
    playShoot(s);
    expect(thread(s)).toHaveLength(1);
    expect(s.seungjae!.events[SHOOT_EVENT]).toBeTruthy();
    expect(s.seungjae!.shoots).toBe(1);
    const s2 = setup(DAY0 + 1);
    s2.seungjae = s.seungjae; s2.chat = s.chat;
    playShoot(s2);
    expect(thread(s2)).toHaveLength(1);
    expect(s2.seungjae!.shoots).toBe(2);
  });
  it('답으로 제작을 맡기면 sjrole:produce가 기록되어 LINK 조건이 참이 된다', () => {
    const s = setup(DAY0);
    expect(lkTest(s, R, 'sjrole:produce')).toBe(false);
    playShoot(s);
    expect(act.chat.reply(s, thread(s)[0]!.id, 'shoot')).toBe(true);
    expect(s.seungjae!.shootRole).toBe('produce');
    expect(lkTest(s, R, 'sjrole:produce')).toBe(true);
  });
  it('승재가 없으면 열리지 않는다', () => {
    const s = setup(DAY0);
    s.members = s.members.filter((m) => m.id !== 'T01');
    for (const [k, p] of Object.entries(s.rel.pairs)) if (p.a === 'T01' || p.b === 'T01') delete s.rel.pairs[k];
    playShoot(s);
    expect(thread(s)).toHaveLength(0);
  });
  it('조건 날 전 · 촬영이 아닌 업무로는 열리지 않는다', () => {
    const early = setup(DAY0);
    early.day = R.seungjae.shoot.minDay - 1; // 날 조건만 어김(같은 주 흐름 검사는 건너뛰려고 날만 되돌림)
    early.hand = null; ensureHand(early, R);
    expect(sjOnShootPlaced(early, R)).toBe(false);
    expect(thread(early)).toHaveLength(0);
    const other = setup(DAY0);
    playShoot(other, 'practice_group');
    expect(thread(other)).toHaveLength(0);
  });
});
