// 「할 일과 기록」(DEC-381 · 403): 왼쪽 이번 주 목표와 평가까지의 거리, 오른쪽 할 일과 기록.
import { crowdPoints } from '../../core/crowd';
import text from '../../../data/desk.json';
import type { GameState } from '../../core/model';
import { missionHint, missionName } from '../../core/mission-flow';
import { points } from '../../core/points';
import { PRESSURE_TEXT } from '../../core/pressure-state';
import { available, draft, ST, weekNo, weeklyProgress } from '../../core/studio';
import { todayGoal } from '../../core/today';
import { R } from '../../game';
import { portraitUrl } from '../Face';
import { Sheet } from '../kit';
import { RecordsTab } from '../Notebook';
import { EntrustTab } from './EntrustTab';
import { hasTasks, TaskTab } from '../NotebookBook';
import { YearRecap } from '../CareerHistory';
import '../quiet-pages.css';

type Run = (f: (s: GameState) => unknown) => void;
const T = text.work, n = (v: number) => v.toLocaleString('ko-KR');

function Goal({ s }: { s: GameState }) {
  const w = available(s, R) ? draft(s, R) : s.studio?.week === weekNo(s) ? s.studio : null, goal = todayGoal(s, R);
  const done = w?.week ? !!weeklyProgress(w)?.reached : goal.done;
  const bars = goal.avg !== null && goal.target !== null ? [
    { label: T.skill, now: points(goal.avg, R), to: points(goal.target, R) },
    ...(goal.popTarget !== null ? [{ label: goal.popLater ? PRESSURE_TEXT.evalStage.later : T.pop, now: crowdPoints(goal.pop ?? 0, 'popularity', R), to: crowdPoints(goal.popTarget, 'popularity', R) }] : []),
  ] : [];
  return <div class="qp-goal">
    <h2>{T.goal}</h2>
    <p><b>{w?.week ? missionName(w) : goal.name}</b><em>{done ? T.done : w?.week ? missionHint(w) || ST.brief[w.goal] : T.left.replace('{n}', String(goal.left))}</em></p>
    {bars.map((b) => <div key={b.label}><span>{b.label}</span><span><b>{n(b.now)}</b> / {n(b.to)}</span>
      <progress max={b.to} value={Math.min(b.now, b.to)} aria-label={b.label} /></div>)}
  </div>;
}

export function WorkLog({ s, run, openPost, close }: { s: GameState; run: Run; openPost?: (id: string) => void; close: () => void }) {
  const open = openPost && ((id: string) => { close(); openPost(id); });
  return <Sheet class="qp qp-work" label={text.log.title} onDismiss={close}>
    <div class="qp-in">
      <img class="qp-art" src={portraitUrl('art/story/prop-notes.webp')} alt="" />
      <button type="button" class="qp-back dk-x" aria-label={text.book.close} onClick={close}>‹</button>
      <header class="dk-todo"><h1>{text.log.title}</h1><Goal s={s} /></header>
      <div class="qp-side dk-tab-rec">
        <RecordsTab s={s} tasks={hasTasks(s) && <TaskTab s={s} run={run} open={open} />} entrust={s.opening?.flow === 'fixed4' && <EntrustTab s={s} run={run} />} open={open} archive={s.annual?.read && <details class="career-log"><summary>데뷔 1주년 결산</summary><YearRecap year={s.annual} /></details>} />
      </div>
    </div>
  </Sheet>;
}
