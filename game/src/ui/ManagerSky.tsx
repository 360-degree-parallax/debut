// 매니저 별자리(DEC-246, 시안 SK_1 ~ SK_3): 하늘 → 길 → 별 켜기. 993×459 시안 좌표를 화면 크기에 맞춰 놓는다.
// 읽기만 함. 「켜기」는 표시 기록(manager-stars.ts)뿐이고 게임 상태 · 규칙은 바꾸지 않는다. 확률 · 자질 숫자는 안 냄.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren, RefObject } from 'preact';
import type { GameState } from '../core/model';
import { SKILL_NAME } from '../core/manager';
import { firstWeekend } from '../core/first-week08';
import { personalDay } from '../core/week-plan';
import { isDebuted } from '../core/notebook';
import { levelsOf, type Levels } from './manager-unlock';
import { ALL_STARS, SKIES, STEPS, firstReady, light, litLevels, missingFor, nearestStar, readyStars, skyOf, starFx, starXp, stateOf, xpSources, type Star, type StarAnswer } from './manager-stars';
import { TEAM, fill, type TeamNav } from './team-view';
import { cssUrl, portraitUrl } from './Face';
import './manager-sky.css';

const T = TEAM.sky;
/** 케어 물병 그림은 새 그림에서 빠져 케어력은 그림 없이 그림 */
const PROP: Record<string, string> = { schedule: 'cue', train: 'player', external: 'card', insight: 'notes' };
const prop = (area: string) => PROP[area] && portraitUrl(`art/story/prop-${PROP[area]}.webp`);
const stepName = (x: Star) => fill(T.step, { name: SKILL_NAME[x.skill]!, n: x.n });
/** 별 한 줄 이름: 열리는 답 → 더 잘 풀리는 업무 → 효과 없음 */
export function starTitle(x: Star): string {
  const fx = starFx(x);
  return fx.kind === 'answer' ? fx.answers[0]!.label : fx.kind === 'better' ? fill(T.better, { 업무: fx.tasks[0]! }) : T.none;
}

// ── 공통 ───────────────────────────────────────
export function useBox(): [RefObject<HTMLDivElement | null>, { w: number; h: number }] {
  const ref = useRef<HTMLDivElement>(null);
  const [box, set] = useState({ w: 993, h: 459 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => { if (el.clientWidth && el.clientHeight) set({ w: el.clientWidth, h: el.clientHeight }); };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(read);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, box];
}
/** 시드 고정 난수(별 점 자리가 화면마다 같게) */
const dust = (() => {
  let v = 7;
  const next = () => (v = (v * 48271) % 2147483647) / 2147483647;
  return Array.from({ length: 110 }, () => ({ x: next() * 100, y: next() * 89, r: next() < .1 ? 3 : 2, o: [.18, .28, .42, .7][Math.floor(next() * next() * 4)]! }));
})();
export function NightSky({ at = '50% 40%' }: { at?: string }) {
  return <div class="sk-bg" aria-hidden="true" style={{ '--at': at }}>
    <svg width="100%" height="100%">{dust.map((d, i) => <rect key={i} x={d.x + '%'} y={d.y + '%'} width={d.r} height={d.r} fill="#fff" opacity={d.o} />)}</svg>
  </div>;
}
/** 네 갈래 픽셀 별. r = 가운데에서 끝까지 */
export function pixelStar(x: number, y: number, r: number) {
  const u = r / 5.5;
  return [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((d) => {
    const q = d === 0 ? 5 : Math.abs(d) === 1 ? 1.5 : Math.abs(d) < 4 ? .9 : .5;
    return `M${(x - q * u).toFixed(1)} ${(y + (d - .5) * u).toFixed(1)}h${(2 * q * u).toFixed(1)}v${u.toFixed(1)}h${(-2 * q * u).toFixed(1)}z`;
  }).join('');
}
/** 아직인 별: 작은 네모 */
const Square = ({ x, y, r }: { x: number; y: number; r: number }) => <rect class="sk-off" x={x - r} y={y - r} width={2 * r} height={2 * r} />;
/** 별 하나(켜짐 · 켤 수 있음 · 아직). big = 능력의 가운데 별 */
function Dot({ x, y, state, k, big }: { x: number; y: number; state: string; k: number; big: boolean }) {
  return state === 'on' ? <path class="sk-on" d={pixelStar(x, y, (big ? 14 : 11) * k)} />
    : state === 'ready' ? <g class="sk-ready"><circle cx={x} cy={y} r={14 * k} /><path d={pixelStar(x, y, 8 * k)} /></g>
      : <Square x={x} y={y} r={(big ? 5 : 3.8) * k} />;
}
// ── 하늘 ───────────────────────────────────────
type P = readonly [number, number];
interface Shape { at: [number, number, number, number]; root: P; arms: P[][] }
/** 별자리 모양: 뿌리 별 + 능력 셋 × 별 셋(칸 안의 비율). 시안 SK_1 */
const SHAPE: Record<string, Shape> = {
  schedule: { at: [76, 196, 168, 176], root: [.12, .95], arms: [[[.30, .80], [.12, .55], [.22, .18]], [[.48, .88], [.50, .55], [.60, .28]], [[.70, .94], [.90, .66], [.96, .30]]] },
  care: { at: [244, 74, 176, 176], root: [.5, .98], arms: [[[.24, .74], [.05, .42], [.22, .10]], [[.5, .74], [.5, .50], [.5, .27]], [[.76, .74], [.95, .42], [.78, .10]]] },
  train: { at: [418, 206, 168, 166], root: [.5, .80], arms: [[[.20, .95], [.06, .58], [.24, .20]], [[.42, .56], [.56, .36], [.50, .06]], [[.80, .95], [.94, .58], [.76, .20]]] },
  external: { at: [590, 74, 170, 168], root: [.5, .60], arms: [[[.28, .44], [.10, .24], [.32, .08]], [[.72, .44], [.90, .24], [.68, .08]], [[.36, .80], [.52, .98], [.76, .88]]] },
  insight: { at: [752, 204, 168, 160], root: [.5, .50], arms: [[[.27, .28], [.50, .10], [.73, .28]], [[.22, .54], [.02, .52], [.10, .24]], [[.74, .66], [.50, .86], [.26, .76]]] },
};
/** 보이는 능력이 셋보다 적을 때의 모양(DEC-254): 능력 수에 맞춰 칸을 고르게 채움 */
const FEWER: Record<string, Partial<Shape>> = {
  'schedule:2': { root: [.14, .92], arms: [[[.30, .70], [.16, .40], [.36, .12]], [[.46, .90], [.70, .66], [.92, .34]]] },
  'train:2': { root: [.5, .86], arms: [[[.26, .74], [.10, .44], [.30, .14]], [[.74, .74], [.90, .44], [.70, .14]]] },
  'insight:1': { root: [.12, .80], arms: [[[.36, .50], [.62, .64], [.86, .18]]] },
};
const shapeOf = (area: { id: string; skills: string[] }): Shape => ({ ...SHAPE[area.id]!, ...FEWER[`${area.id}:${area.skills.length}`] });

export function ManagerSky({ s, nav }: { s: GameState; nav: TeamNav }) {
  const [ref, { w, h }] = useBox();
  const X = (v: number) => v * w / 993, Y = (v: number) => v * h / 459;
  const k = Math.max(.72, Math.min(w / 993, h / 459));
  const lv = levelsOf(s), lit = litLevels(s), ready = readyStars(s), pick = firstReady(s, ready), near = pick ? null : nearestStar(s);
  const posOf = (x: Star) => {
    const area = skyOf(x.skill), sh = shapeOf(area), p = sh.arms[area.skills.indexOf(x.skill)]![x.n - 1]!;
    return { x: X(sh.at[0] + p[0] * sh.at[2]), y: Y(sh.at[1] + p[1] * sh.at[3]), area };
  };
  const call = pick && posOf(pick);
  const callW = Math.min(220, Math.max(160, X(200)));
  const right = call ? call.x < w * .6 : true;
  const callX = call ? Math.max(8, Math.min(w - callW - 8, right ? call.x + X(92) * (w < 760 ? .5 : 1) : call.x - X(92) * (w < 760 ? .5 : 1) - callW)) : 0;
  const callY = call ? Math.max(56, call.y - 26) : 0;
  return <div class="sk sk-full" data-manager="sky"><div class="sk-stage" ref={ref}>
    <NightSky />
    <header class="sk-head" style={{ left: X(72) + 'px', right: (w - X(921)) + 'px' }}>
      <button class="sk-back" aria-label={TEAM.common.back} onClick={nav.back}><span aria-hidden="true">‹</span><b>{T.title}</b></button>
      <span class="sk-count">{ready.length ? fill(T.ready, { n: ready.length }) : near ? fill(T.near, { name: SKILL_NAME[near.skill]!, n: near.n, left: starXp(s, near).left }) : ALL_STARS.every((x) => stateOf(x, lv[x.skill]!, lit[x.skill]!) === 'on') ? T.allLit : ''}</span>
      <button class="sk-pill" data-office="career" onClick={() => nav.go('career')}>{T.card}</button>
    </header>
    {SKIES.map((area) => {
      const sh = shapeOf(area), [ax, ay, aw, ah] = sh.at;
      const W = X(aw), H = Y(ah), P = (p: P) => [p[0] * W + 6, p[1] * H + 6] as const;
      const [rx, ry] = P(sh.root);
      const total = fill(T.total, { n: area.skills.length * STEPS.length });
      const count = area.skills.reduce((a, id) => a + Math.min(lv[id]!, lit[id]!), 0);
      return <button key={area.id} class="sk-cons" data-sky={area.id} aria-label={area.name + ' ' + count + total} onClick={() => nav.go('stars', area.id)}
        style={{ left: X(ax) - 6 + 'px', top: Y(ay) - 6 + 'px', width: W + 12 + 'px', height: H + 12 + 'px' }}>
        {prop(area.id) && <i class="sk-prop" style={{ backgroundImage: 'url(' + prop(area.id) + ')' }} />}
        <svg width={W + 12} height={H + 12} aria-hidden="true">
          {area.skills.map((skill, i) => {
            let from = [rx, ry] as readonly [number, number];
            return STEPS.map((n) => {
              const to = P(sh.arms[i]![n - 1]!), on = stateOf({ skill, n }, lv[skill]!, lit[skill]!) === 'on', a = from;
              from = to;
              return <line key={skill + n} class={on ? 'sk-line on' : 'sk-line'} x1={a[0]} y1={a[1]} x2={to[0]} y2={to[1]} />;
            });
          })}
          <path class="sk-root" d={pixelStar(rx, ry, 9 * k)} />
          {area.skills.map((skill, i) => STEPS.map((n) => {
            const [x, y] = P(sh.arms[i]![n - 1]!), state = stateOf({ skill, n }, lv[skill]!, lit[skill]!);
            return <g key={skill + n} data-star={skill + ':' + n} data-state={state}><Dot x={x} y={y} state={state} k={k} big={n === 2} /></g>;
          }))}
        </svg>
        <span class="sk-name">{area.name}<em class={count ? 'on' : ''}>{count}</em><small>{total}</small></span>
      </button>;
    })}
    {pick && call && <>
      <svg class="sk-lead" aria-hidden="true" width={w} height={h}><line x1={call.x + (right ? 16 : -16) * k} y1={call.y} x2={right ? callX : callX + callW} y2={call.y} /></svg>
      <button class="sk-call" data-call onClick={() => nav.go('stars', `${call.area.id}:${pick.skill}:${pick.n}`)} style={{ left: callX + 'px', top: callY + 'px', width: callW + 'px' }}>
        <b>{starTitle(pick)}</b><small>{T.now}</small></button>
    </>}
  </div></div>;
}

// ── 길 ─────────────────────────────────────────
export function ManagerRoad({ s, id, nav, goHome }: { s: GameState; id: string; nav: TeamNav; goHome: () => void }) {
  const [areaId, skill0, n0] = id.split(':');
  const area = SKIES.find((c) => c.id === areaId) ?? SKIES[0]!;
  const mine = ALL_STARS.filter((x) => area.skills.includes(x.skill));
  const [pick, set] = useState<Star>(() => skill0 ? { skill: skill0, n: Number(n0) }
    : firstReady(s, readyStars(s).filter((x) => area.skills.includes(x.skill))) ?? nearestStar(s, mine) ?? mine.find((x) => stateOf(x, levelsOf(s)[x.skill]!, litLevels(s)[x.skill]!) !== 'on') ?? mine[mine.length - 1]!);
  const [, redraw] = useState(0);
  const [burst, show] = useState<Star | null>(null);
  const [ref, { w, h }] = useBox();
  if (burst) return <div class="sk sk-full" data-manager="burst"><Burst s={s} star={burst}
    actions={<button class="sk-ghost" data-burst-back onClick={nav.back}>{T.backSky}</button>} /></div>;
  const small = w < 760 || h < 390;
  const X = (v: number) => v * w / 993, Y = (v: number) => v * h / 459;
  const k = Math.max(.8, Math.min(w / 993, h / 459));
  const lv = levelsOf(s), lit = litLevels(s);
  const XX = (small ? [215, 350, 485] : [215, 375, 535]).map(X), RY = (area.skills.length === 1 ? [240] : area.skills.length === 2 ? [160, 325] : [116, 238, 360]).map(Y);
  const rx = X(small ? 62 : 72), ry = Y(area.skills.length === 2 ? 242 : 238), tx = X(small ? 133 : 134);
  // 글은 별 아래 가운데. 가지(세로줄) · 옆 칸 · 오른쪽 판에 닿지 않는 폭
  const tw = X(small ? 132 : 150);
  // 직각으로 꺾는 가지. 켜진 선이 점선 위에 오도록 뒤에 그림
  const paths = area.skills.flatMap((skill, row) => STEPS.map((n) => ({
    key: skill + n, on: stateOf({ skill, n }, lv[skill]!, lit[skill]!) === 'on',
    d: n === 1 ? `M${rx + 26} ${ry}H${tx}V${RY[row]!}H${XX[0]!}` : `M${XX[n - 2]!} ${RY[row]!}H${XX[n - 1]!}`,
  }))).sort((a, b) => Number(a.on) - Number(b.on));
  return <div class={'sk sk-full sk-road' + (small ? ' sk-small' : '')} data-manager="road"><div class="sk-stage" ref={ref}>
    <NightSky at="32% 45%" />
    <header class="sk-head" style={{ left: X(72) + 'px' }}>
      <button class="sk-back" aria-label={TEAM.common.back} onClick={nav.back}><span aria-hidden="true">‹</span><b>{area.name}</b></button>
    </header>
    <svg class="sk-paths" aria-hidden="true" width={w} height={h}>
      {paths.map((p) => <path key={p.key} d={p.d} class={p.on ? 'sk-path on' : 'sk-path'} />)}
    </svg>
    <i class="sk-hub" aria-hidden="true" style={{ left: rx - 26 + 'px', top: ry - 26 + 'px', backgroundImage: prop(area.id) ? 'url(' + prop(area.id) + ')' : 'none' }}>
      {!prop(area.id) && <svg width="48" height="48"><path class="sk-root" d={pixelStar(24, 24, 15)} /></svg>}
    </i>
    {area.skills.map((skill, row) => <div key={skill} data-road={skill}>
      <b class={'sk-skill' + (lit[skill]! > 0 ? ' on' : '')} style={{ left: XX[0]! - 40 + 'px', top: RY[row]! - (small ? 36 : 40) + 'px' }}>{SKILL_NAME[skill]}</b>
      {STEPS.map((n) => {
        const star = { skill, n }, state = stateOf(star, lv[skill]!, lit[skill]!);
        const x = XX[n - 1]!, y = RY[row]!, sel = pick.skill === skill && pick.n === n;
        return <button key={n} class={'sk-node ' + state + (sel ? ' sel' : '')} data-star={skill + ':' + n} data-state={state} aria-pressed={sel}
          aria-label={stepName(star) + ' · ' + starTitle(star)} onClick={() => set(star)} style={{ left: x - 22 + 'px', top: y - 22 + 'px' }}>
          <svg width="44" height="44" aria-hidden="true"><rect class="sk-gap" x={n === 2 ? 8 : 10} y="18" width={n === 2 ? 28 : 24} height="8" /><Dot x={22} y={22} state={state} k={k} big={n === 2} /></svg>
          <span style={{ width: tw + 'px', left: 22 - tw / 2 + 'px' }}>{starTitle(star)}</span>
        </button>;
      })}
    </div>)}
    <StarPanel s={s} star={pick} lv={lv} lit={lit} goHome={goHome}
      style={{ left: X(small ? 590 : 672) + 'px', width: X(921) - X(small ? 590 : 672) + 'px', top: Y(small ? 30 : 54) + 'px', bottom: h - Y(small ? 448 : 444) + 'px' }}
      turnOn={() => { light(s, [pick]); show(pick); redraw((v) => v + 1); }} />
  </div></div>;
}

/** 이 답의 조건 가운데 이 별을 켜도 모자란 것 */
const lack = (a: StarAnswer, star: Star, lv: Levels) => missingFor(a, { ...lv, [star.skill]: Math.max(lv[star.skill]!, star.n) });

function StarPanel({ s, star, lv, lit, goHome, turnOn, style }: { s: GameState; star: Star; lv: Levels; lit: Levels; goHome: () => void; turnOn: () => void; style: Record<string, string> }) {
  const fx = starFx(star), state = stateOf(star, lv[star.skill]!, lit[star.skill]!), xp = starXp(s, star), src = xpSources(star.skill);
  const studyOpen = (firstWeekend(s) || personalDay(s)) && s.phase === 'morning';
  const study = src.study && s.firstWeek08 && !isDebuted(s) ? src.study : null;
  const sources = [...src.tasks.slice(0, 3), ...src.weekend.slice(0, 2).map((name) => fill(T.weekend, { name })), ...(src.talk ? [T.link] : [])];
  const first = fx.answers[0];
  return <section class={'sk-panel' + (fx.answers.length > 1 ? ' sk-many' : '')} data-panel={star.skill + ':' + star.n} data-state={state} style={style} aria-live="polite">
    <div class="sk-scroll" data-scroll="star">
      <small class="sk-step">{stepName(star)}</small>
      <h3>{fx.kind === 'none' ? T.none : fx.kind === 'better' ? fill(T.better, { 업무: fx.tasks[0]! }) : first!.label}</h3>
      {fx.kind === 'better' && <p>{T.uses} · {fx.tasks.slice(0, 4).join(' · ')}</p>}
      {fx.kind === 'answer' && <p>{fill(T.choose, { 업무: [...new Set(fx.answers.map((a) => a.task))].join(' · ') })}</p>}
      {state === 'ready' ? fx.answers.map((a, i) => {
        const miss = lack(a, star, lv);
        return <div key={a.task + a.label} class="sk-answers">
          {i === 0 && a.old && <><small class="sk-oldname">{T.old}</small><p class="sk-old">{a.old}</p></>}
          {i === 0 && <small class="sk-mint">{T.neu}</small>}<p class="sk-new">{a.label}</p>
          {miss.length > 0 && <p class="sk-need">{fill(T.also, { target: miss.join(' · ') })}</p>}
        </div>;
      }) : <>
        {/* 아직 · 켜진 별: 나머지 답은 한 줄로 */}
        {fx.answers.length > 1 && <p>{fx.answers.slice(1).map((a) => a.label).join(' / ')}</p>}
        {[...new Set(fx.answers.flatMap((a) => lack(a, star, lv)))].map((t) => <p key={t} class="sk-need">{fill(T.also, { target: t })}</p>)}
      </>}
      {state === 'on' && <p class="sk-mint">{T.lit}</p>}
      {(state === 'next' || state === 'far') && <div class="sk-earn">
        <b>{fill(T.left, { n: xp.left })}</b>
        <span class="sk-bar" aria-hidden="true"><i style={{ width: xp.progress * 100 + '%' }} /></span>
        {state === 'far' && <small>{T.before}</small>}
        {sources.length ? <><small class="sk-mint">{T.from}</small><p>{sources.join(' · ')}</p></> : <p>{T.fromNone}</p>}
        {study && <small>{fill(T.studyGain, { n: study.xp })}{!studyOpen && ' · ' + T.studyLater}</small>}
      </div>}
    </div>
    {state === 'ready' && <button class="sk-go" data-light data-sfx="shine" onClick={turnOn}>{T.light}</button>}
    {(state === 'next' || state === 'far') && study && studyOpen && <button class="sk-go" data-study onClick={goHome}>{T.studyOpen}</button>}
  </section>;
}

// ── 별 켜짐 ─────────────────────────────────────
/** 시안 SK_3. 별 → 빛줄기 → 새 답 순서로 1.2초 안. 누르면 끝까지, 움직임 줄이기면 멈춘 그림(CSS). */
export function Burst({ s, star, answers, actions }: { s: GameState; star: Star; answers?: { task: string; label: string; need: Record<string, number> }[]; actions: ComponentChildren }) {
  const [done, finish] = useState(false);
  const [ref, { w, h }] = useBox();
  const X = (v: number) => v * w / 993, Y = (v: number) => v * h / 459;
  const k = Math.min(w / 993, h / 459);
  const cx = X(290), cy = Y(226), lv = levelsOf(s), fx = starFx(star);
  const all = answers ? answers.map((a) => fx.answers.find((b) => b.task === a.task && b.label === a.label) ?? { ...a, old: null }) : fx.answers;
  const open = all.filter((a) => !missingFor(a, lv).length), waiting = all.filter((a) => missingFor(a, lv).length);
  const sub = open.length ? fill(T.newAt, { 업무: [...new Set(open.map((a) => a.task))].join(' · ') })
    : waiting.length ? fill(T.waitAt, { target: missingFor(waiting[0]!, lv).join(' · ') })
      : fx.tasks.length ? fill(T.betterAt, { 업무: fx.tasks[0]! }) : T.none;
  return <div class={'sk-stage sk-burst' + (done ? ' done' : '')} ref={ref} onPointerDown={() => finish(true)} key={star.skill + star.n}>
    <NightSky at="30% 50%" />
    <svg class="sk-rays" aria-hidden="true" width={w} height={h}>
      <defs>
        <radialGradient id="sk-soft"><stop offset="0" stop-color="#fff" /><stop offset=".3" stop-color="#efe2ff" stop-opacity=".9" /><stop offset="1" stop-color="#8a55f2" stop-opacity="0" /></radialGradient>
      </defs>
      <circle class="sk-halo" cx={cx} cy={cy} r={200 * k} fill="url(#sk-soft)" />
      <g style={{ transformOrigin: `${cx}px ${cy}px` }}>
        {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={cx} cy={cy} rx={(i % 2 ? 7 : 11) * k} ry={(i % 2 ? 170 : 215) * k}
          transform={`rotate(${[0, 45, 90, -45][i]} ${cx} ${cy})`} fill="url(#sk-soft)" />)}
      </g>
    </svg>
    <i class="sk-orb" aria-hidden="true" style={{ left: cx - 66 * k + 'px', top: cy - 66 * k + 'px', width: 132 * k + 'px', height: 132 * k + 'px' }} />
    <div class="sk-copy" style={{ left: X(530) + 'px', width: X(921) - X(530) + 'px', bottom: h - Y(424) + 56 + 'px' }}>
      <div class="sk-words">
        <small class="sk-step">{stepName(star)}</small>
        <h2>{T.done}</h2>
        <p>{sub}</p>
      </div>
      {open.length > 0 && <div class={'sk-reveal' + (open.length > 2 ? ' sk-three' : '')} data-scroll="burst">
        {open.length === 1 && open[0]!.old && <p class="sk-before">{open[0]!.old}</p>}
        {open.map((a) => <p key={a.task + a.label} class="sk-after">{a.label}<em>{T.newBadge}</em></p>)}
      </div>}
    </div>
    <div class="sk-actions" style={{ right: w - X(921) + 'px', bottom: Math.max(8, h - Y(424)) + 'px' }}>{actions}</div>
  </div>;
}
