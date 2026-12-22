// TEAM 「나와 회사」의 오늘 업무 · 약속(DEC-201). 새 주간 일정 · POST 화면으로 옮길 때까지 두는 자리(_todo).
import { useTabs } from './kit';
import type { GameState } from '../core/model';
import { R } from '../game';
import { availableSong } from '../core/one-song';
import { OneSong } from './OneSong';
import { TaskTab } from './NotebookBook';
import { TEAM, type TeamNav } from './team-view';

type Run = (f: (s: GameState) => void) => void;
export type WorkTab = 'tasks' | 'promises';
const TABS: WorkTab[] = ['tasks', 'promises'];

export function TeamWork({ s, run, nav, tab, select, openWeek, openPost }: {
  s: GameState; run: Run; nav: TeamNav; tab: WorkTab; select: (t: WorkTab) => void; openWeek: () => void; openPost?: (id: string) => void;
}) {
  const tabs = useTabs<WorkTab>(TABS, tab, select);
  return <div class="t1-company">
    <nav class="t1-subtabs" role="tablist" aria-label={TEAM.office.work}>
      {TABS.map((t) => <button key={t} {...tabs.button(t)}>{TEAM.company[t]}</button>)}
    </nav>
    <div {...tabs.panel()} class="t1-scroll nb-body t1-old" data-scroll={'co-' + tab} key={tab}>
      {tab === 'tasks' && !s.oneSong?.done && availableSong(s, R) && <OneSong s={s} run={run} />}
      <TaskTab s={s} only={tab === 'tasks' ? 0 : 3} run={run} openWeek={openWeek} open={openPost} pick={(id) => nav.go('profile', id, 'members')} />
    </div>
  </div>;
}
