// 첫 주 배우기 「한 명씩 불이 켜져요」(DEC-214). 화면 · 브라우저 API 없음. 난수를 쓰지 않는다.
// 불은 「해냈다」는 상태를 읽어 켜고, 켜진 사람 · 본 날 · 보상만 저장(st.lights, 선택 칸).
import data from '../../data/first-week-lights.json';
import { sendWeekLink, weekLinkDue, LINK_THREAD } from './fixed4';
import { duoActOf } from './duo-practice';
import { dayJobs } from './week-grid';
import { draft } from './studio';
import { dailyWeek } from './day-flow';
import { hasBlocking } from './incidents';
import { acquire } from './gallery';
import { absNow, liveCall, ringing } from './chat';
import type { Rules } from './config';
import type { GameState } from './model';

export const LIGHTS = data;
export type LightDay = (typeof data.days)[number];

export interface LightsState {
  /** 켜진 멤버 */
  lit: string[];
  /** 켜지는 움직임을 이미 본 멤버 */
  seen: string[];
  /** 하루 시작 화면을 본 날(0 = 월요일) */
  shown: number[];
  /** 금요일 사진을 받음(보상 한 번) */
  claimed?: boolean;
  /** 눌러야 할 곳 밝히기를 닫은 날 */
  coached?: number[]; /** 수요일 고르기에서 둘이 연습을 넣음 */ duoPut?: boolean;
}

export type LightsView =
  | { kind: 'day'; day: number; lit: string[]; current?: LightDay }
  | { kind: 'lit'; day: number; lit: string[]; fresh: string[] }
  | { kind: 'final'; day: number; lit: string[]; fans: number };

const WEEK = 7;
/** 새 판의 첫 주(자유 편성으로 넘어온 뒤). 옛 흐름 · 데뷔 뒤에는 없음 */
const onPath = (s: GameState): boolean => s.opening?.flow === 'fixed4' && s.opening.stage === 'play' && !!s.firstWeek08?.free;
const state = (s: GameState): LightsState => (s.lights ??= { lit: [], seen: [], shown: [] });

function done(s: GameState, how: string): boolean {
  if (how === 'plan') return !!s.studio?.plan && s.studio.week === 0;
  if (how === 'link') return !!s.chat?.threads.find((t) => t.id === LINK_THREAD)?.chosen.length;
  // 둘이 연습(DEC-210)은 마친 날이 s.duoSync에 남음. 수요일부터 한 것만(월요일 편성에서 지나가듯 한 것은 그날 배움이 아님)
  if (how === 'duo') return !!s.lights?.duoPut || Object.values(s.duoSync ?? {}).some((e) => e.day >= 2 && e.day < WEEK);
  if (how === 'post') { const d = s.feed?.officialDay; return d != null && d >= 0 && d < WEEK; }
  return false;
}

/** syncLights가 바꿀 것이 있나(화면이 매번 저장하지 않게). */
export function lightsDirty(s: GameState): boolean {
  if (!onPath(s) || s.day >= WEEK || !(s.lights || s.day <= data.friday.day)) return false;
  return !s.lights || weekLinkDue(s) || data.days.some((d) => s.day >= d.day && !s.lights!.lit.includes(d.member) && done(s, d.done));
}

/** 「○요일로」가 다음 날 아침에서 멈춰야 하나: 첫 주에 아직 안 본 하루 시작 화면이 있는 날 */
export const lightsMorning = (s: GameState): boolean =>
  onPath(s) && !s.lights?.claimed && s.day < data.friday.day && !s.lights?.shown.includes(s.day + 1);

/** 오늘 일정에 이미 둘이 연습이 있나 */
export const duoPlanned = (s: GameState, R: Rules): boolean => dailyWeek(s) && dayJobs(draft(s, R), s.day % WEEK).some((j) => duoActOf(j) === 'duo');

/** 지금 상태를 반영: 해낸 사람에게 불을 켜고, 화요일 밤에는 승재 첫 연락(links.d2)을 한 번 보냄. 바뀌었나를 돌려줌. */
export function syncLights(s: GameState, R: Rules): boolean {
  if (!onPath(s) || s.day >= WEEK || !(s.lights || s.day <= data.friday.day)) return false;
  let changed = sendWeekLink(s, R);
  const L = state(s);
  for (const d of data.days) {
    if (s.day < d.day || L.lit.includes(d.member) || !done(s, d.done)) continue;
    L.lit.push(d.member);
    changed = true;
  }
  return changed;
}

/** 보상 팬 수 = 켜진 수만큼(가안) */
export const lightFans = (s: GameState, R: Rules): number => Math.round((R.opening.lights.fans * (s.lights?.lit.length ?? 0)) / data.days.length);

/** 지금 띄울 화면. 읽기만 한다. */
export function lightsView(s: GameState, R: Rules): LightsView | null {
  const L = s.lights;
  if (!onPath(s) || L?.claimed || s.phase === 'running' || ringing(s) || liveCall(s) || s.chat?.call?.receipt) return null;
  const lit = L?.lit ?? [];
  const fresh = lit.filter((id) => !L!.seen.includes(id));
  if (fresh.length) return { kind: 'lit', day: s.day, lit, fresh };
  const planning = s.phase === 'morning' || s.phase === 'queue';
  const F = data.friday.day;
  // 금요일 밤(놓쳤으면 그 뒤 처음 열 때). 한 명도 못 켰으면 띄우지 않음
  if (lit.length && ((s.day === F && s.phase === 'night') || s.day > F)) return { kind: 'final', day: s.day, lit, fans: lightFans(s, R) };
  // 급한 일이 먼저: 답한 뒤에 아침 화면(버튼이 실제로 갈 수 있게)
  if (planning && s.day <= F && !hasBlocking(s) && !L?.shown.includes(s.day)) return { kind: 'day', day: s.day, lit, current: data.days.find((d) => d.day === s.day) };
  return null;
}

/** 수요일 고르기에서 넣으면(짝은 누구든) 준희 불이 켜짐 */
export function markDuoPut(s: GameState): void {
  state(s).duoPut = true;
}
export function markDayShown(s: GameState): void {
  const L = state(s);
  if (!L.shown.includes(s.day)) L.shown.push(s.day);
}
export function markLitSeen(s: GameState): void {
  const L = state(s);
  L.seen = [...L.lit];
}

/** 「사진첩에 넣기」: 팬 보상과 사진을 한 번만. */
export function claimLights(s: GameState, R: Rules): number {
  const L = state(s);
  if (L.claimed || !L.lit.length) return 0;
  const fans = lightFans(s, R);
  L.claimed = true;
  s.group.fandom += fans / R.feed.followers.perFandom;
  acquire(s, data.galleryId, absNow(s));
  return fans;
}

/** 눌러야 할 곳만 밝히기(월 일정 · 화 LINK · 목 PULSE). 강제가 아니라서 아무 데나 누르면 그날은 다시 안 뜸. */
export function lightsCoach(s: GameState): { day: number; target: string; guide: string; text: string; over?: string; requires?: string[] } | null {
  if (!onPath(s) || s.lights?.claimed || s.lights?.coached?.includes(s.day)) return null;
  const d = data.days.find((x) => x.day === s.day);
  if (!d || !('coach' in d) || !d.coach || done(s, d.done)) return null;
  // LINK: 승재 첫 연락을 기다리는 때만(그 전의 다른 답 칸 · 급한 일은 밝히지 않음)
  if (d.done === 'link' && (hasBlocking(s) || s.chat?.threads.find((t) => t.id === LINK_THREAD)?.status !== 'wait')) return null;
  return { day: d.day, ...(d.coach as { target: string; guide: string; text: string; over?: string; requires?: string[] }), guide: d.member }; // 그날 불이 켜지는 멤버 얼굴
}
export function dismissLightsCoach(s: GameState): void {
  const L = state(s);
  if (!(L.coached ??= []).includes(s.day)) L.coached.push(s.day);
}
