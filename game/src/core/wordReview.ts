// 원고와 근거는 데이터에서 읽고, 수첩에는 다른 관찰 노트처럼 키와 날짜만 남긴다.
import data from '../../data/feed.json';
import sources from '../../data/review-sources.json';
import type { GameState } from './model';
import { ensureBook } from './todo';
import { reviewPlan, reviewDraft, type DraftChoice } from './feed';
import type { Rules } from './config';

export type Source = typeof sources[number];
export interface Proof { index: number; source: string }
export function availableSources(s: GameState) {
  return sources.filter(c => !c.member || s.members.some(m => m.id === c.member));
}
const key = (id: string) => 'review:' + id;
export function recorded(s: GameState, id: string) {
  return !!s.book?.notes.some(n => n.key === key(id));
}
export function recordSource(s: GameState, id: string, line: number) {
  const c = availableSources(s).find(x => x.id === id);
  if (!c || c.key !== line) return false;
  if (!recorded(s, id)) ensureBook(s).notes.push({ key: key(id), day: s.day });
  return true;
}
export function reviewWords(text: string) {
  return text.trim().split(/\s+/);
}
export function matches(s: GameState, uid: string, proof: Proof) {
  const t = s.feed?.tasks.find(x => x.uid === uid && x.kind === 'draft' && x.status === 'open');
  if (!t || t.cutId || !recorded(s, proof.source)) return false;
  const d = data.drafts[t.item];
  if (!d || d.evidence !== proof.source || !d.words?.length) return false;
  const word = reviewWords(d.text)[proof.index]?.replace(/[.?!,…]+$/u, '');
  return !!word && d.words.includes(word);
}

export function revision(s: GameState, uid: string) {
  const p = reviewPlan(s, uid);
  return p && JSON.stringify([p.memberId, p.deadlineDay, p.original, p.publish.fix, p.cutId]);
}

// 자동 정산·밸런스 시뮬레이션과 구분되는 플레이어 확정 경로.
export function submitReview(s: GameState, rules: Rules, uid: string, version: string, choice: DraftChoice, proof?: Proof) {
  const plan=reviewPlan(s,uid);
  if(plan&&plan.deadlineDay<s.day)return "검수 기한이 지났어요.";
  if (revision(s, uid) !== version) return '원고가 변경되었거나 이미 처리됐어요.';
  if (choice === 'fix' && (!proof || !matches(s, uid, proof))) return '수첩에서 근거를 먼저 대조해 주세요.';
  return reviewDraft(s, rules, uid, choice);
}

// 줄바꿈과 무관하게 단어의 원문 인덱스를 유지한다. 기존 한 줄 원고도 같은 방식으로 처리.
export function reviewLines(s: GameState, uid: string, original: string, fixed: string | null) {
  const task = s.feed?.tasks.find(t => t.uid === uid);
  const breaks = task && !task.cutId ? data.drafts[task.item]?.breaks : undefined;
  const words = reviewWords(original);
  const edges = [0, ...(breaks ?? []), words.length];
  return edges.slice(1).map((end, i) => {
    const start = edges[i]!;
    const prefix = words.slice(0, start).join(' ');
    const suffix = words.slice(end).join(' ');
    const replacement = fixed && fixed.startsWith(prefix) && fixed.endsWith(suffix)
      ? fixed.slice(prefix.length, fixed.length - suffix.length).trim() : null;
    return { start, end, replacement };
  });
}
