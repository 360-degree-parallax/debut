// TEAM 「지나온 길」(DEC-201): 본 장면이 주차 순서로 길을 따라 이어짐. 못 본 장면은 제목 · 그림을 만들지 않는다.
import { memberImg } from './member-art';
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
import { ConcertDoor } from './big/ConcertDoor';
import { Collection } from './ReleaseDesk';
import { TutScene } from './TutScene';
import { RecordsTab } from './Notebook';
import { Operations, ScriptTab } from './NotebookBook';
import { CareerTimeline, MonthRecap, YearRecap } from './CareerHistory';
import { followBadge } from './badges';
import { BadgeMark } from './BadgeMark';
import { portraitUrl } from './Face';
import { memberColor } from './vn-logic';
import { TEAM, cardArt, fill, weekRises, type TeamNav } from './team-view';
import { roadGroups, type RoadGroup } from './team-road-groups';
import { scenePlace } from './chapter';
import { FINALE, fullTeam } from '../core/finale';
import { noRoad, noScripts } from './empty-state';
import { EmptyPreview } from './EmptyPreview';

type Run = (f: (s: GameState) => unknown) => void;
const T = TEAM.road;

/** 길 위의 카드 자리(px 단위 비율): 두 줄로 번갈아, 조금씩 기울여 */
const TILT = [-2.5, 2, 1.5, -2, 2.5, -1.5];

export function TeamPath({ s, nav, home }: { s: GameState; nav: TeamNav; home: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const cards = useMemo(() => roadGroups(s), [s.book?.seen.length, s.day]);
  const g = todayGoal(s, R);
  const clock = evalClock(s, R, g);
  const debuted = isDebuted(s);
  const next = !debuted || !g.done;
  // DEC-222 2주년 콘서트 끝에 남긴 사진: 고른 것에 따라 설명만 다름
  const photo = s.groupLevel?.graduation && s.finale?.photo;
  const count = cards.length + (photo ? 1 : 0) + (next ? 1 : 0);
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
      {noRoad(s) ? <EmptyPreview kind="road" go={home} /> : <div class="t1-path" ref={box} data-scroll="path">
        <div class="t1-track" style={{ '--n': count } as never}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={wave(count)} fill="none" vector-effect="non-scaling-stroke" />
          </svg>
          {cards.map((g, i) => {
            const n = g.scenes.length, one = g.scenes[0]!;
            const extra = n > 1 ? fill(T.count, { n }) : one.place;
            return <button key={g.key} class={'t1-shot t1-photo' + (n > 1 ? ' t1-stack' : '')} data-road={one.id} data-scenes={n} style={slot(i)} onClick={() => nav.go('scene', one.id)}>
              <img src={portraitUrl(g.image)} alt="" loading="lazy" />
              <span><small>{weekText(g)}{extra && ' · ' + extra}</small>{g.title}</span>
            </button>;
          })}
          {photo && <button class="t1-shot t1-photo" data-road="concert-photo" style={slot(cards.length)} onClick={() => nav.go('records')}>
            <img src={portraitUrl(fullTeam(s) ? FINALE.art.photo : FINALE.art.room)} alt="" loading="lazy" />
            <span><small>{FINALE.photo.road}</small>{FINALE.photo.record[photo]}</span>
          </button>}
          {next && <div class="t1-shot t1-next" data-road-next style={slot(count - 1)}>
            <span><small>{T.next}</small>{!debuted && g.name.includes('데뷔') ? T.nextDebut : g.name}<b>{clock.skillLeft > 0 ? fill(T.days, { n: clock.skillLeft }) : TEAM.members.today}</b></span>
          </div>}
        </div>
      </div>}
    </div>
  );
}
const weekText = (g: RoadGroup) => (g.from === g.to ? fill(T.week, { n: g.from }) : fill(T.weeks, { n: g.from, max: g.to }));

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

/** 장면 크게. 여러 장면인 회차는 카드가 펼쳐져 아래에 늘어서고, 이전 · 다음으로 차례로 봄 */
export function TeamSceneBig({ s, id }: { s: GameState; id: string }) {
  const [replay, set] = useState(false);
  const [at, move] = useState(id);
  const group = useMemo(() => roadGroups(s).find((g) => g.scenes.some((c) => c.id === id)), [s.book?.seen.length, s.day, id]);
  const strip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { strip.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [at]);
  const i = group?.scenes.findIndex((c) => c.id === at) ?? -1;
  const card = group?.scenes[i];
  const sc = tutScene(at);
  if (!group || !card || !sc) return null;
  const many = group.scenes.length > 1;
  const rises = weekRises(s, card.week);
  const sub = card.place && card.place !== group.title ? card.place : '';
  return (
    <div class={'t1-scene' + (many ? ' t1-episode' : '')}>
      <div class="t1-sceneart" style={{ backgroundImage: 'url(' + portraitUrl(card.image) + ')' }}>
        {many && <div class="t1-strip" ref={strip} role="group" aria-label={fill(T.count, { n: group.scenes.length })}>
          {group.scenes.map((c, k) => <button key={c.id} data-strip={c.id} aria-pressed={c.id === at} aria-label={`${k + 1} · ${scenePlace(c.id) || c.title}`} style={{ '--k': Math.min(k, 8) } as never} onClick={() => move(c.id)}>
            <img src={portraitUrl(c.image)} alt="" loading="lazy" /><b aria-hidden="true">{k + 1}</b></button>)}
        </div>}
      </div>
      <div class="t1-sceneside">
        <small>{fill(T.week, { n: card.week })}</small>
        <h2>{group.title}</h2>
        {many && <div class="t1-step">
          <button data-scene-prev aria-label={T.prev} disabled={i === 0} onClick={() => move(group.scenes[i - 1]!.id)}>‹</button>
          <span><b>{sub}</b><small>{i + 1} / {group.scenes.length}</small></span>
          <button data-scene-next aria-label={T.next} disabled={i === group.scenes.length - 1} onClick={() => move(group.scenes[i + 1]!.id)}>›</button>
        </div>}
        {rises.length > 0 && <>
          <h3>{T.grown}</h3>
          <ul>{rises.map((r, k) => <li key={k}>
            <span class="t1-orb tiny" style={{ '--c': memberColor(r.member)?.bg } as never}><img {...memberImg(portraitUrl(cardArt(r.member)), 'face')} alt="" /></span>
            <span>{r.name}</span><span class="t1-muted">{SKILL_LABEL[r.skill]}</span><b>{r.from} → {r.to}</b></li>)}</ul>
        </>}
        <button class="t1-cta" data-team-replay onClick={() => set(true)}>{T.replay}</button>
      </div>
      {replay && <TutScene key={at} s={s} v={tutView(s, R, sc)} run={() => {}} replay={() => set(false)} modal />}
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

export function TeamScripts({ s, run, nav, home }: { s: GameState; run: Run; nav: TeamNav; home: () => void }) {
  if (noScripts(s)) return <EmptyPreview kind="scene" go={home} back={nav.back} />;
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
    <ConcertDoor s={s} />
    <Collection s={s} run={run} />
    {s.naming?.fandomName && <p>{TEAM.goals.fandomName}　{s.naming.fandomName}</p>}
    <p class="t1-muted">{recognitionText(s)}</p>
  </div>;
}
