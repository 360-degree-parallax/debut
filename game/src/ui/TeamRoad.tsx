// TEAM 「지나온 길」(DEC-201): 본 장면이 주차 순서로 길을 따라 이어짐. 못 본 장면은 제목 · 그림을 만들지 않는다.
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { SKILL_LABEL } from '../core/labels';
import { todayGoal, evalClock } from '../core/today';
import { isDebuted } from '../core/notebook';
import { tutScene, tutView } from '../core/tutscene';
import { recognitionText } from './team-road-text';
import { availableSong } from '../core/one-song';
import { OneSong } from './OneSong';
import { SeriesDoor } from './Series';
import { ShowDesk } from './ShowDesk';
import { Collection } from './ReleaseDesk';
import { TutScene } from './TutScene';
import { RecordsTab } from './Notebook';
import { Operations, ScriptTab } from './NotebookBook';
import { CareerTimeline, MonthRecap, YearRecap } from './CareerHistory';
import { followBadge } from './badges';
import { BadgeMark } from './BadgeMark';
import { portraitUrl } from './Face';
import { memberColor } from './vn-logic';
import { TEAM, cardArt, fill, roadCards, weekRises, type TeamNav } from './team-view';

type Run = (f: (s: GameState) => unknown) => void;
const T = TEAM.road;

/** 길 위의 카드 자리(px 단위 비율): 두 줄로 번갈아, 조금씩 기울여 */
const TILT = [-2.5, 2, 1.5, -2, 2.5, -1.5];

export function TeamPath({ s, nav }: { s: GameState; nav: TeamNav }) {
  const box = useRef<HTMLDivElement>(null);
  const cards = useMemo(() => roadCards(s), [s.book?.seen.length, s.day]);
  const g = todayGoal(s, R);
  const clock = evalClock(s, R, g);
  const debuted = isDebuted(s);
  const next = !debuted || !g.done;
  // 처음엔 최근 주(맨 끝). 돌아올 때는 TEAM이 읽던 자리를 되돌림
  useLayoutEffect(() => { const el = box.current; if (el) el.scrollLeft = el.scrollWidth; }, [cards.length]);
  const slot = (i: number) => ({ '--col': i, '--row': i % 2, '--tilt': TILT[i % TILT.length] + 'deg' }) as never;
  return (
    <div class="t1-road">
      <div class="t1-tools">
        <button class="t1-chip" data-team-records onClick={() => nav.go('records')}>{T.records}<BadgeMark b={followBadge(s)} /></button>
        <button class="t1-chip" data-team-scripts onClick={() => nav.go('scripts')}>{T.scripts}</button>
        <button class="t1-chip" data-team-works onClick={() => nav.go('works')}>{T.works}</button>
      </div>
      {!cards.length && <p class="t1-empty">{T.empty}</p>}
      <div class="t1-path" ref={box} data-scroll="path">
        <div class="t1-track" style={{ '--n': cards.length + (next ? 1 : 0) } as never}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={wave(cards.length + (next ? 1 : 0))} fill="none" vector-effect="non-scaling-stroke" />
          </svg>
          {cards.map((c, i) => (
            <button key={c.id} class="t1-shot t1-photo" data-road={c.id} style={slot(i)} onClick={() => nav.go('scene', c.id)}>
              <img src={portraitUrl(c.image)} alt="" loading="lazy" />
              <span><small>{fill(T.week, { n: c.week })}{c.place && ' · ' + c.place}</small>{c.title}</span>
            </button>
          ))}
          {next && <div class="t1-shot t1-next" data-road-next style={slot(cards.length)}>
            <span><small>{T.next}</small>{!debuted && g.name.includes('데뷔') ? T.nextDebut : g.name}<b>{clock.skillLeft > 0 ? fill(T.days, { n: clock.skillLeft }) : TEAM.members.today}</b></span>
          </div>}
        </div>
      </div>
    </div>
  );
}
function wave(n: number): string {
  const step = 100 / Math.max(1, n);
  let d = `M0 70`;
  for (let i = 0; i < Math.max(1, n); i++) {
    // 카드가 없는 쪽을 지나가야 선이 보임(짝수 칸 카드는 위, 홀수 칸은 아래)
    const x = i * step, y = i % 2 ? 20 : 80;
    d += `C${x + step * 0.2} ${y} ${x + step * 0.8} ${y} ${x + step} 50`;
  }
  return d;
}

export function TeamSceneBig({ s, id }: { s: GameState; id: string }) {
  const [replay, set] = useState(false);
  const card = roadCards(s).find((c) => c.id === id);
  const sc = tutScene(id);
  if (!card || !sc) return null;
  const rises = weekRises(s, card.week);
  return (
    <div class="t1-scene">
      <div class="t1-sceneart" style={{ backgroundImage: 'url(' + portraitUrl(card.image) + ')' }} />
      <div class="t1-sceneside">
        <small>{fill(T.week, { n: card.week })}</small>
        <h2>{card.title}</h2>
        {rises.length > 0 && <>
          <h3>{T.grown}</h3>
          <ul>{rises.map((r, i) => <li key={i}>
            <span class="t1-orb tiny" style={{ '--c': memberColor(r.member)?.bg } as never}><img src={portraitUrl(cardArt(r.member))} alt="" /></span>
            <span>{r.name}</span><span class="t1-muted">{SKILL_LABEL[r.skill]}</span><b>{r.from} → {r.to}</b></li>)}</ul>
        </>}
        <button class="t1-cta" data-team-replay onClick={() => set(true)}>{T.replay}</button>
      </div>
      {replay && <TutScene s={s} v={tutView(s, R, sc)} run={() => {}} replay={() => set(false)} modal />}
    </div>
  );
}

/** 기록(미해결 · 해결 · 키워드 · 스크랩 · 전체 · 우리의 2년) */
export function TeamRecords({ s, run, openWeek, openPost }: { s: GameState; run: Run; openWeek: () => void; openPost?: (id: string) => void }) {
  return <div class="t1-scroll nb-body t1-old t1-records" data-scroll="records">
    <h2>{T.recordsTitle}</h2>
    {(s.oneSong?.done || availableSong(s, R)) && <OneSong s={s} run={run} />}
    <RecordsTab s={s} openWeek={openWeek} run={run} open={openPost} archive={<>
      <CareerTimeline s={s} />
      {s.annual?.read && <details class="career-log"><summary>데뷔 1주년 결산</summary><YearRecap year={s.annual} /></details>}
      {s.reports?.filter((r) => r.closed).slice().reverse().map((rep) => <details key={rep.day} class="career-log"><summary>{rep.month}달째 대표 보고</summary><MonthRecap rep={rep} archive /></details>)}
    </>} />
  </div>;
}

export function TeamScripts({ s, run }: { s: GameState; run: Run }) {
  return <div class="t1-scroll nb-body t1-old" data-scroll="scripts">
    <h2>{T.scripts}</h2>
    {(s.oneSong?.done || availableSong(s, R)) && <OneSong s={s} run={run} />}
    <SeriesDoor s={s} run={run} />
    <ScriptTab s={s} />
  </div>;
}

export function TeamWorks({ s, run }: { s: GameState; run: Run }) {
  return <div class="t1-scroll nb-body t1-old t1-works" data-scroll="works">
    <h2>{T.worksTitle}</h2>
    <Operations s={s} page={2} />
    <ShowDesk s={s} run={run} />
    <Collection s={s} />
    {s.naming?.fandomName && <p>{TEAM.goals.fandomName}　{s.naming.fandomName}</p>}
    <p class="t1-muted">{recognitionText(s)}</p>
  </div>;
}
