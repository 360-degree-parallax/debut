// 끝낸 일의 기록: 여섯 분야의 실적과 사건 기록. 분야 · 기준 수 · 사건의 짝은 data/work-log.json(이벤트 맵 〉 운영에서 고침).
// 일이 끝난 자리에서만 적는다: 이벤트의 답 · 끝(story-mark.ts note)과 끝난 업무(day.ts completeOrder). 같은 사건은 몇 번을 불러도 한 번만 남는다.
// 결말 판정(path-judge.ts)이 읽는다.
import json from '../../data/work-log.json';
import type { GameState } from './model';
import { shareLink } from './outside';
import { storyWeek } from './story-week';

export type Field = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export interface FieldDef { id: Field; name: string; need: number; does: string; tasks: Record<string, number> }
/** 사건의 결과 하나. from = 「이벤트=답」 또는 끝까지 본 「이벤트」 */
export interface WorkDef {
  name: string; from: string[]; /** 실적을 인정하는 분야. 한 결과는 한 분야에만 */ field?: Field; tag?: string;
  who?: string[]; /** 누가 정했는가 */ by?: string; /** 허락한 사람 */ ok?: string; /** 결과를 확인한 곳 */ seen?: string; money?: number;
  /** 남은 책임 · 푼 책임의 이름 */ debt?: string; fix?: string[]; /** 만나서 연락처를 나눈 사람 */ link?: string;
}
export interface WorkTable { spans: [number, number][]; tags: Record<string, { name: string; tasks: string[] }>; fields: FieldDef[]; works: Record<string, WorkDef> }
export const PATH = json as unknown as WorkTable;

/** 남은 기록 하나. 사건 · 답 · 날짜 · 주차는 그때 것이고, 뒤에 수습해도 지우지 않는다(fixed만 적는다) */
export interface Work { ev: string; ans?: string; day: number; week: number; try: string; fixed?: number }
export interface PathState {
  /** 이 기록을 적기 시작한 주차. 그 앞은 미확인 */ from: number;
  works: Record<string, Work>;
  /** 「분야.구간」 → 평소 업무로 쌓인 양 */ sum: Record<string, number>;
  /** 묶음 → 업무로 이행한 날 */ tags: Record<string, number[]>;
  /** 마지막 질문에서 정한 결말. 한 번만 적는다 */ end?: EndState;
}
export interface EndState { id: string; day: number; rule: string; /** 갖춘 조건 */ proof: string[]; /** 되지 않은 결말과 모자란 조건 */ out: { id: string; miss: string[] }[]; step: 'team' | 'four' | 'mine' | 'done'; /** 「사람:near|far」 */ mine?: string }

export const pathOf = (s: GameState): PathState => (s.path ??= { from: storyWeek(s), works: {}, sum: {}, tags: {} });
/** 주차 → 구간(0~4). 마지막 주는 마지막 질문만 있는 주라 어느 구간도 아니다 */
export const spanAt = (week: number): number => PATH.spans.findIndex(([a, b]) => week >= a && week <= b);

/** 사건 하나가 끝났을 때. ans가 없으면 끝까지 본 것. 이미 남은 기록은 다시 적지 않는다 */
export function recordEvent(s: GameState, ev: string, ans?: string, table: WorkTable = PATH): void {
  const key = ans === undefined ? ev : `${ev}=${ans}`;
  for (const [id, d] of Object.entries(table.works)) {
    if (!d.from.includes(key) || s.path?.works[id]) continue;
    const p = pathOf(s);
    p.works[id] = { ev, ...(ans === undefined ? {} : { ans }), day: s.day, week: storyWeek(s), try: `${key}@${s.day}` };
    if (d.link) shareLink(s, d.link);
    for (const debt of d.fix ?? []) for (const [was, x] of Object.entries(table.works)) {
      const w = p.works[was];
      if (x.debt === debt && w && w.fixed === undefined) w.fixed = s.day;
    }
  }
}
/** 평소 업무 하나를 끝냈을 때. 일정에 넣은 것만으로는 부르지 않는다 */
export function recordWork(s: GameState, task: string, table: WorkTable = PATH): void {
  const span = spanAt(storyWeek(s)), f = table.fields.find((x) => task in x.tasks);
  if (f && span >= 0) {
    const p = pathOf(s), k = `${f.id}.${span}`;
    p.sum[k] = Math.round(((p.sum[k] ?? 0) + f.tasks[task]!) * 10) / 10;
  }
  for (const [tag, d] of Object.entries(table.tags)) if (d.tasks.includes(task)) (pathOf(s).tags[tag] ??= []).push(s.day);
}

export interface SpanMark { span: number; /** 0~1 */ share: number; done: boolean; works: string[]; /** 기록을 시작하기 전이라 알 수 없음 */ unknown?: true }
/** 분야마다 구간 다섯. 한 구간에서 몇 번을 해내도 1점 */
export function marks(s: GameState, field: Field, table: WorkTable = PATH): SpanMark[] {
  const f = table.fields.find((x) => x.id === field)!, p = s.path;
  return table.spans.map(([a, b], span) => {
    const works = Object.entries(p?.works ?? {}).filter(([id, w]) => table.works[id]?.field === field && w.week >= a && w.week <= b).map(([id]) => id);
    const share = works.length ? 1 : Math.min(1, (p?.sum[`${field}.${span}`] ?? 0) / f.need);
    return { span, share, done: share >= 1, works, ...(share < 1 && p && p.from > b ? { unknown: true as const } : {}) };
  });
}
export const score = (s: GameState, field: Field, table: WorkTable = PATH): number => marks(s, field, table).filter((x) => x.done).length;
/** 묶음에 드는 일을 몇 번 끝냈는가(사건 + 업무) */
export const tagged = (s: GameState, tag: string, table: WorkTable = PATH): number =>
  Object.keys(s.path?.works ?? {}).filter((id) => table.works[id]?.tag === tag).length + (s.path?.tags[tag]?.length ?? 0);
/** 아직 풀지 못한 책임 */
export const owes = (s: GameState, debt: string, table: WorkTable = PATH): boolean =>
  Object.entries(s.path?.works ?? {}).some(([id, w]) => table.works[id]?.debt === debt && w.fixed === undefined);
