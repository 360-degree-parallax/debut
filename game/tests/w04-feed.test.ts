// W04 소식(codex-ui-wireframes §W04): 안 읽은 수 · 다시 그려도 숫자 그대로 · 실제 근원 연결 · 소셜 전 기록은 내부 · 멤버 순위 없음.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { advance, endDay, enqueue, startRun } from '../src/core/day';
import { addSignal, feedBadge, feedOpen, feedUnread, hotView, mailMeta, pulseView, seenTab, trendsView } from '../src/core/feed';
import { incidentDef } from '../src/core/incidents';
import type { GameState, Grade } from '../src/core/model';
import { confirmTeam, finishPrologue, newOpeningGame, togglePick } from '../src/core/opening';
import { deserialize, serialize } from '../src/core/save';
import { act, newTestGame } from '../src/game';

const clone = (st: GameState) => deserialize(serialize(st));
afterEach(() => vi.restoreAllMocks());

function opening(day: number, seed = 5): GameState {
  const st = newOpeningGame(seed, R, F);
  finishPrologue(st, '한결', 'f', 'nerve', R);
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) togglePick(st, c.member.id, R);
  expect(confirmTeam(st, R, F).error).toBeNull();
  while (st.day < day) { st.phase = 'night'; endDay(st, R, F); }
  return st;
}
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

describe('W04 PULSE · BUZZ 숫자는 다시 그려도 그대로', () => {
  it('같은 상태에서 몇 번을 불러도 · 저장했다 불러와도 같은 글 · 같은 좋아요 · 댓글 · 추천(난수 없음)', () => {
    const spy = vi.spyOn(Math, 'random').mockImplementation(() => { throw new Error('Math.random 쓰임'); });
    const st = newTestGame(11);
    for (let i = 0; i < 3; i++) { act.start(st); act.finishAll(st); act.endDay(st); }
    act.feed.post(st, 'group', 'bright', 'evening');
    st.minute += 90; // 공개 직후(곡선 중간)
    const snap = () => JSON.stringify([pulseView(st, R, 50), hotView(st, R), trendsView(st, R)]);
    const first = snap();
    expect(pulseView(st, R).length).toBeGreaterThan(0);
    for (let i = 0; i < 5; i++) expect(snap()).toBe(first);
    const back = deserialize(serialize(st));
    expect(JSON.stringify([pulseView(back, R, 50), hotView(back, R), trendsView(back, R)])).toBe(first);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('W04 안 읽은 수는 실제로 센다', () => {
  it('새 글 · BUZZ는 칸을 열기 전까지 세고, 열면 0 · 내가 올린 공식 글은 안 셈', () => {
    const st = newTestGame(12);
    expect(feedUnread(st)).toEqual({ posts: 0, buzz: 0 });
    for (let i = 0; i < 3; i++) { act.start(st); act.finishAll(st); act.endDay(st); }
    const u = feedUnread(st);
    expect(u.posts + u.buzz).toBeGreaterThan(0);
    expect(feedBadge(st)).toBeGreaterThanOrEqual(u.posts + u.buzz);
    const before = st.feed!.posts.length;
    act.feed.post(st, 'group', 'plain', 'night');
    expect(st.feed!.posts.length).toBe(before + 1);
    expect(feedUnread(st).posts).toBe(u.posts); // 공식 글은 안 셈
    seenTab(st, 'pulse'); seenTab(st, 'buzz');
    expect(feedUnread(st)).toEqual({ posts: 0, buzz: 0 });
    expect(clone(st).feed!.seen).toEqual(st.feed!.seen); // 저장해도 유지
  });
});

describe('W04 실제 근원 연결', () => {
  it('업무 결과로 생긴 신호는 그 결과 id(후속 기록 sourceEventId)를 가리킴 · 근원 없는 글은 연결 없음', () => {
    const base = newTestGame(21);
    expect(feedOpen(base, R)).toBe(true);
    const m = base.members[0]!.id;
    let st = base;
    for (let s = 1; s < 3000; s++) {  // 공개 활동이 대성공으로 나오는 난수를 찾아 실제 흐름(act)으로 돌림
      st = clone(base); st.rng = s;
      expect(act.enqueue(st, 'pr_fan', 'live', [m])).toBeNull();
      act.start(st); act.finishAll(st);
      if (st.results.at(-1)?.roll?.grade === 'great') break;
    }
    expect(st.results.at(-1)?.roll?.grade).toBe('great');
    const f = st.followups?.list.at(-1);
    const sig = st.feed!.signals.find((x) => x.src);
    expect(sig?.src).toMatchObject({ kind: 'task', id: st.results.at(-1)!.id });
    if (f) expect(sig!.src!.id).toBe(f.sourceEventId);
    const pv = pulseView(st, R, 50), hv = hotView(st, R);
    for (const v of [...pv, ...hv]) if (v.src) expect(v.src.label.length).toBeGreaterThan(0);
    // 근원이 없는 신호(addSignal만)의 글은 연결 없음
    const st2 = newTestGame(22);
    addSignal(st2, R, 'censor', [st2.members[0]!.id]);
    expect(st2.feed!.signals.every((x) => !x.src)).toBe(true);
    expect(hotView(st2, R).every((h) => h.src === null)).toBe(true);
  });

  it('사건 답으로 생긴 신호는 사건 uid를 가리킴', () => {
    const st = newTestGame(23);
    const m = st.members[0]!.id;
    addSignal(st, R, 'rumor', [m], null, {}, { kind: 'incident', id: 'inc-x', label: '시험' });
    const h = hotView(st, R);
    expect(h.some((x) => x.src?.id === 'inc-x' && x.members.length === 1)).toBe(true);
  });
});

describe('W04 소셜 전 기록은 내부 보고', () => {
  it('SNS가 열리기 전 후속 사내 기록은 메일(사내 기록)로만 — PULSE · BUZZ에는 아무것도 없음', () => {
    let st = opening(1);
    expect(feedOpen(st, R)).toBe(false);
    st = runTask(st, 'pr_fan', 'live', [st.members[0]!.id], 'botch');
    expect(st.feed?.posts ?? []).toHaveLength(0);
    expect(st.feed?.buzz ?? []).toHaveLength(0);
    expect(pulseView(st, R)).toHaveLength(0);
    expect(feedUnread(st)).toEqual({ posts: 0, buzz: 0 });
    const mail = st.inbox.find((x) => x.id.startsWith('fu:') && x.id.endsWith(':report'));
    expect(mail).toBeTruthy();
    const meta = mailMeta(st, mail!);
    expect(meta.record).toBe(true);
    expect(meta.src?.id).toBe(st.followups!.list[0]!.sourceEventId);
    expect(meta.answer).toBeNull();
  });

  it('선택지가 달린 연락은 답 필요 · 기한, 답한 뒤엔 답함', () => {
    const st = newTestGame(31);
    let found = false;
    for (let i = 0; i < 12 && !found; i++) {
      act.start(st); act.finishAll(st);
      const inc = st.incidents.find((x) => x.status === 'open');
      if (inc) {
        const msg = st.inbox.find((x) => x.incident === inc.uid)!;
        const meta = mailMeta(st, msg);
        expect(meta.answer).toBe('need');
        expect(meta.deadline).toBe(inc.deadline);
        act.choose(st, inc.uid, incidentDef(inc.id)!.options[0]!.id);
        expect(mailMeta(st, msg).answer).toBe('done');
        expect(mailMeta(st, msg).deadline).toBeNull();
        found = true;
      }
      act.endDay(st);
    }
    expect(found).toBe(true);
  });

  it('트렌드 키워드는 실제 신호에서만(멤버 이름으로 메우지 않음) · 멤버별 순위 값이 없음', () => {
    const st = newTestGame(41);
    expect(trendsView(st, R)).toEqual([]);
    const t = JSON.stringify([pulseView(st, R), hotView(st, R), trendsView(st, R)]);
    expect(t).not.toMatch(/rank|순위/);
  });
});

describe('U11 브리핑 피드: 글 · BUZZ에 시각과 안 읽음 표시', () => {
  it('pulseView · hotView의 안 읽음 수가 feedUnread와 맞고, 시각(at)은 지금 이전 · 칸을 열면 모두 읽음', () => {
    const st = newTestGame(12);
    for (let i = 0; i < 3; i++) { act.start(st); act.finishAll(st); act.endDay(st); }
    act.feed.post(st, 'group', 'plain', 'night'); // 내 공식 글은 안 읽음에 안 셈
    const now = st.day * 1440 + st.minute;
    const posts = pulseView(st, R, 50), hot = hotView(st, R);
    const u = feedUnread(st);
    expect(posts.filter((p) => p.unread).length).toBe(u.posts);
    expect(posts.some((p) => p.kind === 'official' && p.unread)).toBe(false);
    expect(new Set(hot.filter((h) => h.unread).map((h) => h.title)).size).toBeLessThanOrEqual(u.buzz); // 핫게는 위 5개만 보임
    expect(posts.every((p) => typeof p.at === 'number') && hot.every((h) => h.at <= now)).toBe(true);
    expect(u.posts + u.buzz).toBeGreaterThan(0);
    seenTab(st, 'pulse'); seenTab(st, 'buzz');
    expect(pulseView(st, R, 50).some((p) => p.unread)).toBe(false);
    expect(hotView(st, R).some((h) => h.unread)).toBe(false);
  });
});
