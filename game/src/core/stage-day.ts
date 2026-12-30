// 음악방송 날(DEC-204): 생중계 → 엔딩 고르기 → 컷 · 대기실 · 이번 주 순위 카드의 상태와 규칙. 화면 · 브라우저 API를 쓰지 않는다.
// 무대 판정은 activity.ts가 지금 식 · 지금 난수 순서 그대로 한 번 하고, 여기서는 그 결과를 저장해 보여 줄 순서만 다룬다(새로 굴리지 않음).
// 화면을 안 보고 날을 넘기면(자동 시험 등) 밤 정산 앞에서 finishShowDay가 추천 엔딩을 한 번 적용한다.
// 숨김 값(코어팬 · 대중 인지)은 순서를 정하는 데만 쓰고 글 · 숫자로 내보내지 않는다.
import text from '../../data/stage-day.json';
import { ACT_DATA, SHOWS, weekRanking, type ActivityState, type WeekRank } from './activity';
import { RULES, type Rules } from './config';
import { pushOf } from './life/nova';
import { sameAir } from './ending';
import { applyEvent, type Delta } from './events';
import { note } from './story-mark';
import { airEnding } from './feed';
import { dateSeen } from './finale';
import { CORE_SKILLS, type GameState, type Grade, type Member } from './model';
import { render } from '../text/josa';

export const STAGE_TEXT = text;
export type ShowKind = 'live' | 'prerec' | 'showcase';
export type ShowStep = 'seat' | 'locker' | 'backstage' | 'live' | 'pick' | 'cut' | 'board' | 'done' | 'article' | LookStep;
/** 첫 방송을 본 날 「한 번 더 보기」: ① 빈 칸 → ② 다시 보기 → ③ 미룸. */
export type LookStep = 'lookAsk' | 'lookReplay' | 'lookLater';
export type LockerReason = 'duo' | 'first' | 'tired' | 'relation';
export interface LockerScript { note: string; line: string; answers: { id: string; label: string; after: string }[] }
export interface ShowDay {
  day: number; cycle: number; kind: ShowKind; show: string | null; grade: Grade;
  /** 그 무대의 결과 글(업무 글) */ line: string;
  step: ShowStep;
  /** 무대 전 인기(오른 만큼 보여 줌) */ popularity: number;
  /** 무대 전 팬덤(DEC-219 쇼케이스) */ fandom?: number;
  locker?: { reason: LockerReason; members: string[]; sat?: string; answer?: string };
  /** 센터 몫으로 더 간 대중 인지(숨김). 잡힌 멤버에게 일부를 옮김 */ share?: { from: string; amount: number };
  pick?: { id: string; auto: boolean; motivation: number; buzz?: string };
}
export interface EndingPick { day: number; cycle: number; show: string; id: string }

const A = (R: Rules) => R.activity;
const off = (st: GameState, a: ActivityState) => st.day - (a.comeback ?? st.day);
const weekKey = (st: GameState, a: ActivityState) => `${a.cycle}:${Math.floor(off(st, a) / 7)}`;
const has = (st: GameState, id: string) => st.members.some((m) => m.id === id);
const apply = (st: GameState, id: string, deltas: Delta[], R: Rules) => {
  if (deltas.length) applyEvent(st, { id, day: st.day, minute: st.minute, kind: 'activity', deltas, contacts: [], memories: [] }, R);
};

/** 오늘 아직 다 보지 않은 무대. */
export function pendingShow(st: GameState): ShowDay | null {
  const t = st.activity?.today;
  return t && t.day === st.day && t.step !== 'done' ? t : null;
}

/** 무대 판정 직후(activity.ts noteAct): 보여 줄 무대를 적어 둠. */
export function openShow(st: GameState, a: ActivityState, R: Rules, row: { kind: ShowKind; show: string | null; grade: Grade; line: string; share?: ShowDay['share'] }): void {
  if (a.today?.day === st.day) return;
  const day: ShowDay = { day: st.day, cycle: a.cycle, ...row, step: 'live', popularity: st.group.popularity, fandom: st.group.fandom };
  if (row.kind !== 'showcase' && a.lockerWeek !== weekKey(st, a)) {
    const locker = lockerReason(st, a, R, day);
    if (locker) { day.locker = locker; day.step = 'seat'; a.lockerWeek = weekKey(st, a); }
  }
  a.today = day;
}

// ── 대기실 ──────────────────────────────────────────
export function lockerScript(reason: LockerReason, id: string): LockerScript | null {
  if (reason === 'duo') return null;
  return (text.locker[reason] as Record<string, LockerScript | null>)[id] ?? null;
}
/** 준비해 둔 두 사람 엔딩(합동 리허설 성공 · 방송 전날까지)이 이번 방송에 있는가. */
function duoPlan(st: GameState, day: Pick<ShowDay, 'cycle' | 'show'>) {
  if (!day.show || !has(st, 'T20') || !has(st, 'T02')) return undefined;
  return st.endingRecords?.find((e) => e.kind === 'duo' && e.ok && e.prepared < st.day && !e.aired
    && sameAir(e, { day: st.day, cycle: day.cycle, show: day.show! }));
}
/** 대기실이 열리는 까닭. DEC-182(합동 준비 + 당일 저체력)가 먼저, 나머지는 글이 있을 때만. */
function lockerReason(st: GameState, a: ActivityState, R: Rules, day: ShowDay): ShowDay['locker'] {
  const low = R.studio.lowStamina;
  const pair = ['T20', 'T02'].flatMap((id) => st.members.filter((m) => m.id === id));
  if (duoPlan(st, day) && pair.some((m) => m.state.stamina < low)) return { reason: 'duo', members: pair.map((m) => m.id) };
  const S = A(R).stageDay;
  const jumped = (m: Member) => {
    const now = st.rel.mgr[m.id], was = st.relSnap?.mgr[m.id];
    return !!now && !!was && (['chemi', 'rapport', 'guard'] as const).some((k) => Math.abs(now[k] - was[k]) >= S.relationJump);
  };
  const cases: [LockerReason, (m: Member) => boolean][] = [
    ['first', () => a.cycle === 1 && a.stats.shows === 1],
    ['tired', (m) => m.state.stamina < low || m.state.motivation < S.lowMotivation],
    ['relation', jumped],
  ];
  for (const [reason, fits] of cases) {
    const members = st.members.filter((m) => fits(m) && lockerScript(reason, m.id)).map((m) => m.id);
    if (members.length) return { reason, members };
  }
  return undefined;
}
/** B1: 곁에 앉기. null = 아무도 안 고르고 무대로(불이익 없음). */
export function sit(st: GameState, id: string | null): void {
  const t = pendingShow(st);
  if (!t || t.step !== 'seat') return;
  if (!t.locker || (id !== null && !t.locker.members.includes(id))) return;
  note(st, RULES, 'STAGE/seat', id ?? 'none', 'seat'); note(st, RULES, 'STAGE/seat');
  if (id === null) { t.step = 'live'; return; }
  t.locker.sat = id;
  t.step = 'locker';
}
/** B2: 답. duo 상황의 'solo' = 이번 방송의 합동 시도만 취소(연습 기록 · 다음 방송 준비는 그대로). */
export function answerLocker(st: GameState, id: string): void {
  const t = pendingShow(st);
  if (!t?.locker || t.step !== 'locker') return;
  t.locker.answer = id;
  note(st, RULES, 'STAGE/seat', id === 'duo' ? 'both' : id, t.locker.reason);
  t.step = 'backstage';
}
export function toStage(st: GameState): void {
  const t = pendingShow(st);
  if (t?.step === 'backstage') t.step = 'live';
}

// ── 엔딩 ──────────────────────────────────────────
export function duoReady(st: GameState, day: ShowDay): boolean {
  return day.kind !== 'showcase' && (day.grade === 'success' || day.grade === 'great') && day.locker?.answer !== 'solo' && !!duoPlan(st, day);
}
const stageSkill = (m: Member, R: Rules) =>
  (CORE_SKILLS.reduce((s, k) => s + m.skills[k], 0) / CORE_SKILLS.length) * A(R).stage.core + m.skills.stage * A(R).stage.stage;
const pickedThisCycle = (a: ActivityState, cycle: number, id: string) =>
  (a.endings ?? []).some((e) => e.cycle === cycle && (e.id === id || (e.id === 'duo' && (id === 'T20' || id === 'T02'))));

export interface EndingCard { id: string; members: string[]; name: string; reason: string }
type Reason = 'practiced' | 'skill' | 'fans' | 'fresh' | 'stamina';
const WEIGHT: Record<Reason, number> = { practiced: 6, skill: 5, fans: 4, fresh: 3, stamina: 2 };

/** A2 카드: 네 명(+ 두 사람). 이유는 실제 상태에서, 서로 겹치지 않게. 무엇이 오르는지는 담지 않음. */
export function endingCards(st: GameState, R: Rules, grew?: (id: string) => string | null): EndingCard[] {
  const a = st.activity, t = pendingShow(st);
  if (!a || !t) return [];
  const S = A(R).stageDay;
  const top = (f: (m: Member) => number) => st.members.reduce<Member | null>((x, m) => (!x || f(m) > f(x) ? m : x), null)?.id;
  const skillTop = top((m) => stageSkill(m, R)), fansTop = top((m) => a.core[m.id] ?? 0);
  const practiced = new Set((st.endingRecords ?? []).filter((e) => e.ok && e.cycle === t.cycle && e.prepared < st.day && e.kind !== 'keep')
    .flatMap((e) => (e.kind === 'duo' ? ['T20', 'T02'] : ['T02'])));
  const eligible = st.members.map((m) => {
    const out: Reason[] = [];
    if (practiced.has(m.id)) out.push('practiced');
    if (m.id === skillTop) out.push('skill');
    if (m.id === fansTop) out.push('fans');
    if (!pickedThisCycle(a, t.cycle, m.id)) out.push('fresh');
    if (m.state.stamina >= S.plentyStamina) out.push('stamina');
    return out;
  });
  // 겹치지 않게 가장 많은 사람에게 이유를 주는 짝(네 명 · 다섯 이유라 전부 따져 봄)
  let best: (Reason | null)[] = [], bestScore = -1;
  const walk = (i: number, used: Set<Reason>, row: (Reason | null)[], score: number) => {
    if (i === eligible.length) { if (score > bestScore) { best = row; bestScore = score; } return; }
    for (const r of eligible[i]!) if (!used.has(r)) walk(i + 1, new Set([...used, r]), [...row, r], score + 100 + WEIGHT[r]);
    walk(i + 1, used, [...row, null], score);
  };
  walk(0, new Set(), [], 0);
  const R_ = text.reasons;
  let spare = 0;
  // 앞선 이유가 없으면 그 멤버의 실제 사실(이번 달 제일 많이 는 실력), 그것도 없을 때만 예비 문장
  const fallback = (id: string) => {
    const skill = grew?.(id);
    return (skill ? render(R_.grew, { 실력: skill }) : null) ?? R_.plain[spare++ % R_.plain.length]!;
  };
  const cards: EndingCard[] = st.members.map((m, i) => ({ id: m.id, members: [m.id], name: m.name, reason: best[i] ? R_[best[i]!] : fallback(m.id) }));
  if (duoReady(st, t)) cards.push({ id: 'duo', members: ['T20', 'T02'], name: text.ui.duoName, reason: R_.duo });
  return cards;
}

/** 「결과만 보기」 · 화면을 안 본 날의 추천: 두 사람 준비 → 이번 활동에 아직 안 잡힌 사람 중 무대 실력이 높은 사람. */
export function recommended(st: GameState, R: Rules): string | null {
  const a = st.activity, t = pendingShow(st);
  if (!a || !t || !st.members.length) return null;
  if (duoReady(st, t)) return 'duo';
  if (t.locker?.answer === 'solo' && has(st, 'T20')) return 'T20';
  const order = [...st.members].sort((x, y) =>
    Number(pickedThisCycle(a, t.cycle, x.id)) - Number(pickedThisCycle(a, t.cycle, y.id)) || stageSkill(y, R) - stageSkill(x, R));
  return order[0]!.id;
}

/** A2 → A3. 한 번만 적용(연타 · 새로고침으로 다시 적용되지 않음). */
export function chooseEnding(st: GameState, R: Rules, id: string, auto = false): boolean {
  const a = st.activity, t = pendingShow(st);
  if (!a || !t || t.pick || t.kind === 'showcase') return false;
  const members = id === 'duo' ? (duoReady(st, t) ? ['T20', 'T02'] : []) : has(st, id) ? [id] : [];
  if (!members.length) return false;
  const S = A(R).stageDay;
  let motivation = 0;
  const deltas: Delta[] = members.map((m) => {
    const by = pickedThisCycle(a, t.cycle, m) ? S.pickMotivation : S.firstPickMotivation;
    motivation = Math.max(motivation, by);
    return { kind: 'state', member: m, stat: 'motivation', by };
  });
  apply(st, `d${st.day}:ending:${id}`, deltas, R);
  // 대중 인지: 센터에게 더 간 몫의 일부만 옮김(합은 그대로)
  if (t.share && has(st, t.share.from)) {
    const move = t.share.amount * S.pubShare;
    for (const m of members) {
      if (m === t.share.from) continue;
      a.pub[t.share.from] = (a.pub[t.share.from] ?? 0) - move / members.length;
      a.pub[m] = (a.pub[m] ?? 0) + move / members.length;
    }
  }
  const show = t.show ?? '';
  const buzz = airEnding(st, R, show, t.grade, id);
  t.pick = { id, auto, motivation, buzz };
  (a.endings ??= []).push({ day: st.day, cycle: t.cycle, show, id });
  if (a.endings.length > 60) a.endings.splice(0, a.endings.length - 60);
  t.step = 'cut';
  if (!auto) note(st, R, 'STAGE/ending', id, 'pick');
  note(st, R, 'STAGE/ending');
  return true;
}

/** A1 → 다음. quick = 「결과만 보기」(추천 엔딩으로). */
export function afterStage(st: GameState, R: Rules, quick = false): void {
  const t = pendingShow(st);
  if (!t || t.step !== 'live') return;
  if (t.kind === 'showcase') { t.step = 'cut'; return; }
  if (quick) { const id = recommended(st, R); if (id && chooseEnding(st, R, id, true)) return; }
  t.step = 'pick';
}

/** A3 닫기: 한 주 두 번까지는 이번 주 순위 카드(C1)를 이어 보여 줌. 순위가 나오는 날은 건너뜀. */
export function afterCut(st: GameState, R: Rules): void {
  const a = st.activity, t = pendingShow(st);
  if (!a || !t || t.step !== 'cut') return;
  const key = weekKey(st, a);
  const seen = a.boardWeek?.week === key ? a.boardWeek.n : 0;
  if (t.kind !== 'showcase' && a.phase === 'live' && off(st, a) % 7 !== 6 && seen < A(R).stageDay.boardPerWeek) {
    a.boardWeek = { week: key, n: seen + 1 };
    t.step = 'board';
  } else endShow(st, t);
}
export function closeShow(st: GameState): void {
  const t = pendingShow(st);
  if (t && (t.step === 'board' || t.step === 'cut')) endShow(st, t);
}

// ── 한 번 더 보기 ────────────────────────────────────
/** 직접 본 무대 화면이 끝나는 자리. 첫 음악방송이면 한 번만 「한 번 더 보기」를 거침.
 *  빠지는 저장: 쇼케이스 · 퇴사 예정일 칸을 모름 · 이미 결산한 적 있음. 퇴사 예정일 · 수치 · 난수는 건드리지 않음. */
function endShow(st: GameState, t: ShowDay): void {
  const a = st.activity!;
  if (t.kind === 'showcase' || !t.pick || a.lastLook !== undefined || a.records.length || dateSeen(st) === 'none') { t.step = 'done'; return; }
  a.lastLook = st.day;
  t.step = 'lookAsk';
}
const LOOK_NEXT: Record<LookStep, ShowStep> = { lookAsk: 'lookReplay', lookReplay: 'lookLater', lookLater: 'done' };
/** from 단계일 때만 다음으로(타이머와 누르기가 겹쳐도 한 번). */
export function nextLook(st: GameState, from: LookStep): void {
  const t = pendingShow(st);
  if (t?.step !== from) return;
  if (from === 'lookAsk') note(st, RULES, 'END/last-look', 'again', 'main');
  if (from === 'lookLater') note(st, RULES, 'END/last-look', 'home', 'later');
  t.step = LOOK_NEXT[from];
}

/** 밤 정산 앞(activity.ts): 안 본 무대가 있으면 추천으로 끝냄. */
export function finishShowDay(st: GameState, R: Rules): void {
  const t = pendingShow(st);
  if (!t) return;
  if (t.kind !== 'showcase' && !t.pick) {
    t.step = 'pick';
    const id = recommended(st, R);
    if (id) chooseEnding(st, R, id, true);
  }
  t.step = 'done';
}

// ── 순위 ──────────────────────────────────────────
/** 1위 보상(가안). 첫 1위는 더 크게. */
export function winReward(st: GameState, R: Rules, first: boolean, key: string): void {
  const W = A(R).stageDay.win;
  apply(st, `d${st.day}:act:win:${key}`, [
    ...st.members.map((m): Delta => ({ kind: 'state', member: m.id, stat: 'motivation', by: first ? W.firstMotivation : W.motivation })),
    { kind: 'group', key: 'popularity', by: first ? W.firstPopularity : W.popularity },
  ], R);
}

export const PARTS = ['music', 'album', 'broadcast', 'vote'] as const;
/** 네 항목을 정수로(합 = 반올림한 총점). total을 주면 그 합에 맞춤. */
export function roundParts(parts: readonly number[], total = Math.round(parts.reduce((x, y) => x + y, 0))): number[] {
  const out = parts.map(Math.floor);
  const order = parts.map((v, i) => [v - out[i]!, i] as const).sort((x, y) => y[0] - x[0]);
  for (let k = 0, left = total - out.reduce((x, y) => x + y, 0); k < left; k++) out[order[k % order.length]![1]]!++;
  return out;
}

export interface Team { name: string; score: number; us: boolean; parts?: number[] }
export interface Board {
  week: number; count: number;
  shows: { day: number; show: string; name: string; done: boolean; score: number; pick: string | null }[];
  teams: Team[]; rank: number; gap: number;
}
/** C1: 이번 주 무대 카드와 지금까지의 점수(1위 · 우리 · 가까운 팀). */
export function weekBoard(st: GameState, R: Rules): Board | null {
  const a = st.activity;
  if (!a || a.phase !== 'live' || a.comeback === null) return null;
  const week = Math.floor(off(st, a) / 7);
  const { list, parts, rookie } = weekRanking(st, a, week, R);
  const from = a.comeback + week * 7;
  const K = A(R).ranking;
  const unit = K.broadcast * (K.tierBoost[st.company.tier] ?? 1) * pushOf(st, from, R) * rookie;
  const shows = Array.from({ length: 7 }, (_, i) => from + i).flatMap((day) => {
    const item = [a.sched[day]?.am, a.sched[day]?.pm].find((x) => x?.show);
    if (!item?.show) return [];
    const stage = a.stages.find((s) => s.day === day && s.show === item.show);
    return [{
      day, show: item.show, name: SHOWS.find((x) => x.id === item.show)?.name ?? item.label,
      done: !!stage, score: stage ? stage.pts * unit : 0,
      pick: a.endings?.find((e) => e.day === day && e.cycle === a.cycle)?.id ?? null,
    }];
  });
  const ours = roundParts(PARTS.map((k) => parts[k] * rookie));
  // 카드의 방송 점수 합 = 순위 막대의 「방송」(같은 셈, 반올림만 한 번)
  const scores = roundParts(shows.map((x) => x.score), ours[PARTS.indexOf('broadcast')]!);
  shows.forEach((x, i) => { x.score = scores[i]!; });
  const rows: Team[] = list.map((t) => ({ name: t.name, us: t.us, score: t.us ? ours.reduce((x, y) => x + y, 0) : Math.round(t.score), ...(t.us ? { parts: ours } : {}) }));
  const at = list.findIndex((t) => t.us);
  const keep = new Set([0, at, at === 0 ? 1 : at === 1 ? 2 : at - 1, at === 0 ? 2 : 0]);
  const teams = rows.filter((_, i) => keep.has(i)).slice(0, 3);
  const rival = at === 0 ? rows[1]?.score ?? 0 : rows[0]!.score;
  return { week: week + 1, count: shows.length, shows, teams, rank: at + 1, gap: Math.max(at === 0 ? 0 : 1, Math.abs(rival - rows[at]!.score)) };
}

/** C2 · C4 앞의 지난주 순위(같은 활동). */
export function lastRank(st: GameState, r: WeekRank): WeekRank | null {
  return st.activity?.ranks.find((x) => x.cycle === r.cycle && x.week === r.week - 1) ?? null;
}
/** 순위가 나온 날의 방송 이름(그날 무대가 없었으면 빈 글). */
export function rankShowName(st: GameState, r: WeekRank): string {
  const id = st.activity?.stages.find((s) => s.day === r.day && s.show)?.show;
  return id ? ACT_DATA.shows.find((x) => x.id === id)?.name ?? '' : '';
}
