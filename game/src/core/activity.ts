import { sharedShow } from './four-stories';
import { faceVisit } from './six-stories';
import { rivalLevel } from './member-level';
import { note } from './story-mark';
import { adjustment } from './recovery';
import {closeYear} from './career-history';
import { syncTrophies } from './trophies';
import { closeLevelDay, recordPerformance } from './group-level';
// 활동기 순환(DEC-085 · DEC-090, 08-spec/systems/con-05-activity.md). 화면 · 브라우저 API를 쓰지 않는다.
// 공백(주 모드) → 대표가 컴백 날짜 → 준비 6주(하루) → 쇼케이스 → 활동 4주(하루) → 결산 → 공백.
// - 준비: 주마다 고정 일정이 칸 하나를 잠그고, 손패에 준비 카드가 더해짐. 앨범 완성도(숨김)가 쌓임 → 보이는 건 프로듀서 한 줄.
// - 활동: 쇼케이스(하루) · 음방 사녹(오전) · 생방(오후) · 팬사인회(오후) · 예능 · 라디오 · 자컨(칸 하나)이 칸을 잠금. 남는 칸 = 평소 손패.
// - 판정: 주간 순위(음원 + 앨범 + 방송 + 투표 vs 가상 경쟁 팀) → 1위 후보(상위 3) → 1위. 활동 결산 노트북. 연말 시상식.
// 숨김 값: 멤버별 대중 인지(pub) · 코어팬(core), 앨범 완성도(album). 화면은 activityView · memberLayers의 글만 쓴다.
// 난수: 일정 · 순위 · 시상식은 활동 전용 시드(seed + 날짜)로 — 게임 난수(st.rng)를 건드리지 않음. 무대 주사위만 st.rng(업무 판정과 같은 흐름).
import actJson from '../../data/activity.json';
import rosterJson from '../../data/roster-seeds.json';
import { calOf, weekday, type Calendar } from './calendar';
import { TEST_FIXTURE, type Fixture, type Rules } from './config';
import { buildEvent, type Effects } from './effects';
import { applyEvent, type Delta } from './events';
import { gradeOf } from './judge';
import { skillLevel } from './manager';
import { CORE_SKILLS, SKILLS, clamp, type GameState, type Grade, type HandCard, type Member, type Roll, type SkillId, type SlotId, type TaskOrder } from './model';
import { ceoStyleOf } from './notebook';
import { Rng, hashStr } from './rng';
import { fixedRival } from './rival';
import { novaScore, pushOf } from './life/nova';
import { rivalScore } from './life/rivals';
import { resolveTask, taskDef, type Approach, type TaskDef, type TaskResult } from './tasks';
import { render } from '../text/josa';
import { LIFE_TEXT } from './life';
import { addSignal, feedOpen } from './feed';
import { finishShowDay, openShow, roundParts, winReward, type EndingPick, type ShowDay, type ShowKind } from './stage-day';
import { recordAlbum, registerRelease } from './album-shelf';
import { publishTeasers } from './feed';
import { settleLine } from './album-aim';
import { lockReleased } from './album-producing';
import { canRelinkComeback, relinkComeback } from './teaser-plan';
import { centerId, conceptEffect, conceptReview, planFor, stageCore } from './team';
import { levelRule } from './budget-state';
import { budgetResult } from './budget';

// ── 데이터 ──────────────────────────────────────────
export interface ActMeta { stage?: boolean; showcase?: boolean; prerec?: boolean; fansign?: boolean; variety?: boolean; album?: number; albumBy?: SkillId; pub?: number; core?: number }
interface ShowDef { id: string; name: string; station: string; weekday: number; seat: number; easyNominee?: boolean; vanta?: boolean }
interface AwardDef { id: string; name: string; station: string; rookieNeed: number; mainNeed: number; popNeed?: number }
interface RivalDef { id: string; name: string; base: number; grow: number }
interface ActData {
  shows: ShowDef[]; awards: AwardDef[]; variety: { id: string; label: string; time: string }[]; rivals: RivalDef[];
  novaGroup: { name: string; label: string; base: number; grow: number; debutOffset: number };
  times: Record<string, string>; lines: Record<string, string>;
  producer: Record<'low' | 'mid' | 'high', string[]>;
  musicWord: Record<'low' | 'mid' | 'high', string>; opinionWord: Record<'up' | 'flat' | 'down', string>; rankWord: Record<'strong' | 'mid' | 'weak', string>;
  layers: { pub: Record<string, string>; real: Record<string, string>; fan: Record<string, string> };
  prepWeeks: { weeks: number[]; fixed: string[]; cards: string[] }[];
  cardReason: Record<string, string[]>;
  tasks: (TaskDef & { act: ActMeta })[];
}
export const ACT_DATA = actJson as unknown as ActData;
export const SHOWS = ACT_DATA.shows;
export const actMeta = (task: string): ActMeta | undefined => ACT_DATA.tasks.find((t) => t.id === task)?.act;

// 실제 플레이와 장기 시뮬레이션에서 같은 업무에만 그룹 레벨 덤을 준다.
export function recordTaskPerformance(st: GameState, R: Rules, task: string, grade: Grade) {
  const meta = actMeta(task);
  if (meta?.stage || meta?.fansign || task === 'fan_meeting' || task === 'concert_door')
    recordPerformance(st, R, grade);
}


// ── 상태 ──────────────────────────────────────────
export type ActPhase = 'gap' | 'prep' | 'live';
export interface SchedItem { task: string; approach: string; members: string[]; time: string; label: string; show?: string }
export interface DaySched { am?: SchedItem; pm?: SchedItem; eve?:SchedItem; rest?: boolean }
export interface ActStage { day: number; pts: number; grade: Grade; show: string | null }
export type RankWords = Record<'music' | 'album' | 'broadcast' | 'vote', 'strong' | 'mid' | 'weak'>;
/** 최초 우승 판정 당시 공개된 점수. 이후 활동기에 ranks가 초기화돼도 유지한다. */
export interface FirstChart {
  day: number; rank: 1; name: string; total: number;
  parts: [number, number, number, number]; // 음원 · 앨범 · 방송 · 투표 (가산 포함)
  rivals: { name: string; score: number }[];
}
export interface WeekRank {
  cycle: number; week: number; day: number; rank: number; teams: number; top: string[];
  nominee: boolean; win: boolean; easy: boolean; words: RankWords; seen: boolean;
  /** 음원 점수(결산 글 · 시상식 계산용, 숨김) */ music: number;
  /** DEC-204 발표 화면: 우리 항목 점수(음원 · 앨범 · 방송 · 투표, 가산 포함) · 총점 · 위 세 팀 총점 · 이번 주 보이는 팬 수 */
  parts?: number[];
  total?: number;
  podium?: { name: string; pts: number; us: boolean }[];
  fans?: number;
  /** 그 주 라이벌 NHF의 실제 순위. 옛 저장은 없음 */
  nova?: number;
  /** 첫 1위였는가 */
  first?: boolean;
}
export interface CycleRecord {
  bestWeek?: number;
  liveChange?: {core:number;light:number};
  cycle: number; comeback: number; end: number; debut: boolean;
  bestRank: number | null; nominee: boolean; win: boolean; shows: number; fansigns: number;
  fans: { core: number; light: number }; gain: { core: number; light: number };
  albumSales: number; revenue: number; production: number;
  music: 'low' | 'mid' | 'high'; opinion: 'up' | 'flat' | 'down'; producer: string;
  next: number | null; closed: boolean;
  /** 「이번 콘셉트 평」(DEC-095, 콘셉트를 정한 순환만) */
  albumPlan?: import('./album-board').Album;
  concept?: { name: string; title: string; text: string };
  /** #378 보여 주려던 장면과 영상 티저에 나간 장면 한 줄(결산 때 한 번 적음) */
  aimLine?: string;
}
export interface AwardResult {
  year: number; day: number; award: string; prize: string | null; seen: boolean;
  /** 받은 상 전부(신인상 · 인기상 · 본상, DEC-093). 옛 저장은 없음 → prize 하나로 읽음 */
  prizes?: string[];
  /** 멤버 반응 글(못 받았을 때 · 받았을 때 한 줄) */
  lines?: string[];
  /** DEC-220: 그해 1위 후보에 한 번이라도 올랐나(못 올랐으면 시상식 화면을 짧게). 옛 저장은 없음 */
  nominee?: boolean;
}
export interface ActivityState {
  seed: number;
  cycle: number; // 지금(또는 마지막) 활동 번호. 1 = 첫 활동(데뷔)
  comeback: number | null; // 지금 준비 · 활동 중인 컴백일, 공백이면 다음으로 잡힌 컴백일
  phase: ActPhase;
  started: number | null; // 이번 활동 순환을 처음 본 날
  album: number; // 숨김 0~100
  pub: Record<string, number>; // 숨김: 대중 인지
  core: Record<string, number>; // 숨김: 코어팬
  marks: Record<string, { fansign: number; variety: number; stage: number }>;
  sched: Record<string, DaySched>;
  stages: ActStage[];
  ranks: WeekRank[];
  firstChart?: FirstChart;
  fansigns: number;
  shows: number;
  debutFans?: number;
  liveStart?: {core:number;light:number};
  startFans: { core: number; light: number };
  startOpinion: number;
  production: number;
  /** 앨범 제작비를 결산 날 낼 차례. 옛 저장(쇼케이스 날 이미 냄)은 없음 → 두 번 내지 않음. */
  productionDue?: boolean;
  shifts: number;
  lastEnd: number | null;
  records: CycleRecord[];
  stats: { shows: number; bestRank: number | null; nominees: number; wins: number };
  year: { year: number; nominee: number; win: number; shows: number; top10: number; fans: number };
  awards: AwardResult[];
  nova: { name: string; label: string; members: string[]; debut: number };
  /** DEC-204 음악방송 날: 오늘 보여 줄 무대 · 지난 엔딩 고름 · 이번 주 대기실 · 순위 카드 횟수 */
  today?: ShowDay;
  endings?: EndingPick[];
  lockerWeek?: string;
  boardWeek?: { week: string; n: number };
  /** 첫 방송 「한 번 더 보기」를 띄운 날(한 번만). 옛 저장은 없음. */
  lastLook?: number;
  /** DEC-219 첫 기사 사진(데뷔 쇼케이스 뒤 한 번) · post = PULSE 글 id */
  article?: { day: number; art: string; post: string };
  /** DEC-351 공개 전 라이브에서 고른 것(보여 주기만) */
  newsong?: import('./newsong-live').NewSongState;
}

const A = (R: Rules) => R.activity;
const prepDaysOf = (R: Rules) => R.offseason.calendar.prepDays;
const liveDaysOf = (R: Rules) => R.offseason.calendar.activeDays;
const debuted = (st: GameState) => typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
const rngOf = (a: ActivityState, ...salt: (string | number)[]) => new Rng(hashStr(`${a.seed}:${salt.join(':')}`));
const nm = (st: GameState, id?: string) => (id ? st.members.find((m) => m.id === id)?.name ?? '' : '');
const fill = (st: GameState, tpl: string, members: string[] = [], extra: Record<string, string> = {}) =>
  render(tpl, { 이름: nm(st, members[0]), 그룹: st.group.name, ...extra }) ?? tpl.replace(/\{[^}]*\}/g, '').trim();
const pick = <T>(rng: Rng, xs: T[]): T => xs[rng.int(0, xs.length - 1)]!;
const coreAvg = (m: Member) => CORE_SKILLS.reduce((a, k) => a + m.skills[k], 0) / CORE_SKILLS.length;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** 준비 시작일(미루기로 길어졌으면 그날). */
export function prepStartOf(c: number, cal: Calendar, R: Rules): number {
  return Math.min(c - prepDaysOf(R), cal.prepStart?.[c] ?? Infinity);
}

/** 그날이 어느 순환에 있는지(달력만 보고). */
export function windowOf(day: number, cal: Calendar, R: Rules): { phase: ActPhase; comeback: number | null } {
  for (const c of [...cal.comebacks].sort((a, b) => a - b)) {
    if (day >= prepStartOf(c, cal, R) && day < c + liveDaysOf(R)) return { phase: day < c ? 'prep' : 'live', comeback: c };
  }
  const later = cal.comebacks.filter((c) => c > day);
  return { phase: 'gap', comeback: later.length ? Math.min(...later) : null };
}

/** 그룹 얼굴: 매니저가 정한 센터(DEC-095). 없으면 매혹 + 장악이 가장 높은 멤버(대중이 그룹을 아는 한 멤버). */
const centerOf = (st: GameState) => st.members.find((m) => m.id === centerId(st)) ?? st.members.reduce<Member | null>((a, b) => (!a || b.skills.allure + b.skills.stage > a.skills.allure + a.skills.stage ? b : a), null);

/** 팀 대중 인지 · 코어팬(숨김 계산). */
export function teamPub(a: ActivityState, st: GameState): number {
  const v = st.members.map((m) => a.pub[m.id] ?? 0);
  return v.length ? 0.6 * Math.max(...v) + 0.4 * mean(v) : 0;
}
export function teamCore(a: ActivityState, st: GameState): number {
  return mean(st.members.map((m) => a.core[m.id] ?? 0));
}
/** 보이는 팀 팬 수(사람 수, 게임 성적). */
export function fansOf(a: ActivityState, st: GameState, R: Rules): { core: number; light: number } {
  const F = A(R).fans;
  const core = Math.round(st.members.reduce((s, m) => s + (a.core[m.id] ?? 0), 0) * F.perCore);
  const p = teamPub(a, st);
  return { core, light: Math.round(p * p * F.perPubSq) };
}

function makeNova(st: GameState, seed: number, R: Rules): ActivityState['nova'] {
  const D = ACT_DATA.novaGroup;
  const fx = fixedRival(st, R); // 새 저장(DEC-117): NHF가 우리보다 먼저 — 정해진 명단 · 날
  if (fx) return { name: D.name, label: D.label, members: fx.members, debut: fx.debut };
  const ours = new Set(st.members.map((m) => m.id));
  const other = (st.otherCompany ?? []).filter((o) => o.why === '셀렉 탈락' || o.why === '데뷔조 탈락');
  const names = other.map((o) => o.name);
  const used = new Set([...ours, ...(st.otherCompany ?? []).map((o) => o.id)]);
  const rest = (rosterJson as { members: { id: string; name: string }[] }).members.filter((m) => !used.has(m.id));
  const rng = new Rng(hashStr(`nova:${seed}`));
  while (names.length < 5 && rest.length) names.push(rest.splice(rng.int(0, rest.length - 1), 1)[0]!.name);
  const d = typeof st.company.debutDay === 'number' ? st.company.debutDay : st.day;
  return { name: D.name, label: D.label, members: names.slice(0, 5), debut: d + D.debutOffset };
}

/** 활동 상태를 만듦(데뷔 뒤 처음 쓸 때). 데뷔 전이면 null. */
export function ensureActivity(st: GameState, R: Rules, F: Fixture = TEST_FIXTURE): ActivityState | null {
  if (!debuted(st)) return null;
  if (!st.activity) {
    const seed = hashStr(`act:${st.rng}:${st.members.map((m) => m.id).join(',')}`);
    const rng = new Rng(seed);
    const S = A(R).fans.start;
    const pub: Record<string, number> = {}, core: Record<string, number> = {}, marks: ActivityState['marks'] = {};
    for (const m of st.members) {
      pub[m.id] = rng.range(S.pub[0], S.pub[1]) + m.skills.allure * 0.05;
      core[m.id] = rng.range(S.core[0], S.core[1]) + m.skills.comm * 0.03;
      marks[m.id] = { fansign: 0, variety: 0, stage: 0 };
    }
    st.activity = {
      seed, cycle: 0, comeback: null, phase: 'gap', started: null, album: 0, pub, core, marks, sched: {}, stages: [], ranks: [],
      fansigns: 0, shows: 0, startFans: { core: 0, light: 0 }, startOpinion: st.group.opinion, production: 0, shifts: 0, lastEnd: null,
      records: [], stats: { shows: 0, bestRank: null, nominees: 0, wins: 0 },
      year: { year: yearOf(st.day, R), nominee: 0, win: 0, shows: 0, top10: 0, fans: 0 }, awards: [], nova: makeNova(st, seed, R),
    };
  }
  const a = st.activity;
  for (const m of st.members) { // 새로 들어온 멤버(옛 저장 등)
    a.pub[m.id] ??= A(R).fans.start.pub[0];
    a.core[m.id] ??= A(R).fans.start.core[0];
    a.marks[m.id] ??= { fansign: 0, variety: 0, stage: 0 };
  }
  if(st.day===st.company.debutDay && a.debutFans==null){
    const fans=fansOf(a,st,R);
    a.debutFans=fans.core+fans.light;
  }
  syncPhase(st, a, R, F);
  return a;
}

/** 달력을 보고 순환 단계를 맞춤. 새 순환에 들어서면 이번 활동 기록을 새로. */
function syncPhase(st: GameState, a: ActivityState, R: Rules, F: Fixture): void {
  const cal = calOf(st, F);
  const w = windowOf(st.day, cal, R);
  if (w.phase === 'gap') {
    a.phase = 'gap';
    a.comeback = w.comeback;
    return;
  }
  if (a.records.some((r) => r.comeback === w.comeback)) { // 결산을 마친 밤(날짜가 넘어가기 전): 다음 컴백을 봄
    const later = cal.comebacks.filter((c) => c > w.comeback!);
    a.phase = 'gap';
    a.comeback = later.length ? Math.min(...later) : null;
    return;
  }
  const fresh = a.started === null || a.phase === 'gap' || a.comeback !== w.comeback;
  if (fresh) {
    a.cycle += 1;
    a.started = st.day;
    a.comeback = w.comeback;
    const P = A(R).prep;
    const avgCore = mean(st.members.map(coreAvg));
    const missed = Math.max(0, Math.min(prepDaysOf(R), st.day - prepStartOf(w.comeback!, cal, R)));
    a.album = clamp(P.albumBase + avgCore * P.albumPerCore + (P.debutAlbumBonus * missed) / prepDaysOf(R));
    a.sched = {}; a.stages = []; a.ranks = []; a.fansigns = 0; a.shows = 0; a.production = 0;
    delete a.liveStart;
    a.startFans = fansOf(a, st, R);
    a.startOpinion = st.group.opinion;
  }
  if (w.phase === 'live' && st.day === w.comeback) {
    a.liveStart ??= fansOf(a, st, R);
    lockReleased(st);
    registerRelease(st, a.cycle, st.day, R);
  }
  a.phase = w.phase;
  a.comeback = w.comeback;
}

const yearOf = (day: number, R: Rules) => Math.floor(day / A(R).award.yearDays);

// ── 준비 ──────────────────────────────────────────
/** 준비 몇 주째(0~5, 미루기로 길어졌으면 앞쪽은 0). */
export function prepWeek(day: number, comeback: number, R: Rules): number {
  return Math.max(0, Math.floor((day - (comeback - prepDaysOf(R))) / 7));
}
const prepPlan = (week: number) => ACT_DATA.prepWeeks.find((p) => p.weeks.includes(week)) ?? ACT_DATA.prepWeeks[0]!;

function prepFixed(st: GameState, a: ActivityState, R: Rules): { slot: SlotId; item: SchedItem } | null {
  const c = a.comeback!;
  const off = st.day - (c - prepDaysOf(R));
  if (off < 0) return null;
  const P = A(R).prep;
  const k = P.fixedDays.indexOf(off % 7);
  if (k < 0) return null;
  const plan = prepPlan(prepWeek(st.day, c, R));
  const task = plan.fixed[k % plan.fixed.length]!;
  const t = taskDef(task)!;
  return { slot: P.fixedSlot, item: { task, approach: t.approaches[0]!.id, members: [], time: ACT_DATA.times.prep!, label: t.name } };
}

function prepCard(st: GameState, a: ActivityState, R: Rules): HandCard | null {
  const h = st.hand;
  if (!h || h.cards.length >= R.hand.draw.max) return null;
  const rng = rngOf(a, 'card', st.day);
  if (rng.next() >= A(R).prep.cardChance) return null;
  const plan = prepPlan(prepWeek(st.day, a.comeback!, R));
  const have = new Set(h.cards.map((c) => c.task));
  const pool = plan.cards.filter((id) => !have.has(id) && taskDef(id));
  if (!pool.length || !st.members.length) return null;
  const task = pick(rng, pool);
  const t = taskDef(task)!;
  let members: string[] = [];
  if (t.arity === 1) {
    const by: Record<string, (m: Member) => number> = {
      act_card_part: (m) => -m.state.motivation, act_card_rec_coach: (m) => -m.skills.vocal, act_card_looks: (m) => m.skills.allure + rng.next() * 30,
    };
    const f = by[task] ?? (() => rng.next());
    members = [st.members.reduce((x, y) => (f(y) > f(x) ? y : x)).id];
  }
  const card: HandCard = {
    uid: `h${st.day}.${h.seq++}`, kind: task === 'act_card_looks' ? 'urgent' : 'chance', task, approach: t.approaches[0]!.id, members,
    reason: fill(st, pick(rng, ACT_DATA.cardReason[task] ?? ['']), members), need: null, day: st.day, expires: st.day + 2,
  };
  h.cards.push(card);
  return card;
}

// ── 활동 일정 ──────────────────────────────────────
/** 활동 4주 일정을 한 번에 짬(활동 첫 아침). 시드 고정. */
export function buildLiveSchedule(st: GameState, a: ActivityState, R: Rules, F: Fixture = TEST_FIXTURE): void {
  const c = a.comeback!;
  if (Object.keys(a.sched).some((d) => Number(d) >= c)) return;
  const L = A(R).live;
  const cal = calOf(st, F);
  const rng = rngOf(a, 'sched', a.cycle);
  const T = ACT_DATA.times;
  const net = skillLevel(st, 'network', R);
  const seatBase = (L.prerecSeatByTier[st.company.tier] ?? 0.3) + net * L.prerecPerNetwork;
  let lastVar = '';
  for (let k = 0; k < liveDaysOf(R) / 7; k++) {
    const days = Array.from({ length: 7 }, (_, i) => c + 7 * k + i);
    const S: Record<number, DaySched> = Object.fromEntries(days.map((d) => [d, {}]));
    if (k === 0) {
      S[c]!.am = { task: 'act_showcase_rehearsal', approach: 'go', members: [], time: T.showcase_am!, label: '쇼케이스 리허설' };
      S[c]!.pm = { task: 'act_showcase', approach: 'go', members: [], time: T.showcase_pm!, label: '쇼케이스' };
    }
    const free = (d: number) => !(S[d]!.am || S[d]!.pm || S[d]!.rest);
    // 쉬는 날(음방이 없는 요일 먼저)
    const nRest = rng.int(L.restDay[0], L.restDay[1]);
    const showDay = (d: number) => SHOWS.find((s) => s.weekday === weekday(d, cal));
    for (let i = 0; i < nRest; i++) {
      const cand = days.filter((d) => free(d) && !showDay(d));
      const d = cand.length ? pick(rng, cand) : null;
      if (d !== null) S[d]!.rest = true;
    }
    // 음방
    const nShow = rng.int(L.musicShows[0], L.musicShows[1]);
    const showDays = days.filter((d) => free(d) && showDay(d));
    for (let i = showDays.length - 1; i > 0; i--) { const j = rng.int(0, i); [showDays[i], showDays[j]] = [showDays[j]!, showDays[i]!]; }
    for (const d of showDays.slice(0, nShow)) {
      const sh = showDay(d)!;
      if (rng.next() < seatBase + sh.seat) S[d]!.am = { task: 'act_prerec', approach: 'quick', members: [], time: T.prerec!, label: `${sh.name} 사녹`, show: sh.id };
      else S[d]!.pm = { task: 'act_live', approach: 'quick', members: [], time: T.live!, label: `${sh.name} 생방`, show: sh.id };
    }
    // 팬사인회(오후 칸이 빈 날)
    const nSign = rng.int(L.fansign[0], L.fansign[1]);
    for (let i = 0; i < nSign; i++) {
      const cand = days.filter((d) => !S[d]!.rest && !S[d]!.pm && d !== c);
      if (!cand.length) break;
      const d = pick(rng, cand);
      S[d]!.pm = { task: 'act_fansign', approach: 'face', members: [], time: T.fansign!, label: '팬사인회' };
    }
    // 예능 · 라디오 · 자컨(빈 칸 하나, 멤버 한 명)
    const nVar = rng.int(L.variety[0], L.variety[1]);
    for (let i = 0; i < nVar && st.members.length; i++) {
      const v = pick(rng, ACT_DATA.variety);
      const slot: SlotId = Number(v.time.slice(0,2))>=18?'eve':Number(v.time.slice(0,2))<12?'am':'pm'; // 시간에 맞는 칸
      const cand = days.filter((d) => !S[d]!.rest && d !== c && !S[d]![slot]);
      if (!cand.length) continue;
      const d = pick(rng, cand);
      const pool = st.members.filter((m) => m.id !== lastVar);
      const who = (pool.length ? pool : st.members).reduce((x, y) => (y.skills.variety + y.temper.talk * 0.3 + rng.next() * 25 > x.skills.variety + x.temper.talk * 0.3 + rng.next() * 25 ? y : x));
      lastVar = who.id;
      S[d]![slot] = { task: 'act_variety', approach: 'script', members: [who.id], time: v.time, label: v.label };
    }
    for (const d of days) a.sched[d] = S[d]!;
  }
}

/** 오늘 고정 일정(준비 고정 · 활동 일정). 칸 → 일정. */
export function todaySchedule(st: GameState, R: Rules, F: Fixture = TEST_FIXTURE): Partial<Record<SlotId, SchedItem>> & { rest?: boolean } {
  const a = st.activity;
  if (!a || a.comeback === null) return {};
  if (a.phase === 'prep') {
    const f = prepFixed(st, a, R);
    return f ? { [f.slot]: f.item } : {};
  }
  if (a.phase === 'live') {
    buildLiveSchedule(st, a, R, F);
    const s = a.sched[st.day];
    return s ? { am: s.am, pm: s.pm, eve:s.eve, rest: s.rest } : {};
  }
  return {};
}

/** 그날 잡힌 컴백 준비 업무(없으면 undefined). 읽기만 */
export const prepTaskOn = (st: GameState, R: Rules, day: number): string | undefined => {
  const a = st.activity;
  return a?.phase === 'prep' && a.comeback !== null && day < a.comeback ? prepFixed({ ...st, day }, a, R)?.item.task : undefined;
};

/** 그날 고정 일정(방송 · 팬사인회 · 준비 고정)이 있는지. 주말 방(DEC-203)이 「그 일이 먼저」를 판단함 */
export function fixedOn(st: GameState, R: Rules, day: number, F: Fixture = TEST_FIXTURE): boolean {
  const a = st.activity;
  if (!a || a.comeback === null) return false;
  if (a.phase === 'prep') return !!prepFixed({ ...st, day }, a, R);
  if (a.phase !== 'live') return false;
  buildLiveSchedule(st, a, R, F);
  return !!(a.sched[day]?.am || a.sched[day]?.pm || a.sched[day]?.eve);
}

/** 아침(손패를 받은 뒤, hand.ts ensureHand): 고정 일정으로 칸을 잠그고, 준비 기간이면 준비 카드를 더함. */
export function activityMorning(st: GameState, R: Rules, first = false): void {
  publishTeasers(st, R);
  const a = ensureActivity(st, R);
  if (!a || !st.hand) return;
  const sc = todaySchedule(st, R);
  for (const slot of ['am', 'pm','eve'] as SlotId[]) {
    const it = sc[slot];
    if (it) st.hand.slots[slot] = { type: 'fixed', task: it.task, approach: it.approach, members: it.members.filter((id) => st.members.some((m) => m.id === id)), time: it.time, label: it.label };
  }
  if (a.phase === 'prep' && !first) prepCard(st, a, R);
}

export const isLocked = (st: GameState, slot: SlotId) => st.hand?.slots[slot]?.type === 'fixed';

// ── 무대 판정 · 업무 결과 반영 ───────────────────────
/** 무대 성공 가능성(%). 멤버 실력 · 장악 · 앨범 · 체력으로(매니저 기술 아님). */
export function stageChance(st: GameState, R: Rules, meta: ActMeta = {}): number {
  const S = A(R).stage;
  const a = st.activity;
  if (!st.members.length) return S.min;
  const core = st.team ? stageCore(st, R) : mean(st.members.map(coreAvg)); // 파트를 정했으면 메인 · 리드 비중 ↑(DEC-095)
  const stg = mean(st.members.map((m) => m.skills.stage));
  const sta = mean(st.members.map((m) => m.state.stamina));
  let t = S.base + (core - 40) * S.core + (stg - 40) * S.stage + ((a?.album ?? 50) - 50) * S.album + (sta - 50) * S.stamina;
  if (meta.prerec) t += S.prerecMod;
  if (meta.showcase) t += S.showcaseMod;
  if (a?.comeback != null) t += levelRule(planFor(st, a.comeback)?.budget?.level, R).stage; // DEC-129 ② 제작 예산: 이번 컴백 무대 성공 가산(기본 0)
  const fx=adjustment(st,'act_live',[]);
  return Math.round(Math.max(S.min, Math.min(S.max, t+fx.team+fx.personal)));
}

/** 업무 하나 판정(day.ts가 부름). 무대 업무는 멤버 판정, 그 밖은 평소 판정 + 활동 기록. */
export function resolveOrder(st: GameState, order: TaskOrder, minute: number, rng: Rng, R: Rules, force?: Grade): TaskResult {
  const meta = actMeta(order.task);
  if (!meta) return resolveTask(st, order, minute, rng, R, force);
  const a = st.activity ?? null;
  if (!meta.stage) {
    const res = resolveTask(st, order, minute, rng, R, force);
    if (a) noteAct(st, a, res.def, res.approach, order.members, res.roll.grade, R);
    return res;
  }
  const def = taskDef(order.task)!;
  const appr = def.approaches.find((x) => x.id === order.approach) ?? def.approaches[0]!;
  const target = stageChance(st, R, meta);
  const r = force ? 0 : rng.int(1, 100);
  const roll: Roll = { target, roll: r, grade: force ?? gradeOf(target, r, R), skill: null };
  if(roll.grade==='fail'||roll.grade==='botch'){
    const fx=adjustment(st,order.task,[]);
    roll.review=['단체 무대 · 성공 기준 '+target+' 이하 · 추첨 '+r,
      '팀 방침 '+fx.team+'%p · 멤버 준비 평균 '+Number(fx.personal.toFixed(2))+'%p'];
  }
  const good = roll.grade === 'great' || roll.grade === 'success';
  const id = `d${st.day}:${order.task}.${appr.id}:${order.members.join('+')}:${order.uid}`;
  const base = { id, day: st.day, minute, kind: order.task };
  const ev = buildEvent(st, base, good ? def.success : def.fail, { members: order.members, scale: R.gradeScale[roll.grade], field: true }, R);
  const ev2 = buildEvent(st, base, appr.always ?? {}, { members: order.members, scale: 1 }, R);
  ev.deltas.push(...ev2.deltas);
  if (meta.showcase && a && !a.production) {
    const S = A(R).settle; // 데뷔 앨범은 debutProduction 배율(연습생 기간 동안 대표가 미리 낸 몫을 뺀 나머지, 가안)
    const bm = levelRule(planFor(st, a.comeback)?.budget?.level, R).costMult; // DEC-129 ② 제작 예산(기본 1 = 예전 그대로)
    const cost = Math.round((S.productionByTier[st.company.tier] ?? 0) * (a.records.length === 0 ? S.debutProduction ?? 1 : 1) * bm);
    if (cost && (a.records.length === 0 ? S.debutPayAtSettle : S.comebackPayAtSettle && (!st.opening || st.opening.flow==='fixed4'))) a.productionDue = true;
    else if (cost) ev.deltas.push({ kind: 'company', key: 'balance', by: -cost, cat: '앨범 제작' });
    a.production = cost;
  }
  if (a) noteAct(st, a, def, appr, order.members, roll.grade, R);
  return { order, def, approach: appr, roll, event: ev };
}

/** 숨김 값 반영: 앨범 · 대중 인지 · 코어팬 · 무대 기록 · 팬덤 이미지 표시. */
function noteAct(st: GameState, a: ActivityState, def: TaskDef, appr: Approach, members: string[], grade: Grade, R: Rules): void {
  const meta = actMeta(def.id);
  if (!meta) return;
  const FN = A(R).fans;
  const ce = conceptEffect(st, a.comeback, R); // 콘셉트 · 타이틀곡 배율(DEC-095, 안 정했으면 모두 1)
  const g = FN.pubGain[grade];
  if (meta.album) {
    const by = meta.albumBy ? 0.6 + mean(st.members.map((m) => m.skills[meta.albumBy!])) / 125 : 1;
    a.album = clamp(a.album + meta.album * A(R).prep.albumGrade[grade] * by * ce.album);
  }
  const center = centerOf(st);
  const addPub = (id: string, v: number) => { a.pub[id] = clamp((a.pub[id] ?? 0) + v * ce.pub * (1 - (a.pub[id] ?? 0) / 120)); };
  let share: ShowDay['share'];
  const addCore = (id: string, v: number) => { a.core[id] = clamp((a.core[id] ?? 0) + v * ce.core * (1 - (a.core[id] ?? 0) / 130)); };
  if (meta.pub) {
    if (meta.variety && members.length) {
      for (const id of members) {
        const m = st.members.find((x) => x.id === id);
        addPub(id, meta.pub * g * (1 + (m ? m.temper.talk * FN.varietyTalk : 0)) * (appr.scale ?? 1));
        const vk = a.marks[id]; if (vk) vk.variety += 1;
      }
    } else for (const m of st.members) {
      const before = a.pub[m.id] ?? 0;
      addPub(m.id, meta.pub * g * (m.id === center?.id ? FN.centerBonus : 1));
      // 센터라서 더 간 몫(DEC-204 엔딩에 잡힌 멤버에게 일부를 옮길 수 있는 양)
      if (m.id === center?.id) share = { from: m.id, amount: ((a.pub[m.id] ?? 0) - before) * (1 - 1 / FN.centerBonus) };
    }
  }
  let coreV = (meta.core ?? 0) * g;
  if (meta.fansign) coreV *= appr.id === 'face' ? 1.2 : 0.9;
  if (appr.id === 'greet') coreV += 0.25;
  if (appr.id === 'avoid') coreV -= 0.1;
  if (coreV) for (const m of st.members) addCore(m.id, coreV * (1 + m.skills.comm * FN.commCore));
  if (meta.fansign && appr.id === 'face') faceVisit(st);
  if (meta.fansign) { st.processed.push('fansign:ran:' + st.day); a.fansigns++; for (const m of st.members) { const k = a.marks[m.id]; if (k) k.fansign++; } }
  if (meta.stage) {
    const sched = a.sched[st.day];
    const it = [sched?.am, sched?.pm, sched?.eve].find((x) => x?.task === def.id);
    if (!meta.showcase && it?.show) sharedShow(st,it.show);
    a.stages.push({ day: st.day, pts: A(R).stage.pts[grade], grade, show: it?.show ?? null });
    if (!meta.showcase) { a.shows++; a.stats.shows++; a.year.shows++; }
    const ck = center ? a.marks[center.id] : undefined;
    if (grade === 'great' && ck) ck.stage++;
    const kind: ShowKind | null = meta.showcase ? 'showcase' : def.id === 'act_prerec' ? 'prerec' : def.id === 'act_live' ? 'live' : null;
    if (kind && (meta.showcase || it?.show)) openShow(st, a, R, { kind, show: it?.show ?? null, grade, line: fill(st, def.text[grade], members), share });
  }
}

// ── 주간 순위 ──────────────────────────────────────
export interface RankEntry { level?: number; id: string; name: string; score: number; us: boolean }

/** 그 주(0~3) 순위표. 시드 고정 — 같은 상태면 같은 결과. */
export function weekRanking(st: GameState, a: ActivityState, week: number, R: Rules): { list: RankEntry[]; rookie: number; parts: Record<'music' | 'album' | 'broadcast' | 'vote', number> } {
  const K = A(R).ranking;
  const c = a.comeback!;
  const from = c + week * 7, to = from + 7;
  const pub = teamPub(a, st), core = teamCore(a, st);
  const boost = (K.tierBoost[st.company.tier] ?? 1) * pushOf(st, from, R); // 이번 주에 고른 라이벌 대응(#450)
  const parts = {
    music: K.music * pub * (K.musicWeek[week] ?? 0.6) * boost,
    album: K.album * core * (K.albumWeek[week] ?? 0.1) * (0.5 + a.album / 100) * boost,
    broadcast: K.broadcast * a.stages.filter((s) => s.day >= from && s.day < to).reduce((x, s) => x + s.pts, 0) * boost,
    vote: K.vote * core * boost,
  };
  const rookie = K.rookie && a.cycle <= K.rookie.cycles ? K.rookie.boost : 1; // 신인(데뷔 활동) 가산
  const ours = (parts.music + parts.album + parts.broadcast + parts.vote) * rookie;
  const rng = rngOf(a, 'rank', a.cycle, week);
  const level=rivalLevel(st);
  // 구 공개 모집 저장은 이미 시작한 순위 경쟁의 배율을 유지한다.
  const rivalFactor=(lv:number)=>st.opening && st.opening.flow!=='fixed4' ? 1 : 1+(lv-1)/500;
  const list: RankEntry[] = [{ level, id: 'us', name: st.group.name, score: ours, us: true }];
  const n = Math.max(0, a.cycle - 1);
  for (const r of ACT_DATA.rivals) {
    const sale = st.six?.song;
    const single = r.id === 'r1' && sale?.sold && sale.cycle === a.cycle;
    const on = rng.next() < K.rivalComebackChance || single;
    // 스스로 움직이는 팀은 자기 활동 주기를 쓰고, 나머지 팀과 옛 저장의 첫 밤 전에는 이전 식
    const own = rivalScore(st, r, ACT_DATA.novaGroup.grow, K.rivalOffFactor, Math.min(st.day, to - 1), R);
    const s = (own ?? (r.base + r.grow * n) * (on ? 1 : K.rivalOffFactor)) * (1 - K.rivalSpread + 2 * K.rivalSpread * rng.next());
    const opponent=rivalLevel(st,0);
    list.push({ id: r.id, name: single ? r.name + ' 〈잔상〉' : r.name, level:opponent, score:s*rivalFactor(opponent), us:false });
  }
  if (st.day >= a.nova.debut) {
    const N = ACT_DATA.novaGroup;
    const debutWeeks = st.day - a.nova.debut < 28 ? 1.15 : 1;
    // 자란 점수가 있으면 그것만 쓴다(활동 번호 성장 · 데뷔 가산과 겹쳐 더하지 않음)
    const s = (novaScore(st, Math.min(st.day, to - 1), R) ?? (N.base + N.grow * n) * debutWeeks) * (1 - K.rivalSpread + 2 * K.rivalSpread * rng.next());
    const opponent=rivalLevel(st,5);
    list.push({ id: 'nova', name: a.nova.name, level:opponent, score:s*rivalFactor(opponent), us:false });
  }
  list.sort((x, y) => y.score - x.score);
  return { list, parts, rookie };
}

function rankWords(parts: Record<'music' | 'album' | 'broadcast' | 'vote', number>, list: RankEntry[]): RankWords {
  const ref = (list[Math.min(2, list.length - 1)]?.score ?? 1) / 4;
  const w = (v: number) => (v >= ref ? 'strong' : v >= ref * 0.6 ? 'mid' : 'weak') as 'strong' | 'mid' | 'weak';
  return { music: w(parts.music), album: w(parts.album), broadcast: w(parts.broadcast), vote: w(parts.vote) };
}

function runRanking(st: GameState, a: ActivityState, week: number, R: Rules): WeekRank {
  const { list, parts, rookie } = weekRanking(st, a, week, R);
  const rank = list.findIndex((x) => x.us) + 1;
  const from = a.comeback! + week * 7;
  const easy = a.stages.some((s) => s.day >= from && s.day < from + 7 && SHOWS.find((x) => x.id === s.show)?.easyNominee);
  const nominee = rank <= 3 || (easy && rank <= A(R).ranking.easyNomineeRank);
  const res: WeekRank = {
    cycle: a.cycle, week: week + 1, day: st.day, rank, teams: list.length, top: list.slice(0, 3).map((x) => x.name),
    nominee, win: rank === 1, easy, words: rankWords(parts, list), seen: false, music: parts.music,
  };
  const nova = list.findIndex((x) => x.id === 'nova') + 1;
  if (nova) res.nova = nova;
  const ours = [parts.music, parts.album, parts.broadcast, parts.vote].map((v) => v * rookie);
  const fans = fansOf(a, st, R);
  res.parts = roundParts(ours);
  res.total = res.parts.reduce((x, y) => x + y, 0);
  res.podium = list.slice(0, 3).map(({ name, score, us }) => ({ name, us, pts: us ? res.total! : Math.round(score) }));
  res.fans = fans.core + fans.light;
  if (res.win) {
    res.first = a.stats.wins === 0;
    winReward(st, R, res.first, `${a.cycle}.${week}`);
  }
  a.ranks.push(res);
  const sale = st.six?.song;
  if (sale?.sold && !sale.result && sale.cycle === a.cycle && res.nominee &&
      list.slice(0,3).some(x => x.id === 'r1')) {
    sale.result = res.win ? '우리 이름이 불리자 진태건이 마이크를 들고 뛰어나갔다. 앙코르 첫 소절은 진태건 파트였다.'
      : list[0]?.id === 'r1' ? '벨로시티가 상을 받았다. 수상 소감에 진태건 이름이 나오자 옆에 있던 애들이 일제히 진태건 등을 두드렸다.'
      : '1위는 ' + list[0]!.name + '였다. 진태건이 벨로시티 멤버들이랑 같이 모니터를 보다가 박수를 쳤다.';
  }
  if (res.win) syncTrophies(st, R); // 27 트로피: 실제 1위만 보관(기록만, 다른 값 안 바뀜)
  a.stats.bestRank = a.stats.bestRank === null ? rank : Math.min(a.stats.bestRank, rank);
  if (nominee) { a.stats.nominees++; a.year.nominee++; }
  if (res.win && a.stats.wins === 0) {
    const winner = list[0]!;
    a.firstChart = {
      day: st.day, rank: 1, name: winner.name, total: winner.score,
      parts: [parts.music * rookie, parts.album * rookie, parts.broadcast * rookie, parts.vote * rookie],
      rivals: list.slice(1, 3).map(({ name, score }) => ({ name, score })),
    };
  }
  if (res.win) { a.stats.wins++; a.year.win++; }
  if (rank <= 10) a.year.top10++;
  news(st, `${ACT_DATA.lines.rankNews} ${st.group.name} ${rank}위${res.win ? ' — 1위!' : nominee ? ' — 1위 후보' : ''}.`, `rank${a.cycle}.${week}`);
  return res;
}

function news(st: GameState, text: string, key: string, channel: 'news' | 'system' = 'news') {
  const id = `d${st.day}:act:${key}`;
  if (!st.inbox.some((m) => m.id === id)) st.inbox.push({ id, day: st.day, minute: st.minute, channel, from: 'system', to: 'manager', text, read: false });
}

// ── 결산 · 다음 컴백 ────────────────────────────────
const band = (v: number, b: { low: number; high: number }) => (v < b.low ? 'low' : v >= b.high ? 'high' : 'mid') as 'low' | 'mid' | 'high';

/** 프로듀서 한 줄(앨범 완성도 → 글). */
export function producerLine(a: ActivityState, R: Rules): string {
  const xs = ACT_DATA.producer[band(a.album, A(R).prep.bands)];
  return xs[hashStr(`${a.seed}:${a.cycle}`) % xs.length]!;
}

function apply(st: GameState, id: string, deltas: Delta[], R: Rules) {
  if (deltas.length) applyEvent(st, { id, day: st.day, minute: st.minute, kind: 'activity', deltas, contacts: [], memories: [] }, R);
}

function settleCycle(st: GameState, a: ActivityState, R: Rules, F: Fixture): CycleRecord {
  const S = A(R).settle;
  const fans = fansOf(a, st, R);
  const gain = { core: Math.max(0, fans.core - a.startFans.core), light: Math.max(0, fans.light - a.startFans.light) };
  const coreSum = st.members.reduce((s, m) => s + (a.core[m.id] ?? 0), 0);
  const albumSales = Math.round(coreSum * S.albumPerCore * (0.5 + a.album / 100) + a.fansigns * fans.core * S.fansignAlbum);
  const revenue = albumSales * S.albumPrice;
  const pay: Delta[] = a.productionDue && a.production ? [{ kind: 'company', key: 'balance', by: -a.production, cat: '앨범 제작' }] : []; // 쇼케이스 때 확정된 원가를 매출과 함께 한 번만 반영
  delete a.productionDue;
  apply(st, `act:settle:${a.cycle}`, [...(revenue ? [{ kind: 'company' as const, key: 'balance' as const, by: revenue, cat: '앨범' }] : []), ...pay], R);
  const ranks = a.ranks;
  const op = st.group.opinion - a.startOpinion;
  const first = a.records.length === 0;
  const cal = calOf(st, F);
  // 대표가 다음 컴백을 정함(체급이 오르면 주기를 당김)
  const C = A(R).cycle;
  const want = first ? a.comeback! + C.firstGapDays : a.comeback! + (C.cycleDaysByTier[st.company.tier] ?? C.firstGapDays);
  const next = Math.max(want, st.day + C.minLeadDays);
  st.calendar = { ...cal, comebacks: [...cal.comebacks.filter((x) => x !== next), next].sort((x, y) => x - y) };
  const best = ranks.reduce<WeekRank|undefined>((p,r)=>!p||p.rank>r.rank?r:p,undefined);
  const rec: CycleRecord = {
    bestWeek:best?.week,
    liveChange:a.liveStart && {core:fans.core-a.liveStart.core,light:fans.light-a.liveStart.light},
    cycle: a.cycle, comeback: a.comeback!, end: st.day, debut: first,
    bestRank: best?.rank ?? null,
    nominee: ranks.some((r) => r.nominee), win: ranks.some((r) => r.win), shows: a.shows, fansigns: a.fansigns,
    fans, gain, albumSales, revenue, production: a.production,
    music: band(mean(ranks.map((r) => r.music)), S.musicBands), opinion: op > 2 ? 'up' : op < -2 ? 'down' : 'flat',
    producer: producerLine(a, R), next, closed: false,
  };
  const cr = conceptReview(st, a.comeback, R);
  if (cr) rec.concept = cr;
  const albumPlan=planFor(st,a.comeback)?.album;
  if(albumPlan)rec.albumPlan={...albumPlan};
  budgetResult(st, a, rec, R); // DEC-129 ② 결재받은 큰 지출의 결과 → 대표 신임
  const aimLine = settleLine(st, a.comeback!, a.production);
  if (aimLine) rec.aimLine = aimLine;
  a.records.push(rec);
  recordAlbum(st, rec, R); // 24 앨범 컬렉션: 결산 성적 갱신(기록만, 다른 값은 바뀌지 않음)
  if (a.records.length > 8) a.records.splice(0, a.records.length - 8);
  a.year.fans += gain.core + gain.light;
  a.lastEnd = st.day;
  a.shifts = 0;
  const L = ACT_DATA.lines;
  news(st, L.settleNews!, `settle${a.cycle}`, 'system');
  const prev = a.records.at(-2);
  const shorter = prev?.next !== undefined && prev.next !== null && next - rec.comeback < prev.next - prev.comeback;
  news(st, fill(st, shorter ? L.ceoNextShort! : L.ceoNext!, [], { n: String(next - st.day) }), `next${a.cycle}`, 'system');
  return rec;
}

/** 쉬운 결과 글(결산 장 · 순위 카드). */
export function resultLine(rec: Pick<CycleRecord, 'win' | 'debut'>): string {
  const L = ACT_DATA.lines;
  return rec.win ? L.win! : rec.debut ? L.firstNoWin! : L.noWin!;
}

// ── 연말 시상식 ────────────────────────────────────
function judgeAwards(st: GameState, a: ActivityState, R: Rules): AwardResult[] {
  const W = A(R).award;
  const P = R.life.awards; // 인기상(DEC-093): 팬 수 · 인기
  const y = a.year;
  const sc = W.score;
  const score = y.nominee * sc.nominee + y.win * sc.win + y.shows * sc.perShow + (y.fans / 1000) * sc.per1000Fans + y.top10 * sc.bestRankTop10;
  const f = fansOf(a, st, R);
  const pop = ((f.core + f.light) / 1000) * P.per1000Fans + st.group.popularity * P.perPopularity;
  const rookie = yearOf(st.day, R) - yearOf(st.company.debutDay ?? 0, R) < W.rookieYears || st.day - (st.company.debutDay ?? 0) < W.yearDays;
  const [kRookie, kPop, kMain] = LIFE_TEXT.awards.kinds as [string, string, string];
  const out: AwardResult[] = [];
  for (const aw of ACT_DATA.awards) {
    const rng = rngOf(a, 'award', y.year, aw.id);
    const s = score * (1 - W.spread + 2 * W.spread * rng.next());
    const ps = pop * (1 - P.spread + 2 * P.spread * rng.next());
    const prizes: string[] = [];
    if (rookie && s >= aw.rookieNeed) prizes.push(kRookie);
    if (aw.popNeed !== undefined && ps >= aw.popNeed) prizes.push(kPop);
    if (!rookie && s >= aw.mainNeed) prizes.push(kMain); // 첫 해는 신인상 계열, 그 뒤 본상 계열
    const prize = prizes[0] ?? null;
    const who = st.members.length ? st.members[rng.int(0, st.members.length - 1)]!.id : undefined;
    const X = LIFE_TEXT.awards;
    const lines = who ? [fill(st, prizes.length ? X.win : X.lose[rng.int(0, X.lose.length - 1)]!, [who])] : [];
    const r: AwardResult = { year: y.year, day: st.day, award: aw.name, prize, prizes, lines, seen: false, nominee: y.nominee > 0 };
    out.push(r);
    a.awards.push(r);
    if (prizes.length) syncTrophies(st, R); // 27 트로피: 실제 수상만 보관(기록만)
    const L = ACT_DATA.lines;
    news(st, fill(st, prize ? L.award! : L.awardNone!, [], { 시상식: `「${aw.name}」`, 상: prizes.join(' · ') }), `award${y.year}.${aw.id}`);
  }
  if (feedOpen(st, R)) addSignal(st, R, out.some((r) => r.prize) ? 'award_win' : 'award_none', []);
  return out;
}

/** 새 저장: NHF 데뷔 날(또는 그 뒤 처음 밤)에 데뷔 소식을 한 번만(같은 id가 있으면 다시 안 냄 — 이어하기 · 다시 부르기 안전). 옛 저장은 아무것도 안 함. */
export function rivalDebutNews(st: GameState, R: Rules): boolean {
  const fx = fixedRival(st, R);
  if (!fx || st.day < fx.debut || st.inbox.some((m) => m.id.endsWith(':act:nova')||m.id.startsWith('feed:news:rival_debut:'))) return false;
  news(st, ACT_DATA.lines.novaDebut!, 'nova');
  return true;
}

/** 밤 정산(day.ts endDay, 날짜가 넘어가기 전): 주간 순위 · 결산 · 공백기 식음 · 연말 시상식 · 세 겹 갱신. */
export function activityNight(st: GameState, R: Rules, F: Fixture = TEST_FIXTURE): void {
  settleActivityNight(st, R, F);
  if(st.activity && !st.annual){
    const fans=fansOf(st.activity,st,R);
    closeYear(st,R,fans.core+fans.light);
  }
  closeLevelDay(st, R);
}

function settleActivityNight(st: GameState, R: Rules, F: Fixture = TEST_FIXTURE): void {
  finishShowDay(st, R); // DEC-204: 안 본 무대는 추천 엔딩으로 끝내고 날을 넘김(결산이 일정을 비우기 전에)
  rivalDebutNews(st, R); // 새 저장: NHF가 우리 데뷔 전에 먼저 데뷔(DEC-117)
  const a = ensureActivity(st, R, F);
  if (!a) return;
  if (st.day === a.nova.debut && !fixedRival(st,R)) news(st, ACT_DATA.lines.novaDebut!, 'nova');
  if (a.phase === 'live' && a.comeback !== null) {
    const off = st.day - a.comeback;
    if (off % 7 === 6 && !a.ranks.some((r) => r.cycle === a.cycle && r.week === Math.floor(off / 7) + 1)) runRanking(st, a, Math.floor(off / 7), R);
    if (off === liveDaysOf(R) - 1 && !a.records.some((r) => r.cycle === a.cycle)) {
      settleCycle(st, a, R, F);
      a.phase = 'gap';
      a.sched = {};
      syncPhase(st, a, R, F);
    }
  } else if (a.phase === 'gap' && a.lastEnd !== null && (st.day - a.lastEnd) % 7 === 0 && st.day > a.lastEnd) {
    for (const m of st.members) a.pub[m.id] = (a.pub[m.id] ?? 0) * (1 - A(R).fans.gapDecayPerWeek);
  }
  const W = A(R).award;
  if (st.day % W.yearDays === W.day && st.day - (st.company.debutDay ?? 0) >= 28 && !a.awards.some((x) => x.day === st.day)) {
    judgeAwards(st, a, R);
    a.year = { year: yearOf(st.day, R) + 1, nominee: 0, win: 0, shows: 0, top10: 0, fans: 0 };
  }
}

// ── 당기기 · 미루기 ─────────────────────────────────
export type ShiftDir = 'pull' | 'push';
/** 제안할 수 있는지(안 되면 까닭 글). */
export function shiftBlock(st: GameState, dir: ShiftDir, R: Rules, F: Fixture = TEST_FIXTURE): string | null {
  const a = st.activity;
  const S = A(R).shift;
  if (!a || a.comeback === null) return '잡힌 컴백이 없다';
  if (a.phase === 'live') return '활동 중';
  if (a.shifts >= S.maxPerCycle) return '이번엔 더 말할 수 없다';
  const c = a.comeback;
  if (dir === 'pull') {
    const nc = c - S.days;
    if (nc - st.day < S.minDaysBeforeComeback) return '너무 가깝다';
    if (a.phase === 'gap' && nc - prepDaysOf(R) <= st.day) return '이번 주 계획이 이미 잡혔다';
  }
  const target = c + (dir === 'pull' ? -S.days : S.days);
  const show=st.concert?.plan?.day;
  if(show!=null&&show>=target-prepDaysOf(R)&&show<target+liveDaysOf(R))return '예매를 시작한 공연과 겹쳐요.';
  if (!canRelinkComeback(st, c, target, R)) return '티저 공개 일정을 먼저 조정해 주세요. 기존 컴백일은 그대로예요.';
  void F;
  return null;
}

/** 매니저가 날짜 당기기 · 미루기를 제안. 신임을 쓰고, 대표가 받으면 달력이 바뀜. */
export function proposeShift(st: GameState, dir: ShiftDir, R: Rules, F: Fixture = TEST_FIXTURE): { ok: boolean; accepted: boolean; line: string } {
  const block = shiftBlock(st, dir, R, F);
  const a = st.activity;
  if (block || !a || a.comeback === null) return { ok: false, accepted: false, line: block ?? '' };
  const S = A(R).shift;
  apply(st, `act:shift:${a.cycle}:${a.shifts}:${st.day}`, [{ kind: 'company', key: 'trust', by: -S.trustCost[dir] }], R);
  note(st, R, 'SHOW/shift', dir, 'ask'); note(st, R, 'SHOW/shift');
  const B = R.company.breakdown;
  const broken = st.members.some((m) => m.state.stamina < B.stamina * 2 || m.state.mental < B.mental * 2);
  const p = (S.accept[ceoStyleOf(st)]?.[dir] ?? 0.5) + (dir === 'push' && broken ? S.brokenPushBonus : 0);
  const accepted = rngOf(a, 'shift', a.cycle, a.shifts, st.day).next() < p;
  a.shifts++;
  if (!accepted) return { ok: true, accepted, line: ACT_DATA.lines.shiftNo! };
  const cal = calOf(st, F);
  const c = a.comeback;
  const nc = dir === 'pull' ? c - S.days : c + S.days;
  const prepStart = { ...(cal.prepStart ?? {}) };
  const curStart = prepStartOf(c, cal, R);
  delete prepStart[c];
  if (dir === 'push' && a.phase === 'prep') prepStart[nc] = curStart; // 준비 중 미루기 = 준비가 길어짐
  st.calendar = { ...cal, comebacks: cal.comebacks.map((x) => (x === c ? nc : x)), prepStart };
  a.comeback = nc;
  relinkComeback(st, c, nc, R); // 콘셉트 계획 · 프로듀싱 · 티저 일정을 새 컴백 날로 옮김(안 옮기면 planFor(nc)가 비어 앨범 정보가 사라짐)
  return { ok: true, accepted, line: fill(st, ACT_DATA.lines.shiftOk!, [], { 방향: dir === 'pull' ? '일주일 당기기로' : '일주일 미루기로' }) };
}

// ── 화면용(숨김 값 없음) ─────────────────────────────
export interface ActivityView {
  phase: ActPhase;
  line: string; // 단계 한 줄
  today: { slot: SlotId; time: string; label: string }[]; // 오늘 고정 일정(시간 순)
  rest: boolean;
  producer: string | null; // 준비 · 활동 중 프로듀서 한 줄
  fans: { core: number; light: number };
  comebackIn: number | null;
  canShift: Record<ShiftDir, string | null>;
}

export function activityView(st: GameState, R: Rules, F: Fixture = TEST_FIXTURE): ActivityView | null {
  const a = st.activity;
  if (!a || !debuted(st)) return null;
  const L = ACT_DATA.lines;
  let line = L.gap!;
  const c = a.comeback;
  if (a.phase === 'gap' && c !== null) line = fill(st, L.gapPlanned!, [], { n: String(c - st.day), m: String(Math.max(0, c - prepDaysOf(R) - st.day)) });
  if (a.phase === 'prep' && c !== null) line = fill(st, L.prep!, [], { w: String(prepWeek(st.day, c, R) + 1), n: String(c - st.day) });
  if (a.phase === 'live' && c !== null) line = fill(st, L.live!, [], { w: String(Math.floor((st.day - c) / 7) + 1) });
  const today: ActivityView['today'] = [];
  let rest = false;
  if (a.phase !== 'gap') {
    const s = a.phase === 'live' ? a.sched[st.day] : (() => { const f = prepFixed(st, a, R); return f ? { [f.slot]: f.item } as DaySched : undefined; })();
    for (const slot of ['am', 'pm','eve'] as SlotId[]) { const it = s?.[slot]; if (it) today.push({ slot, time: it.time, label: it.label }); }
    rest = !!s?.rest;
  }
  today.sort((x, y) => x.time.localeCompare(y.time));
  return {
    phase: a.phase, line, today, rest,
    producer: a.phase === 'gap' ? null : producerLine(a, R),
    fans: fansOf(a, st, R),
    comebackIn: c === null ? null : c - st.day,
    canShift: { pull: shiftBlock(st, 'pull', R, F), push: shiftBlock(st, 'push', R, F) },
  };
}

/** 세 겹(공개 이미지 · 실제 · 팬덤 이미지) — 글 키 → 글. 숫자 · 숨김 값 이름 없음. */
export function memberLayers(st: GameState, id: string): { pub: string; real: string; fan: string } | null {
  const a = st.activity;
  const m = st.members.find((x) => x.id === id);
  if (!a || !m) return null;
  const Ly = ACT_DATA.layers;
  const top = SKILLS.reduce((x, k) => (m.skills[k] > m.skills[x] ? k : x), SKILLS[0]!);
  const t = m.temper;
  const real = t.talk >= 70 ? 'talk_high' : t.grit >= 70 ? 'grit_high' : t.swing >= 70 ? 'swing_high' : t.stubborn >= 70 ? 'stubborn_high' : t.talk < 30 ? 'talk_low' : 'plain';
  const mk = a.marks[id] ?? { fansign: 0, variety: 0, stage: 0 };
  const center = centerOf(st);
  let fan = 'none';
  if (mk.fansign + mk.variety + mk.stage > 0) {
    if ((a.core[id] ?? 0) > (a.pub[id] ?? 0) * 1.3 && id !== center?.id) fan = 'quiet';
    else if (id === center?.id && a.stages.length + a.stats.shows > 3) fan = 'center';
    else fan = mk.variety >= 2 ? 'variety' : mk.stage >= 2 ? 'stage' : 'fansign';
  }
  return { pub: Ly.pub[top]!, real: Ly.real[real]!, fan: Ly.fan[fan]! };
}

/** 아직 안 본 순위 카드(가장 최근 것) · 결산 · 시상식. 화면 모달이 차례로 보여 줌. */
export function pendingActivity(st: GameState): { kind: 'show'; show: ShowDay } | { kind: 'rank'; rank: WeekRank } | { kind: 'settle'; rec: CycleRecord } | { kind: 'award'; list: AwardResult[] } | null {
  const a = st.activity;
  if (!a) return null;
  if (a.today && a.today.day === st.day && a.today.step !== 'done') return { kind: 'show', show: a.today };
  const rank = [...a.ranks].reverse().find((r) => !r.seen);
  if (rank) return { kind: 'rank', rank };
  const rec = a.records.find((r) => !r.closed);
  if (rec) return { kind: 'settle', rec };
  const aw = a.awards.filter((x) => !x.seen);
  if (aw.length) return { kind: 'award', list: aw };
  return null;
}
/** 한 시상식에서 상을 여럿 받을 수 있다. 같은 해 같은 상의 답은 재접속해도 한 번만. */
export function awardAnswer(st: GameState, a: AwardResult, prize: string | null): number | undefined {
  const key = awardReplyKey(a, prize);
  return [0, 1].find(i => st.processed.includes(key + i));
}
const awardReplyKey = (a: AwardResult, prize: string | null) => `award:answer:${a.year}:${a.award}:${prize ?? 'none'}:`;
export function replyAward(st: GameState, R: Rules, row: AwardResult, prize: string | null, answer: number): boolean {
  const a = st.activity?.awards.find(x => x.award === row.award && x.year === row.year && x.day === row.day);
  if (!a || a.seen || (answer !== 0 && answer !== 1) || awardAnswer(st, a, prize) !== undefined) return false;
  const prizes = a.prizes ?? (a.prize ? [a.prize] : []);
  if (prize ? !prizes.includes(prize) : prizes.length || a.nominee === false) return false;
  const id = ACT_DATA.awards.find(x => x.name === a.award)?.id;
  const beat = prize === null ? 'none' : ['rookie', 'popular', 'main'][LIFE_TEXT.awards.kinds.indexOf(prize)];
  if (!id || !beat) return false;
  st.processed.push(awardReplyKey(a, prize) + answer);
  note(st, R, 'PRIZE/' + id, String(answer), beat);
  return true;
}
export function markSeen(st: GameState, kind: 'rank' | 'settle' | 'award'): void {
  const a = st.activity;
  if (!a) return;
  if (kind === 'rank') for (const r of a.ranks) r.seen = true;
  if (kind === 'settle') for (const r of a.records) r.closed = true;
  if (kind === 'award') for (const r of a.awards) r.seen = true;
}

/** 무대 일정 칸의 성공 가능성(화면 '방식 바꾸기'에 씀). 무대가 아니면 null. */
export function slotStageChance(st: GameState, task: string, R: Rules): number | null {
  const meta = actMeta(task);
  return meta?.stage ? stageChance(st, R, meta) : null;
}

export type { Effects };
