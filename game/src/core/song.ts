// 데뷔곡 제작(07-ideation/debut-song-production-flow.md · manager-first-two-days-and-song-production.md · debut-preproduction-manager-flow.md).
// 화면 · 브라우저 API를 쓰지 않는다. 값은 config/rules.json song(가안), 글은 data/songs.json(곡 설명은 기획 문서 원고, 나머지 자리글).
// 흐름(새 저장 · 데뷔 평가를 통과한 아침): ① 데모 회의 — 후보 둘 중 한 곡(후보는 한 번 정하면 다시 뽑지 않음)
//   ② 편곡 확인 — 원안 그대로 / 수정안 한 번(남은 일정이 모자라면 수정만 잠김) ③ 기존 역할 회의(리더 · 센터 · 파트, team.ts) ④ 곡 파트 — 첫 소절 · 엔딩 센터(+ 수정안이 화음이면 함께 부르는 사람)
//   ⑤ 정리 → 첫 활동일에 공개 기록(곡명 · 최종 편곡 · 실제 맡은 사람 · 크레딧) ⑥ 첫 결산 — 관찰 한 줄 + 다음 회의에 가져갈 것 하나.
// 숨은 값(실력 · 기질)은 공개 무대가 맞았는지(landed) 한 칸만 가름하는 데 쓰고, 숫자는 저장 · 표시하지 않는다.
// 저장은 선택 칸(st.song) — 없으면 현행 흐름. 번호는 그대로 SAVE_VERSION 6.
import songsJson from '../../data/songs.json';
import { ensureActivity } from './activity';
import type { Rules } from './config';
import { applyEvent, type Delta } from './events';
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
}

export type SongStage = 'demo' | 'arrange' | 'roles' | 'parts' | 'summary' | 'ready' | 'released' | 'review' | 'done';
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
}

export interface SongDef {
  id: string; title: string; line: string; good: string; caution: string; strength: string;
  originalNote: string; reviseNote: string; reviseNeedsExtra: boolean;
  check: { axis: SkillId; who: 'ending' | 'all' };
  talk: { who: string; text: string }[];
  fan: Record<Arrange, string>;
  shaky: Record<Arrange, string>;
  steady: Record<Arrange, string>;
}
interface SongText {
  producer: string; chapter: string;
  demo: { head: string; intro: string[]; lineHead: string; goodHead: string; burdenHead: string; pick: string };
  arrange: { head: string; originalHead: string; reviseHead: string; originalWhat: string; locked: string; pickOriginal: string; pickRevise: string };
  roles: { wait: string };
  parts: { head: string; intro: string; firstVerse: string; ending: string; extra: string; extraHint: string; same: string; recommend: string; ok: string };
  summary: { head: string; song: string; arrange: string; original: string; revised: string; firstVerse: string; ending: string; extra: string; note: string; ok: string };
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
 * 열어야 하나: 새 저장(고정 4인) · 데뷔 평가를 통과함 · 아직 곡 상태가 없음 · 역할 회의 전.
 * 옛 저장 · 이미 역할을 정한 저장은 현행 흐름 그대로(상태가 없는 판은 불러와도 아무것도 안 바뀜).
 */
export function songDue(st: GameState): boolean {
  return isFixed4(st) && typeof st.company.debutDay === 'number' && !st.song && !st.team?.set && !st.team?.roleOpen && st.members.length > 0;
}

/** 후보 둘을 시드로 고정해 엶(같은 판 = 같은 후보). 이미 있으면 그대로. 후보가 풀보다 많이 필요하면 풀 전부. */
export function openSong(st: GameState, R: Rules): SongState {
  if (st.song) return st.song;
  const seed = `${st.company.name}|${st.members.map((m) => m.id).join(',')}|${st.company.debutDay ?? st.day}`;
  const pool = [...SONGS].sort((a, b) => hashStr(`${seed}|${a.id}`) - hashStr(`${seed}|${b.id}`));
  st.song = {
    openedDay: st.day, stage: 'demo', cands: pool.slice(0, S(R).candidates).map((x) => x.id),
    picked: null, arrange: null, firstVerse: null, ending: null, extra: null, record: null, keep: null,
  };
  return st.song;
}

/** 지금 회의 창으로 보일 곡 단계인가: 데모 · 편곡 · 곡 파트 · 정리 · 첫 결산. 역할 회의 중(roles)은 기존 역할 창이 맡음. */
export function songMeetingOpen(st: GameState): boolean {
  const g = st.song;
  if (!g || !st.members.length) return false;
  return g.stage === 'demo' || g.stage === 'arrange' || g.stage === 'parts' || g.stage === 'summary' || g.stage === 'review';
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
  return null;
}

/** 첫 컴백(= 첫 활동)까지 남은 날. 달력이 없으면 0. */
export function daysLeft(st: GameState): number {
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
  syncSong(st);
  return null;
}

/** 역할 회의를 마쳤으면 곡 파트 단계로. 불러온 저장 · 아침마다 불러도 같은 결과. */
export function syncSong(st: GameState): void {
  const g = st.song;
  if (g && g.stage === 'roles' && st.team?.set) g.stage = 'parts';
}
/** 곡 파트 단계가 역할 회의를 기다리는 중인가(역할 창이 열려 있어야 함). */
export const songWaitsRoles = (st: GameState): boolean => !!st.song && st.song.stage === 'roles' && !st.team?.set;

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
  apply(st, `song:parts:${g.openedDay}`, deltas, R);
  g.stage = 'summary';
  return null;
}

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
  return avg + (g.arrange === 'revised' ? L.reviseBonus : 0) >= L.bar;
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
  return true;
}

/** 첫 활동 결산을 닫았으면(기록이 있고 모두 닫힘) 첫 결산 단계로. 아침마다 불러도 같은 결과. */
export function syncReview(st: GameState): void {
  const g = st.song;
  const a = st.activity;
  if (!g || g.stage !== 'released' || !a?.records.length || a.records.some((r) => !r.closed)) return;
  g.stage = 'review';
}

/** 한 아침에 곡 쪽이 할 일(역할 → 파트, 공개 기록, 결산 단계). */
export function songMorning(st: GameState, R: Rules): void {
  if (songDue(st)) openSong(st, R);
  syncSong(st);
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
  return null;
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
  openSong(st, R);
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
