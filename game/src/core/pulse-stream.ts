// DEC-199 PULSE 한 줄기: 글 · 팬 커뮤니티 글 · 기사를 시간순으로. 트렌드와 글의 연결은 같은 신호(FeedSignal id)만 씀.
import data from '../../data/feed.json';
import type { GameState } from './model';
import type { Rules } from './config';
import { buzzBoard, feedView, trendsView, type PostView } from './feed';
import { scoopList, type Article } from './scoop';
import { rivalOpen } from './life/nova';

type Buzz = ReturnType<typeof buzzBoard>[number];
export type StreamItem =
  | { kind: 'post'; id: string; at: number; post: PostView }
  | { kind: 'buzz'; id: string; at: number; buzz: Buzz }
  | { kind: 'news'; id: string; at: number; article: Article };

const minuteOf = (s: GameState) => s.day * 1440 + s.minute;

export function newsItems(s: GameState): StreamItem[] {
  return scoopList(s).map((article) => ({ kind: 'news' as const, id: article.message.id, at: article.message.day * 1440 + article.message.minute, article }))
    .filter((x) => x.at <= minuteOf(s) && (!x.id.startsWith('nova:') || rivalOpen(s, x.article.message.day))); // 라이벌 소식은 우리 데뷔 뒤 것만
}

export function streamItems(s: GameState, R: Rules, social: boolean, limit = 60): StreamItem[] {
  const posts: StreamItem[] = social ? feedView(s, R, 'all', limit).map((post) => ({ kind: 'post', id: post.id, at: post.at, post })) : [];
  const talk: StreamItem[] = social ? buzzBoard(s, R).map((buzz) => ({ kind: 'buzz', id: buzz.id, at: buzz.at, buzz })) : [];
  return [...posts, ...talk, ...newsItems(s)].sort((a, b) => b.at - a.at).slice(0, limit);
}

export interface Trend { word: string; members: string[]; items: StreamItem[]; posts: number; news: number }

/** 실시간 트렌드 5줄. 순위 · 낱말은 trendsView 그대로, 딸린 글은 그 낱말을 만든 신호에서 나온 것만. */
export function trendFeed(s: GameState, R: Rules): Trend[] {
  const all = streamItems(s, R, true, 200);
  const signals = new Map((s.feed?.signals ?? []).map((g) => [g.id, g]));
  const nameOf = (id: string | null) => s.members.find((m) => m.id === id)?.name ?? '';
  const keywords = data.keywords as Record<string, string>;
  // 낱말 틀({이름} · {그룹} 등)은 trendsView가 채우므로, 신호 쪽은 종류와 멤버 이름이 낱말에 맞는지로 묶음
  const fits = (kind: string, member: string | null, word: string) => {
    const tpl = keywords[kind];
    if (!tpl) return false;
    const re = new RegExp('^' + tpl.split(/\{[^}]+\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');
    return re.test(word) && (!tpl.includes('{이름}') || word.includes(nameOf(member)));
  };
  const signalOf = (item: StreamItem) => {
    if (item.kind === 'post') { const p = s.feed?.posts.find((x) => x.id === item.id); return p ? p.sigId ?? p.signal : null; }
    if (item.kind === 'buzz') return s.feed?.buzz.find((x) => x.id === item.id)?.signal ?? null;
    return null;
  };
  return trendsView(s, R).slice(0, 5).map((t) => {
    const ids = new Set([...signals.values()].filter((g) => fits(g.kind, g.members[0] ?? null, t.word)).map((g) => g.id));
    const items = all.filter((item) => {
      if (item.kind !== 'news') { const sig = signalOf(item); return !!sig && ids.has(sig); }
      // 기사: 같은 사건(uid)에서 나왔거나, 같은 날 같은 종류의 알림 기사
      return [...ids].some((id) => {
        const g = signals.get(id)!;
        return (g.src?.kind === 'incident' && item.article.message.incident === g.src.id)
          || (item.id.startsWith('feed:news:' + g.kind + ':') && item.article.message.day === g.day);
      });
    });
    return { word: t.word, members: t.members, items, posts: items.filter((x) => x.kind !== 'news').length, news: items.filter((x) => x.kind === 'news').length };
  });
}
