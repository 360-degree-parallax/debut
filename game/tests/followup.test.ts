// 결과를 후속 사건으로(DEC-100 P0-3, core/followup.ts): 기록 · 사내 기록 · LINK 톡 · 다음 아침 대응 카드 · 중복 없음 · 답에 따라 갈림.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { advance, endDay, enqueue, startRun } from '../src/core/day';
import { chatPulse, drawChat, replyChat, threadOptions } from '../src/core/chat';
import { feedOpen } from '../src/core/feed';
import { followPending, followView, kindOf } from '../src/core/followup';
import { ensureHand } from '../src/core/hand';
import type { GameState, Grade } from '../src/core/model';
import { confirmTeam, finishPrologue, newOpeningGame, togglePick } from '../src/core/opening';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';

const clone = (st: GameState) => deserialize(serialize(st));

/** 창업 판: 셀렉까지 마치고 day일째 아침으로. */
function opening(day: number, seed = 5): GameState {
  const st = newOpeningGame(seed, R, F);
  finishPrologue(st, '한결', 'f', 'nerve', R);
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) togglePick(st, c.member.id, R);
  expect(confirmTeam(st, R, F).error).toBeNull();
  while (st.day < day) { st.phase = 'night'; endDay(st, R, F); }
  return st;
}

/** task를 한 번 돌려 원하는 판정이 나오는 난수 상태를 찾아 그대로 진행(실제 advance 흐름). */
function runTask(st0: GameState, task: string, approach: string, members: string[], grade: Grade): GameState {
  for (let s = 1; s < 5000; s++) {
    const st = clone(st0);
    st.rng = s;
    expect(enqueue(st, task, approach, members, R)).toBeNull();
    startRun(st);
    const res = advance(st, 24 * 60, R);
    if (res[0]?.roll.grade === grade) return st;
  }
  throw new Error(`${task} ${grade} 못 찾음`);
}
const fuOf = (st: GameState) => st.followups?.list ?? [];
const night = (st: GameState) => { st.phase = 'night'; endDay(st, R, F); ensureHand(st, R); };

describe('결과 후속 기록(P0-3)', () => {
  it('업무 종류 × 판정으로 무게가 갈림 — 사소한 실패는 단순 기록, 성공은 세 트랙만', () => {
    expect(kindOf('pr_fan', 'botch', R)?.tier).toBe('must');
    expect(kindOf('pr_fan', 'fail', R)?.tier).toBe('option');
    expect(kindOf('train_variety', 'fail', R)?.tier).toBe('option');
    expect(kindOf('train_joint', 'botch', R)?.id).toBe('joint_friction');
    expect(kindOf('train_solo', 'success', R)?.tier).toBe('obs');
    expect(kindOf('ext_meeting', 'fail', R)).toBeNull();
    expect(kindOf('co_report', 'great', R)).toBeNull();
  });

  it('DAY 2 팬 소통 방송 대실패 → 사내 기록 하나 · 다음 아침 대응 카드 하나 · LINK가 열리면 톡 하나(같은 id) · 해금 뒤에도 중복 없음', () => {
    let st = opening(1);
    expect(feedOpen(st, R)).toBe(false);
    const m = st.members[0]!.id;
    st = runTask(st, 'pr_fan', 'live', [m], 'botch');
    const list = fuOf(st);
    expect(list).toHaveLength(1);
    const f = list[0]!;
    expect(f).toMatchObject({ tier: 'must', publicOutcomeTag: 'public_botch', actualGrade: 'botch', eligibleChannel: 'internal', target: m, task: 'pr_fan' });
    expect(f.causes.length).toBeGreaterThan(0);
    // 사내 기록(메일) 하나 · 공개 신호(PULSE · BUZZ)는 없음
    expect(st.inbox.filter((x) => x.id === `fu:${f.sourceEventId}:report` && x.channel === 'mail')).toHaveLength(1);
    expect(st.feed?.signals ?? []).toHaveLength(0);
    expect(f.dm).toBeNull(); // 정식 LINK 전엔 톡 없음
    // 다음 아침: 대응 카드 하나(답이 없으니 기본 카드)
    night(st);
    const cards = () => (st.hand?.cards ?? []).filter((c) => c.follow === f.sourceEventId);
    expect(cards()).toHaveLength(1);
    expect(cards()[0]!.kind).toBe('urgent');
    ensureHand(st, R);
    st = clone(st); // 저장 · 불러오기
    ensureHand(st, R);
    expect(cards()).toHaveLength(1);
    // DAY 4 정식 LINK: 아침 뽑기에 톡 하나
    night(st);
    chatPulse(st, R);
    const dms = () => (st.chat?.threads ?? []).filter((t) => t.id === `fu:${f.sourceEventId}:dm`);
    expect(dms()).toHaveLength(1);
    expect(dms()[0]!.room).toBe(m);
    expect(threadOptions(st, dms()[0]!).length).toBeGreaterThanOrEqual(3);
    chatPulse(st, R);
    drawChat(st, 'slot', R, {}, 'slot:x');
    st = clone(st);
    chatPulse(st, R);
    expect(dms()).toHaveLength(1);
    // DAY 5 SNS 해금: 지난 일을 팬 글로 소급하지 않음 · 기록 · 메일 · 카드 그대로 하나
    night(st); night(st);
    chatPulse(st, R);
    expect(feedOpen(st, R)).toBe(true);
    expect((st.feed?.signals ?? []).filter((s) => s.day === f.day)).toHaveLength(0);
    expect(fuOf(st).filter((x) => x.sourceEventId === f.sourceEventId)).toHaveLength(1);
    expect(st.inbox.filter((x) => x.id.startsWith(`fu:${f.sourceEventId}`))).toHaveLength(1);
    expect(dms()).toHaveLength(1);
    expect(followView(st, f.sourceEventId)?.follow.sourceEventId).toBe(f.sourceEventId);
  });

  it('같은 시드 · 다른 답 → 효과와 다음 아침 카드가 다름', () => {
    const base = newGame(11, F.memberIds, R, F); // 빠른 시작: 기능이 모두 열림 · 0일째(첫 7일)
    const m = base.members[0]!.id;
    const st0 = runTask(base, 'pr_fan', 'live', [m], 'botch');
    const f = fuOf(st0)[0]!;
    expect(f.eligibleChannel).toBe('public');
    expect(f.report).toBeNull(); // SNS가 열린 판은 사내 기록 대신 기존 신호
    chatPulse(st0, R);
    drawChat(st0, 'slot', R, {}, 'slot:t');
    const id = `fu:${f.sourceEventId}:dm`;
    expect(st0.chat!.threads.some((t) => t.id === id)).toBe(true);
    const out = (['cover', 'review'] as const).map((opt) => {
      const st = clone(st0);
      st.minute = 23 * 60;
      expect(replyChat(st, id, opt, R)).toBe(true);
      const rel = { ...st.rel.mgr[m]! };
      const mental = st.members[0]!.state.mental;
      night(st);
      const card = st.hand!.cards.find((c) => c.follow === f.sourceEventId);
      return { rel, mental, card: card?.task, reply: fuOf(st)[0]!.reply };
    });
    expect(out[0]!.reply).toBe('cover');
    expect(out[1]!.reply).toBe('review');
    expect(out[0]!.card).toBe('care_talk');
    expect(out[1]!.card).toBe('pr_statement');
    expect(out[0]!.mental !== out[1]!.mental || out[0]!.rel.rapport !== out[1]!.rel.rapport).toBe(true);
  });

  it('답 칸 · 사람 상한 안에서만: 후속 톡이 몫을 넘지 않음', () => {
    const base = newGame(12, F.memberIds, R, F);
    let st = base;
    for (const id of base.members.map((m) => m.id)) {
      st = runTask(st, 'train_solo', 'vocal', [id], 'fail');
      st.phase = 'morning'; st.queue = []; st.running = null;
    }
    chatPulse(st, R);
    for (let i = 0; i < 4; i++) drawChat(st, 'slot', R, {}, `slot:${i}`);
    const ch = st.chat!;
    expect(ch.count).toBeLessThanOrEqual(ch.quota);
    expect(ch.replyable).toBeLessThanOrEqual(ch.maxReply);
    const fus = ch.threads.filter((t) => t.tpl.startsWith('fu:'));
    expect(fus.length).toBe(1); // 첫 7일: 선택 대응 톡은 하루 하나
  });

  it('사소한 실패는 단순 기록만 — 메일 · 톡 · 카드 없음', () => {
    const base = newGame(13, F.memberIds, R, F);
    const st = runTask(base, 'ext_meeting', 'small', [], 'fail');
    const f = fuOf(st)[0]!;
    expect(f.tier).toBe('log');
    expect(f.card).toBe('-');
    chatPulse(st, R);
    drawChat(st, 'slot', R, {}, 'slot:t');
    expect((st.chat?.threads ?? []).some((t) => t.tpl.startsWith('fu:'))).toBe(false);
    night(st);
    expect(st.hand!.cards.some((c) => c.follow)).toBe(false);
    expect(followPending(st)).toHaveLength(0);
  });

  it('대응 카드로 한 업무는 대응 완료로 표시되고 새 연쇄를 만들지 않음', () => {
    const base = newGame(14, F.memberIds, R, F);
    const m = base.members[0]!.id;
    const st = runTask(base, 'pr_fan', 'live', [m], 'botch');
    night(st);
    const card = st.hand!.cards.find((c) => c.follow)!;
    expect(card).toBeTruthy();
    const f = fuOf(st)[0]!;
    // 카드 업무를 그대로 걸어 돌림(어떤 판정이든)
    expect(enqueue(st, card.task, card.approach!, card.members, R)).toBeNull();
    st.queue[0]!.card = card.uid;
    startRun(st);
    advance(st, 24 * 60, R);
    expect(fuOf(st).find((x) => x.sourceEventId === f.sourceEventId)!.resolved).toBe(true);
    expect(fuOf(st).filter((x) => x.tier === 'must')).toHaveLength(1);
  });

  it('미처리 후속 톡은 밤에 알림(강제 아님)', () => {
    const base = newGame(15, F.memberIds, R, F);
    const m = base.members[0]!.id;
    const st = runTask(base, 'pr_fan', 'live', [m], 'botch');
    chatPulse(st, R);
    drawChat(st, 'slot', R, {}, 'slot:t');
    st.phase = 'night';
    const p = followPending(st);
    expect(p.some((x) => x.what === 'dm' && x.tier === 'must')).toBe(true);
    expect(p[0]!.label).not.toMatch(/[0-9]/);
  });
});

describe('개발자 도구', () => {
  it('후속 톡 시험: 대실패 기록 + 톡 하나', async () => {
    const { devFollow } = await import('../src/core/followup');
    const st = newGame(16, F.memberIds, R, F);
    chatPulse(st, R);
    const f = devFollow(st, R)!;
    expect(f.actualGrade).toBe('botch');
    expect(f.tier).toBe('must');
    expect(st.chat!.threads.filter((t) => t.id === `fu:${f.sourceEventId}:dm`)).toHaveLength(1);
  });
});
