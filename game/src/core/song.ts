import { demos as songsJson } from './studio-catalog';
// 데뷔곡 제작(07-ideation/debut-song-production-flow.md · manager-first-two-days-and-song-production.md (지움 — git 기록) · debut-preproduction-manager-flow.md).
// 화면 · 브라우저 API를 쓰지 않는다. 값은 config/rules.json song(가안), 글은 data/songs.json(곡 설명은 기획 문서 원고, 나머지 자리글).
// 시기(DEC-125 ①): 셋째 달 첫 아침(rules song.openDay) — 데뷔 평가 전. 평가는 곡을 채점하지 않아 고른 곡은 기록만 하고, 공개 기록 · 첫 결산은 데뷔 뒤 첫 활동(live)에 붙는다.
// 간격(DEC-117 ④ · rules song.steps): 데뷔 전에는 한 주에 한 단계씩 월요일 아침에 엶 — ① 데모(곡을 연 날) → ② 편곡(다음 주) → ③ 역할 회의 + ④ 곡 파트(그다음 주) → ④b 녹음 + ⑤ 정리(셋째 주).
// 흐름(새 저장 · 셋째 달): ① 데모 회의 — 후보 둘 중 한 곡(후보는 한 번 정하면 다시 뽑지 않음)
//   ② 편곡 확인 — 원안 그대로 / 수정안 한 번(남은 일정이 모자라면 수정만 잠김) ③ 기존 역할 회의(리더 · 센터 · 파트, team.ts) ④ 곡 파트 — 첫 소절 · 엔딩 센터(+ 수정안이 화음이면 함께 부르는 사람)
//   ④b 녹음 · 테이크(DEC-125 ④) — T01 테이크 → 표승재 센터 테이크 이벤트(game.ts) · 그대로 / 한 번 더
//   ⑤ 정리 → 첫 활동일에 공개 기록(곡명 · 최종 편곡 · 실제 맡은 사람 · 크레딧) ⑥ 첫 결산 — 관찰 한 줄 + 다음 회의에 가져갈 것 하나.
// 숨은 값(실력 · 기질)은 공개 무대가 맞았는지(landed) 한 칸만 가름하는 데 쓰고, 숫자는 저장 · 표시하지 않는다.
// 저장은 선택 칸(st.song) — 없으면 현행 흐름. 번호는 그대로 SAVE_VERSION 6.
import { ensureActivity } from './activity';
import { RULES, type Rules } from './config';
import { applyEvent, type Delta } from './events';
import { note } from './story-mark';
import { feedSongRelease } from './feed';
import { addSongCard } from './hand';
import { isFixed4 } from './opening';
import type { GameState, Member, SkillId } from './model';
import { hashStr } from './rng';
import { centerId, ensureTeam, partsOf } from './team';

export interface SongRules {
  candidates: number;
  reviseMinDays: number;
  pick: { motivation: number };
  pressure: { original: number; split: number };
  land: { bar: number; reviseBonus: number };
  keepIds: string[];
  /** 곡 제작을 여는 날(내부 day, 셋째 달 첫날, 가안) */
  openDay: number;
  /** 단계 간격(DEC-117 ④): 곡을 연 주 다음 몇째 주 월요일 아침에 편곡 · 역할 회의(+곡 파트) · 녹음이 열리나(데뷔 전만, 가안) */
  steps: { arrange: number; roles: number; take: number };
  /** 수정안 리허설 카드(업무 · 방식 · 평가 며칠 전까지 쓸 수 있나) */
  rehearsal: { task: string; approach: string; lastDayBeforeEval: number };
  /** 녹음 · 테이크 단계: 한 번 더가 열리는 최소 남은 날 · 엔딩 멤버 체력 · 공개 무대 계산 보너스 */
  take: { retakeMinDays: number; retakeStamina: number; retakeBonus: number };
  /** 첫 결산 keep → 첫 컴백 콘셉트 추천(카드 3장 중 앞에 있는 id) */
  keepConcept: Record<string, string[]>;
  /** 공개 날 PULSE 팬 글 수 */
  pulse: { fansLanded: number; fansShaky: number; likeMult: { official: number; fan: number } };
}

export type SongStage = 'demo' | 'arrange' | 'roles' | 'parts' | 'take' | 'summary' | 'ready' | 'released' | 'review' | 'done';
export type Arrange = 'original' | 'revised';
/** 공개 기록(숫자 없음): 곡명 · 최종 편곡 · 실제 맡은 사람 · 크레딧 · 공개 무대가 맞았나. */
export interface SongRecord {
  day: number; song: string; arrange: Arrange;
  firstVerse: string; ending: string; extra: string | null;
  cast: string[]; // 공개에 선 사람
  credit: { arrange: boolean };
  landed: boolean;
}
export interface SongState {
  openedDay: number;
  stage: SongStage;
  cands: string[]; // 고정 후보(재추첨 없음)
  picked: string | null;
  arrange: Arrange | null;
  firstVerse: string | null;
  ending: string | null;
  extra: string | null;
  record: SongRecord | null;
  keep: string | null;
  /** 센터 테이크(엔딩 센터 후보 시험)를 마친 멤버 — recordCenterTake가 남김(선택 칸, 옛 저장은 없음) */
  takes?: string[];
  /** 수정안 리허설(DEC-125 ②): 카드를 쓸 수 있는 마지막 날 · 리허설을 마쳤나 · 안 써서 부담이 원안 값으로 돌아갔나 */
  rehearsal?: { by: number; done: boolean; reverted: boolean };
  /** 녹음 단계에서 「한 번 더」를 골랐나 */
  retake?: boolean;
  /** 공개 날 PULSE 글을 올렸나(한 번만) */
  posted?: boolean;
  /** keep을 첫 컴백 콘셉트 회의가 이미 받았나(한 번만) */
  keepUsed?: boolean;
}

export interface SongDef {
  /** DEC-218 화면 그림 · 미리 듣기 파일(public/audio/** · 없으면 null) */
  art?: string;
  artRevised?: string;
  audio?: string | null;
  id: string; title: string; line: string; good: string; caution: string; strength: string;
  originalNote: string; reviseNote: string; reviseNeedsExtra: boolean;
  check: { axis: SkillId; who: 'ending' | 'all' };
  talk: { who: string; text: string }[];
  fan: Record<Arrange, string>;
  shaky: Record<Arrange, string>;
  steady: Record<Arrange, string>;
}
interface PulseText { photo: string | null; post: string; lines: string[] }
interface SongText {
  producer: string; chapter: string;
  demo: { head: string; intro: string[]; lineHead: string; goodHead: string; burdenHead: string; pick: string };
  arrange: { head: string; originalHead: string; reviseHead: string; originalWhat: string; locked: string; pickOriginal: string; pickRevise: string };
  roles: { wait: string };
  parts: { head: string; intro: string; firstVerse: string; ending: string; extra: string; extraHint: string; same: string; recommend: string; ok: string };
  summary: { head: string; song: string; arrange: string; original: string; revised: string; firstVerse: string; ending: string; extra: string; note: string; ok: string };
  take: { head: string; lines: { who: string; text: string }[]; keepHead: string; retakeHead: string; retakeNote: string; noRetake: string; centerNote: string };
  rehearsal: { title: string; reason: string; summaryNote: string };
  concept: { keepLine: Record<string, string>; recommended: string };
  pulse: { official: PulseText; landed: PulseText[]; shaky: PulseText[] };
  review: { head: string; record: string; credit: string; creditArrange: string; creditSong: string; steady: string; shaky: string; fanHead: string; keepHead: string; keep: Record<string, string>; ok: string };
}
const DATA = songsJson as unknown as { songs: SongDef[]; ui: SongText };
export const SONGS = DATA.songs;
export const SONG_TEXT = DATA.ui;
export const songDef = (id: string | null | undefined): SongDef | undefined => SONGS.find((s) => s.id === id);

const S = (R: Rules): SongRules => R.song;
const isMember = (st: GameState, id: string | null | undefined) => !!id && st.members.some((m) => m.id === id);
const nm = (st: GameState, id: string | null | undefined) => (id ? st.members.find((m) => m.id === id)?.name ?? '' : '');
const mental = (m: Member | undefined, v: number) => v * (0.5 + (m?.temper.swing ?? 50) / 100);

function apply(st: GameState, id: string, deltas: Delta[], R: Rules) {
  if (deltas.length) applyEvent(st, { id, day: st.day, minute: st.minute, kind: 'team', deltas, contacts: [], memories: [] }, R);
}

// ── 열기 ─────────────────────────────────────────────
/**
 * 열어야 하나: 새 저장(고정 4인) · 연습생기 · 셋째 달 첫날(rules song.openDay) 이후 · 아직 데뷔 전 · 아직 곡 상태가 없음 · 역할 회의 전.
 * 옛 저장(데뷔 뒤 · 이미 역할을 정한 저장 · 옛 시기에 곡 상태를 연 저장)은 현행 흐름 그대로(상태가 없는 판은 불러와도 아무것도 안 바뀜).
 * 아침 창 하나 규칙은 morning.ts pickMorning이 지킴(다른 창이 먼저면 줄로 남음).
 */
export function songDue(st: GameState, R: Rules = RULES): boolean {
  return isFixed4(st) && st.opening?.stage === 'play' && typeof st.company.debutDay !== 'number' && st.day >= S(R).openDay
    && !st.song && !st.team?.set && !st.team?.roleOpen && st.members.length > 0;
}

/** 후보 둘을 시드로 고정해 엶(같은 판 = 같은 후보). 이미 있으면 그대로. 후보가 풀보다 많이 필요하면 풀 전부. */
export function openSong(st: GameState, R: Rules): SongState {
  if (st.song) return st.song;
  const seed = `${st.company.name}|${st.members.map((m) => m.id).join(',')}|${st.company.debutDay ?? S(R).openDay}`;
  const pool = [...SONGS].sort((a, b) => hashStr(`${seed}|${a.id}`) - hashStr(`${seed}|${b.id}`));
  st.song = {
    openedDay: st.day, stage: 'demo', cands: pool.slice(0, S(R).candidates).map((x) => x.id),
    picked: null, arrange: null, firstVerse: null, ending: null, extra: null, record: null, keep: null,
  };
  return st.song;
}

/**
 * 이 단계 회의가 열리는 날(내부 day). 데뷔 전에는 한 주에 한 단계씩(rules song.steps): 곡을 연 주의 다음 n째 주 첫날(월요일) 아침.
 * 곡 파트는 역할 회의와 같은 날, 정리는 녹음과 같은 날. 데뷔 뒤(옛 저장 · 평가를 먼저 넘긴 판)는 기다리지 않음(-Infinity).
 */
export function songStepDay(st: GameState, R: Rules = RULES): number {
  const g = st.song;
  if (!g || typeof st.company.debutDay === 'number') return -Infinity;
  const w = S(R).steps;
  const weeks = g.stage === 'arrange' ? w.arrange : g.stage === 'roles' || g.stage === 'parts' ? w.roles : g.stage === 'take' || g.stage === 'summary' ? w.take : 0;
  if (!weeks) return -Infinity;
  const day = (Math.floor(g.openedDay / 7) + weeks) * 7;
  const cp = st.checkpoint;
  return cp && !cp.done ? Math.min(day, cp.day - 1) : day; // 평가 날짜가 당겨진 판에서도 평가 전 날까지는 열림
}
/** 지금 단계가 열릴 날이 됐나. */
export const songStepReady = (st: GameState, R: Rules = RULES): boolean => st.day >= songStepDay(st, R);

/** 지금 회의 창으로 보일 곡 단계인가: 데모 · 편곡 · 곡 파트 · 녹음 · 정리 · 첫 결산(데뷔 전엔 그 단계 날부터). 역할 회의 중(roles)은 기존 역할 창이 맡음. */
export function songMeetingOpen(st: GameState, R: Rules = RULES): boolean {
  const g = st.song;
  if (!g || !st.members.length || !songStepReady(st, R)) return false;
  return g.stage === 'demo' || g.stage === 'arrange' || g.stage === 'parts' || g.stage === 'take' || g.stage === 'summary' || g.stage === 'review';
}
/** 곡 단계가 역할 회의를 붙잡고 있나(데모 · 편곡을 마칠 때까지 역할 회의는 안 엶). */
export const songHoldsRoles = (st: GameState): boolean => !!st.song && (st.song.stage === 'demo' || st.song.stage === 'arrange');

// ── ① 데모 · ② 편곡 ──────────────────────────────────
/** 후보 한 곡을 확정(같은 회의에서 다시 뽑지 않음). 오류 글 또는 null. */
export function pickDemo(st: GameState, id: string, R: Rules): string | null {
  const g = st.song;
  if (!g || g.stage !== 'demo') return '지금은 데모를 고를 때가 아니다.';
  if (!g.cands.includes(id) || !songDef(id)) return '후보에 없는 곡이다.';
  g.picked = id;
  g.stage = 'arrange';
  note(st, R, 'SONG/demo', id, 'demo');
  return null;
}

/**
 * 남은 날: 데뷔 전(셋째 달)은 데뷔 평가 날까지, 데뷔 뒤는 첫 컴백(= 첫 활동)까지(달력이 없으면 0).
 * 데뷔 평가를 이미 치렀거나(done) 평가가 없으면 0.
 */
export function daysLeft(st: GameState): number {
  if (typeof st.company.debutDay !== 'number') {
    const cp = st.checkpoint;
    return cp && !cp.done ? Math.max(0, cp.day - st.day) : 0;
  }
  const c = st.calendar?.comebacks;
  if (!c?.length) return 0;
  const next = c.filter((x) => x >= st.day);
  return next.length ? Math.min(...next) - st.day : 0;
}
/** 수정안이 잠겼나(남은 일정이 모자람). 원안은 늘 열려 있음. */
export const reviseLocked = (st: GameState, R: Rules): boolean => daysLeft(st) < S(R).reviseMinDays;

/** 편곡 결정 한 번(되돌리지 않음). 이어서 기존 역할 회의가 열려야 하면 호출한 쪽이 엶. 오류 글 또는 null. */
export function chooseArrange(st: GameState, how: Arrange, R: Rules): string | null {
  const g = st.song;
  if (!g || g.stage !== 'arrange' || !g.picked) return '지금은 편곡을 정할 때가 아니다.';
  if (how === 'revised' && reviseLocked(st, R)) return '수정은 잠겨 있다.';
  g.arrange = how;
  g.stage = 'roles';
  if (how === 'revised') addRehearsal(st, R);
  syncSong(st);
  note(st, R, 'SONG/demo', how === 'revised' ? 'revise' : 'original', 'arrange-' + g.picked);
  return null;
}

/** 수정안 리허설 카드 한 장을 손패에 넣음(DEC-125 ②): 평가 전 날까지 쓸 수 있음. 한 번만(원안이면 안 만듦). */
function addRehearsal(st: GameState, R: Rules): void {
  const g = st.song;
  if (!g || g.arrange !== 'revised' || g.rehearsal) return;
  const C = S(R).rehearsal;
  const by = Math.max(st.day, (st.checkpoint?.day ?? st.day + 1) - C.lastDayBeforeEval);
  g.rehearsal = { by, done: false, reverted: false };
  addSongCard(st, R, { task: C.task, approach: C.approach, members: st.members.slice(0, 4).map((m) => m.id), title: SONG_TEXT.rehearsal.title, reason: SONG_TEXT.rehearsal.reason, expires: by });
}

/** 리허설 업무를 마쳤을 때(game.ts onTask가 부름). 수정안 리허설이면 표시. */
export function songRehearsed(st: GameState, task: string, R: Rules): void {
  const g = st.song;
  if (g?.rehearsal && !g.rehearsal.done && task === S(R).rehearsal.task) g.rehearsal.done = true;
}

/** 마감 뒤에도 리허설을 안 썼으면 엔딩 멤버 부담을 원안 값으로(차이만큼 한 번 더). 아침마다 불러도 한 번. */
export function settleRehearsal(st: GameState, R: Rules): void {
  const g = st.song;
  const h = g?.rehearsal;
  if (!g || !h || h.done || h.reverted || !g.ending || st.day <= h.by) return;
  h.reverted = true;
  const C = S(R).pressure;
  apply(st, `song:revert:${g.openedDay}`, [{ kind: 'state', member: g.ending, stat: 'mental', by: -mental(st.members.find((x) => x.id === g.ending), C.original - C.split) }], R);
}

/** 역할 회의를 마쳤으면 곡 파트 단계로. 불러온 저장 · 아침마다 불러도 같은 결과. */
export function syncSong(st: GameState): void {
  const g = st.song;
  if (g && g.stage === 'roles' && st.team?.set) g.stage = 'parts';
}
/** 곡 파트 단계가 역할 회의를 기다리는 중인가(역할 회의 날이 되면 역할 창이 열려 있어야 함). */
export const songWaitsRoles = (st: GameState): boolean => !!st.song && st.song.stage === 'roles' && !st.team?.set;
/** 오늘 아침 기존 역할 회의를 열어야 하나: 곡이 역할을 기다리고 · 역할 회의 날이 됐고 · 아직 안 열림. */
export const songRolesDue = (st: GameState, R: Rules = RULES): boolean => songWaitsRoles(st) && !st.team?.roleOpen && songStepReady(st, R);

// ── ④ 곡 파트 ────────────────────────────────────────
/** 화음처럼 둘이 맡는 수정안을 골랐나. */
export const needsExtra = (st: GameState): boolean => {
  const g = st.song;
  const d = songDef(g?.picked);
  return !!g && g.arrange === 'revised' && !!d?.reviseNeedsExtra;
};

export interface PartDraft { firstVerse: string | null; ending: string | null; extra: string | null }

/** 추천(기존 역할 표에서): 첫 소절 = 보컬 메인, 엔딩 = 센터, 함께 부르는 사람 = 보컬 리드(없으면 엔딩이 아닌 첫 멤버). 숫자 없음. */
export function recommendParts(st: GameState): PartDraft {
  const ids = st.members.map((m) => m.id);
  const parts = partsOf(st);
  const vocal = (rank: string) => ids.find((id) => parts.vocal[id] === rank) ?? null;
  const firstVerse = vocal('메인') ?? ids[0] ?? null;
  const ending = centerId(st) ?? ids[0] ?? null;
  const lead = vocal('리드');
  const extra = needsExtra(st) ? (lead && lead !== ending ? lead : ids.find((id) => id !== ending) ?? null) : null;
  return { firstVerse, ending, extra };
}

/** 곡 파트 검사: 첫 소절 · 엔딩은 멤버(같은 사람도 가능), 화음이면 함께 부르는 사람은 엔딩과 다른 멤버. 오류 글 또는 null. */
export function checkParts(st: GameState, d: PartDraft): string | null {
  if (!isMember(st, d.firstVerse)) return '첫 소절을 정해 주세요.';
  if (!isMember(st, d.ending)) return '엔딩 센터를 정해 주세요.';
  if (needsExtra(st)) {
    if (!isMember(st, d.extra)) return '함께 부를 사람을 정해 주세요.';
    if (d.extra === d.ending) return '엔딩과 다른 사람을 정해 주세요.';
  }
  return null;
}

/** 곡 파트 확정. 맡은 사람 의욕 +, 엔딩 부담(원안은 혼자, 수정안은 나눠서 멘탈 −). 오류 글 또는 null. */
export function setParts(st: GameState, d: PartDraft, R: Rules): string | null {
  const g = st.song;
  if (!g || g.stage !== 'parts') return '지금은 곡 파트를 정할 때가 아니다.';
  const err = checkParts(st, d);
  if (err) return err;
  const C = S(R);
  g.firstVerse = d.firstVerse;
  g.ending = d.ending;
  g.extra = needsExtra(st) ? d.extra : null;
  const deltas: Delta[] = [];
  const m = (id: string) => st.members.find((x) => x.id === id);
  for (const id of new Set([g.firstVerse!, g.ending!])) deltas.push({ kind: 'state', member: id, stat: 'motivation', by: C.pick.motivation });
  if (g.arrange === 'revised') {
    for (const id of new Set([g.ending!, g.extra].filter((x): x is string => !!x))) deltas.push({ kind: 'state', member: id, stat: 'mental', by: -mental(m(id), C.pressure.split) });
  } else deltas.push({ kind: 'state', member: g.ending!, stat: 'mental', by: -mental(m(g.ending!), C.pressure.original) });
  // 배정 시점의 추천과 다를 때만 표시. 이후 역할이 바뀌어도 판정을 되돌리지 않는다.
  const changed = g.firstVerse !== recommendParts(st).firstVerse;
  apply(st, `song:parts:${g.openedDay}${changed ? ':changed' : ''}`, deltas, R);
  g.stage = 'take';
  for (const id of new Set([g.firstVerse!, g.ending!])) note(st, R, 'SONG/demo', id, 'parts');
  return null;
}

// ── ④b 녹음 · 테이크(DEC-125 ④) ──────────────────────
/** 한 번 더 찍을 시간이 남았나(데뷔 평가까지 남은 날 ≥ rules song.take.retakeMinDays). */
export const canRetake = (st: GameState, R: Rules): boolean => daysLeft(st) >= S(R).take.retakeMinDays;
/** 표승재 센터 테이크 이벤트에 넘길 canRetake: 시간이 남고 도하(T03)가 팀에 있음(「한 번 더」 후속이 도하를 부름). */
export const sjCanRetake = (st: GameState, R: Rules): boolean => canRetake(st, R) && isMember(st, 'T03');

/**
 * 녹음 장면의 한 번 결정: 이 테이크로 간다 / 한 번 더 찍는다(시간이 남을 때만 · 엔딩 멤버 체력 −).
 * T01이 팀에 있으면 그의 테이크를 기록함(recordCenterTake · 한 번만). 센터는 바꾸지 않음(센터는 매니저가 따로 정함).
 * 호출한 쪽(game.ts)이 이어서 표승재 이벤트 훅을 부름. 오류 글 또는 null.
 */
export function chooseTake(st: GameState, how: 'keep' | 'retake', R: Rules): string | null {
  const g = st.song;
  if (!g || g.stage !== 'take') return '지금은 녹음 단계가 아니다.';
  if (how === 'retake' && !canRetake(st, R)) return '한 번 더 찍을 시간이 없다.';
  if (isMember(st, SJ_ID)) recordCenterTake(st, SJ_ID);
  if (how === 'retake') {
    g.retake = true;
    if (g.ending) apply(st, `song:retake:${g.openedDay}`, [{ kind: 'state', member: g.ending, stat: 'stamina', by: -S(R).take.retakeStamina }], R);
  }
  g.stage = 'summary';
  note(st, R, 'SONG/demo', how, 'take'); note(st, R, 'SONG/demo');
  return null;
}
const SJ_ID = 'T01';

/** 정리 카드를 닫음 → 공개를 기다림(첫 활동일에 기록). */
export function closeSummary(st: GameState): boolean {
  const g = st.song;
  if (!g || g.stage !== 'summary') return false;
  g.stage = 'ready';
  return true;
}

// ── ⑤ 공개 기록 ──────────────────────────────────────
/** 공개 무대가 맞았나(숨은 실력으로 한 칸만 가름 · 숫자 안 남김). */
function landedOf(st: GameState, g: SongState, R: Rules): boolean {
  const d = songDef(g.picked)!;
  const who = d.check.who === 'all' ? st.members : st.members.filter((m) => m.id === g.ending || m.id === g.extra);
  if (!who.length) return false;
  const avg = who.reduce((a, m) => a + m.skills[d.check.axis], 0) / who.length;
  const L = S(R).land;
  const retook = g.retake || !!st.seungjae?.extraTake; // 「한 번 더」: 녹음 장면 선택 · 표승재 이벤트 답 — 둘 다여도 한 번
  return avg + (g.arrange === 'revised' ? L.reviseBonus : 0) + (retook ? S(R).take.retakeBonus : 0) >= L.bar;
}

/**
 * 첫 활동(live)이 되면 공개 기록을 한 번 남김. 같은 판을 다시 불러 불러도 두 번 쓰지 않음.
 * 기록한 줄이 있으면 true.
 */
export function releaseSong(st: GameState, R: Rules): boolean {
  const g = st.song;
  if (!g || g.stage !== 'ready' || g.record || !g.picked || !g.arrange || !g.firstVerse || !g.ending) return false;
  if (ensureActivity(st, R)?.phase !== 'live') return false;
  g.record = {
    day: st.day, song: g.picked, arrange: g.arrange, firstVerse: g.firstVerse, ending: g.ending, extra: g.extra,
    cast: st.members.map((m) => m.id), credit: { arrange: g.arrange === 'revised' }, landed: landedOf(st, g, R),
  };
  g.stage = 'released';
  postRelease(st, R);
  return true;
}

/** 공개 날 PULSE(DEC-125 ⑤): 공식 글 1 + 팬 글. 맞았으면 팬 글 맞음 쪽, 흔들렸으면 흔들림 쪽(잘됐다고 말하지 않음). 한 번만. */
export function postRelease(st: GameState, R: Rules): number {
  const g = st.song;
  const rec = g?.record;
  if (!g || !rec || g.posted) return 0;
  g.posted = true;
  const P = SONG_TEXT.pulse;
  const C = S(R).pulse;
  const d = songDef(rec.song);
  const own = rec.landed ? d?.fan[rec.arrange] : undefined; // 문서 원고가 있는 곡 팬 한 줄은 첫 맞음 글로
  const base = rec.landed ? P.landed.slice(0, C.fansLanded) : P.shaky.slice(0, C.fansShaky);
  const fans = base.map((x, i) => ({ photo: x.photo, text: i === 0 && own && !own.includes('(자리글)') ? own : x.post, lines: x.lines }));
  return feedSongRelease(st, R, { 곡: d?.title ?? '' }, C.likeMult, { photo: P.official.photo, text: P.official.post, lines: P.official.lines }, fans);
}

/** 첫 활동 결산을 닫았으면(기록이 있고 모두 닫힘) 첫 결산 단계로. 아침마다 불러도 같은 결과. */
export function syncReview(st: GameState): void {
  const g = st.song;
  const a = st.activity;
  if (!g || g.stage !== 'released' || !a?.records.length || a.records.some((r) => !r.closed)) return;
  g.stage = 'review';
}

/** 한 아침에 곡 쪽이 할 일(역할 → 파트, 공개 기록, 결산 단계). 역할 회의 날이 된 기존 역할 창은 game.ts teamMorning이 엶. */
export function songMorning(st: GameState, R: Rules): void {
  if (songDue(st, R)) openSong(st, R);
  syncSong(st);
  settleRehearsal(st, R);
  releaseSong(st, R);
  syncReview(st);
}

// ── 훅: 센터 테이크 ─────────────────────────────────
/**
 * 훅 자리(문서: 이름·리허설 단계의 「승재 추가 테이크는 실제 첫 센터 테스트가 있을 때만」). 지금 곡 흐름에는 테이크 단계가 없음.
 * 테이크 장면이 생기면 그 멤버의 테이크를 마친 직후 이 함수를 부른다(승재 T01 이벤트도 여기 뒤에 붙임).
 * 곡 상태가 있고 처음 기록하는 멤버면 true(한 번만), 아니면 false. 센터 결정은 바꾸지 않음(센터는 매니저가 따로 고름).
 */
export function recordCenterTake(st: GameState, member: string): boolean {
  const g = st.song;
  if (!g || !isMember(st, member)) return false;
  const takes = (g.takes ??= []);
  if (takes.includes(member)) return false;
  takes.push(member);
  return true;
}

// ── ⑥ 첫 결산 ────────────────────────────────────────
/** 다음 회의에 가져갈 것 하나(고르면 기록만 — 다음 회의가 읽는 방법은 미정). 오류 글 또는 null. */
export function keepOne(st: GameState, id: string, R: Rules): string | null {
  const g = st.song;
  if (!g || g.stage !== 'review') return '지금은 고를 때가 아니다.';
  if (!S(R).keepIds.includes(id)) return '없는 보기다.';
  g.keep = id;
  g.stage = 'done';
  note(st, R, 'SONG/review', id, 'keep'); note(st, R, 'SONG/review');
  return null;
}

// ── ⑥b 첫 컴백 콘셉트 회의로 이어 받기(DEC-125 ③) ─────
/**
 * 첫 결산에서 고른 keep을 첫 컴백 콘셉트 회의가 한 번 받음(concept.ts openConceptMeeting이 부름).
 * 돌려주는 값: 대사 한 줄(글) · 회의 카드 중 추천 하나(rules song.keepConcept 순서에서 앞선 카드). keep이 없거나 이미 받았으면 null.
 */
export function takeKeepForConcept(st: GameState, cards: string[], R: Rules): { keep: string; line: string; recommend: string | null } | null {
  const g = st.song;
  if (!g || !g.keep || g.keepUsed) return null;
  g.keepUsed = true;
  const order = S(R).keepConcept[g.keep] ?? [];
  const recommend = order.find((id) => cards.includes(id)) ?? null;
  return { keep: g.keep, line: SONG_TEXT.concept.keepLine[g.keep] ?? '', recommend };
}

// ── 화면용 값(숫자 · 숨김 값 없음) ────────────────────
export interface SongView {
  stage: SongStage;
  cands: SongDef[];
  picked: SongDef | null;
  arrange: Arrange | null;
  locked: boolean;
  needsExtra: boolean;
  members: { id: string; name: string }[];
  recommend: PartDraft;
  firstVerse: string; ending: string; extra: string;
  record: SongRecord | null;
  /** 녹음 장면: 한 번 더가 열려 있나 · 장면 줄 */
  take: { canRetake: boolean } | null;
  /** 수정안 리허설이 아직 안 끝났나(정리 카드 안내용 · 숫자 없음) */
  rehearsalPending: boolean;
  /** 첫 결산 글: 맞았나에 따른 관찰 한 줄 · 맞았을 때만 팬 반응 · 보기 */
  review: { landed: boolean; observation: string; fan: string | null; keep: { id: string; text: string }[] } | null;
}

/** 곡 화면 값. 상태가 없으면 null. */
export function songView(st: GameState, R: Rules): SongView | null {
  const g = st.song;
  if (!g) return null;
  const d = songDef(g.picked) ?? null;
  const rec = g.record;
  const rd = rec ? songDef(rec.song) : undefined;
  return {
    stage: g.stage,
    cands: g.cands.map((id) => songDef(id)).filter((x): x is SongDef => !!x),
    picked: d, arrange: g.arrange, locked: reviseLocked(st, R), needsExtra: needsExtra(st),
    members: st.members.map((m) => ({ id: m.id, name: m.name })),
    recommend: recommendParts(st),
    firstVerse: nm(st, g.firstVerse), ending: nm(st, g.ending), extra: nm(st, g.extra),
    record: rec,
    take: g.stage === 'take' ? { canRetake: canRetake(st, R) } : null,
    rehearsalPending: !!g.rehearsal && !g.rehearsal.done && !g.rehearsal.reverted,
    review: rec && rd ? {
      landed: rec.landed,
      observation: rec.landed ? rd.steady[rec.arrange] : rd.shaky[rec.arrange],
      fan: rec.landed ? rd.fan[rec.arrange] : null,
      keep: S(R).keepIds.map((id) => ({ id, text: SONG_TEXT.review.keep[id] ?? id })),
    } : null,
  };
}

/** 개발자 도구: 곡 상태를 처음(데모)부터 다시 엶(역할 · 곡 상태 초기화). */
export function devOpenSong(st: GameState, R: Rules): void {
  st.song = null;
  const t = ensureTeam(st);
  t.set = false; t.roleOpen = false;
  if (daysLeft(st) < Math.max(S(R).reviseMinDays, S(R).take.retakeMinDays)) { // 시험판: 수정 · 한 번 더가 잠기지 않게 남은 날을 만듦(개발자 도구만)
    const left = st.day + 27;
    if (typeof st.company.debutDay === 'number') st.calendar = { comebacks: [left], day0Weekday: st.calendar?.day0Weekday ?? 0 };
    else st.checkpoint = { ...st.checkpoint, day: left, done: false };
  }
  openSong(st, R);
}
/** 개발자 도구: 곡 파트가 정해져 있으면 녹음 단계로 되돌림(시험). 녹음 주를 기다리지 않게 곡을 연 날을 앞으로 당김. */
export function devOpenTake(st: GameState, R: Rules = RULES): void {
  const g = st.song;
  if (!g?.firstVerse || !g.ending) return;
  g.stage = 'take';
  g.openedDay = Math.min(g.openedDay, (Math.floor(st.day / 7) - S(R).steps.take) * 7);
}
/** 개발자 도구: 첫 결산 단계를 바로 엶(기록 · 맞음은 지금 팀으로 계산). */
export function devOpenReview(st: GameState, R: Rules, landed: boolean | null = null): void {
  const g = st.song;
  if (!g || !g.picked || !g.arrange || !g.firstVerse || !g.ending) return;
  g.record = {
    day: st.day, song: g.picked, arrange: g.arrange, firstVerse: g.firstVerse, ending: g.ending, extra: g.extra,
    cast: st.members.map((m) => m.id), credit: { arrange: g.arrange === 'revised' }, landed: landed ?? landedOf(st, g, R),
  };
  g.stage = 'review';
}
