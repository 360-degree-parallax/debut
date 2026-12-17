// 원고와 근거는 데이터에서 읽고, 수첩에는 다른 관찰 노트처럼 키와 날짜만 남긴다.
import data from '../../data/feed.json';
import sources from '../../data/review-sources.json';
import type { GameState } from './model';
import { ensureBook } from './todo';
import { privateDraft, openTasks, approvedRevision, bibleEntry, reviewPlan, reviewDraft, type DraftChoice } from './feed';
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
  if (!t || !recorded(s, proof.source)) return false;
  if(t.cutId)return proof.index===-2 && bibleEntry(t.cutId)?.evidence===proof.source && !!approvedRevision(t.cutId);
  const d = data.drafts[t.item];
  if (!d || d.evidence !== proof.source || !d.words?.length) return false;
  if (d.topic === "word:2" && proof.index < 4) return false; // 첫 문장의 같은 “사진을”은 낮잠 사진을 가리키지 않는다.
  const word = reviewWords(d.text)[proof.index]?.replace(/[.?!,…]+$/u, '');
  return !!word && d.words.includes(word);
}

export function revision(s: GameState, uid: string) {
  const p = reviewPlan(s, uid);
  return p && JSON.stringify([p.memberId, p.deadlineDay, p.original, p.publish.fix, p.cutId]);
}

// 사진과 근거가 설정된 원고는 자유 교정으로 우회할 수 없다.
export function expressions(item:number, cutId?:string) {
  const d=data.drafts[item];
  if (!d || cutId || d.evidence || d.risky || d.text===d.fixed) return [];
  return d.alternate ? [d.text,d.fixed,d.alternate] : [d.text,d.fixed];
}

function validEdit(s:GameState, uid:string, proof?:Proof, alternate=false) {
  const task=s.feed?.tasks.find(t=>t.uid===uid && t.kind==='draft' && t.status==='open');
  if(!task)return false;
  if(proof)return !alternate && matches(s,uid,proof);
  return !!expressions(task.item,task.cutId)[alternate?2:1];
}

export interface HeldReview {
  alternate?: boolean;
  photo?: 'selfie' | 'omit';
  filter?: number;
  version: string;
  index?: number;
  scroll: number;
  proof?: Proof;
  choice?: DraftChoice;
}

export function dueReviews(s: GameState) {
  return openTasks(s).filter(t => t.kind === 'draft' && t.day <= s.day);
}

export function holdReview(s: GameState, uid: string, held: HeldReview) {
  const task = s.feed?.tasks.find(t => t.uid === uid && t.kind === 'draft' && t.status === 'open');
  if (!task || revision(s, uid) !== held.version) return false;
  if (held.proof && !matches(s, uid, held.proof)) return false;
  if (held.choice === 'fix' && !validEdit(s,uid,held.proof,held.alternate)) return false;
  task.heldReview = {...held};
  return true;
}

export function reviewNotice(s: GameState, uid: string) {
  const task = s.feed?.tasks.find(t => t.uid === uid && t.kind === 'draft');
  if (!task) return '이 검수 요청을 찾을 수 없어요.';
  if (task.chosen === 'expired') return '기한이 지나 게시하지 않았어요.';
  if (task.auto) return '기한이 지나 원문이 자동 공개됐어요.';
  if (task.status === 'done') return task.chosen === 'block' ? '게시하지 않고 종료한 글이에요.' : '이미 게시한 글이에요.';
  if (task.heldReview && task.heldReview.version !== revision(s, uid)) return '원고가 바뀌었어요. 새 원문을 확인해 주세요.';
  return '';
}

// 자동 정산·밸런스 시뮬레이션과 구분되는 플레이어 확정 경로.
export function submitReview(s: GameState, rules: Rules, uid: string, version: string, choice: DraftChoice, proof?: Proof, photo?: HeldReview['photo'], alternate=false) {
  if (revision(s, uid) !== version) return '원고가 변경되었거나 이미 처리됐어요.';
  if (choice === 'fix' && !validEdit(s,uid,proof,alternate)) return '수첩에서 근거를 먼저 대조해 주세요.';
  const task = s.feed?.tasks.find(t => t.uid === uid);
  const result = reviewDraft(s, rules, uid, choice, false, photo, alternate);
  if (!result && task) {
    delete task.heldReview;
    const topic = !task.cutId && data.drafts[task.item]?.topic;
    if (topic && topic.startsWith('word:')) {
      (ensureBook(s).reviews ??= []).push({day:s.day, member:task.member, topic, action:choice,
        photo:privateDraft(task) && choice==='fix' ? photo : undefined});
    }
  }
  return result;
}

export function reviewHistory(s:GameState) {
  return [...(s.book?.reviews ?? [])].reverse().map(entry=>{
    const draft = data.drafts.find(d=>d.topic===entry.topic);
    const source = entry.action==='fix' && sources.find(c=>c.id===draft?.evidence);
    return {...entry, original:draft?.text, edited:entry.action==='fix'?draft?.fixed:undefined, reason:source && source.title};
  });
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

// 첫 어절 번호를 저장 키로 유지한다. 평문도 같은 길이의 구절로 묶어 정답을 암시하지 않는다.
const phraseStarts: Record<string,number[]> = {
  'word:0':[0,1,2,3,6,7,8,10], 'word:1':[0,1,2,3,5,6,7,8,10,11,12,14],
  'word:2':[0,4,7,8], 'word:3':[0,2,3,5,7,8,9,10,12,13,14],
  'word:4':[0,1,3,4,5,6,7,9,11,13], 'word:5':[0,3,4,5,7,8,10,11],
  'word:6':[0,2,3,4,5,6,7,9,10,11], 'word:7':[0,1,3,5,8,10,12,13],
  'word:8':[0,1,3,6,7,9,10,11], 'word:9':[0,1,2,3,4,5,7,9,10,12],
  'word:10':[0,1,3,4,5,6,8], 'word:11':[0,1,3,4,5,6,8,9,10,11,12,14],
};
export function reviewPhrases(item:number, start:number, end:number) {
  const draft=data.drafts[item]!;
  const words=reviewWords(draft.text);
  const custom = phraseStarts[draft.topic??''];
  // 앞부분과 뒷부분도 선택 가능하게 두고, 연속된 표현을 한 번에 짚는다.
  const target = (i:number)=>draft.words?.includes(words[i]!.replace(/[.?!,…]+$/u,''))??false;
  const indices=[start];
  for(let i=start+1;i<end;i++){
    if(custom ? custom.includes(i) : target(i)!==target(i-1)||/[.?!]$/u.test(words[i-1]!))indices.push(i);
  }
  return indices.map((index,j)=>({index,text:words.slice(index,indices[j+1]??end).join(' ')}));
}
