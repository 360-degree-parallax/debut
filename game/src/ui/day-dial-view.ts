// 시계 판(DEC-486)의 순수 계산. 좌표는 확정 시안(720×406)의 것이고 화면에서는 % 로 옮긴다. DOM · 규칙 없음.
import TEXT from '../../data/home-dial.json';
import type { Rules } from '../core/config';
import type { GameState } from '../core/model';
import { eveningPlan, type EveningPlan } from '../core/life/evening-slot';
import { dayJobs, jobName, timetable } from '../core/week-grid';
import { draft } from '../core/studio';
import { render } from '../text/josa';
import { locationArt } from './backgrounds';
import { clockOf } from './day-arc-view';

export const DIAL = TEXT;
export const say = (t: string, v: Record<string, string>): string => render(t, v) ?? t;
export const VW = 720, VH = 406;
const CX = 360, CY = 780, RAD = Math.PI / 180;
/** 바깥 반지름 · 눈금 띠 두께 · 한 칸의 각도 · 첫 칸 왼쪽 끝 */
export const OUT = 723, RIM = 31, STEP = 43, LEFT = -31;
export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const on = (deg: number, r = OUT): [number, number] => [CX + r * Math.sin(deg * RAD), CY - r * Math.cos(deg * RAD)];
const pct = ([x, y]: readonly [number, number]): string => `${+(x / VW * 100).toFixed(3)}% ${+(y / VH * 100).toFixed(3)}%`;
/** 칸 하나(각도 a~b)의 clip-path */
export function wedge(a: number, b: number): string {
  const from = clamp(a, -40, 40), to = clamp(b, -40, 40), n = 14;
  if (to - from < .01) return 'polygon(0 0,0 0,0 0)';
  return `polygon(${pct([CX, CY])},${Array.from({ length: n + 1 }, (_, i) => pct(on(mix(from, to, i / n)))).join(',')})`;
}
export const arcPath = (a: number, b: number, r: number): string => { const [x, y] = on(a, r), [x2, y2] = on(b, r); return `M${x.toFixed(2)} ${y.toFixed(2)}A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`; };
export const RIM_PATH = (() => { const r = OUT - RIM, [x, y] = on(32, r), [x2, y2] = on(-32, r); return `${arcPath(-32, 32, OUT)}L${x} ${y}A${r} ${r} 0 0 0 ${x2} ${y2}Z`; })();
/** 이름의 자리(각도). d = 그 칸 − 지금 보는 칸. 다음 칸은 끝에 걸쳐 보이고, 지난 칸도 돌아갈 수 있게 왼쪽에 남는다(얼굴을 덮지 않는 자리) */
export const nameAt = (d: number): number => d >= 0 ? 1.5 + 21 * d : d > -1 ? 1.5 + 15 * d : 14 + 27.5 * d;
/** 눈금: 한 칸을 열둘로. 이름 옆은 비움 */
export function ticks(u: number, names: number[], first: number): { big: string; small: string } {
  const out = { big: '', small: '' };
  for (let j = Math.floor((LEFT - 3) / STEP * 12 + u * 12); j < u * 12 + 24; j++) {
    const z = LEFT + STEP * (j / 12 - u);
    if (z < -32 || z > 32 || names.some((n) => Math.abs(n - z) < 5)) continue;
    const big = j % 12 === 0 && j / 12 > first, [x, y] = on(z, OUT - 4), [x2, y2] = on(z, OUT - (big ? 27 : 13));
    out[big ? 'big' : 'small'] += `M${x.toFixed(2)} ${y.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`;
  }
  return out;
}
/** 해 · 달의 자리. 저녁(1.45~2.5)은 달 */
export function orbAt(u: number): { deg: number; moon: boolean } {
  if (u < 1.45) return { deg: mix(-19, 25, u / 1.45), moon: false };
  if (u < 2.5) return { deg: mix(-20, 36, (u - 1.45) / 1.05), moon: true };
  return { deg: mix(-34, -19, clamp((u - 2.5) / .5)) + Math.max(0, u - 3) * 30, moon: false };
}
/** 화면 비율에 맞춘 글자 기울기 */
export const tilt = (deg: number, w: number, h: number): number => Math.atan2(Math.sin(deg * RAD) * h / VH, Math.cos(deg * RAD) * w / VW) / RAD;
/** 칸 글의 자리(시안 px)와 크기 */
export function textAt(d: number): { x: number; y: number; k: number; o: number } {
  return d >= 0 ? { x: mix(214, 524, clamp(d)) + Math.max(0, d - 1) * 400, y: mix(182, 164, clamp(d)), k: mix(1, .86, clamp(d)), o: clamp(2 - d) }
    : { x: 214 + d * 420, y: 182 - d * 60, k: 1, o: clamp(1 + d * 1.9) };
}
/** 끌었을 때 끝에서는 조금만 따라옴 */
export const pull = (u: number, min: number, max: number): number => u < min ? min - Math.min(.09, (min - u) * .22) : u > max ? max + Math.min(.09, (u - max) * .22) : u;
/** 손을 뗀 자리 → 머물 칸 */
export const settle = (from: number, u: number, min: number, max: number, snap = TEXT.move.snap): number => clamp(Math.abs(u - from) < snap ? from : from + Math.sign(u - from) * Math.max(1, Math.round(Math.abs(u - from))), min, max);

export interface EveText { name: string; sub: string; id?: string }
const KO = '월화수목금토일';
const nameOf = (s: GameState, id: string): string => { const n = s.members.find((m) => m.id === id)?.name ?? ''; return n.length > 2 ? n.slice(1) : n; };
/** 저녁 칸의 글. 아침 미리 보기와 밤이 같이 쓴다 */
export function eveText(s: GameState, R: Rules, p: EveningPlan = eveningPlan(s, R)): EveText {
  if (p.id) return { id: p.id, name: say(TEXT.meet, { 이름: nameOf(s, p.id) }),
    sub: p.kind === 'promise' ? p.due === s.day ? TEXT.promiseToday : say(TEXT.promise, { 날: KO[p.due! % 7]! }) : s.phase === 'night' ? TEXT.asked : TEXT.again };
  return p.kind === 'open' ? { name: TEXT.empty, sub: s.phase === 'night' ? TEXT.pick : TEXT.emptySub } : { name: TEXT.rest, sub: TEXT.restSub };
}
export interface NextText { label: string; time: string; name: string; task?: string; approach?: string; weekend?: boolean }
/** 저녁 다음에 끝만 보이는 칸: 내일 첫 일정. 금요일은 주말 */
export function nextText(s: GameState, R: Rules): NextText {
  const d = s.day % 7;
  if (d >= 4) return { label: TEXT.slot.weekend, time: `${KO[(d + 1) % 7]}요일`, name: TEXT.weekendName, weekend: true };
  const first = timetable(dayJobs(draft(s, R), d + 1), R)[0], half = first?.half ?? 'am';
  const at = first?.job.company?.time.match(/^\d{1,2}:\d{2}/)?.[0] ?? clockOf((R.dayStartMinute + (half === 'pm' ? R.hand.slotMinutes.am : 0)) / 60);
  return { label: `${KO[d + 1]} ${TEXT.slot[half]}`, time: say(TEXT.tomorrow, { 시각: at }), name: first ? jobName(first.job) : TEXT.none, task: first?.job.task, approach: first?.job.approach };
}
/** 저녁 장소의 바탕. 그림이 따로 없는 곳은 밤하늘 */
export const eveArt = (place?: string): string => locationArt('scene/portrait/' + (place === '연습실' ? 'practice-small-night' : place === '편의점' || place === '카페' ? 'sky-night' : 'dorm-rooftop') + '.webp', 1200);
