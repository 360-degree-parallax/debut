// DEC-199 카드 검수: 메모 세 장 중 한 장을 글의 구절에 가져다 놓음. 맞고 틀림은 기존 근거(words · evidence) 그대로.
import data from '../../data/feed.json';
import type { GameState } from './model';
import { bibleEntry, approvedRevision } from './feed';
import { availableSources, recordSource, reviewWords, type Proof, type Source } from './wordReview';

const hash = (text: string) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const openDraft = (s: GameState, uid: string) => s.feed?.tasks.find((x) => x.uid === uid && x.kind === 'draft' && x.status === 'open');

/** 이 글의 근거 메모 id. 고칠 곳 없는 글이면 undefined. */
function answer(s: GameState, uid: string): string | undefined {
  const t = openDraft(s, uid);
  if (!t) return;
  if (t.cutId) return approvedRevision(t.cutId) ? bibleEntry(t.cutId)?.evidence : undefined;
  const d = data.drafts[t.item];
  return d?.words?.length ? d.evidence : undefined;
}

/** 메모 세 장. 근거 메모가 있으면 꼭 넣고, 같은 글은 다시 열어도 같은 세 장 · 같은 순서. */
export function reviewCards(s: GameState, uid: string): Source[] {
  const all = availableSources(s).slice().sort((a, b) => hash(uid + a.id) - hash(uid + b.id));
  const right = all.find((c) => c.id === answer(s, uid));
  const picked = right ? [right, ...all.filter((c) => c !== right).slice(0, 2)] : all.slice(0, 3);
  return picked.sort((a, b) => hash(a.id + uid) - hash(b.id + uid));
}

/**
 * 메모를 구절(어절 start 이상 end 미만)에 놓음. 맞으면 근거를 수첩에 적고 게시에 쓸 proof를 돌려줌.
 * 틀리면 null — 벌은 없고 횟수만 셈(두 번 넘게 틀린 글은 연속 성공에 안 들어감).
 */
export function dropCard(s: GameState, uid: string, cardId: string, start: number, end: number): Proof | null {
  const t = openDraft(s, uid);
  const card = availableSources(s).find((c) => c.id === cardId);
  if (!t || !card) return null;
  let index: number | null = null;
  if (cardId === answer(s, uid)) {
    if (t.cutId) index = -2;
    else {
      const d = data.drafts[t.item]!;
      const words = reviewWords(d.text);
      for (let i = start; i < end; i++) {
        if (d.topic === 'word:2' && i < 4) continue;
        if (d.words!.includes(words[i]?.replace(/[.?!,…]+$/u, '') ?? '')) { index = i; break; }
      }
    }
  }
  if (index === null) { t.misses = (t.misses ?? 0) + 1; return null; }
  recordSource(s, card.id, card.key);
  return { index, source: card.id };
}
