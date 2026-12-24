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
const PROP: Record<string, string> = { schedule: 'cue', care: 'bottle', train: 'player', external: 'card', insight: 'notes' };
const prop = (area: string) => portraitUrl(`art/story/prop-${PROP[area]}.webp`);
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
/** 시드 고정 난수(별가루 자리가 화면마다 같게) */
const dust = (() => {
  let v = 7;
  const next = () => (v = (v * 48271) % 2147483647) / 2147483647;
  return Array.from({ length: 120 }, () => ({ x: next() * 100, y: next() * 87, r: [.6, .8, 1.1, 1.5][Math.floor(next() * 4)]!, o: .2 + next() * .55 }));
})();
export function NightSky({ at = '50% 40%' }: { at?: string }) {
  return <div class="sk-bg" aria-hidden="true" style={{ '--at': at }}>
    <i style={{ backgroundImage: cssUrl('art/link-pfp/arc-night-street.webp') }} />
    <svg width="100%" height="100%">{dust.map((d, i) => <circle key={i} cx={d.x + '%'} cy={d.y + '%'} r={d.r} fill="#fff" opacity={d.o} />)}</svg>
  </div>;
}
const pts = (x: number, y: number, r: number) => {
  const q = r * .3;
  return ([[0, -r], [q, -q], [r, 0], [q, q], [0, r], [-q, q], [-r, 0], [-q, -q]] as const).map(([a, b]) => `${(x + a).toFixed(1)},${(y + b).toFixed(1)}`).join(' ');
};
const ICON: Record<string, string> = {
  route: 'M6 19a2 2 0 100-4 2 2 0 000 4zM18 9a2 2 0 100-4 2 2 0 000 4zM8 17h7a3 3 0 000-6H9a3 3 0 010-6h7',
  coord: 'M5 6h14v14H5zM5 10h14M9 3v5M15 3v5', speed: 'M13 3L6 13h5l-1 8 8-11h-5z',
  health: 'M12 5v14M5 12h14', mind: 'M4 5h16v11H11l-5 4v-4H4z', mediate: 'M4 9h10l-3-3M20 15H10l3 3',
  coach: 'M12 4a3 3 0 013 3v4a3 3 0 01-6 0V7a3 3 0 013-3zM6 11a6 6 0 0012 0M12 17v4', plan: 'M9 18h6M10 21h4M12 3a6 6 0 00-3 11v1h6v-1a6 6 0 00-3-11z',
  scout: 'M11 5a6 6 0 100 12 6 6 0 000-12zM16 16l4 4', negotiate: 'M12 5v14M6 8h12M6 8l-3 6h6zM18 8l-3 6h6zM8 19h8',
  press: 'M4 10v4h3l8 5V5l-8 5zM18 9a4 4 0 010 6', network: 'M12 8a2 2 0 100-4 2 2 0 000 4zM5 20a2 2 0 100-4 2 2 0 000 4zM19 20a2 2 0 100-4 2 2 0 000 4zM11 8l-5 8M13 8l5 8M7 18h10',
  observe: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z', sense: 'M3 12h3l2-6 4 12 3-9 2 3h4',
  office: 'M5 21V4h10v17M15 9h4v12M8 8h4M8 12h4M8 16h4', lock: 'M7 11V8a5 5 0 0110 0v3M5 11h14v9H5z',
};
export const SkillIcon = ({ k, size }: { k: string; size: number }) => <svg class="sk-ic" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"><path d={ICON[k]} /></svg>;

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
        <i class="sk-prop" style={{ backgroundImage: 'url(' + prop(area.id) + ')' }} />
        <svg width={W + 12} height={H + 12} aria-hidden="true">
          {area.skills.map((skill, i) => {
            let from = [rx, ry] as readonly [number, number];
            return STEPS.map((n) => {
              const to = P(sh.arms[i]![n - 1]!), on = stateOf({ skill, n }, lv[skill]!, lit[skill]!) === 'on', a = from;
              from = to;
              return <line key={skill + n} class={on ? 'sk-line on' : 'sk-line'} x1={a[0]} y1={a[1]} x2={to[0]} y2={to[1]} />;
            });
          })}
          <polygon class="sk-root" points={pts(rx, ry, 7 * k)} />
          {area.skills.map((skill, i) => STEPS.map((n) => {
            const [x, y] = P(sh.arms[i]![n - 1]!), state = stateOf({ skill, n }, lv[skill]!, lit[skill]!);
            return <g key={skill + n} data-star={skill + ':' + n} data-state={state}>
              {state === 'on' ? <polygon class="sk-on" points={pts(x, y, (n === 2 ? 12 : 9) * k)} />
                : state === 'ready' ? <g class="sk-ready"><circle cx={x} cy={y} r={13 * k} /><polygon points={pts(x, y, 8 * k)} /></g>
                  : <circle class="sk-off" cx={x} cy={y} r={(n === 2 ? 5 : 3.8) * k} />}
            </g>;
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
  const lv = levelsOf(s), lit = litLevels(s);
  const XX = (small ? [200, 350, 500] : [200, 362, 524]).map(X), RY = (area.skills.length === 1 ? [small ? 245 : 240] : area.skills.length === 2 ? (small ? [160, 330] : [165, 325]) : small ? [116, 245, 375] : [118, 240, 362]).map(Y);
  const rx = X(small ? 80 : 100), ry = Y(small ? 245 : 240);
  const R0 = small ? 16 : 19, R1 = small ? 20 : 27;
  return <div class={'sk sk-full sk-road' + (small ? ' sk-small' : '')} data-manager="road"><div class="sk-stage" ref={ref}>
    <NightSky at="32% 45%" />
    <header class="sk-head" style={{ left: X(72) + 'px' }}>
      <button class="sk-back" aria-label={TEAM.common.back} onClick={nav.back}><span aria-hidden="true">‹</span><b>{area.name}</b></button>
    </header>
    <svg class="sk-paths" aria-hidden="true" width={w} height={h}>
      {area.skills.map((skill, row) => {
        let px = rx, py = ry;
        return STEPS.map((n) => {
          const x = XX[n - 1]!, y = RY[row]!, state = stateOf({ skill, n }, lv[skill]!, lit[skill]!);
          const d = `M${px} ${py} C ${(px + x) / 2} ${py}, ${(px + x) / 2} ${y}, ${x} ${y}`;
          px = x; py = y;
          return <path key={skill + n} d={d} class={'sk-path ' + state} />;
        });
      })}
    </svg>
    <i class="sk-hub" aria-hidden="true" style={{ left: rx - 26 + 'px', top: ry - 26 + 'px', backgroundImage: 'url(' + prop(area.id) + ')' }} />
    {area.skills.map((skill, row) => <div key={skill} data-road={skill}>
      <b class="sk-skill" style={{ left: XX[0]! - 40 + 'px', top: RY[row]! - (small ? R0 + (area.skills.length < 3 ? 28 : 18) : 50) + 'px' }}>{SKILL_NAME[skill]}</b>
      {STEPS.map((n) => {
        const star = { skill, n }, state = stateOf(star, lv[skill]!, lit[skill]!), r = n === 2 ? R1 : R0;
        const x = XX[n - 1]!, y = RY[row]!, sel = pick.skill === skill && pick.n === n;
        // 글이 다음 별(마지막 칸은 오른쪽 판)에 닿지 않는 폭. 좁은 화면은 고른 별만 글을 보임
        const tw = small ? X(140) : (n < 3 ? XX[n]! - x - (n + 1 === 2 ? R1 : R0) : X(672) - x - 6) - r - 9 - 8;
        // 앞 별이 아직 안 켜졌으면 다음 별도 자물쇠(시안 SK_2)
        const look = state === 'next' && lit[skill]! < n - 1 ? 'far' : state;
        return <button key={n} class={'sk-node ' + look + (sel ? ' sel' : '')} data-star={skill + ':' + n} data-state={state} aria-pressed={sel}
          aria-label={stepName(star) + ' · ' + starTitle(star)} onClick={() => set(star)}
          style={{ left: x - Math.max(22, r) + 'px', top: y - Math.max(22, r) + 'px', width: 2 * Math.max(22, r) + 'px', height: 2 * Math.max(22, r) + 'px' }}>
          <i style={{ width: 2 * r + 'px', height: 2 * r + 'px', '--p': Math.round(starXp(s, star).progress * 100) + '%' }}>
            {look === 'far' ? <SkillIcon k="lock" size={r} /> : n === 2 && <SkillIcon k={skill} size={r} />}
          </i>
          <span style={small ? { width: tw + 'px', left: Math.max(22, r) - tw / 2 + 'px', top: Math.max(22, r) + r + 2 + 'px' }
            : { width: tw + 'px', left: Math.max(22, r) + r + 9 + 'px', top: Math.max(22, r) + 'px' }}>{starTitle(star)}</span>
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
      <g style={{ transformOrigin: `${cx}px ${cy}px` }}>
        {Array.from({ length: 28 }, (_, i) => {
          const a = i * Math.PI / 14, r1 = 88 * k, r2 = r1 + (i % 2 ? 130 : 70) * k;
          return <line key={i} class={i % 2 ? 'long' : ''} x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2} />;
        })}
      </g>
      <polygon class="sk-halo" points={pts(cx, cy, 190 * k)} />
      <polygon class="sk-glow" points={pts(cx, cy, 128 * k)} />
    </svg>
    <i class="sk-orb" aria-hidden="true" style={{ left: cx - 62 * k + 'px', top: cy - 62 * k + 'px', width: 124 * k + 'px', height: 124 * k + 'px' }}><SkillIcon k={star.skill} size={62 * k} /></i>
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
