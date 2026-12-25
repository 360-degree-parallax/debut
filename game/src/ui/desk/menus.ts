// DEC-352: 수첩의 관계 · 기록 · 본 이야기에 보여 줄 것이 있는지. 값은 읽기만 하고, 적는 것은 「나타남 · 봄」 표시 하나.
import { featureOpen } from '../../core/opening';
import { dueToday, knownSources, pastScenes } from '../../core/book-pages';
import { extras, shortIntro } from '../../core/tutorial-b';
import { seenByDay } from '../../core/replay';
import { ensureBook } from '../../core/todo';
import type { GameState } from '../../core/model';
import { F, R } from '../../game';
import { managerDetail, pairCells, recordRows } from '../notebook-view';
import { scraps } from '../pulse/Stories';
import type { SceneBook } from '../NotebookBook';

export const MENUS = ['rel', 'rec', 'script'] as const;
export type Menu = (typeof MENUS)[number];

export function menuContent(s: GameState, scene?: SceneBook): Record<Menu, boolean> {
  const start = F.relationStart.manager;
  return {
    rel: featureOpen(s, 'social', R) && (s.members.some((m) => {
      const r = s.rel.mgr[m.id];
      return (!!r && (r.chemi !== start.chemi || r.rapport !== start.rapport || r.guard !== start.guard)) || !!managerDetail(s, m.id, R)?.causes.length;
    }) || pairCells(s, R).some((c) => c.tags.length > 0)), // 시작부터 있는 조합 단계 이름은 변화가 아님
    rec: recordRows(s).length > 0 || knownSources(s).length > 0 || scraps(s).length > 0 || !!s.feed?.buzzNotes?.length || dueToday(s, R).length > 0 || !!s.annual?.read,
    script: !!scene || seenByDay(s).length > 0 || pastScenes(s, R).length > 0 || (shortIntro(s) && extras.some((p) => p.id !== 'b.drama' && s.day >= p.day)),
  };
}

/** 새로 나타난 메뉴는 'new', 지금 보고 있는 메뉴는 'seen'. 바뀔 것이 있으면 true(write = 실제로 적음).
 *  표시 칸이 없는 옛 저장(2주차 뒤)은 점 없이 바로 'seen'. */
export function menuStates(s: GameState, has: Record<Menu, boolean>, picked: string, write = false): boolean {
  const before = s.book?.menus;
  const old = !before && s.day >= 7;
  const next = MENUS.flatMap((t) => {
    const now = before?.[t];
    if (picked === t) return now === 'seen' ? [] : [[t, 'seen'] as const];
    return !now && has[t] ? [[t, old ? 'seen' : 'new'] as const] : [];
  });
  if (write && next.length) {
    const m = (ensureBook(s).menus ??= {});
    for (const [t, v] of next) m[t] = v;
  }
  return next.length > 0;
}

/** 탭을 보일지: 내용이 있거나, 한 번 나타난 적이 있거나, 지금 보고 있으면. 그 밖의 탭은 늘 보임. */
export const menuShown = (t: string, has: Record<Menu, boolean>, menus: Partial<Record<Menu, string>> | undefined, picked: string): boolean =>
  !(MENUS as readonly string[]).includes(t) || t === picked || has[t as Menu] || !!menus?.[t as Menu];
