// DEC-228 회사 일정 HOME의 그림 고르기: 그림 속 사람 = 그 일정의 멤버. 화면 · DOM 없음.
import text from '../../data/home-day.json';
import { activityArt } from '../core/activity-art';
import { dress } from './wear';

const C = text.cards as unknown as {
  cast: Record<string, string>; people: Record<string, string>; alt: Record<string, string[]>;
  group: Record<string, string>; stage: Record<string, string>; bg: Record<string, string>;
};
export const peopleOf = (code: string): string[] => C.people[code]?.split(' ') ?? [];
const codeOf = (path: string): string => path.split('/').at(-1)!.replace(/\.webp$/, '');

/** code = 활동 카드 그림. 없으면 bg(배경) 위에 busts(상반신, 없으면 배경만). */
export interface ArtPick { code?: string; busts: string[]; bg: string }

export function bgOf(task: string, approach: string | null | undefined): string {
  const name = C.bg[`${task}:${approach}`] ?? C.bg[task] ?? C.bg[task.split('_')[0]!] ?? C.bg._!;
  return name.startsWith('../') ? `scene/${name.slice(3)}.webp` : `scene/portrait/${name}.webp`;
}

/** 멤버들의 상반신 그림. 그림 표에 없는 사람이 하나라도 있으면 null. */
export function bustsOf(ids: string[]): string[] | null {
  const cast = ids.map((id) => C.cast[id]);
  return ids.length && cast.every((p) => !!p) ? cast.map((p) => dress(`roster/pixel/vn-v21/${p}-A0.webp`)) : null;
}

/** 그 업무(+방식)를 하는 멤버(ids)에게 맞는 그림. members = 팀 전원 수(넷이면 단체 그림). */
export function pickArt(task: string, approach: string | null | undefined, ids: string[], team: number, has: (p: string) => boolean): ArtPick {
  const bg = bgOf(task, approach);
  const cast = ids.map((id) => C.cast[id]).filter((x): x is string => !!x);
  if (cast.length !== ids.length) return { busts: [], bg }; // 그림 표에 없는 멤버: 사람 없는 배경
  if (C.stage[task]) return { code: C.stage[task]!, busts: [], bg };
  const own = activityArt(task, approach, has);
  const list = [...(own ? [codeOf(own)] : []), ...(C.alt[`${task}:${approach}`] ?? C.alt[task] ?? [])];
  const same = (code: string): boolean => {
    const who = peopleOf(code);
    if (!cast.length) return who.every((p) => p === 'ceo'); // 멤버 없는 일: 멤버가 나오지 않는 그림
    return who.length === cast.length && cast.every((p) => who.includes(p));
  };
  const code = list.find(same) ?? (team > 1 && cast.length === team ? [C.group[task], C.group._].find((c) => c && same(c)) : undefined);
  return code ? { code, busts: [], bg } : { busts: cast.map((p) => dress(`roster/pixel/vn-v21/${p}-A0.webp`)), bg };
}
