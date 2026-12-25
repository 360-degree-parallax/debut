// 첫째 · 둘째 월말 평가 화면(DEC-205): 첫날과 오늘 → 누가 먼저 → 한 명씩 성장 → 결과. 가로 전용(DEC-193).
// 판정 · 값 · 진행 단계는 저장(EvalScene.month)에서 읽기만 하고, 화면은 보여 주기만 한다. 데뷔 평가는 EvalScene.tsx의 기존 화면.
import { memberBg, asMember } from './member-art';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import ST from '../../data/studio.json';
import { MORNING, evalView } from '../core/morning';
import { points } from '../core/points';
import { PRESSURE_TEXT } from '../core/pressure-state';
import { EVAL_CORE, lineup, teamSoFar, turnOrder } from '../core/month-eval';
import { openEval, stageNeed } from '../core/opening';
import { FW } from '../core/firstweek';
import type { EvalScene as EvalEvent, GameState, MonthEval as Month, MonthEvalSkills } from '../core/model';
import { act, R } from '../game';
import { hasArt } from '../art';
import { MemberFace, portraitUrl } from './Face';
import { memberColor } from './vn-logic';
import { firstTeam, storyPath } from './StoryArt';
import { halfArt, sceneArt } from './scene-art';
import { play } from './sfx';
import { playJingle } from './jingle';
import { evalJingle } from './jingle-map';
import { useTension } from './tension';
import { PRACTICE_BG } from './new-art';

const T = MORNING.eval.month;
const fmt = (n: number) => points(n, R).toLocaleString('ko-KR');
const num = (n: number) => n.toLocaleString('ko-KR');
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const FILL_MS = 900, TURN_MS = 1550, LOCK_MS = 300;

type Run = (f: (s: GameState) => unknown) => void;
type Props = { s: GameState; e: EvalEvent & { month: Month }; run: Run };

/** 설계 크기(993×459, 좁으면 720×406)로 그리고 창에 맞춰 통째로 줄이거나 키움. 남는 쪽은 폭 · 높이를 늘림. */
function useFrame() {
  const read = () => {
    const vw = typeof window === 'undefined' ? 993 : window.innerWidth, vh = typeof window === 'undefined' ? 459 : window.innerHeight;
    const small = vw < 900;
    const [w, h] = small ? [720, 406] : [993, 459];
    const k = Math.min(vw / w, vh / h);
    return { small, k, w: vw / k, h: vh / k };
  };
  const [v, set] = useState(read);
  useEffect(() => {
    const on = () => set(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return v;
}

const names = (s: GameState, id: string) => {
  const full = s.members.find((m) => m.id === id)?.name ?? '';
  return { full, short: full.length === 3 ? full.slice(1) : full };
};
const bust = (id: string) => `roster/pixel/vn-1221/${id}.png`;
/** 얼굴 · 상반신: 그림이 없으면 기존 얼굴 */
function Head({ id, cls }: { id: string; cls: string }) {
  return hasArt(bust(id))
    ? <i class={cls} style={{ backgroundImage: `url("${portraitUrl(bust(id))}")`, ...memberBg(bust(id), cls === 'mev-bust' ? 'chest' : 'face') }} />
    : <i class={`${cls} is-face`}><MemberFace id={id} size={46} /></i>;
}
const color = (id: string) => memberColor(id)?.bg ?? '#7142ca';
const url = (p: string) => `url("${portraitUrl(p)}")`;

export function MonthEval({ s, e, run }: Props) {
  const m = e.month;
  const v = evalView(e);
  const frame = useFrame();
  const root = useRef<HTMLDivElement>(null);
  const locked = useRef(0);
  const team = firstTeam(m.members.map((x) => x.id));
  const again = !!m.prev;
  useTension(m.stage === 'grow' && m.at >= m.members.length - 1 ? 'build' : null, TURN_MS); // 마지막 멤버가 끝나면 결과
  // 화면이 바뀐 직후의 누름은 버림(연타가 다음 화면까지 넘기지 않게)
  useLayoutEffect(() => { locked.current = performance.now() + LOCK_MS; }, [m.stage, m.at]);
  useEffect(() => { root.current?.focus({ preventScroll: true }); }, [m.stage]);
  const tap = (f: (x: GameState) => unknown) => () => {
    if (performance.now() < locked.current) return;
    run((x) => { const n = openEval(x); if (n?.day === e.day && n.step === e.step) f(x); });
  };
  return (
    <div class="mev-root modal" role="dialog" aria-modal="true" aria-label={e.name} data-monthly={String(e.step)} data-eval-phase={m.stage}>
      <div ref={root} tabIndex={-1} onKeyDown={(ev) => {
        // 글쇠만 쓰는 경우: 화면 자체에서 Enter · 스페이스 = 화면 누름
        if (ev.target === ev.currentTarget && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); ev.currentTarget.querySelector<HTMLElement>('.mev-screen')?.click(); }
      }} class={`mev-frame${frame.small ? ' is-small' : ''}`} style={{ width: `${frame.w}px`, height: `${frame.h}px`, transform: `scale(${frame.k})` }}>
        {m.stage === 'compare' ? <Compare e={e} team={team} again={again} go={tap(act.evalStart)} />
          : m.stage === 'order' ? <Order s={s} e={e} choose={(id) => tap((x) => act.evalFirst(x, id))()} />
          : m.stage === 'grow' ? <Grow key={m.at} s={s} e={e} next={tap((x) => act.evalNext(x, m.at))} skip={tap(act.evalSkip)} />
          : <Result s={s} e={e} v={v} team={team} close={tap(act.closeEval)} />}
      </div>
    </div>
  );
}

const isHalf = (p: string) => p.startsWith('art/stand/sq-');

function Compare({ e, team, again, go }: { e: Props['e']; team: boolean; again: boolean; go: () => void }) {
  const left = team ? halfArt(storyPath(again ? (e.month.prev!.pass ? 'monthly-close-pass' : 'monthly-retry') : 'w1-01')) : PRACTICE_BG;
  const right = team ? halfArt(storyPath('w104')) : PRACTICE_BG;
  return (
    <div class="mev-screen mev-compare" onClick={go}>
      <div class={`mev-old${isHalf(left) ? ' is-half' : ''}`} style={{ backgroundImage: url(left) }} />
      <div class={`mev-new${team ? '' : ' is-room'}${isHalf(right) ? ' is-half' : ''}`} style={{ backgroundImage: url(right) }} />
      <svg class="mev-cut" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path d="M534 0L466 1000" pathLength="1" /></svg>
      <div class="mev-shade" />
      <h2 class="mev-title">{again ? T.titleAgain : T.title}</h2>
      <div class="mev-day is-old">{again ? T.last : T.day1}<b>{fmt(e.month.fromAvg)}</b></div>
      <button type="button" class="mev-day is-now evs-primary">{T.today}<b>{T.start}</b></button>
    </div>
  );
}

/** 이번 달 가장 많이 오른 실력(오른 것이 없으면 null) */
const best = (x: { from: MonthEvalSkills; now: MonthEvalSkills }) => {
  const list = EVAL_CORE.map((k) => ({ k, d: points(x.now[k], R) - points(x.from[k], R) })).sort((a, b) => b.d - a.d);
  return list[0]!.d > 0 ? list[0]! : null;
};

function Order({ s, e, choose }: { s: GameState; e: Props['e']; choose: (id: string) => void }) {
  const m = e.month;
  return (
    <div class="mev-screen mev-order">
      <div class="mev-bg" style={{ backgroundImage: url('scene/portrait/practice-room.webp') }} />
      <h2 class="mev-title">{T.who}</h2>
      <div class="mev-cards">
        {lineup(m).map((id, i) => {
          const row = m.members.find((x) => x.id === id)!;
          const said = (MORNING.eval.turn[id] as string[] | undefined)?.[e.step] ?? '';
          const up = best(row);
          return (
            <button type="button" key={id} class="mev-card" data-member={id} style={{ '--c': color(id) } as never} onClick={() => choose(id)}>
              <Head id={id} cls="mev-bust" />
              <span><b>{names(s, id).short}</b>{said ? <small>{said}</small> : up ? <small>{T[up.k]} <em>+{num(up.d)}</em></small> : null}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 0→1, ms 동안. 움직임 줄이기면 바로 1. */
function useProgress(ms: number) {
  const [t, set] = useState(() => (calm() ? 1 : 0));
  useEffect(() => {
    if (calm()) return;
    let id = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      set(1 - (1 - p) ** 3);
      if (p < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, []);
  return t;
}

function Skill({ label, from, now, t }: { label: string; from: number; now: number; t: number }) {
  const max = 100 * R.studio.pointScale;
  const a = points(from, R), b = points(now, R);
  const cur = Math.round(a + (b - a) * t), d = cur - a;
  const pct = (x: number) => Math.max(0, Math.min(100, (x / max) * 100));
  return (
    <div class="mev-skill">
      <p><span>{label}</span><em>{num(cur)}<small class={b < a ? 'is-down' : ''}>{b === a ? '' : `${d > 0 ? '+' : ''}${num(d)}`}</small></em></p>
      <span class="mev-track">
        <i style={{ width: `${pct(Math.min(a, cur))}%` }} />
        <u class={cur < a ? 'is-down' : ''} style={{ left: `${pct(Math.min(a, cur))}%`, width: `${pct(Math.abs(cur - a))}%` }} />
      </span>
    </div>
  );
}

function TeamBar({ value, target, short }: { value: number; target: number; short?: boolean }) {
  const v = points(value, R), line = points(target, R);
  const max = Math.max(line * 1.46, v * 1.05);
  return (
    <div class="mev-team">
      <span>{T.team}</span><b>{num(v)}</b>
      {short && line > v ? <strong>{T.short.replace('{n}', num(line - v))}</strong> : null}
      <div class="mev-gauge">
        <i style={{ width: `${(v / max) * 100}%` }} />
        <u style={{ left: `${(line / max) * 100}%` }} /><s style={{ left: `${(line / max) * 100}%` }}>{T.line.replace('{n}', num(line))}</s>
      </div>
    </div>
  );
}

function Grow({ s, e, next, skip }: { s: GameState; e: Props['e']; next: () => void; skip: () => void }) {
  const m = e.month;
  const order = turnOrder(m);
  const id = order[m.at]!;
  const row = m.members.find((x) => x.id === id)!;
  const t = useProgress(FILL_MS);
  const go = useRef(next);
  go.current = next;
  useEffect(() => {
    if (calm()) return;
    const timer = setTimeout(() => go.current(), TURN_MS);
    return () => clearTimeout(timer);
  }, []);
  const prior = teamSoFar(e, m.at), after = teamSoFar(e, m.at + 1);
  const boostShown = m.boost > 0 && (m.at > 0 || t === 1);
  const art = ['T01', 'T02', 'T03', 'T20'].includes(id) ? `art/link-live/${id}.webp` : hasArt(bust(id)) ? bust(id) : null;
  return (
    <div class="mev-screen mev-grow" onClick={next}>
      {art ? <div class="mev-art" style={{ backgroundImage: url(art), ...memberBg(asMember(art), 'arms') }} /> : <div class="mev-art is-face" style={{ '--c': color(id) } as never}><MemberFace id={id} size={220} /></div>}
      <div class="mev-fade" />
      <div class="mev-turns">
        {order.map((x, i) => (
          <span key={x} class={i === m.at ? 'is-on' : i < m.at ? 'is-done' : ''} style={{ '--c': color(x) } as never}>
            <Head id={x} cls="mev-face" />
            {i === 0 && boostShown ? <em class="mev-boost" role="status">{T.motivation.replace('{n}', String(m.boost))}</em> : null}
          </span>
        ))}
      </div>
      <div class="mev-stats">
        <h2>{names(s, id).full}</h2>
        <p class="mev-since">{m.prev ? T.sinceAgain : T.since}</p>
        {EVAL_CORE.map((k) => <Skill key={k} label={T[k]} from={row.from[k]} now={row.now[k]} t={t} />)}
      </div>
      <button type="button" class="mev-btn is-skip evs-primary" onClick={(ev) => { ev.stopPropagation(); skip(); }}>{T.skip}</button>
      <TeamBar value={prior + (after - prior) * t} target={e.target} />
    </div>
  );
}

const Say = ({ id, name, text }: { id: string; name: string; text: string }) => (
  <div class="mev-say" style={{ '--c': color(id) } as never}><Head id={id} cls="mev-ava" /><div><b>{name}</b><p>{text.replace(/^“|”$/g, '')}</p></div></div>
);

function Result({ s, e, v, team, close }: { s: GameState; e: Props['e']; v: ReturnType<typeof evalView>; team: boolean; close: () => void }) {
  const m = e.month;
  // 배치는 판정(통과 · 미달)이 먼저, 통과 가운데 아슬아슬만 따로. 대표 말은 ceoLine 그대로.
  const kind: 'pass' | 'close' | 'fail' = !e.pass ? 'fail' : v.ceoLine.kind === 'close' ? 'close' : 'pass';
  const bg = team ? sceneArt(storyPath(kind === 'pass' ? 'monthly-great' : kind === 'close' ? 'monthly-close-pass' : 'monthly-retry')) : PRACTICE_BG;
  const [later, showLater] = useState(false);
  const need = s.company.debutDay == null ? stageNeed(s, R) : null;
  const done = useRef(false);
  useEffect(() => {
    // 도장이 찍히는 순간에 맞춤
    const timer = setTimeout(() => { if (!playJingle(evalJingle(e.pass))) play(e.pass ? 'great' : 'fail'); }, calm() ? 0 : 260);
    return () => clearTimeout(timer);
  }, []);
  // 한마디(있는 글 그대로): 통과는 셋(첫 순서 멤버 포함), 아슬아슬 · 미달은 첫 순서 멤버 하나
  const talk = turnOrder(m).map((id) => ({ id, line: ST.exam.find((x) => x.id === id)?.[e.pass ? 'pass' : 'fail'] }))
    .filter((x): x is { id: string; line: string } => !!x.line).slice(0, kind === 'pass' ? 3 : 1);
  const grown = m.members
    .map((x) => ({ ...x, sum: EVAL_CORE.reduce((a, k) => a + x.now[k] - x.from[k], 0) }))
    .sort((a, b) => b.sum - a.sum)[0]!;
  const up = kind === 'fail' && grown.sum > 0 ? best(grown) : null;
  return (
    <div class={`mev-screen mev-result is-${kind}`} onClick={() => showLater(true)}>
      <div class={`mev-bg${team ? '' : ' is-room'}`} style={{ backgroundImage: url(bg) }} />
      <div class={`mev-stamp${e.pass ? '' : ' is-fail'}`} role="status">{v.stamp}</div>
      <div class="mev-says">{talk.map((x) => <Say key={x.id} id={x.id} name={names(s, x.id).full} text={x.line} />)}</div>
      {kind === 'fail' ? (
        <div class="mev-after">
          {up ? (
            <>
              <div class="mev-top" style={{ '--c': color(grown.id) } as never}><Head id={grown.id} cls="mev-ava" /><div><small>{T.top}</small>{names(s, grown.id).full}</div></div>
              <Skill label={T[up.k]} from={grown.from[up.k]} now={grown.now[up.k]} t={1} />
            </>
          ) : null}
          {v.drill ? <p class="mev-drill"><small>{v.drill.head}</small>{v.drill.text}</p> : null}
        </div>
      ) : null}
      <div class="mev-ceo"><b>{FW.roles.ceo}<small>{e.name}</small></b><p>{v.ceoLine.text}</p></div>
      {kind !== 'pass' ? <TeamBar value={e.avg} target={e.target} short={!e.pass} /> : null}
      {later && need ? <p class="mev-later">{PRESSURE_TEXT.evalStage.later} {need.value} / {need.target}</p> : null}
      <button type="button" class="mev-btn evs-primary" onClick={(ev) => { ev.stopPropagation(); if (!done.current) { done.current = true; close(); setTimeout(() => { done.current = false; }, LOCK_MS); } }}>{T.next}</button>
    </div>
  );
}
