import { CEO_HALF } from './ceo-art';
import {evaluationMemory} from '../core/first-team-stories';
// 첫째 · 둘째 월말 평가 화면(DEC-205): 첫날과 오늘 → 누가 먼저 → 한 명씩 성장 → (첫 평가만, DEC-343) 마지막 장면 → 결과. 가로 전용(DEC-193).
// 판정 · 값 · 진행 단계는 저장(EvalScene.month)에서 읽기만 하고, 화면은 보여 주기만 한다. 데뷔 평가는 EvalScene.tsx의 기존 화면.
import { crowdPoints } from '../core/crowd';
import { geomOf, halfFile } from './member-art';
import './month-px.css';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import ST from '../../data/studio.json';
import { MORNING, evalView } from '../core/morning';
import { points } from '../core/points';
import { gateName } from './ReadyRing';
import { PRESSURE_TEXT } from '../core/pressure-state';
import { EVAL_CORE, growTeam, lineup, resultFace, teamSoFar, turnOrder } from '../core/month-eval';
import { placeArt, resultArt } from './month-result';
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

/** 설계 크기로 그리고 창에 맞춰 통째로 줄이거나 키움. 남는 쪽은 폭 · 높이를 늘림.
 *  993×459(좁으면 720×406). 결과 화면은 844×390(작은 폰은 720×406). */
function useFrame(result: boolean) {
  const read = () => (typeof window === 'undefined' ? [993, 459] : [window.innerWidth, window.innerHeight]);
  const [[vw, vh], set] = useState(read);
  useEffect(() => {
    const on = () => set(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const small = vw! < (result ? 800 : 900);
  const [w, h] = small ? [720, 406] : result ? [844, 390] : [993, 459];
  const k = Math.min(vw! / w!, vh! / h!);
  return { small, k, w: vw! / k, h: vh! / k };
}

/** 결과 화면의 차례: 숫자(0.9초) → 멈춤(0.4초) → 결과 → 한마디(0.3초 뒤). 누르거나 「움직임 줄이기」면 바로 done. */
type Beat = 'count' | 'hold' | 'reveal' | 'done';
const HOLD_MS = 400, SAY_MS = 300;
function useBeat(on: boolean) {
  const [beat, set] = useState<Beat>(() => (calm() ? 'done' : 'count'));
  useEffect(() => {
    if (!on) return;
    if (calm()) { set('done'); return; }
    if (beat === 'done') return;
    const [ms, next] = beat === 'count' ? [FILL_MS, 'hold'] as const : beat === 'hold' ? [HOLD_MS, 'reveal'] as const : [SAY_MS, 'done'] as const;
    const timer = setTimeout(() => set(next), ms);
    return () => clearTimeout(timer);
  }, [on, beat]);
  return [beat, () => set('done')] as const;
}

const names = (s: GameState, id: string) => {
  const full = s.members.find((m) => m.id === id)?.name ?? '';
  return { full, short: full.length === 3 ? full.slice(1) : full };
};
const color = (id: string) => memberColor(id)?.bg ?? '#7142ca';
const url = (p: string) => `url("${portraitUrl(p)}")`;
/** DEC-275: 장소 그림(사람 없음) + 새 그림 멤버. 옛 화풍의 단체 원화(monthly-* · w104 · w1-01)는 쓰지 않음 */
const PLACE = { stage: 'scene/portrait/monthly-stage.webp', room: PRACTICE_BG };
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
  const frame = useFrame(m.stage === 'result');
  const [beat, finish] = useBeat(m.stage === 'result');
  const root = useRef<HTMLDivElement>(null);
  const locked = useRef(0);
  const again = !!m.prev;
  // 마지막 멤버부터 숫자가 오르는 동안 두근, 멈추면 정적, 결과가 드러나면 풀림
  useTension(m.stage === 'grow' && m.at >= m.members.length - 1 ? 'build'
    : m.stage !== 'result' ? null : beat === 'count' ? 'build' : beat === 'hold' ? 'hush' : null, TURN_MS);
  // 화면이 바뀐 직후의 누름은 버림(연타가 다음 화면까지 넘기지 않게)
  useLayoutEffect(() => { locked.current = performance.now() + LOCK_MS; }, [m.stage, m.at, beat === 'done']);
  useEffect(() => { root.current?.focus({ preventScroll: true }); }, [m.stage]);
  const tap = (f: (x: GameState) => unknown) => () => {
    if (performance.now() < locked.current) return;
    run((x) => { const n = openEval(x); if (n?.day === e.day && n.step === e.step) f(x); });
  };
  return (
    <div class="mev-root modal" role="dialog" aria-modal="true" aria-label={e.name} data-monthly={String(e.step)} data-eval-phase={m.stage}>
      <div ref={root} tabIndex={-1} onKeyDown={(ev) => {
        // 글쇠만 쓰는 경우: 화면 자체에서 Enter · 스페이스 = 화면 누름(결과가 다 나온 뒤에는 「다음 달로」). 누르고 있는 글쇠는 버림
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        if (ev.repeat) { ev.preventDefault(); return; }
        if (ev.target === ev.currentTarget) { ev.preventDefault(); ev.currentTarget.querySelector<HTMLElement>(m.stage === 'result' && beat === 'done' ? '.evs-primary' : '.mev-screen')?.click(); }
      }} class={`mev-frame${frame.small ? ' is-small' : ''}`} style={{ width: `${frame.w}px`, height: `${frame.h}px`, transform: `scale(${frame.k})` }}>
        {m.stage === 'compare' ? <Compare s={s} e={e} w={frame.small ? frame.w * .91 : frame.w} again={again} go={tap(act.evalStart)} />
          : m.stage === 'order' && m.staged ? <StageOrder s={s} m={m} choose={(id) => tap((x) => act.evalFirst(x, id))()} photo={(day) => tap((x) => act.evalPhoto(x, day))()} go={tap(act.evalGo)} />
          : m.stage === 'order' ? <Order s={s} e={e} w={frame.w} small={frame.small} choose={(id) => tap((x) => act.evalFirst(x, id))()} />
          : m.stage === 'grow' ? <Grow key={m.at} s={s} e={e} w={frame.w} small={frame.small} next={tap((x) => act.evalNext(x, m.at))} skip={tap(act.evalSkip)} />
          : m.stage === 'cut' ? <StageLast s={s} m={m} done={tap(act.evalCut)} skip={tap(act.evalSkip)} />
          : <Result s={s} e={e} v={v} w={frame.w} h={frame.h} small={frame.small} beat={beat}
            still={beat === 'done' ? <StageStill s={s} m={m} /> : null} skip={() => { if (performance.now() >= locked.current) finish(); }} close={tap(act.closeEval)} />}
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

function TeamBar({ value, target }: { value: number; target: number }) {
  const v = points(value, R), line = points(target, R);
  const max = Math.max(line * 1.3, v * 1.05);
  return (
    <div class="mev-team">
      <span>{T.team}</span><b>{num(v)}</b>
      <div class="mev-gauge">
        <Cells n={44} max={max} to={v} tone={(x) => x > line ? '#bafffc' : '#9b7bf0'} />
        <u style={{ left: `${(line / max) * 100}%` }} /><s style={{ left: `${(line / max) * 100}%` }}>{T.line.replace('{n}', num(line))}</s>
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
      <TeamBar value={growTeam(e, m.at, t)} target={e.target} />
    </div>
  );
}

/** 대사는 문장마다 끊어 줄바꿈(한 문장이 넘칠 때만 문장 안에서) */
const Line = ({ text }: { text: string }) => <p>{(text.replace(/^“|”$/g, '').match(/[^.?!]+[.?!]*/g) ?? []).map((x, i) => <span key={i}>{x.trim()} </span>)}</p>;

function Result({ s, e, v, w, h, small, beat, still, skip, close }: { s: GameState; e: Props['e']; v: ReturnType<typeof evalView>; w: number; h: number; small: boolean; beat: Beat; still: preact.ComponentChildren; skip: () => void; close: () => void }) {
  const m = e.month;
  const t = useProgress(FILL_MS);
  const shown = beat === 'reveal' || beat === 'done', done = beat === 'done';
  const [later, showLater] = useState(false);
  const [spoken, speak] = useState('');
  const need = s.company.debutDay == null ? stageNeed(s, R) : null;
  useEffect(() => {
    if (shown && !playJingle(evalJingle(e.pass))) play(e.pass ? 'great' : 'fail');
  }, [shown]);

  const who = resultFace(m, e.pass);
  const art = resultArt(e.pass, who.id, hasArt);
  const four = !!art?.four;
  const left = four ? (small ? 230 : 262) : (small ? 196 : 262);
  const [second,showSecond]=useState(false);
  const memory=evaluationMemory(s,e.day,e.pass);
  const line = second&&memory ? memory : four ? v.ceoLine.text : ST.exam.find((x) => x.id === who.id)?.[e.pass ? 'pass' : 'fail'];
  const name = names(s, who.id).full;
  // 조건(DEC-416): 판정한 때 남긴 값을 가는 줄로. 조건 값이 없는 옛 기록은 아무것도 더하지 않음
  const gates = (e.gates ?? []).map((g) => {
    const n = (x: number) => (g.id === 'stamina' ? Math.floor(x) : points(x, R));
    return { id: g.id, ok: g.ok, value: g.ok ? n(g.value) : Math.min(n(g.value), n(g.target) - 1), target: n(g.target) };
  });
  const speaker = four||second ? FW.roles.ceo : name;
  const tag = !second && !e.pass && who.grew && !four ? T.grew : '';
  // 4인 그림의 미달: 대표 말 아래에 가장 많이 큰 멤버 이름 한 줄
  const top = !second && four && !e.pass && who.grew ? `${T.top} · ${name}` : '';
  const gap = points(e.avg, R) - points(e.target, R);
  // 점수는 넘었는데 조건 때문에 떨어졌으면 모자란 조건의 이름을 쓴다
  const missed = (e.gates ?? []).filter((g) => !g.ok).map((g) => gateName(g.id)).join(' · ');
  const diff = e.pass ? T.over.replace('{n}', num(gap)) : gap < 0 || !missed ? T.short.replace('{n}', num(Math.max(0, -gap))) : T.missed.replace('{이름}', missed);
  const label = e.gates?.length ? T.score : T.team;
  const drill = !e.pass ? v.drill?.text : undefined;
  // 읽어 주기는 결과가 다 나온 뒤 한 번만(오르는 숫자는 읽지 않음)
  useEffect(() => {
    if (done) speak([v.stamp, `${label} ${fmt(e.avg)}, ${diff}`, [speaker, tag].filter(Boolean).join(', '), line?.replace(/^“|”$/g, ''), top, drill]
      .filter(Boolean).map((x) => (/[.?!]$/.test(x!) ? x : `${x}.`)).join(' '));
  }, [done,second]);
  const from = teamSoFar(e, m.members.length - 1);
  // 844×390 기준 배치. 더 높은 화면은 글 묶음을 가운데로.
  const dy = small ? 14 + (h - 406) / 2 : (h - 390) / 2;
  const score = <>{label} {fmt(e.avg)} <em>{diff}</em></>;
  return (
    <div class={`mev-screen mev-result is-${e.pass ? 'pass' : 'fail'}${four ? ' is-four' : ''} is-${beat}`} style={{ '--dy': `${dy}px`, '--box': `${left}px` } as never} onClick={skip}>
      <div class="mev-art" style={{ left: `${left}px` }}>
        {second ? <div style={{height:'100%',background:url(CEO_HALF)+' center top / auto 140% no-repeat'}}/> : art ? <img alt="" aria-hidden="true" draggable={false} data-man={four ? undefined : who.id} src={portraitUrl(art.src)}
          style={Object.fromEntries(Object.entries(placeArt(art, w - left, h)).map(([k, x]) => [k, `${x}px`]))} />
          : <Man id={who.id} at={{ x: (w - left) / 2, head: h * .14, face: 140 }} />}
      </div>
      <div class="mev-veil" />
      <div class="mev-shade" />
      {!shown ? (
        <div class="mev-count" aria-hidden="true">
          <span>{label}</span>
          <b>{num(Math.round(points(from, R) + (points(e.avg, R) - points(from, R)) * (beat === 'count' ? t : 1)))}</b>
          <small>{T.line.replace('{n}', fmt(e.target))}</small>
        </div>
      ) : <p class="mev-word">{v.stamp}</p>}
      {done ? (
        <>
          {gates.length ? <ul class="mev-gates">{gates.map((g) => <li key={g.id} data-gate={g.id} data-short={g.ok ? undefined : ''}>
            <span>{gateName(g.id)}</span><b>{num(g.value)}<small> / {num(g.target)}</small></b></li>)}</ul> : null}
          {need ? <button type="button" class="mev-score" aria-expanded={later} onClick={(ev) => { ev.stopPropagation(); showLater(true); }}>{score}</button>
            : <p class="mev-score">{score}</p>}
          {line ? (
            <div class="mev-say" style={four ? undefined : { '--c': color(who.id) } as never}>
              <p class="mev-name"><b>{speaker}</b>{tag ? <small>{tag}</small> : null}</p>
              <Line text={line} />
              {top ? <p class="mev-grown">{top}</p> : null}
            </div>
          ) : null}
          <button type="button" class="mev-btn px-btn-main evs-primary" onClick={(ev) => { ev.stopPropagation(); if(memory&&!second)showSecond(true);else close(); }}>{memory&&!second?'대표 면담':T.next}</button>
          {drill ? <p class="mev-drill">{drill}</p> : null}
          {later && need ? <p class="mev-later">{PRESSURE_TEXT.evalStage.later} {crowdPoints(need.value, 'popularity', R)} / {crowdPoints(need.target, 'popularity', R)}</p> : null}
        </>
      ) : null}
      {still}
      <p class="mev-sr" role="status">{spoken}</p>
    </div>
  );
}
