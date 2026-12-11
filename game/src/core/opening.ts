// 창업 시작 흐름(DEC-076 · 077, con-05-opening §2 · §2-1 · §3). 화면 · 브라우저 API 없음.
// 프롤로그 → 첫 주(날마다 기능 하나) · 캐스팅 세 길 → 월말 두 번 → 데뷔 평가 → 데뷔조 5명.
// 후보의 숨김 값(포텐 숫자 · 기질 · 화법)은 candidateView가 말로만 바꿔 내보낸다.
import openingJson from '../../data/opening.json';
import { modeFor } from './calendar';
import type { Fixture, Rules } from './config';
import { ensureTrack } from './idol';
import { skillLevel, meetsNeed } from './manager';
import { addMemory } from './memory';
import {
  CAST_ROUTES, CORE_SKILLS, SKILLS, SKILL_GROUPS, TEMPERS, clamp,
  type CastRoute, type Candidate, type GameState, type ManagerGender, type Member, type OpeningState, type SkillId, type TemperId,
} from './model';
import { band3 } from './relations';
import { Rng } from './rng';
import { POTENTIAL_SIZES, ROSTER, castMember, joinMember, newGame, removeMember } from './setup';
import { taskMinutes } from './tasks';
import { render } from '../text/josa';

export const OPENING_TEXT = openingJson;
export type Feature = keyof Rules['opening']['unlocks'];

function withRng<T>(st: GameState, f: (rng: Rng) => T): T {
  const rng = new Rng(st.rng);
  const out = f(rng);
  st.rng = rng.state;
  return out;
}

/** 시드로 24인을 섞어 길마다 나눔(누가 어느 길로 오는지는 판마다 다름). */
function splitPools(rng: Rng, R: Rules): Record<CastRoute, string[]> {
  const ids = ROSTER.map((x) => x.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  const out = {} as Record<CastRoute, string[]>;
  let at = 0;
  for (const r of CAST_ROUTES) { out[r] = ids.slice(at, at + R.opening.routeShares[r]); at += R.opening.routeShares[r]; }
  out.street.push(...ids.slice(at)); // 나머지는 길거리로
  return out;
}

/** 창업 판: 멤버 0명 · 프롤로그부터. 데뷔 전에는 하루 모드만. */
export function newOpeningGame(seed: number, R: Rules, F: Fixture): GameState {
  const st = newGame(seed, [], R, F);
  st.company = { ...st.company, debutDay: null };
  st.opening = {
    stage: 'prologue', pools: withRng(st, (rng) => splitPools(rng, R)), offers: [], joined: {},
    skipTips: false, step: 0, extensions: 0,
  };
  st.otherCompany = [];
  st.calendar = null;
  st.mode = modeFor(st, 0, F, R);
  const cp = R.opening.checkpoints[0]!;
  st.checkpoint = { day: cp.day, name: cp.name, done: false, result: null };
  return st;
}

export const inOpening = (st: GameState): st is GameState & { opening: OpeningState } => !!st.opening && st.opening.stage !== 'done';

/** 기능이 열렸나(첫 주 하루 하나씩). 창업 판이 아니거나 건너뛰기면 늘 열림. */
export function featureOpen(st: GameState, f: Feature, R: Rules): boolean {
  if (!st.opening || st.opening.skipTips) return true;
  return st.day >= R.opening.unlocks[f];
}

/** 오늘 새로 열린 기능(아침 브리핑 한 줄씩). */
export function unlockedToday(st: GameState, R: Rules): Feature[] {
  if (!st.opening || st.opening.skipTips || st.opening.stage === 'done') return [];
  return (Object.entries(R.opening.unlocks) as [Feature, number][]).filter(([, d]) => d === st.day).map(([f]) => f);
}

// ── 프롤로그 ────────────────────────────────────────
export function finishPrologue(st: GameState, name: string, gender: ManagerGender, answer: string, R: Rules): boolean {
  const o = st.opening;
  if (!o || o.stage !== 'prologue') return false;
  const a = OPENING_TEXT.prologue.answers.find((x) => x.id === answer);
  if (!a) return false;
  st.manager.name = name.trim().slice(0, 12) || '매니저';
  st.manager.gender = gender;
  st.manager.apt[a.apt] = clamp((st.manager.apt[a.apt] ?? 50) + R.opening.prologueAptBonus);
  o.stage = 'play';
  return true;
}

export function skipTips(st: GameState): void {
  if (st.opening) st.opening.skipTips = true;
}

// ── 캐스팅 ─────────────────────────────────────────
/** 오늘 남은 업무 시간(분). 큐에 건 것 · 캐스팅으로 쓴 시간을 뺌. */
export function minutesLeft(st: GameState, R: Rules): number {
  const queued = st.queue.reduce((a, q) => a + taskMinutes(q), 0);
  return R.workdayMinutes - (st.minute - R.dayStartMinute) - queued;
}

export type CastBlock = '닫힘' | '단계' | '시간' | '기력' | '잔고' | '기술' | '후보 없음' | '정원' | '오늘 후보';

/** 길을 지금 쓸 수 있나. null이면 가능. */
export function routeBlock(st: GameState, route: CastRoute, R: Rules): CastBlock | null {
  const o = st.opening;
  if (!o || o.stage !== 'play') return '닫힘';
  if (!featureOpen(st, route, R)) return '닫힘';
  if (st.phase !== 'morning' && st.phase !== 'queue') return '단계';
  if (o.pools[route].length === 0) return '후보 없음';
  if (st.members.length >= R.opening.traineeCap) return '정원';
  const C = R.opening;
  const left = minutesLeft(st, R);
  if (route === 'audition') {
    if (st.minute !== R.dayStartMinute || st.queue.length > 0) return '시간'; // 하루를 통째로
    if (st.company.balance < C.audition.fee) return '잔고';
    if (st.manager.energy < C.audition.energy) return '기력';
    return null;
  }
  if (route === 'released' && !meetsNeed(st, C.released.need, R)) return '기술';
  const def = route === 'street' ? C.street : C.released;
  if (left < def.minutes) return '시간';
  if (st.manager.energy < def.energy) return '기력';
  if (route === 'street' && st.company.balance < C.street.cost) return '잔고';
  return null;
}

function draw(st: GameState, route: CastRoute, n: number, R: Rules, F: Fixture): Candidate[] {
  const o = st.opening!;
  const C = R.opening;
  const out: Candidate[] = [];
  withRng(st, (rng) => {
    for (let i = 0; i < n && o.pools[route].length; i++) {
      const id = o.pools[route].shift()!;
      const seed = ROSTER.find((x) => x.id === id)!;
      const opts = route === 'street'
        ? { skillBelowCeiling: C.street.skillBelowCeiling, sizeShift: Math.round(rng.range(C.street.sizeShift[0] - 0.49, C.street.sizeShift[1] + 0.49)) }
        : { skillBelowCeiling: route === 'audition' ? C.audition.skillBelowCeiling : C.released.skillBelowCeiling };
      const member = castMember(seed, rng, R, F, opts);
      const win = Object.fromEntries(SKILLS.map((k) => [k, rng.next()])) as Record<SkillId, number>;
      out.push({ member, route, day: st.day, win });
    }
  });
  o.offers.push(...out);
  return out;
}

/** 길에 나가 후보를 만남. 돌려주는 값 = 새 후보(막히면 빈 배열). */
export function castRoute(st: GameState, route: CastRoute, R: Rules, F: Fixture): Candidate[] {
  if (routeBlock(st, route, R)) return [];
  const C = R.opening;
  if (route === 'street') {
    st.minute += C.street.minutes;
    st.manager.energy = clamp(st.manager.energy - C.street.energy);
    st.company.balance -= C.street.cost;
    st.manager.xp.scout = (st.manager.xp.scout ?? 0) + C.street.scoutXp;
    return draw(st, route, 1, R, F);
  }
  if (route === 'released') {
    st.minute += C.released.minutes;
    st.manager.energy = clamp(st.manager.energy - C.released.energy);
    st.manager.xp.network = (st.manager.xp.network ?? 0) + C.released.networkXp;
    return draw(st, route, 1, R, F);
  }
  // 오디션: 하루를 다 씀 → 바로 밤
  const n = withRng(st, (rng) => rng.int(C.audition.count[0], C.audition.count[1]));
  st.company.balance -= C.audition.fee;
  st.manager.energy = clamp(st.manager.energy - C.audition.energy);
  st.manager.xp.scout = (st.manager.xp.scout ?? 0) + C.audition.scoutXp;
  st.queue = [];
  st.minute = R.dayStartMinute + R.workdayMinutes;
  st.phase = 'night';
  return draw(st, route, n, R, F);
}

export type SignBlock = '없는 후보' | '정원' | '단계';

/** 후보를 연습생으로 들임. 방출 연습생은 상처 기억 하나를 갖고 옴. */
export function signCandidate(st: GameState, id: string, R: Rules, F: Fixture): SignBlock | null {
  const o = st.opening;
  if (!o || o.stage !== 'play') return '단계';
  const c = o.offers.find((x) => x.member.id === id);
  if (!c) return '없는 후보';
  if (st.members.length >= R.opening.traineeCap) return '정원';
  o.offers = o.offers.filter((x) => x !== c);
  const m = c.member;
  joinMember(st, m, R, F);
  o.joined[m.id] = c.route;
  ensureTrack(st, m, R);
  if (c.route === 'released') {
    addMemory(st, `cast:${st.day}:${m.id}`, st.day, {
      owner: m.id, targets: ['company'], targetType: 'company',
      tag: R.opening.released.memoryTag, importance: R.opening.released.memoryImportance,
    });
  }
  st.log.push({ day: st.day, minute: st.minute, eventId: `cast:${st.day}:${m.id}`, text: render(OPENING_TEXT.lines.signed, { 이름: m.name }) ?? '' });
  return null;
}

/** 후보를 보냄 → 다른 회사로. */
export function passCandidate(st: GameState, id: string): boolean {
  const o = st.opening;
  const c = o?.offers.find((x) => x.member.id === id);
  if (!o || !c) return false;
  o.offers = o.offers.filter((x) => x !== c);
  (st.otherCompany ??= []).push({ id, name: c.member.name, route: c.route, day: st.day, why: '거절' });
  return true;
}

// ── 후보 카드(화면에 보이는 것만) ───────────────────
export interface CandidateView {
  id: string;
  name: string;
  age: number | null;
  route: CastRoute;
  routeHint: string;
  skills: { group: string; items: { skill: SkillId; value: number }[] }[];
  potential: { skill: SkillId; text: string }[]; // 「보통 ~ 큼」
  temperHint: string;
  hurt: boolean;
}

/** 포텐 숫자 → 말 칸(작음 · 보통 · 큼 · 아주 큼). 칸 경계 = rules potentialSize 사이 가운데. */
export function potentialIndex(v: number, R: Rules): number {
  const vals = POTENTIAL_SIZES.map((s) => R.potentialSize[s] ?? 70);
  let i = 0;
  for (let k = 1; k < vals.length; k++) if (v >= (vals[k - 1]! + vals[k]!) / 2) i = k;
  return i;
}

/** 발굴 단계가 높을수록 좁은 범위. 창 위치(win)는 후보마다 저장해 두어 새로고침해도 같음. */
export function potentialRange(v: number, win: number, scout: number, R: Rules): [number, number] {
  const n = POTENTIAL_SIZES.length;
  const W = R.opening.scoutWindow;
  const w = Math.min(n - 1, W[Math.min(scout, W.length - 1)] ?? 0);
  const t = potentialIndex(v, R);
  const loMin = Math.max(0, t - w), loMax = Math.min(t, n - 1 - w);
  const lo = loMin + Math.min(loMax - loMin, Math.floor(win * (loMax - loMin + 1)));
  return [lo, lo + w];
}

export function rangeText([lo, hi]: [number, number]): string {
  return lo === hi ? POTENTIAL_SIZES[lo]! : `${POTENTIAL_SIZES[lo]} ~ ${POTENTIAL_SIZES[hi]}`;
}

/** 기질 힌트 한 줄: 두드러진(낮음 · 높음 띠) 기질 두 개까지만 말로. 숫자는 내보내지 않음. */
export function temperHint(m: Member, R: Rules): string {
  const H = OPENING_TEXT.temperHints as Record<TemperId, { low: string; high: string }>;
  const picks = TEMPERS
    .map((t) => ({ t, v: m.temper[t], b: band3(m.temper[t], R.bandEdges) }))
    .filter((x) => x.b !== '보통')
    .sort((a, b) => Math.abs(b.v - 50) - Math.abs(a.v - 50))
    .slice(0, 2);
  if (!picks.length) return OPENING_TEXT.temperUnknown;
  return picks.map((x) => (x.b === '높음' ? H[x.t].high : H[x.t].low)).join(' · ') + '.';
}

export function candidateView(st: GameState, c: Candidate, R: Rules): CandidateView {
  const m = c.member;
  const scout = skillLevel(st, 'scout', R);
  return {
    id: m.id, name: m.name, age: m.age, route: c.route,
    routeHint: (OPENING_TEXT.routeHint as Record<CastRoute, string>)[c.route],
    skills: SKILL_GROUPS.map((g) => ({ group: g.name, items: g.skills.map((k) => ({ skill: k, value: Math.round(m.skills[k]) })) })),
    potential: CORE_SKILLS.map((k) => ({ skill: k, text: rangeText(potentialRange(m.potential.ceiling[k], c.win[k], scout, R)) })),
    temperHint: temperHint(m, R),
    hurt: c.route === 'released',
  };
}

// ── 밤 정산: 안 정한 후보 · 평가 ─────────────────────
/** 본업 평균 상위 n명의 평균(데뷔 평가). */
export function topCoreAverage(st: GameState, n: number): number {
  const avgs = st.members.map((m) => CORE_SKILLS.reduce((a, k) => a + m.skills[k], 0) / CORE_SKILLS.length).sort((a, b) => b - a).slice(0, n);
  return avgs.reduce((a, b) => a + b, 0) / Math.max(1, avgs.length);
}

const allCoreAverage = (st: GameState) => topCoreAverage(st, st.members.length);

/**
 * endDay가 날짜를 넘긴 뒤 부름. 그날 안 정한 후보는 다른 회사로, 평가일이면 평가.
 * 돌려주는 값 = 아침 브리핑 줄.
 */
export function openingNight(st: GameState, R: Rules, F: Fixture): string[] {
  const o = st.opening;
  if (!o || o.stage === 'done' || o.stage === 'prologue') return [];
  const lines: string[] = [];
  for (const c of o.offers) {
    (st.otherCompany ??= []).push({ id: c.member.id, name: c.member.name, route: c.route, day: c.day, why: '놓침' });
    lines.push(render(OPENING_TEXT.lines.missed, { 이름: c.member.name }) ?? '');
  }
  o.offers = [];
  const cp = st.checkpoint;
  const C = R.opening;
  const def = C.checkpoints[Math.min(o.step, C.checkpoints.length - 1)]!;
  if (cp.done || st.day < cp.day || o.stage !== 'play') return lines;
  const L = OPENING_TEXT.lines;
  if (!def.debut) {
    const avg = allCoreAverage(st);
    const pass = avg >= def.target;
    cp.done = true;
    cp.result = `${pass ? '통과' : '미달'} — 연습생 본업 평균 ${avg.toFixed(1)} / 기준 ${def.target}`;
    lines.push(`${cp.name}: ${cp.result}`);
    o.step++;
    const next = C.checkpoints[o.step];
    if (next) st.checkpoint = { day: next.day + o.extensions * C.extension.days, name: next.name, done: false, result: null };
    return lines;
  }
  // 데뷔 평가
  const need = C.debutTeamSize;
  const short = st.members.length < need;
  const avg = topCoreAverage(st, need);
  const pass = !short && avg >= def.target;
  cp.done = true;
  cp.result = short
    ? `미달 — 연습생 ${st.members.length}명(데뷔조 ${need}명 필요)`
    : `${pass ? '통과' : '미달'} — 상위 ${need}명 본업 평균 ${avg.toFixed(1)} / 기준 ${def.target}`;
  lines.push(`${cp.name}: ${cp.result}`);
  if (pass) {
    o.stage = 'debutPick';
    lines.push(L.debutPass.replace('{n}', String(need)));
    return lines;
  }
  o.extensions++;
  st.company.trust = clamp(st.company.trust - C.extension.trustPenalty);
  lines.push(short ? L.debutShort.replace('{n}', String(need - st.members.length)) : L.debutFail);
  st.checkpoint = { day: st.day + C.extension.days, name: `${def.name}(연장 ${o.extensions})`, done: false, result: null };
  return lines;
}

export type DebutBlock = '단계' | '인원' | '없는 연습생';

/** 데뷔조 고르기: 정확히 5명(DEC-077). 나머지는 회사를 떠남(다른 회사로). 달력은 데뷔 = 첫 활동기. */
export function pickDebut(st: GameState, ids: string[], R: Rules, F: Fixture): DebutBlock | null {
  const o = st.opening;
  if (!o || o.stage !== 'debutPick') return '단계';
  const uniq = [...new Set(ids)];
  if (uniq.length !== R.opening.debutTeamSize) return '인원';
  if (!uniq.every((id) => st.members.some((m) => m.id === id))) return '없는 연습생';
  for (const m of st.members.filter((x) => !uniq.includes(x.id))) {
    (st.otherCompany ??= []).push({ id: m.id, name: m.name, route: o.joined[m.id] ?? null, day: st.day, why: '데뷔조 탈락' });
    removeMember(st, m.id);
  }
  const gone = (id: string) => !uniq.includes(id) && id !== 'manager' && id !== 'company';
  for (const i of st.incidents) if (i.status === 'open' && i.members.some(gone)) { i.status = 'done'; }
  st.tags = st.tags.filter((t) => !t.subject.split('|').some(gone) && !gone(t.target));
  st.queue = st.queue.filter((q) => !q.members.some(gone));
  o.stage = 'done';
  st.company.debutDay = st.day;
  st.calendar = { comebacks: [st.day + R.opening.debutComebackOffset], day0Weekday: F.calendar.day0Weekday };
  st.mode = modeFor(st, st.day, F, R);
  return null;
}
