// DEC-199 카드 검수: 세 장 고정 · 근거 포함 · 오답은 벌 없음 · 연속 성공 사진 · 저장 왕복.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { ensureFeed, openTasks, reviewDraft } from '../src/core/feed';
import { dropCard, reviewCards } from '../src/core/review-cards';
import { reviewWords, revision, submitReview } from '../src/core/wordReview';
import { deserialize, serialize } from '../src/core/save';
import data from '../data/feed.json';
import bonus from '../data/pulse-bonus.json';
import photos from '../data/pulse-photos.json';
import { F, newTestGame } from '../src/game';
import { newGame } from '../src/core/setup';
import type { GameState } from '../src/core/model';

const item = data.drafts.findIndex((d) => d.topic === 'word:0');
function withTask(at = item, seed = 8): GameState {
  const st = newTestGame(seed);
  st.day = 10;
  const fs = ensureFeed(st, R);
  fs.tasks = [{ uid: 'draft:x', kind: 'draft', member: st.members[0]!.id, day: st.day, item: at, status: 'open', chosen: null }];
  return st;
}

describe('카드 검수', () => {
  it('메모 세 장에는 근거 메모가 꼭 있고 다시 열어도 같다', () => {
    const st = withTask();
    expect(openTasks(st)).toHaveLength(1);
    const cards = reviewCards(st, 'draft:x');
    expect(cards).toHaveLength(3);
    expect(cards.map((c) => c.id)).toContain('song');
    expect(reviewCards(deserialize(serialize(st)), 'draft:x').map((c) => c.id)).toEqual(cards.map((c) => c.id));
  });
  it('틀리면 횟수만 세고, 맞으면 고쳐 올릴 수 있다(경계심은 그대로)', () => {
    const st = withTask();
    const words = reviewWords(data.drafts[item]!.text).length;
    const wrong = reviewCards(st, 'draft:x').find((c) => c.id !== 'song')!;
    expect(dropCard(st, 'draft:x', wrong.id, 0, words)).toBeNull();
    expect(st.feed!.tasks[0]!.misses).toBe(1);
    const proof = dropCard(st, 'draft:x', 'song', 0, words)!;
    expect(proof.source).toBe('song');
    const id = st.members[0]!.id;
    const before = { ...st.rel.mgr[id]! }, popularity = st.group.popularity;
    expect(submitReview(st, R, 'draft:x', revision(st, 'draft:x')!, 'fix', proof)).toBeNull();
    expect(st.rel.mgr[id]!.guard).toBeLessThanOrEqual(before.guard);
    expect(st.rel.mgr[id]!.rapport).toBeGreaterThan(before.rapport);
    expect(st.group.popularity).toBeGreaterThan(popularity);
    expect(st.feed!.streak).toBe(1);
  });
  it('세 번 연속 성공하면 사진 한 장, 자동으로 올라간 글은 끊는다', () => {
    const st = withTask();
    for (let i = 0; i < 3; i++) {
      st.feed!.tasks = [{ uid: 'draft:' + i, kind: 'draft', member: 'T03', day: st.day, item: 0, status: 'open', chosen: null }];
      expect(reviewDraft(st, R, 'draft:' + i, 'ok')).toBeNull();
    }
    expect(st.feed!.bonusPhotos).toHaveLength(1);
    expect(st.feed!.streak).toBe(0);
    st.feed!.tasks = [{ uid: 'draft:a', kind: 'draft', member: 'T03', day: st.day, item: 0, status: 'open', chosen: null }];
    st.feed!.streak = 2;
    reviewDraft(st, R, 'draft:a', 'ok', true);
    expect(st.feed!.streak).toBe(0);
  });
  it('부탁한 멤버가 있는 글을 고쳐 세 번째 성공이면 그 멤버 사진을 준다', () => {
    const at = data.drafts.findIndex((d) => d.topic === 'word:2'); // 안준희가 부탁한 일
    const st = newGame(8, ['T01', 'T02', 'T03', 'T20'], R, F); // 첫 팀(안준희가 있는 팀)
    st.day = 10;
    ensureFeed(st, R).tasks = [{ uid: 'draft:x', kind: 'draft', member: 'T03', day: st.day, item: at, status: 'open', chosen: null }];
    st.feed!.streak = 2;
    const proof = dropCard(st, 'draft:x', 'sleep', 0, reviewWords(data.drafts[at]!.text).length)!;
    expect(submitReview(st, R, 'draft:x', revision(st, 'draft:x')!, 'fix', proof, 'selfie')).toBeNull();
    expect(bonus.members.T20).toContain(st.feed!.bonusPhotos![0]);
  });
  it('보상 사진은 사진첩의 소장 컷과 겹치지 않는다', () => {
    const sold = JSON.stringify(photos);
    for (const path of Object.values(bonus.members).flat()) expect(sold).not.toContain(path);
  });
});
