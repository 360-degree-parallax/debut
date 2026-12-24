// TEAM 「작업물」 화면. 「지나온 길」은 RoadWall.tsx(DEC-249 사진 벽).
import type { GameState } from '../core/model';
import { recognitionText } from './team-road-text';
import { ConcertDoor } from './big/ConcertDoor';
import { Collection } from './ReleaseDesk';
import { Operations } from './NotebookBook';
import { TEAM } from './team-view';

type Run = (f: (s: GameState) => unknown) => void;
const T = TEAM.road;

export function TeamWorks({ s, run }: { s: GameState; run: Run }) {
  return <div class="t1-scroll nb-body t1-old t1-works" data-scroll="works">
    <h2>{T.worksTitle}</h2>
    <Operations s={s} page={2} />
    <ConcertDoor s={s} />
    <Collection s={s} run={run} />
    {s.naming?.fandomName && <p>{TEAM.goals.fandomName}　{s.naming.fandomName}</p>}
    <p class="t1-muted">{recognitionText(s)}</p>
  </div>;
}
