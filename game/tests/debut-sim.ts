// 데뷔 평가 시뮬(시험 전용): 창업 판 → 셀렉 5명(DEC-081) → 손패 하루(DEC-078)로 데뷔 평가까지 자동 진행.
// 플레이 방식 셋: 연습 위주 · 섞기 · 현장 위주(바깥일 카드 위주 = 덜 챙기는 플레이). 평가 기준 retune 근거(config/rules.json opening.checkpoints).
// 엔진 난수(st.rng)와 플레이어 흉내 난수(policy)는 따로 → 시드가 같으면 같은 판.
import { openTeam } from './open-team-rules';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { recordTaskPerformance } from '../src/core/activity';
import { endDay, finishAll, runUrgent } from '../src/core/day';
import { acceptUrgent } from '../src/core/urgent-link';
import { ensureHand, placeCard, placeFixed, slotTakenByIncident, startHandDay } from '../src/core/hand';
import { chooseIncident, incidentDef, openIncidents, optionOpen } from '../src/core/incidents';
import { CORE_SKILLS, type GameState, type HandCard, type SlotId } from '../src/core/model';
import { closeNotebook, openReport } from '../src/core/notebook';
import { closeWeekReport, confirmTeam, finishPrologue, newOpeningGame, openWeekReport, togglePick } from '../src/core/opening';
import { Rng } from '../src/core/rng';

export type Style = 'practice' | 'mixed' | 'field';
export const STYLE_NAME: Record<Style, string> = { practice: '연습 위주', mixed: '섞기', field: '현장 위주' };

export interface Checkpoint { day: number; name: string; avg: number; target: number; pass: boolean }
export interface DebutRun { seed: number; style: Style; checks: Checkpoint[]; debutPass: boolean; debutDay: number | null; errors: string[]; state?: GameState; policy?: Rng }

const coreAvg = (st: GameState) => {
  const a = st.members.map((m) => CORE_SKILLS.reduce((s, k) => s + m.skills[k], 0) / CORE_SKILLS.length).sort((x, y) => y - x).slice(0, R.opening.debutTeamSize);
  return a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
};
const minState = (st: GameState) => Math.min(...st.members.map((m) => Math.min(m.state.stamina, m.state.mental, m.state.motivation)));
const avgStamina = (st: GameState) => st.members.reduce((a, m) => a + m.state.stamina, 0) / Math.max(1, st.members.length);

/** 칸 하나에 무엇을 넣을지. 급한 일 카드는 셋 다 먼저(그대로 두면 사건이 됨). */
export function pickSlot(st: GameState, style: Style, slot: SlotId, used: Set<string>, policy: Rng): void {
  const cards = (st.hand?.cards ?? []).filter((c) => !used.has(c.uid));
  const take = (c: HandCard | undefined) => { if (!c) return false; used.add(c.uid); return placeCard(st, slot, c.uid, R); };
  const urgent = cards.find((c) => c.kind === 'urgent');
  // DEC-235: 급한 일은 칸을 쓰지 않고 들어주기(일정 전 30분) → 칸은 이어서 채움
  const listen = (c: HandCard) => { used.add(c.uid); acceptUrgent(st, R, c.uid); };
  const tired = avgStamina(st) < 38 || minState(st) < 25;
  if (style === 'practice') {
    if (urgent && slot === 'pm') listen(urgent);
    if (tired && slot === 'pm') { placeFixed(st, slot, { type: 'rest', approach: 'dorm', member: null }); return; }
    if (slot === 'pm' && policy.next() < 0.25 && take(cards.find((c) => c.kind === 'grow'))) return;
    placeFixed(st, slot, { type: 'practice' });
    return;
  }
  if (style === 'mixed') {
    if (urgent) listen(urgent);
    if (tired && slot === 'pm') { placeFixed(st, slot, { type: 'rest', approach: 'dorm', member: null }); return; }
    if (slot === 'am') { placeFixed(st, slot, { type: 'practice' }); return; }
    // 오후: 키우기 · 기회를 반반, 없으면 연습
    const kind = policy.next() < 0.5 ? 'grow' : 'chance';
    if (take(cards.find((c) => c.kind === kind)) || take(cards[0])) return;
    placeFixed(st, slot, { type: 'practice' });
    return;
  }
  // 현장 위주: 기회 카드 먼저, 급한 일은 반만 챙김, 지쳐도 잘 안 쉼, 연습은 남을 때만
  if (urgent && policy.next() < 0.5) listen(urgent);
  if (tired && policy.next() < 0.3) { placeFixed(st, slot, { type: 'rest', approach: 'dorm', member: null }); return; }
  if (take(cards.find((c) => c.kind === 'chance')) || take(cards.find((c) => c.kind !== 'urgent'))) return;
  placeFixed(st, slot, { type: 'practice' });
}

export function answer(st: GameState, policy: Rng, errors: string[], all: boolean) {
  for (const inc of openIncidents(st)) {
    if (!inc.blocking && !all) continue;
    const opts = incidentDef(inc.id)!.options.filter((o) => optionOpen(st, o, R));
    const o = opts[policy.int(0, opts.length - 1)]!;
    const rng = new Rng(st.rng);
    if (!chooseIncident(st, inc.uid, o.id, rng, R)) errors.push(`답 실패 ${inc.id}/${o.id}`);
    st.rng = rng.state;
  }
}

/** 창업 판 하나를 데뷔 평가(첫 결과)까지. 셀렉은 policy로 8명 중 5명을 섞어 고름(면접 없이 = 운). */
export const simulateDebut = openTeam(runDebut);
function runDebut(style: Style, seed: number, maxDay = 140, keep = false): DebutRun {
  const st = newOpeningGame(seed, R, F);
  const policy = new Rng((seed * 2654435761) ^ 0x3c3c);
  const errors: string[] = [];
  finishPrologue(st, '시험', 'f', 'nerve', R);
  const ids = st.opening!.select!.cands.map((c) => c.member.id);
  for (let i = ids.length - 1; i > 0; i--) { const j = policy.int(0, i); [ids[i], ids[j]] = [ids[j]!, ids[i]!]; }
  for (const id of ids.slice(0, R.opening.debutTeamSize)) togglePick(st, id, R);
  const e = confirmTeam(st, R, F).error;
  if (e) errors.push(`셀렉 ${e}`);
  st.phase = 'night';
  endDay(st, R, F); // 첫날은 인사만
  const checks: Checkpoint[] = [];
  const defs = R.opening.checkpoints;
  while (st.opening?.stage === 'play' && st.day < maxDay) {
    if (openWeekReport(st)) closeWeekReport(st);
    if (openReport(st)) closeNotebook(st, R);
    answer(st, policy, errors, true);
    ensureHand(st, R);
    const used = new Set<string>();
    for (const slot of ['am', 'pm'] as const) pickSlot(st, style, slot, used, policy);
    runUrgent(st, R, { onTask: (s, r) => recordTaskPerformance(s, R, r.order.task, r.roll.grade) });
    startHandDay(st, R);
    for (let g = 0; g < 30 && (st.phase as string) === 'running'; g++) { finishAll(st, R, { onTask: (s, r) => recordTaskPerformance(s, R, r.order.task, r.roll.grade) }); slotTakenByIncident(st, R); answer(st, policy, errors, style !== 'field'); }
    if (st.phase !== 'night') st.phase = 'night';
    const lines: string[] = [];
    endDay(st, R, F, { onOpening: (_s, l) => lines.push(...l) });
    for (const l of lines) {
      const m = /^(.+?): (통과|미달) — .*?(?:평균 ([\d.]+) \/ 기준 (\d+)|(\d+)명\()/.exec(l);
      if (!m) continue;
      const def = defs.find((d) => m[1]!.startsWith(d.name))!;
      checks.push({ day: st.day, name: m[1]!, avg: m[3] ? Number(m[3]) : 0, target: def.target, pass: m[2] === '통과' });
    }
    if (checks.some((c) => defs.find((d) => c.name.startsWith(d.name))?.debut)) break;
  }
  const run: DebutRun = { seed, style, checks, debutPass: st.opening?.stage === 'done', debutDay: st.company.debutDay ?? null, errors };
  if (keep) { run.state = st; run.policy = policy; }
  return run;
}

export interface PassTable { style: Style; n: number; rates: number[]; avgs: [number, number, number][] }

/** 방식마다 n개 시드: 평가마다 통과율과 평균(최소 · 평균 · 최대). */
export function passTable(seeds: number[], styles: Style[] = ['practice', 'mixed', 'field']): PassTable[] {
  return styles.map((style) => {
    const runs = seeds.map((s) => simulateDebut(style, s));
    const k = R.opening.checkpoints.length;
    const rates: number[] = [], avgs: [number, number, number][] = [];
    for (let i = 0; i < k; i++) {
      const xs = runs.map((r) => r.checks[i]).filter(Boolean) as Checkpoint[];
      rates.push(xs.filter((x) => x.pass).length / Math.max(1, runs.length));
      const v = xs.map((x) => x.avg);
      avgs.push([Math.min(...v), Math.round((v.reduce((a, b) => a + b, 0) / Math.max(1, v.length)) * 10) / 10, Math.max(...v)]);
    }
    return { style, n: runs.length, rates, avgs };
  });
}
