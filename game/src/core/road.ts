// DEC-219 「데뷔까지」: 노래 줄에 서는 사람 · 무대 5분 전 · 첫 기사 사진. 화면 · 브라우저 API를 쓰지 않는다.
import road from '../../data/road.json';
import { applyEvent } from './events';
import { feedOpen, postArticle } from './feed';
import type { Rules } from './config';
import { CORE_SKILLS, type GameState, type Grade } from './model';
import { openEval } from './opening';
import { note } from './story-mark';
import { centerId, partsOf, type PartAxis } from './team';

export const ROAD = road;
export type RoadKey = 'firstVerse' | 'rap' | 'vocal' | 'extra' | 'dance' | 'ending';
export interface RoadSlot { key: RoadKey; member: string; axis: PartAxis | null }

const axisScore = (st: GameState, id: string, ax: PartAxis) => st.members.find((m) => m.id === id)?.skills[ax] ?? 0;
/** 그 축을 맡은 사람: 메인, 없으면 가장 잘하는 사람. */
function holder(st: GameState, ax: PartAxis): string {
  const main = st.members.find((m) => partsOf(st)[ax]?.[m.id] === '메인');
  return main?.id ?? [...st.members].sort((a, b) => axisScore(st, b.id, ax) - axisScore(st, a.id, ax))[0]?.id ?? '';
}
/** 노래 한 줄의 칸. 곡이 없는 옛 저장은 보컬 · 랩 · 춤 세 칸. */
export function songSlots(st: GameState): RoadSlot[] {
  const g = st.song;
  const has = (id: string | null | undefined) => (id && st.members.some((m) => m.id === id) ? id : null);
  const vocal: RoadSlot = { key: 'vocal', member: holder(st, 'vocal'), axis: 'vocal' };
  const rap: RoadSlot = { key: 'rap', member: holder(st, 'rap'), axis: 'rap' };
  const dance: RoadSlot = { key: 'dance', member: holder(st, 'dance'), axis: 'dance' };
  if (!g) return [vocal, rap, dance];
  const extra = has(g.extra);
  return [
    { key: 'firstVerse', member: has(g.firstVerse) ?? vocal.member, axis: null },
    rap, vocal,
    ...(extra ? [{ key: 'extra' as const, member: extra, axis: null }] : []),
    dance,
    { key: 'ending', member: has(g.ending) ?? has(centerId(st)) ?? vocal.member, axis: null },
  ];
}
/** 본업 세 축 중 팀 평균이 가장 낮은 축. */
export function weakAxis(st: GameState): PartAxis {
  const avg = (k: (typeof CORE_SKILLS)[number]) => st.members.reduce((a, m) => a + m.skills[k], 0) / Math.max(1, st.members.length);
  return [...CORE_SKILLS].sort((a, b) => avg(a) - avg(b))[0] as PartAxis;
}

/** 무대 5분 전: 옆에 앉은 멤버의 의욕(월말 평가 evalFirst와 같은 값). 데뷔 평가마다 한 번 · 판정은 이미 끝난 뒤. */
export function sitBackstage(st: GameState, id: string, R: Rules): boolean {
  const e = openEval(st);
  if (!e?.debut || e.sat !== undefined || !st.members.some((m) => m.id === id)) return false;
  e.sat = id;
  applyEvent(st, { id: `debut:sit:${e.day}`, day: st.day, minute: st.minute, kind: 'activity', deltas: [{ kind: 'state', member: id, stat: 'motivation', by: R.opening.evalFirst.motivation }], contacts: [], memories: [] }, R);
  note(st, R, 'EVAL/debut', id, 'sit'); note(st, R, 'EVAL/debut');
  return true;
}

/** 첫 기사 사진 후보: 안 좋은 결과에는 웃는 그림을 쓰지 않음. */
export const articlePhotos = (grade: Grade): string[] => (grade === 'great' || grade === 'success' ? ROAD.art.article.good : ROAD.art.article.low);

/** 고른 기사 사진(저장 값)에 보일 그림. 기사 · PULSE 글 · 앨범이 같이 씀. */
export const articleShown = (art: string): string => (ROAD.art.photo as Record<string, string>)[art] ?? art;

/** 쇼케이스 화면을 닫음. 데뷔 쇼케이스면 첫 기사 사진으로, 그 밖에는 끝. 한 번만. */
export function closeShowcase(st: GameState, R: Rules): void {
  const a = st.activity, t = a?.today;
  if (!a || !t || t.day !== st.day || t.kind !== 'showcase' || (t.step !== 'live' && t.step !== 'cut')) return;
  t.step = a.records.length === 0 && !a.article && feedOpen(st, R) ? 'article' : 'done';
}
/** 첫 기사 사진을 고름(한 번만). */
export function pickArticle(st: GameState, art: string, R: Rules): boolean {
  const a = st.activity, t = a?.today;
  if (!a || !t || t.step !== 'article' || a.article || !articlePhotos(t.grade).includes(art)) return false;
  a.article = { day: st.day, art, post: '' };
  a.article.post = postArticle(st, R, art, t.grade === 'great' || t.grade === 'success' ? 'bright' : 'update');
  return true;
}
export function closeArticle(st: GameState): void {
  const a = st.activity, t = a?.today;
  if (a?.article && t?.step === 'article') t.step = 'done';
}
