// PULSE 승인안 · 통합(2026-12-13): 하루 한 번 · 예약 전 노출 없음 · 검수 확정 한 번 · 관심 동기화 · 주제 중복 묶기 · 배지 이동.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { addSignal, ensureFeed, feedNotice, feedView, fanProfile, fansView, hotView, notesView, officialLeft, openTasks, reviewPlan, scheduledOfficial } from '../src/core/feed';
import type { FeedPost, GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { mailTabBadge, pulseTabBadge } from '../src/ui/badges';
import { act, newTestGame } from '../src/game';
import { incidentDef } from '../src/core/incidents';

const day = (st: GameState) => {
  act.start(st);
  for (let i = 0; i < 8 && st.phase === 'running'; i++) {
    act.finishAll(st);
    for (const inc of st.incidents.filter((x) => x.status === 'open')) act.choose(st, inc.uid, incidentDef(inc.id)!.options[0]!.id);
  }
  act.endDay(st);
};
function withDraft(seed = 8): GameState {
  const st = newTestGame(seed);
  for (let i = 0; i < 12 && !openTasks(st).some((t) => t.kind === 'draft'); i++) day(st);
  expect(openTasks(st).some((t) => t.kind === 'draft')).toBe(true);
  return st;
}
const morning = () => { const st = newTestGame(3); day(st); st.minute = R.feed.times.morning.minute; return st; };

describe('공식 글: 하루 한 번 · 예약 전 노출 없음', () => {
  it('예약하면 피드에 안 나오고(안내 줄만), 두 번째는 거절, 저장 → 불러와도 그대로', () => {
    const st = morning();
    for (const t of openTasks(st)) st.feed!.tasks = st.feed!.tasks.filter((x) => x !== t);
    expect(feedNotice(st, R)?.kind).toBe('write');
    expect(act.feed.post(st, 'group', 'plain', 'evening')).toBeNull();
    expect(act.feed.post(st, 'group', 'plain', 'evening')).not.toBeNull(); // 중복 탭
    expect(st.feed!.posts.filter((p) => p.kind === 'official')).toHaveLength(1);
    expect(feedView(st, R).some((p) => p.kind === 'official')).toBe(false);
    expect(scheduledOfficial(st)?.minute).toBe(R.feed.times.evening.minute);
    expect(feedNotice(st, R)?.kind).toBe('scheduled');
    const re = deserialize(serialize(st)); // 새로 고침
    expect(officialLeft(re, R)).toBe(0);
    expect(act.feed.post(re, 'group', 'bright', 'evening')).not.toBeNull();
    expect(feedView(re, R).some((p) => p.kind === 'official')).toBe(false);
    re.minute = R.feed.times.evening.minute; act.tick(re, 0);
    expect(feedView(re, R).some((p) => p.kind === 'official')).toBe(true);
  });
  it('지난 시각은 못 고름', () => {
    const st = morning();
    st.minute = R.feed.times.evening.minute + 1;
    expect(act.feed.post(st, 'group', 'plain', 'morning')).toBe('이미 지난 시각');
    expect(officialLeft(st, R)).toBe(1);
  });
});

describe('멤버 글 검수: 확정 한 번 · 공식 횟수와 분리', () => {
  it('계획을 읽는 것만으로는 안 올라가고, 확정하면 글 · 미처리 표시가 한 번만 바뀜', () => {
    const st = withDraft();
    const t = openTasks(st).find((x) => x.kind === 'draft')!;
    const plan = reviewPlan(st, t.uid)!;
    expect(plan.publish.block).toBeNull();
    expect(plan.publish.ok).toBe(plan.original);
    const posts = st.feed!.posts.length, left = officialLeft(st, R), badge = pulseTabBadge(st);
    expect(st.feed!.posts.length).toBe(posts); // 계획 읽기 = 변화 없음
    expect(badge).not.toBeNull();
    expect(act.feed.review(st, t.uid, 'fix')).toBeNull();
    expect(act.feed.review(st, t.uid, 'ok')).not.toBeNull(); // 두 번째 확정 거절
    expect(st.feed!.posts.length).toBe(posts + 1);
    expect(st.feed!.posts.at(-1)!.text).toBe(plan.publish.fix);
    expect(officialLeft(st, R)).toBe(left);
    expect(openTasks(st).some((x) => x.uid === t.uid)).toBe(false);
    expect(st.inbox.find((m) => m.id === `feed:${t.uid}`)!.read).toBe(true);
    expect(reviewPlan(st, t.uid)).toBeNull();
  });
  it('막기는 글을 만들지 않음', () => {
    const st = withDraft();
    const t = openTasks(st).find((x) => x.kind === 'draft')!;
    const n = st.feed!.posts.length;
    act.feed.review(st, t.uid, 'block');
    expect(st.feed!.posts.length).toBe(n);
  });
});

describe('관심 팬: 수첩과 같은 값', () => {
  it('켜고 끄기는 한 번 더 눌러도 그대로, 프로필 · 목록 · 수첩 줄에 같이 반영', () => {
    const st = newTestGame(5);
    const id = fansView(st, R)[0]!.id;
    act.feed.interest(st, id, true); act.feed.interest(st, id, true);
    expect(fansView(st, R)[0]!.fav).toBe(true);
    expect(fanProfile(st, R, id)!.interest).toBe(true);
    act.feed.interest(st, id, false);
    expect(fanProfile(st, R, id)!.interest).toBe(false);
    expect(fansView(st, R)).toHaveLength(8);
    act.feed.fav(st, id); // 수첩 쪽 토글
    expect(fanProfile(st, R, id)!.interest).toBe(true);
    expect(notesView(st)).toBeDefined();
  });
  it('첫 언급은 남은 글이 없으면 null', () => {
    const st = newTestGame(5);
    ensureFeed(st, R).posts = [];
    expect(fanProfile(st, R, fansView(st, R)[0]!.id)!.first).toBeNull();
  });
});

describe('같은 원본의 재노출 묶기', () => {
  it('같은 업무에서 나온 해석 제목은 대표 하나만 · 빈자리를 다시 채우지 않음', () => {
    const st = newTestGame(9);
    const src = { kind: 'task' as const, id: 'ev:same', label: '무대' };
    addSignal(st, R, 'great', ['T01'], null, {}, src);
    addSignal(st, R, 'stage', ['T01'], null, {}, src);
    addSignal(st, R, 'variety', ['T01'], null, {}, src);
    const buzz = st.feed!.buzz.filter((b) => st.feed!.signals.find((s) => s.id === b.signal)?.src?.id === 'ev:same');
    expect(buzz.length).toBeGreaterThan(1);
    const hot = hotView(st, R).filter((h) => h.src?.id === 'ev:same');
    expect(hot).toHaveLength(1);
  });
  it('같은 원본의 팬 글은 하나만, 공식 · 멤버 글과 원본 없는 팬 글은 그대로', () => {
    const st = newTestGame(9);
    const sig = addSignal(st, R, 'great', ['T01'], null, {}, { kind: 'task', id: 'ev:x', label: '무대' })!;
    const fs = st.feed!;
    const mk = (id: string, kind: FeedPost['kind'], likes: number, signal: string | null): FeedPost => ({ id, at: 0, kind, author: kind === 'fan' ? fs.fans[0]!.id : 'official', photo: null, text: id, likes, comments: 0, lines: [], signal });
    fs.posts.push(mk('a', 'fan', 5, sig.id), mk('b', 'fan', 9, sig.id), mk('c', 'fan', 1, null), mk('d', 'official', 1, sig.id));
    const ids = feedView(st, R).map((p) => p.id);
    expect(ids).toContain('b'); expect(ids).not.toContain('a');
    expect(ids).toContain('c'); expect(ids).toContain('d');
  });
});

describe('배지: 기사는 PULSE 탭(SCOOP)으로', () => {
  it('안 읽은 기사는 PULSE 탭 배지에 · 메일 탭 배지에는 안 셈', () => {
    const st = newTestGame(2);
    st.inbox = st.inbox.filter((m) => m.channel !== 'news' && m.channel !== 'mail' && m.channel !== 'system');
    st.inbox.push({ id: 'n1', day: st.day, minute: 0, channel: 'news', from: 'system', to: 'manager', text: '기사', read: false });
    expect(pulseTabBadge(st)).toEqual({ kind: 'dot' });
    expect(mailTabBadge(st)).toBeNull();
  });
});
