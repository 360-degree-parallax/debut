import { it, expect } from 'vitest';
import { newTestGame, R } from '../src/game';
import { feedNight, ensureFeed } from '../src/core/feed';
import { serialize, deserialize } from '../src/core/save';
import data from '../data/feed.json';

it('일주일 이내 같은 작성자의 검수 원고가 다시 뽑히면 다른 원고를 고른다', () => {
  const s = newTestGame(31);
  s.day = 15;
  s.phase = 'night';
  const fs = ensureFeed(s, R);
  fs.lastDraft = null;
  const before = serialize(s);
  feedNight(s, R);
  const first = fs.tasks.find(t => t.kind === 'draft' && t.day === 16)!;
  expect(first).toBeDefined();
  expect(first.cutId).toBeFalsy();
  const again = deserialize(before);
  ensureFeed(again, R).tasks.push({...first, day:12,uid:'previous',status:'done'});
  const loaded = deserialize(serialize(again));
  feedNight(loaded, R);
  const second = loaded.feed!.tasks.find(t => t.kind === 'draft' && t.day === 16)!;
  expect(second.member).toBe(first.member);
  expect(data.drafts[second.item]!.text).not.toBe(data.drafts[first.item]!.text);
});
