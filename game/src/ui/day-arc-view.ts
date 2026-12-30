// 회사 일정이 있는 날 HOME(DEC-228)의 순수 계산: 해가 지나는 길 · 비스듬한 칸 · 하늘 · 시각 · 윗줄 글.
// 좌표는 확정 시안(993×459)의 것. 화면에서는 % 로 옮긴다. 규칙 · 값 · 난수를 바꾸지 않고 읽기만 한다.
import text from '../../data/home-day.json';
import type { GameState, SlotId } from '../core/model';
import type { Rules } from '../core/config';
import { activityView, ACT_DATA, SHOWS } from '../core/activity';
import { drillOn } from '../core/opening';
import { resView } from './home-view';

export const ARC_TEXT = text;
export const W = 993, H = 459;
const YE = 172, YC = -44;
/** 길의 높이. */
export const ay = (x: number): number => { const q = x / W; return (1 - q) ** 2 * YE + 2 * q * (1 - q) * YC + q * q * YE; };
/** 시(소수) → 길 위 x. 4.6시가 왼쪽 끝, 21.8시가 오른쪽 끝. */
export const tx = (hour: number): number => Math.max(0, Math.min(W, W * (hour - 4.6) / 17.2));
export const px = (x: number): string => `${+(x / W * 100).toFixed(3)}%`;
export const py = (y: number): string => `${+(y / H * 100).toFixed(3)}%`;

/** 길 아래, 비스듬한 흰 선 두 개 사이의 칸. 상자(left·width)와 그 안의 clip-path. */
export function dome(xa: number, xb: number, slant: number): { left: string; width: string; clip: string } {
  const sl = (x: number, y: number) => x - slant * (y - ay(x)) / (H - ay(x));
  const pts: [number, number][] = Array.from({ length: 25 }, (_, i) => { const x = xa + (xb - xa) * i / 24; return [x, ay(x)]; });
  pts.push([xb < W ? sl(xb, H) : W, H], [xa > 0 ? sl(xa, H) : 0, H]);
  const a = Math.min(...pts.map((p) => p[0])), b = Math.max(...pts.map((p) => p[0]));
  const w = Math.max(1, b - a);
  return { left: px(a), width: px(w), clip: `polygon(${pts.map(([x, y]) => `${+((x - a) / w * 100).toFixed(2)}% ${py(y)}`).join(',')})` };
}

export type Sky = 'dawn' | 'morn' | 'noon' | 'dusk' | 'night';
export const skyOf = (hour: number): Sky => hour < 7 ? 'dawn' : hour < 11 ? 'morn' : hour < 17 ? 'noon' : hour < 19.5 ? 'dusk' : 'night';

export const hourOf = (hhmm: string): number => { const m = /^(\d{1,2}):(\d{2})/.exec(hhmm); return m ? +m[1]! + +m[2]! / 60 : 8; };
export const clockOf = (hour: number): string => { const m = Math.round(hour * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

/** 칸의 시각: 고정 일정은 일정 글의 앞 시각, 아니면 칸 시작 시각. */
export function slotTime(s: GameState, R: Rules, slot: SlotId): string {
  const p = s.hand?.day === s.day ? s.hand.slots[slot] : null;
  const fixed = p?.type === 'fixed' ? /^(\d{2}:\d{2})/.exec(p.time)?.[1] : undefined;
  return fixed ?? clockOf((R.dayStartMinute + (slot === 'eve'?R.hand.slotMinutes.am+R.hand.slotMinutes.pm:slot === 'pm' ? R.hand.slotMinutes.am : 0)) / 60); // home-view slotStarts와 같은 값
}
/** 회사가 오전 · 오후 칸을 잠근 날(컴백 준비 · 활동 · 특별 훈련 · 공백기 일정). */
export function companyDay(s: GameState): boolean {
  const h = s.hand?.day === s.day ? s.hand.slots : null;
  if (h && (h.am?.type === 'fixed' || h.pm?.type === 'fixed'||h.eve?.type==='fixed')) return true;
  const d = s.activity?.sched[s.day];
  return !!(d?.am || d?.pm || d?.eve);
}
/** 윗줄 왼쪽: 컴백 준비 「쇼케이스까지 n일」, 활동 「활동 n주째」, 그 밖은 지금 화면이 쓰는 말 그대로. */
export function topLine(s: GameState, R: Rules): { head: string; n: string; unit: string } {
  const a = s.activity, v = activityView(s, R);
  if (a && v && a.comeback !== null) {
    if (a.phase === 'prep') return { head: text.showcase, n: String(Math.max(0, a.comeback - s.day)), unit: '일' };
    if (a.phase === 'live') return { head: text.live.replace(' {n}주째', ''), n: String(Math.floor((s.day - a.comeback) / 7) + 1), unit: '주째' };
  }
  if (drillOn(s)) return { head: '특별 훈련', n: '', unit: '' };
  if (v) return { head: '공백기', n: '', unit: '' };
  const d = resView(s, R).dday;
  if (d.kind === 'year') return { head: `${d.year}년차`, n: '', unit: '' };
  if (d.kind === 'debut') return { head: '데뷔까지', n: String(d.n), unit: '일' };
  return d.done || d.n <= 0 ? { head: d.name, n: '', unit: '' } : { head: `${d.name}까지`, n: String(d.n), unit: '일' };
}
/** 음악방송 일정이면 프로그램 이름과 지난주 순위(있을 때만). */
export function showOf(s: GameState, slot: SlotId): { name: string; lastRank: number | null } | null {
  const a = s.activity;
  const it = a?.sched[s.day]?.[slot];
  if (!a || !it?.show || !/^act_(prerec|live)$/.test(it.task)) return null;
  const name = SHOWS.find((x) => x.id === it.show)?.name ?? ACT_DATA.lines.gap!;
  const last = a.ranks.filter((r) => r.cycle === a.cycle && r.day < s.day).at(-1);
  return { name, lastRank: last?.rank ?? null };
}
/** 오늘 발표된 순위(있는 날만)와 지난주와의 차이. */
export function rankToday(s: GameState): { show: string; rank: number; diff: number | null } | null {
  const a = s.activity;
  const list = a?.ranks.filter((r) => r.cycle === a.cycle) ?? [];
  const last = list.at(-1);
  if (!a || !last || last.day !== s.day) return null;
  const prev = list.at(-2);
  const it = a.sched[s.day];
  const show = SHOWS.find((x) => x.id === (it?.am?.show ?? it?.pm?.show))?.name ?? '';
  return { show, rank: last.rank, diff: prev ? prev.rank - last.rank : null };
}
/** 출발할 때 방식을 묻는 칸(방식이 둘 이상인 회사 일정). 팬사인회 갈래는 활동기 갈래가 이미 정하므로 묻지 않음(DEC-220). */
export function askSlots(s: GameState, ways: (task: string) => number): SlotId[] {
  const h = s.hand?.day === s.day ? s.hand.slots : null;
  if (!h) return [];
  return (['am', 'pm','eve'] as SlotId[]).filter((slot) => { const p = h[slot]; return p?.type === 'fixed' && p.task !== 'act_fansign' && ways(p.task) > 1; });
}
/** 하루가 도는 동안 길 위의 시각(시): 오전 일은 오전 시각~오후 시각, 오후 일은 오후 시각부터 4시간. */
export function runHour(s: GameState, R: Rules, slot: SlotId, progress: number): number {
  const am = hourOf(slotTime(s, R, 'am')), pm = hourOf(slotTime(s, R, 'pm'));
  const [a, b] = slot === 'am' ? [am, Math.max(am, pm)] : slot==='eve'?[pm+4,Math.min(23,pm+8)]:[pm, Math.min(22, pm + 4)];
  return a + (b - a) * Math.max(0, Math.min(1, progress));
}

// ── 해 길 · 칸 선: 매끈하고 얇은 선(사용자 2026-12-24). 굵기는 CSS가 화면 px로 정함 ──
const d2 = (n: number) => +n.toFixed(2);
/** 길 a~b. 길이 x에 대한 2차식이라 2차 곡선 하나로 정확히 그려짐(조절점 = 가운데 x, 시작점의 기울기). */
export function roadPath(a: number, b: number): string {
  if (b <= a) return '';
  const q = a / W, slope = (2 * (1 - q) * (YC - YE) + 2 * q * (YE - YC)) / W;
  return `M${d2(a)} ${d2(ay(a))}Q${d2((a + b) / 2)} ${d2(ay(a) + slope * (b - a) / 2)} ${d2(b)} ${d2(ay(b))}`;
}
/** 칸을 가르는 비스듬한 선(x, 길) → (x − slant, 바닥) */
export const cutPath = (x: number, slant: number): string => `M${d2(x)} ${d2(ay(x))}L${d2(x - slant)} ${H}`;
