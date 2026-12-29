// 첫 주 배우기 「한 명씩 불이 켜져요」(DEC-214 → 237). 화면 · 브라우저 API 없음. 난수를 쓰지 않는다.
// 불은 「해냈다」는 상태를 읽어 켜고, 켜진 사람 · 보상만 저장(st.lights, 선택 칸). 아침 화면은 없고 켜지는 장면만.
import data from '../../data/first-week-lights.json';
import { sendWeekLink, weekLinkDue, LINK_THREAD } from './fixed4';
import { duoLock } from './duo-practice';
import { firstDuoPlan } from './first-duo';
import { assignBlock } from './week-blocks';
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
  /** 금요일 사진을 받음(보상 한 번) */
  claimed?: boolean;
  /** 눌러야 할 곳 밝히기를 닫은 날 */
  coached?: number[];
  /** 월요일에 이미 본 짚어 주는 말(차례 이름, DEC-393) */
  guided?: string[];
  /** 첫 월요일 수요일 칸에 둘이 연습을 추천으로 넣어 봄(DEC-237) */
  duoSeeded?: boolean;
  /** 옛 저장(수요일 아침에 넣던 길): 넣었으면 켜짐 */
  duoPut?: boolean;
  /** 옛 저장: 하루 시작 화면을 본 날. 지금은 쓰지 않음 */
  shown?: number[];
}

export type LightsView =
  | { kind: 'lit'; day: number; lit: string[]; fresh: string[] }
  | { kind: 'final'; day: number; lit: string[]; fans: number };

const WEEK = 7;
/** 새 판의 첫 주(자유 편성으로 넘어온 뒤). 옛 흐름 · 데뷔 뒤에는 없음 */
const onPath = (s: GameState): boolean => s.opening?.flow === 'fixed4' && s.opening.stage === 'play' && !!s.firstWeek08?.free;
const state = (s: GameState): LightsState => (s.lights ??= { lit: [], seen: [] });

function done(s: GameState, how: string): boolean {
  if (how === 'plan') return !!s.studio?.plan && s.studio.week === 0;
  if (how === 'link') return !!s.chat?.threads.find((t) => t.id === LINK_THREAD)?.chosen.length;
  // 둘이 연습(DEC-210)은 마친 날이 s.duoSync에 남음. 첫 주에 한 것이면 어느 날이든(DEC-237)
  if (how === 'duo') return !!s.lights?.duoPut || Object.values(s.duoSync ?? {}).some((e) => e.day >= 0 && e.day < WEEK);
  if (how === 'post') { const d = s.feed?.officialDay; return d != null && d >= 0 && d < WEEK; }
  return false;
}

/** 그 할 일의 날이 됐나. 둘이 연습은 다른 날에 해도 마친 날 켜짐 */
const due = (s: GameState, d: LightDay) => d.done === 'duo' || s.day >= d.day;

/** syncLights가 바꿀 것이 있나(화면이 매번 저장하지 않게). */
export function lightsDirty(s: GameState): boolean {
  if (!onPath(s) || s.day >= WEEK || !(s.lights || s.day <= data.friday.day)) return false;
  return !s.lights || weekLinkDue(s) || data.days.some((d) => due(s, d) && !s.lights!.lit.includes(d.member) && done(s, d.done));
}

/** 첫 월요일 편성 전: 수요일 칸에 둘이 연습(준희 · 태건)을 추천으로 넣을 차례인가. 바꿀 수 있고, 한 번만. */
export function seedDue(s: GameState, R: Rules): boolean {
  if (!onPath(s) || s.day !== 0 || s.phase !== 'morning' || s.lights?.duoSeeded || duoLock(s)) return false;
  const w = draft(s, R);
  // 주간 목표를 먼저 고른 뒤(목표를 고르면 일정표를 새로 만듦)
  return !!w.mission?.selected && !w.plan && w.started === undefined && !dayJobs(w, R.duoPractice.firstWeekDay).length;
}
export function seedFirstDuo(s: GameState, R: Rules): boolean {
  if (!seedDue(s, R)) return false;
  const r = assignBlock(s, draft(s, R), R, R.duoPractice.firstWeekDay, 'duo', undefined, firstDuoPlan(s, R));
  state(s).duoSeeded = true;
  if (!r.error) s.studio = r.next;
  return !r.error;
}

/** 지금 상태를 반영: 해낸 사람에게 불을 켜고, 화요일 밤에는 승재 첫 연락(links.d2)을 한 번 보냄. 바뀌었나를 돌려줌. */
export function syncLights(s: GameState, R: Rules): boolean {
  if (!onPath(s) || s.day >= WEEK || !(s.lights || s.day <= data.friday.day)) return false;
  let changed = sendWeekLink(s, R);
  const L = state(s);
  for (const d of data.days) {
    if (!due(s, d) || L.lit.includes(d.member) || !done(s, d.done)) continue;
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
  const F = data.friday.day;
  // 단체 사진은 금요일 퇴근길 마지막(DEC-237). 놓쳤으면(옛 저장 · 주말에 켬) 그 뒤 처음 열 때. 한 명도 못 켰으면 띄우지 않음
  if (lit.length && (s.day > F || s.day === F && s.phase === 'night' && !dailyWeek(s))) return { kind: 'final', day: s.day, lit, fans: lightFans(s, R) };
  return null;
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

export interface CoachSpot { /** 차례대로 짚는 말의 이름 */ id?: string; target: string; guide: string; text: string; over?: string; requires?: string[]; /** 거쳐 가는 곳: 눌러도 밝히기를 닫지 않음 */ way?: boolean; /** 이 말을 보는 동안 눌러도 닫지 않는 곳 */ stay?: string }

/** 눌러야 할 곳만 밝히기(월 일정 · 화 LINK · 목 PULSE). 강제가 아니라서 다른 데를 누르면 그날은 다시 안 뜸. way = 하루 화면에서 그곳까지 가는 길 */
/** 월요일은 주간 일정을 짜는 차례대로 하나씩(목표 → 요일 → 바꾸기 → 확정, DEC-393). 한 번 본 말은 다시 안 나옴. */
export function lightsCoach(s: GameState): (CoachSpot & { day: number; way2: CoachSpot[] }) | null {
  if (!onPath(s) || s.lights?.claimed || s.lights?.coached?.includes(s.day)) return null;
  const d = data.days.find((x) => x.day === s.day);
  if (!d || !('coach' in d) || !d.coach || done(s, d.done)) return null;
  // LINK: 승재 첫 연락을 기다리는 때만(그 전의 다른 답 칸 · 급한 일은 밝히지 않음)
  if (d.done === 'link' && (hasBlocking(s) || s.chat?.threads.find((t) => t.id === LINK_THREAD)?.status !== 'wait')) return null;
  if ('steps' in d.coach) {
    const [head, ...rest] = (d.coach.steps as (CoachSpot & { id: string })[]).filter((x) => !s.lights?.guided?.includes(x.id)).map((x) => ({ ...x, guide: d.member }));
    return head ? { day: d.day, ...head, way2: rest } : null;
  }
  const c = d.coach as unknown as CoachSpot & { path?: { target: string; text: string }[] };
  const guide = d.member; // 그날 불이 켜지는 멤버 얼굴
  return { day: d.day, target: c.target, over: c.over, requires: c.requires, text: c.text, guide, way2: (c.path ?? []).map((p) => ({ ...p, guide, way: true })) };
}
export function dismissLightsCoach(s: GameState, step?: string): void {
  const L = state(s);
  if (step) { if (!(L.guided ??= []).includes(step)) L.guided.push(step); return; }
  if (!(L.coached ??= []).includes(s.day)) L.coached.push(s.day);
}
