// PULSE 계정의 팔로우 관계와 수(DEC-380). 공개 기록만 읽고, 난수 · 숨김 값은 쓰지 않는다.
import table from '../../data/pulse-follows.json';
import type { Rules } from './config';
import { fansView, followers, reactions } from './feed';
import { extras, identity, lineAuthor } from './pulseStories';
import type { GameState } from './model';

export const OFFICIAL = 'official';
const FOLLOWS = table.fans as Record<string, string[]>;
const now = (s: GameState) => s.day * 1440 + s.minute;
const isMember = (s: GameState, id: string) => s.members.some((m) => m.id === id);

/** 계정의 공식 · 멤버 글 수와 좋아요 합(지금 목록 + 밀려난 글). */
export function accountReach(s: GameState, R: Rules, id: string): { posts: number; likes: number } {
  const t = now(s), old = s.feed?.reach?.[id];
  let posts = old?.posts ?? 0, likes = old?.likes ?? 0;
  for (const p of s.feed?.posts ?? []) {
    if (p.at > t || p.rx?.pending || p.kind === 'fan') continue;
    if ((p.kind === 'member' ? p.author : OFFICIAL) !== id) continue;
    posts += 1; likes += reactions(p, 'likes', t, R);
  }
  return { posts, likes };
}

/** 멤버 팔로워. 공식 팔로워 안에서, 그 멤버의 공개 글이 쌓일수록 늘어난다. */
export function memberFollowers(s: GameState, R: Rules, id: string): number {
  const c = R.feed.memberFollowers, r = accountReach(s, R, id);
  const score = r.posts * c.postWeight + r.likes;
  const own = ((Number(id.slice(1)) * 37) % 11) * c.offset; // 글이 없을 때도 네 명이 같지 않게 하는 고정 차이
  return Math.round(followers(s, R) * Math.min(1, c.base + c.span * score / (score + c.half) + own));
}

/** 게임에 한 번이라도 보인 팬과 처음 보인 시각. 고정(팔로우 · 저장 기록)만 있는 팬은 시각 0. */
export function appearedFans(s: GameState): Map<string, number> {
  const out = new Map<string, number>(), t = now(s);
  const see = (id: string, at: number) => { const was = out.get(id); if (was === undefined || at < was) out.set(id, at); };
  for (const p of s.feed?.posts ?? []) {
    if (p.at > t || p.rx?.pending) continue;
    if (p.kind === 'fan') see(identity(s, p), p.at);
    p.lines.forEach((line, i) => {
      const at = p.replyAt?.[i] ?? p.at;
      const a = at <= t && lineAuthor(s, line);
      if (a) see(a.id, at);
    });
  }
  for (const id of [...extras(s), ...(s.feed?.storyFaves ?? []), ...(s.feed?.notes ?? []).map((n) => n.fan),
    ...(s.feed?.fans ?? []).filter((f) => f.fav).map((f) => f.id)]) if (!out.has(id)) out.set(id, 0);
  return out;
}

const awayFans = (s: GameState) => new Set((s.feed?.fans ?? []).filter((f) => f.stage === 'away').map((f) => f.id));

/** 팬이 팔로우하는 멤버(지금 팀에 있는 멤버만). */
export const fanMembers = (s: GameState, fan: string) => (FOLLOWS[fan] ?? []).filter((id) => isMember(s, id));

/** 이 계정(공식 · 멤버 · 팬)이 팔로우하는 계정 id. 순서: 공식 → 멤버. */
export function followingOf(s: GameState, account: string): string[] {
  const members = s.members.map((m) => m.id);
  if (account === OFFICIAL) return members;
  if (isMember(s, account)) return [OFFICIAL, ...members.filter((id) => id !== account)];
  return [OFFICIAL, ...fanMembers(s, account)];
}

/** 공식 · 멤버 계정의 팔로워: 이름이 있는 팬과 그 밖의 수. */
export function followersOf(s: GameState, R: Rules, account: string): { count: number; named: string[]; more: number } {
  const known = new Set(fansView(s, R).map((f) => f.id)), away = awayFans(s);
  const named = [...appearedFans(s)].filter(([id]) => known.has(id) && !away.has(id) && (account === OFFICIAL || fanMembers(s, id).includes(account)))
    .map(([id]) => id);
  // 팔로우한 팬을 앞에. 나머지는 처음 보인 순서.
  const fav = new Set(fansView(s, R).filter((f) => f.fav).map((f) => f.id));
  const seen = appearedFans(s);
  named.sort((a, b) => Number(fav.has(b)) - Number(fav.has(a)) || seen.get(a)! - seen.get(b)!);
  const accounts = s.members.length; // 팔로워에는 멤버 · 공식 계정도 있다(공식 = 멤버 넷, 멤버 = 공식 + 나머지 셋)
  const count = account === OFFICIAL ? followers(s, R) : memberFollowers(s, R, account);
  return { count, named, more: Math.max(0, count - named.length - accounts) };
}

/** 최근 7일 안에 처음 보인 팬(가장 새 둘까지). 기록으로 알 수 없으면 빈 목록. */
export function newFollowers(s: GameState, R: Rules, limit = 2): string[] {
  const known = new Set(fansView(s, R).map((f) => f.id)), away = awayFans(s), t = now(s);
  return [...appearedFans(s)].filter(([id, at]) => at > t - 7 * 1440 && known.has(id) && !away.has(id))
    .sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => id);
}
