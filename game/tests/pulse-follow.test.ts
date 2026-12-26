// PULSE 계정(DEC-380): 팔로우 관계 · 팔로워 수 · 미등장 · 떠난 팬.
import { expect, it } from 'vitest';
import { act, newTestGame, R } from '../src/game';
import { ensureFeed, feedView, followers } from '../src/core/feed';
import { accountReach, appearedFans, followersOf, followingOf, memberFollowers, newFollowers, OFFICIAL } from '../src/core/pulse-follow';
import table from '../data/pulse-follows.json';
import stories from '../data/pulse-stories.json';
import type { FeedPost, GameState } from '../src/core/model';

const fresh = (): GameState => { const s = newTestGame(5); ensureFeed(s, R).posts = []; s.day = 20; return s; };
const post = (id: string, over: Partial<FeedPost> = {}): FeedPost =>
  ({ id, at: 1000, kind: 'member', author: 'T01', photo: null, text: '글', likes: 100, comments: 0, lines: [], signal: null, ...over });
const ids = (s: GameState) => s.members.map((m) => m.id);

it('팔로우 표의 팬과 멤버가 모두 있는 것', () => {
  const fans = new Set([...stories.fans.map((f) => f.id), 'bible:summer', 'bible:classmate', 'bible:morningcall']);
  for (const [fan, list] of Object.entries(table.fans)) {
    expect(fans, fan).toContain(fan);
    for (const id of list) expect(['T01', 'T02', 'T03', 'T20']).toContain(id);
  }
});

it('멤버는 공식과 나머지 멤버, 팬은 공식과 소개에 맞는 멤버를 팔로우한다', () => {
  const s = fresh(), m = ids(s);
  expect(followingOf(s, OFFICIAL)).toEqual(m);
  expect(followingOf(s, m[0]!)).toEqual([OFFICIAL, ...m.slice(1)]);
  expect(followingOf(s, 'fan_critic')).toEqual([OFFICIAL]);
  expect(followingOf(s, 'fan_all')).toEqual([OFFICIAL, ...(table.fans.fan_all).filter((id) => m.includes(id))]);
});

it('한 번도 나오지 않은 팬과 떠난 팬은 팔로워 목록에 없다', () => {
  const s = fresh(), fs = s.feed!;
  expect(followersOf(s, R, OFFICIAL).named).toEqual([]);
  fs.posts = [post('a', { kind: 'fan', author: 'fan_core' }), post('b', { kind: 'fan', author: 'fan_photo' }), post('later', { kind: 'fan', author: 'fan_skill', at: 999999 })];
  expect(followersOf(s, R, OFFICIAL).named.sort()).toEqual(['fan_core', 'fan_photo']);
  fs.fans.find((f) => f.id === 'fan_core')!.stage = 'away';
  const got = followersOf(s, R, OFFICIAL);
  expect(got.named).toEqual(['fan_photo']);
  expect(got.count).toBe(followers(s, R));
  expect(got.more).toBe(got.count - 1 - s.members.length);
  expect(newFollowers(s, R)).toEqual([]); // 7일이 지난 첫 등장
  s.day = 1;
  expect(newFollowers(s, R)).toContain('fan_photo');
  expect(appearedFans(s).has('fan_skill')).toBe(false);
});

it('멤버 팔로워는 공개 값만 읽고, 공식보다 크지 않고, 글이 밀려나도 줄지 않는다', () => {
  const s = fresh(), fs = s.feed!;
  const base = ids(s).map((id) => memberFollowers(s, R, id));
  expect(new Set(base).size).toBe(base.length);
  fs.posts = [post('a'), post('b', { author: ids(s)[1]!, likes: 10 })];
  const before = memberFollowers(s, R, 'T01');
  expect(before).toBeGreaterThan(base[0]!);
  expect(before).toBeLessThanOrEqual(followers(s, R));
  for (const m of s.members) { m.state.stamina = 1; m.state.mental = 1; }
  s.group.opinion = 0;
  expect(memberFollowers(s, R, 'T01')).toBe(before);
  // 목록이 가득 차 오래된 글이 밀려나도 수는 남는다
  fs.posts = [post('old'), ...Array.from({ length: R.feed.keep.posts - 1 }, (_, i) => post('x' + i, { kind: 'fan', author: 'fan_core' }))];
  const reach = accountReach(s, R, 'T01'), was = memberFollowers(s, R, 'T01');
  s.minute = 600;
  expect(act.feed.post(s, 'group', 'plain', 'evening')).toBeNull();
  expect(fs.posts.some((p) => p.id === 'old')).toBe(false);
  expect(accountReach(s, R, 'T01')).toEqual(reach);
  expect(memberFollowers(s, R, 'T01')).toBe(was);
});

it('팔로우를 켜면 「팔로잉」에 그 팬의 글이 모인다', () => {
  const s = fresh(), fs = s.feed!;
  fs.posts = [post('a', { kind: 'fan', author: 'fan_core' })];
  expect(feedView(s, R, 'fav')).toEqual([]);
  act.feed.interest(s, 'fan_core', true);
  expect(feedView(s, R, 'fav').map((p) => p.id)).toEqual(['a']);
});
