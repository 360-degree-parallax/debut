// TEAM 「나와 회사」(DEC-201): 매니저 · 회사(옛 TEAM 화면 그대로, 어두운 톤) + 새 주간 일정 · POST가 들어오기 전까지의 오늘 업무 · 약속(_todo).
import { useTabs } from './kit';
import type { GameState } from '../core/model';
import { R } from '../game';
import { availableSong } from '../core/one-song';
import { OneSong } from './OneSong';
import { TaskTab } from './NotebookBook';
import { Manager, CompanyPage } from './TeamOffice';
import { TEAM, type TeamNav } from './team-view';

type Run = (f: (s: GameState) => void) => void;
export type CompanyTab = 'tasks' | 'promises' | 'manager' | 'company';
const TABS: CompanyTab[] = ['tasks', 'promises', 'manager', 'company'];

export function TeamCompany({ s, run, nav, tab, select, goHome, openWeek, openPost }: {
  s: GameState; run: Run; nav: TeamNav; tab: CompanyTab; select: (t: CompanyTab) => void; goHome: () => void; openWeek: () => void; openPost?: (id: string) => void;
}) {
  const tabs = useTabs<CompanyTab>(TABS, tab, select);
  return <div class="t1-company">
    <nav class="t1-subtabs" role="tablist" aria-label={TEAM.tabs.company}>
      {TABS.map((t) => <button key={t} {...tabs.button(t)}>{TEAM.company[t]}</button>)}
    </nav>
    <div {...tabs.panel()} class="t1-scroll nb-body t1-old" data-scroll={'co-' + tab} key={tab}>
      {tab === 'manager' ? <Manager s={s} run={run} goHome={goHome} /> :
        tab === 'company' ? <CompanyPage s={s} run={run} /> : <>
          {tab === 'tasks' && !s.oneSong?.done && availableSong(s, R) && <OneSong s={s} run={run} />}
          <TaskTab s={s} only={tab === 'tasks' ? 0 : 3} run={run} openWeek={openWeek} open={openPost} pick={(id) => nav.go('profile', id, 'members')} />
        </>}
    </div>
  </div>;
}
