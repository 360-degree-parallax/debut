// DEC-120 ① ~ ② 카드 판(2×2 큰 카드)을 그리는 데 쓰는 순수 함수: 넘기는 면 · 종류 색 · 그림 경로 · 가장 크게 오르는 공개 값 · 익숙함 점.
// 화면 · 브라우저 API를 쓰지 않는다. 숨김 값(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐 · 성공 확률)은 받지도 내지도 않음.
import { activityArt } from './activity-art';
import type { Rules } from './config';
import { growRange } from './homeview';
import type { CardKind, GameState } from './model';
import type { TaskPreview } from './tasks';

/** 한 면에 놓는 카드 수(2×2). */
export const BOARD_PER_PAGE = 4;
/** 카드 판 색 갈래(DEC-120 ②): 트레이닝 · 스케줄 · 매니지먼트 · 기회(은박). */
export type BoardKind = 'training' | 'schedule' | 'management' | 'opportunity';

/** 카드 종류(data/hand.json kindOf: training · producing · schedule · care · connect · management) → 판 색 갈래. 기회 카드(kind chance)는 업무와 상관없이 기회. */
const CAT_TO_BOARD: Record<string, BoardKind> = { training: 'training', producing: 'training', schedule: 'schedule', connect: 'schedule', care: 'management', management: 'management' };
export function boardKind(kind: CardKind | string, cat: string): BoardKind {
  if (kind === 'chance') return 'opportunity';
  return CAT_TO_BOARD[cat] ?? 'management';
}

/** 면 수(카드가 없어도 1면). */
export const pageCount = (n: number, per = BOARD_PER_PAGE): number => Math.max(1, Math.ceil(Math.max(0, n) / per));
/** 면 번호를 0 ~ 마지막 면 안으로. */
export const clampPage = (page: number, n: number, per = BOARD_PER_PAGE): number => Math.min(Math.max(0, Math.round(page) || 0), pageCount(n, per) - 1);
/** i번째 카드가 놓인 면. */
export const pageOfIndex = (i: number, per = BOARD_PER_PAGE): number => Math.max(0, Math.floor(i / per));
/** 면 하나의 카드들. */
export const pageSlice = <T>(list: T[], page: number, per = BOARD_PER_PAGE): T[] => list.slice(page * per, page * per + per);
/** 가로 밀어 넘기는 칸의 스크롤 위치(px) → 면 번호(가장 가까운 면). */
export const pageFromScroll = (left: number, width: number, n: number, per = BOARD_PER_PAGE): number => (width > 0 ? clampPage(left / width, n, per) : 0);

/** 업무 영역(data/tasks.json area, 한글) → 그림 파일 이름 조각: public/cards/area-<slug>.png */
export const AREA_SLUG: Record<string, string> = { 실력: 'skill', 일정: 'schedule', 컨디션: 'condition', 회사: 'company', 관계: 'relation', 대외: 'external', 여론: 'opinion', 현장: 'field', 활동: 'activity', 고정: 'fixed' };
/** 카드 그림 후보: 활동 카드 그림(표) → 업무 그림 → 영역 그림 순. 있는 것(has)만 돌려주고, 둘 다 없으면 null(화면이 CSS 무늬로 대신). */
export function cardArtPath(task: string, area: string | undefined, has: (p: string) => boolean, approach?: string | null): string | null {
  const act = activityArt(task, approach, has); // 활동 카드 그림(data/activity-art.json)이 있으면 먼저
  if (act) return act;
  const own = `cards/${task}.png`;
  if (has(own)) return own;
  const slug = area ? AREA_SLUG[area] : undefined;
  const byArea = slug ? `cards/area-${slug}.png` : null;
  return byArea && has(byArea) ? byArea : null;
}

/** 익숙함 점 3개(레벨 0..3 채움). max는 점 개수. */
export const famDots = (level: number, max = 3): boolean[] => Array.from({ length: max }, (_, i) => i < level);

export interface BigGain { label: string; value: string; /** 숫자 없이 방향만(기질이 크기를 바꾸는 값) */ dir: boolean }
const n1 = (v: number) => `${Math.round(v * 10) / 10}`;
/**
 * 카드에서 가장 크게 오르는 공개 값 하나. 실력(growRange) 우선, 없으면 보이는 지표(인기 · 팬덤 · 신임 · 체력 …) 중 가장 큰 쪽, 없으면 돈, 그래도 없으면 null.
 * 관계 · 확률은 안 넣음. names = 효과 키 → 화면 이름.
 */
export function bigGain(pv: TaskPreview | null, R: Rules, words: { skill: string }, names: Record<string, string>, st?: GameState): BigGain | null {
  if (!pv) return null;
  const gr = growRange(pv.task, pv.approach, R, st);
  if (gr) return { label: words.skill, value: `+${gr[0] === gr[1] ? gr[0] : `${gr[0]}~${gr[1]}`}`, dir: false };
  const ups = pv.effects.filter((e) => e.key !== 'balance' && e.hi > 0);
  ups.sort((a, b) => Number(b.exact) - Number(a.exact) || b.hi - a.hi);
  const top = ups[0];
  if (top) {
    const label = names[top.key] ?? top.key;
    if (!top.exact) return { label, value: '↑', dir: true };
    return { label, value: `+${top.lo > 0 && top.lo !== top.hi ? `${n1(top.lo)}~${n1(top.hi)}` : n1(top.hi)}`, dir: false };
  }
  const bal = pv.effects.find((e) => e.key === 'balance' && e.hi > 0);
  if (bal) return { label: names.balance ?? bal.key, value: `+${Math.abs(bal.hi) >= 10000 ? `${Math.round(bal.hi / 10000)}만` : n1(bal.hi)}`, dir: !bal.exact };
  return null;
}

/**
 * 이 카드를 마치면 진행이 +1 되는 이번 주 요청(작은 핀). raising.ts noteAskProgress와 같은 규칙: 업무 · 방식이 맞고, 아직 안 채웠고,
 * 멤버 요청이면 카드 대상에 그 멤버가 들어 있어야 함(대상이 없는 전원 업무는 모두 해당). 순수.
 */
export function cardAsks<A extends { who: string; kind: string; need: number; done: number }>(
  asks: A[], kinds: { id: string; tasks: string[]; approaches?: string[] }[], task: string, approach: string | null, members: string[],
): A[] {
  return asks.filter((x) => {
    const k = kinds.find((y) => y.id === x.kind);
    if (!k || x.done >= x.need || !k.tasks.includes(task)) return false;
    if (k.approaches && (approach === null || !k.approaches.includes(approach))) return false;
    if (x.who !== 'ceo' && members.length && !members.includes(x.who)) return false;
    return true;
  });
}
