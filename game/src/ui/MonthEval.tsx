// 첫째 · 둘째 월말 평가 화면(DEC-205): 첫날과 오늘 → 누가 먼저 → 한 명씩 성장 → (첫 평가만, DEC-343) 마지막 장면 → 결과. 가로 전용(DEC-193).
// 판정 · 값 · 진행 단계는 저장(EvalScene.month)에서 읽기만 하고, 화면은 보여 주기만 한다. 데뷔 평가는 EvalScene.tsx의 기존 화면.
import { geomOf, halfFile } from './member-art';
import './month-px.css';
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
import { PxFace } from './pixel';
import { play } from './sfx';
import { playJingle } from './jingle';
import { evalJingle } from './jingle-map';
import { useTension } from './tension';
import { PRACTICE_BG } from './new-art';
import { StageKept, StageLast, StageOrder, StageStill } from './MonthStage';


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
const color = (id: string) => memberColor(id)?.bg ?? '#7142ca';
const url = (p: string) => `url("${portraitUrl(p)}")`;
/** DEC-275: 장소 그림(사람 없음) + 새 그림 멤버. 옛 화풍의 단체 원화(monthly-* · w104 · w1-01)는 쓰지 않음 */
const PLACE = { stage: 'scene/portrait/monthly-stage.webp', room: PRACTICE_BG, night: 'scene/portrait/practice-small-night.webp' };
const half = (id: string) => halfFile(id, 'base', 'A0');
type Spot = { x: number; head: number; face: number };
/** 새 반신 한 명. x = 얼굴 가운데, head = 머리끝, face = 머리끝~턱(px) */
function Man({ id, at, cls }: { id: string; at: Spot; cls?: string }) {
  if (!hasArt(half(id))) return <i class={`mev-man is-face ${cls ?? ''}`} data-man={id} style={{ left: `${at.x}px`, top: `${at.head}px`, '--f': `${at.face}px` } as never}><MemberFace id={id} size={96} /></i>;
  const g = geomOf(id, 'base', 'A0'), k = at.face / (g.chin - g.top);
  return <img class={`mev-man ${cls ?? ''}`} data-man={id} alt="" aria-hidden="true" draggable={false} src={portraitUrl(half(id))}
    style={{ left: `${at.x - g.cx * k}px`, top: `${at.head - g.top * k}px`, height: `${g.h * k}px`, width: `${g.w * k}px` }} />;
}
/** x0~x1을 사람 수대로 나눠 한 줄로(겹치거나 되풀이하지 않음) */
const row = (ids: string[], x0: number, x1: number, head: number, face: number): { id: string; at: Spot }[] => {
  const col = (x1 - x0) / Math.max(1, ids.length), f = Math.min(face, col * .56);
  return ids.map((id, i) => ({ id, at: { x: x0 + col * (i + .5), head, face: f } }));
};
/** 점 게이지 n칸. tone(칸 가운데 값) = 칸 색 */
function Cells({ n, max, to, tone }: { n: number; max: number; to: number; tone: (mid: number) => string }) {
  return <svg class="mev-cells" viewBox={`0 0 ${n * 10} 10`} preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">
    {Array.from({ length: n }, (_, k) => {
      const a = max * k / n, f = Math.max(0, Math.min(1, (to - a) / (max / n)));
      return <g key={k}><rect x={k * 10 + 1} width="8" height="10" fill="#4a3c78" />{f > 0 ? <rect x={k * 10 + 1} width={Math.max(2, 8 * f)} height="10" fill={tone(a + max / n / 2)} /> : null}</g>;
    })}
  </svg>;
}

export function MonthEval({ s, e, run }: Props) {
  const m = e.month;
  const v = evalView(e);
  const frame = useFrame();
  const root = useRef<HTMLDivElement>(null);
  const locked = useRef(0);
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
        {m.stage === 'compare' ? <Compare s={s} e={e} w={frame.small ? frame.w * .91 : frame.w} again={again} go={tap(act.evalStart)} />
          : m.stage === 'order' && m.staged ? <StageOrder s={s} m={m} choose={(id) => tap((x) => act.evalFirst(x, id))()} photo={(day) => tap((x) => act.evalPhoto(x, day))()} go={tap(act.evalGo)} />
          : m.stage === 'order' ? <Order s={s} e={e} w={frame.w} small={frame.small} choose={(id) => tap((x) => act.evalFirst(x, id))()} />
          : m.stage === 'grow' ? <Grow key={m.at} s={s} e={e} w={frame.w} small={frame.small} next={tap((x) => act.evalNext(x, m.at))} skip={tap(act.evalSkip)} />
          : m.stage === 'cut' ? <StageLast s={s} m={m} done={tap(act.evalCut)} skip={tap(act.evalSkip)} />
          : <><Result s={s} e={e} v={v} w={frame.w} small={frame.small} close={tap(act.closeEval)} /><StageStill s={s} m={m} /></>}
      </div>
    </div>
  );
}

/** 사진 한 장: 장소 위에 네 사람을 한 줄로. w = 사진 안쪽 폭(px) */
function Photo({ ids, bg, w }: { ids: string[]; bg: string; w: number }) {
  return <div class="mev-pic" style={{ width: `${w}px`, height: `${w * .6}px`, backgroundImage: url(bg) }}>
    {row(ids, 0, w, w * .1, w * .11).map((p) => <Man key={p.id} {...p} />)}
  </div>;
}

function Compare({ s, e, w, again, go }: { s: GameState; e: Props['e']; w: number; again: boolean; go: () => void }) {
  const ids = lineup(e.month);
  return (
    <div class="mev-screen mev-compare" onClick={go}>
      <h2 class="mev-title">{again ? T.titleAgain : T.title}</h2>
      <figure class="mev-photo is-old">
        <Photo ids={ids} bg={PLACE.room} w={w * .38} />
        <figcaption class="mev-day is-old">{again ? T.last : T.day1}<b>{fmt(e.month.fromAvg)}</b></figcaption>
      </figure>
      <figure class="mev-photo is-new">
        <Photo ids={ids} bg={PLACE.stage} w={w * .48} />
        <figcaption>{T.today}</figcaption>
      </figure>
      <StageKept s={s} m={e.month} />
      <button type="button" class="mev-btn mev-day is-now px-btn-main evs-primary">{e.month.staged ? T.order : T.start}</button>
    </div>
  );
}

/** 이번 달 가장 많이 오른 실력(오른 것이 없으면 null) */
const best = (x: { from: MonthEvalSkills; now: MonthEvalSkills }) => {
  const list = EVAL_CORE.map((k) => ({ k, d: points(x.now[k], R) - points(x.from[k], R) })).sort((a, b) => b.d - a.d);
  return list[0]!.d > 0 ? list[0]! : null;
};

function Order({ s, e, w, small, choose }: { s: GameState; e: Props['e']; w: number; small: boolean; choose: (id: string) => void }) {
  const m = e.month, ids = lineup(m), col = (w - 24) / ids.length;
  return (
    <div class="mev-screen mev-order">
      <div class="mev-bg" style={{ backgroundImage: url(PLACE.room) }} />
      <h2 class="mev-title">{T.who}</h2>
      <div class="mev-cards">
        {ids.map((id, i) => {
          const r = m.members.find((x) => x.id === id)!;
          const said = (MORNING.eval.turn[id] as string[] | undefined)?.[e.step] ?? '';
          const up = best(r);
          return (
            <button type="button" key={id} class="mev-card" data-member={id} style={{ '--c': color(id) } as never} onClick={() => choose(id)}>
              <Man id={id} at={{ x: col / 2, head: small ? 62 : 74, face: Math.min(small ? 74 : 92, col * .45) }} />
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
  const a = points(from, R), b = points(now, R);
  const cur = Math.round(a + (b - a) * t), d = cur - a;
  return (
    <div class="mev-skill">
      <p><span>{label}</span><em>{num(cur)}<small class={b < a ? 'is-down' : ''}>{b === a ? '' : `${d > 0 ? '+' : ''}${num(d)}`}</small></em></p>
      <Cells n={28} max={100 * R.studio.pointScale} to={Math.max(a, cur)} tone={(x) => x <= Math.min(a, cur) ? '#9b7bf0' : cur < a ? '#ffb3b3' : '#bafffc'} />
    </div>
  );
}

function TeamBar({ value, target, short }: { value: number; target: number; short?: boolean }) {
  const v = points(value, R), line = points(target, R);
  const max = Math.max(line * 1.3, v * 1.05);
  return (
    <div class="mev-team">
      <span>{T.team}</span><b>{num(v)}</b>
      <div class="mev-gauge">
        <Cells n={44} max={max} to={v} tone={(x) => x > line ? '#bafffc' : '#9b7bf0'} />
        <u style={{ left: `${(line / max) * 100}%` }} /><s style={{ left: `${(line / max) * 100}%` }}>{T.line.replace('{n}', num(line))}</s>
        {short && line > v ? <strong style={{ right: `${100 - (v / max) * 100}%` }}>{T.short.replace('{n}', num(line - v))}</strong> : null}
      </div>
    </div>
  );
}

function Grow({ s, e, w, small, next, skip }: { s: GameState; e: Props['e']; w: number; small: boolean; next: () => void; skip: () => void }) {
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
  return (
    <div class="mev-screen mev-grow" onClick={next}>
      <div class="mev-bg" style={{ backgroundImage: url(PLACE.room) }} />
      <div class="mev-spot" />
      <Man id={id} at={{ x: w * .24, head: small ? 80 : 90, face: small ? 108 : 128 }} />
      <div class="mev-fade" />
      <StageKept s={s} m={m} id={id} />
      <div class="mev-turns">
        {order.map((x, i) => (
          <span key={x} class={i === m.at ? 'is-on' : i < m.at ? 'is-done' : ''} style={{ '--c': color(x) } as never}>
            <PxFace id={x} on={i === m.at} />
            {i === 0 && boostShown ? <em class="mev-boost" role="status">{T.motivation.replace('{n}', String(m.boost))}</em> : null}
          </span>
        ))}
      </div>
      <div class="mev-stats">
        <h2>{names(s, id).full}</h2>
        <p class="mev-since">{m.prev ? T.sinceAgain : T.since}</p>
        {EVAL_CORE.map((k) => <Skill key={k} label={T[k]} from={row.from[k]} now={row.now[k]} t={t} />)}
      </div>
      <button type="button" class="mev-btn is-skip px-btn evs-primary" onClick={(ev) => { ev.stopPropagation(); skip(); }}>{T.skip}</button>
      <TeamBar value={prior + (after - prior) * t} target={e.target} />
    </div>
  );
}

const Say = ({ id, name, text }: { id: string; name: string; text: string }) => (
  <div class="mev-say" style={{ '--c': color(id) } as never}><PxFace id={id} /><div><b>{name}</b><p>{text.replace(/^“|”$/g, '')}</p></div></div>
);

function Result({ s, e, v, w, small, close }: { s: GameState; e: Props['e']; v: ReturnType<typeof evalView>; w: number; small: boolean; close: () => void }) {
  const m = e.month;
  // 배치는 판정(통과 · 미달)이 먼저, 통과 가운데 아슬아슬만 따로. 대표 말은 ceoLine 그대로.
  const kind: 'pass' | 'close' | 'fail' = !e.pass ? 'fail' : v.ceoLine.kind === 'close' ? 'close' : 'pass';
  const bg = kind === 'pass' ? PLACE.stage : kind === 'close' ? PLACE.room : PLACE.night;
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
      <div class="mev-bg" style={{ backgroundImage: url(bg) }} />
      {/* 도장 자리(왼쪽 위)는 비우고 한 줄로. 미달은 가장 많이 큰 멤버만 밝게 */}
      <div class="mev-men">{row(lineup(m), small ? 126 : 172, w - 16, kind === 'pass' ? 30 : 40, kind === 'pass' ? (small ? 96 : 122) : (small ? 72 : 92)).map((p) => <Man key={p.id} {...p} cls={up && p.id === grown.id ? 'is-lit' : kind === 'fail' ? 'is-dim' : ''} />)}</div>
      <div class={`mev-stamp${e.pass ? '' : ' is-fail'}`} role="status">{v.stamp}</div>
      <div class="mev-says">{talk.map((x) => <Say key={x.id} id={x.id} name={names(s, x.id).full} text={x.line} />)}</div>
      {kind === 'fail' ? (
        <div class="mev-after">
          {up ? (
            <>
              <div class="mev-top" style={{ '--c': color(grown.id) } as never}><PxFace id={grown.id} /><div><small>{T.top}</small>{names(s, grown.id).full}</div></div>
              <Skill label={T[up.k]} from={grown.from[up.k]} now={grown.now[up.k]} t={1} />
            </>
          ) : null}
          {v.drill ? <p class="mev-drill"><small>{v.drill.head}</small>{v.drill.text}</p> : null}
        </div>
      ) : null}
      <div class="mev-ceo"><b>{FW.roles.ceo}<small>{e.name}</small></b><p>{v.ceoLine.text}</p></div>
      {kind !== 'pass' ? <TeamBar value={e.avg} target={e.target} short={!e.pass} /> : null}
      {later && need ? <p class="mev-later">{PRESSURE_TEXT.evalStage.later} {need.value} / {need.target}</p> : null}
      <button type="button" class="mev-btn px-btn-main evs-primary" onClick={(ev) => { ev.stopPropagation(); if (!done.current) { done.current = true; close(); setTimeout(() => { done.current = false; }, LOCK_MS); } }}>{T.next}</button>
    </div>
  );
}
