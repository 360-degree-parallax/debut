import { expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { ensureFeed, trendsView } from '../src/core/feed';
import { trendFeed } from '../src/core/pulse-stream';
import { recordSource, revision, submitReview } from '../src/core/wordReview';
import data from '../data/feed.json';

const uid = 'draft:word';

it('고쳐 올린 글은 「본인 글」 낱말에 신호 하나만 더해 순위가 두 번 오르지 않는다', () => {
  const s = newTestGame(8), m = s.members[0]!;
  ensureFeed(s, R).tasks.push({ uid, item: 40, member: m.id, kind: 'draft', status: 'open', chosen: null, day: s.day + 1 });
  const word = data.keywords.draft_ok.replace('{이름}', m.name);
  expect(data.keywords.draft_fix).toBe(data.keywords.draft_ok);
  recordSource(s, 'video', 2);
  const before = s.feed!.signals.length;
  expect(submitReview(s, R, uid, revision(s, uid)!, 'fix', { index: 6, source: 'video' })).toBeNull();

  const mine = s.feed!.signals.slice(before).filter((g) => g.members[0] === m.id && data.keywords[g.kind as keyof typeof data.keywords] === data.keywords.draft_ok);
  expect(mine.map((g) => g.kind)).toEqual(['draft_fix']);
  expect(trendsView(s, R).filter((t) => t.word === word)).toHaveLength(1);
  const rows = trendFeed(s, R).filter((t) => t.word === word);
  expect(rows).toHaveLength(1);
  expect(rows[0]!.posts).toBe(rows[0]!.items.length);
  expect(new Set(rows[0]!.items.map((i) => i.kind + i.id)).size).toBe(rows[0]!.items.length);
});
