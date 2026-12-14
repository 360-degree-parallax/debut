// 등급 시뮬 보조(시험 전용): 체크포인트 기록 · 소셜(LINK 보컬 부탁 · PULSE 검수) · 주간 계획 변경 비용 · 튜토리얼 B 첫 주.
// 켜는 법(환경변수): SIM_SOCIAL=1 · SIM_EDIT=1 · SIM_TUTB=1. 아무것도 안 켜면 기록(snaps · money · …)만 더해지고 판 흐름은 그대로.
import feedJson from '../data/feed.json';
import sources from '../data/review-sources.json';
import { RULES as R } from '../src/core/config';
import { SKILLS, type GameState } from '../src/core/model';
import { COMPETENCES, skillLevel } from '../src/core/manager';
import { SKILL_GRADES, skillGrade } from '../src/core/grade';
import { chatPulse } from '../src/core/chat';
import { feedNight, openTasks } from '../src/core/feed';
import { recordSource, reviewWords, revision, submitReview, type Proof } from '../src/core/wordReview';
import { acceptVocal, vocalRequest } from '../src/core/weekly-link';
import { approvedRevision, bibleEntry } from '../src/core/feed';
import { available, draft, rest, solo } from '../src/core/studio';
import { replaceJob } from '../src/core/week-grid';
import { confirmWeek, editCost, saveEdit } from '../src/core/week-plan';
import { applyEvent } from '../src/core/events';
import { Rng } from '../src/core/rng';

export const CHECKPOINTS = [28, 83, 180, 360, 540, 720, 1080, 1440, 1800] as const;
const MGR_SKILLS = COMPETENCES.flatMap((c) => c.skills.map(([id]) => id as string));
const SS = SKILL_GRADES.indexOf('SS'), SSS = SKILL_GRADES.indexOf('SSS');

export interface Snap {
  cp: number; day: number; balance: number; popularity: number; fandom: number; opinion: number; tier: string;
  mgr: Record<string, number>; // 매니저 기술 15개 단계(skillLevel)
  rel: Record<string, { chemi: number; rapport: number; guard: number }>; // 호감도 · 신뢰도 · 경계심(내부 이름)
  grades: Record<string, Record<string, string>>; // 멤버 → 실력 → 등급 글자
}
export interface FirstGrade { ss: number | null; sss: number | null; sigSS: number | null; sigSSS: number | null } // 날(처음 닿은 날). sig = 포텐 lean 능력
export interface SocialLog {
  vocal: { offered: number | null; offeredDay: number | null; accepted: number; ignored: number; failed: number; costs: { energy: number; motivation: number; won: number } };
  review: { ok: number; fix: number; block: number; skipped: number; failed: number };
}
export interface EditLog { weeks: number; edits: number; cancels: number; energy: number; motivation: number; won: number; cancelFees: number; clientLoss: number; failed: number }
export interface MoneyLog { balanceAt: Record<string, number>; minBalance: number; minDay: number; recoverDay: number | null; loans: number; cancelFees: number }

const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
export const FLAGS = { social: !!ENV.SIM_SOCIAL, edit: !!ENV.SIM_EDIT, tutb: !!ENV.SIM_TUTB };

/** 날마다 부르는 기록기: 체크포인트 스냅샷 · 잔고 흐름 · 등급 처음 닿은 날 · 대출. */
export function makeTracker(st: GameState) {
  const snaps: Snap[] = [];
  const bal: Record<number, number> = {};
  const first: Record<string, FirstGrade> = {};
  let next = 0, loanOn = false, loans = 0;
  const snap = (cp: number): Snap => ({
    cp, day: st.day, balance: st.company.balance, popularity: st.group.popularity, fandom: st.group.fandom, opinion: st.group.opinion, tier: st.company.tier,
    mgr: Object.fromEntries(MGR_SKILLS.map((k) => [k, skillLevel(st, k, R)])),
    rel: Object.fromEntries(st.members.map((m) => { const r = st.rel.mgr[m.id]; return [m.id, { chemi: r?.chemi ?? 0, rapport: r?.rapport ?? 0, guard: r?.guard ?? 0 }]; })),
    grades: Object.fromEntries(st.members.map((m) => [m.id, Object.fromEntries(SKILLS.map((k) => [k, skillGrade(m.skills[k], R.notebook.skillGrade, R.studio.pointScale)]))])),
  });
  return {
    snaps, first,
    tick() {
      bal[st.day] = st.company.balance;
      while (next < CHECKPOINTS.length && st.day >= CHECKPOINTS[next]!) snaps.push(snap(CHECKPOINTS[next++]!));
      const loan = !!st.ops?.loan;
      if (loan && !loanOn) loans++;
      loanOn = loan;
      for (const m of st.members) {
        const f = (first[m.id] ??= { ss: null, sss: null, sigSS: null, sigSSS: null });
        for (const k of SKILLS) {
          const gi = SKILL_GRADES.indexOf(skillGrade(m.skills[k], R.notebook.skillGrade, R.studio.pointScale));
          const sig = m.potential.lean.includes(k);
          if (gi >= SS) { f.ss ??= st.day; if (sig) f.sigSS ??= st.day; }
          if (gi >= SSS) { f.sss ??= st.day; if (sig) f.sigSSS ??= st.day; }
        }
      }
    },
    money(cancelFees: number): MoneyLog {
      const days = Object.keys(bal).map(Number).sort((a, b) => a - b);
      let minB = Infinity, minD = 0;
      for (const d of days) if (bal[d]! < minB) { minB = bal[d]!; minD = d; }
      const rec = minB <= 0 ? days.find((d) => d > minD && bal[d]! > 0) ?? null : null;
      const at: Record<string, number> = {};
      for (const s of snaps) at[String(s.cp)] = s.balance;
      return { balanceAt: at, minBalance: Number.isFinite(minB) ? minB : 0, minDay: minD, recoverDay: rec, loans, cancelFees };
    },
    gates(): Record<string, number | null> { return Object.fromEntries(R.recognition.gates.map((g) => [g.id, st.recog?.doors?.[g.id] ?? null])); },
  };
}

// ── 소셜: LINK 보컬 부탁 + PULSE 검수 ────────────────────────────
type SimStyleLike = 'practice' | 'mixed' | 'field' | 'neglect';
const ACCEPT: Record<SimStyleLike, number> = { practice: 1, mixed: 0.6, field: 0.3, neglect: 0 };
const REVIEW: Record<SimStyleLike, number> = { practice: 1, mixed: 0.7, field: 0.4, neglect: 0 }; // 검수를 직접 하는 몫(나머지는 기한 지나 원문 공개)
const FOUND = 0.7; // 주말 조사로 근거를 찾아 둔 몫
const srcKey = (id: string) => sources.find((s) => s.id === id)?.key;

export const newSocial = (): SocialLog => ({ vocal: { offered: null, offeredDay: null, accepted: 0, ignored: 0, failed: 0, costs: { energy: 0, motivation: 0, won: 0 } }, review: { ok: 0, fix: 0, block: 0, skipped: 0, failed: 0 } });
const motiv = (st: GameState) => st.members.reduce((a, m) => a + m.state.motivation, 0);

/** 아침 계획 전에: LINK 아침 뽑기(보컬 부탁이 오면) → 답하기, 열린 검수 처리. 밤에는 PULSE 밤 글(검수 요청)을 만듦(nightFeed). */
export function socialMorning(st: GameState, style: SimStyleLike, rng: Rng, log: SocialLog, errors: string[]): void {
  chatPulse(st, R);
  const t = st.chat?.threads.find((x) => x.id === 'weekly-vocal:T01');
  if (t && log.vocal.offered === null) { log.vocal.offered = st.day; log.vocal.offeredDay = Number(t.vars.day); }
  if (t && !t.chosen.length) {
    let plan = vocalRequest(st, R);
    if (plan) {
      if (rng.next() < ACCEPT[style]) {
        const w0 = draft(st, R);
        if (!w0.plan && rng.next() < 0.5) confirmWeek(st, w0, R); // 주 계획을 확정해 둔 플레이어만 변경 비용을 냄
        plan = vocalRequest(st, R) ?? plan;
        const e0 = st.manager.energy, m0 = motiv(st), b0 = st.company.balance;
        const err = acceptVocal(st, R, plan.token);
        if (err) { log.vocal.failed++; errors.push('보컬 부탁 ' + err); } else { log.vocal.accepted++; log.vocal.costs.energy += e0 - st.manager.energy; log.vocal.costs.motivation += m0 - motiv(st); log.vocal.costs.won += b0 - st.company.balance; }
      } else log.vocal.ignored++;
    }
  }
  for (const task of openTasks(st)) {
    if (task.kind !== 'draft') continue;
    if (rng.next() >= REVIEW[style]) { log.review.skipped++; continue; }
    const v = revision(st, task.uid);
    if (!v) { log.review.failed++; continue; }
    const d = feedJson.drafts[task.item] as { text: string; risky?: boolean; evidence?: string; words?: string[] } | undefined;
    const ev = task.cutId ? bibleEntry(task.cutId)?.evidence : d?.risky ? d.evidence : undefined;
    let proof: Proof | undefined;
    if (ev && rng.next() < FOUND && srcKey(ev) !== undefined && recordSource(st, ev, srcKey(ev)!)) {
      if (task.cutId) { if (approvedRevision(task.cutId)) proof = { index: -2, source: ev }; }
      else if (d?.words?.length) { const i = reviewWords(d.text).findIndex((w) => d.words!.includes(w.replace(/[.?!,…]+$/u, ''))); if (i >= 0) proof = { index: i, source: ev }; }
    }
    const choice = proof ? 'fix' : 'ok';
    const err = submitReview(st, R, task.uid, v, choice, proof);
    if (err) { log.review.failed++; errors.push('검수 ' + err); } else log.review[choice]++;
  }
}
export function socialNight(st: GameState): void { feedNight(st, R); }

// ── 주간 계획 변경 비용(SIM_EDIT) ───────────────────────────────
export const newEdit = (): EditLog => ({ weeks: 0, edits: 0, cancels: 0, energy: 0, motivation: 0, won: 0, cancelFees: 0, clientLoss: 0, failed: 0 });

export class EditPlanner {
  private editAt = -1; private weekOf = -1;
  constructor(private rng: Rng, readonly log: EditLog) {}
  /** 아침(손패 칸 채우기 전): 이번 주 변경 날을 굴리고, 그날이 되면 한 칸을 바꿈(25%). 주 계획을 확정하지 않았으면 이때 확정. */
  morning(st: GameState): void {
    const wk = Math.floor(st.day / 7), d = st.day % 7;
    if (st.day < 7 || st.mode !== 'active') return;
    if (wk !== this.weekOf && d < 5) {
      this.weekOf = wk;
      this.editAt = this.rng.next() < 0.25 ? st.day + this.rng.int(0, 4 - d) : -1;
      if (this.editAt >= 0) this.log.weeks++;
    }
    if (this.editAt < 0 || st.day < this.editAt || d >= 5) return;
    this.editAt = -1;
    if (!available(st, R)) { this.log.failed++; return; }
    let w = draft(st, R);
    if (!w.plan) { confirmWeek(st, w, R); w = draft(st, R); }
    const e0 = st.manager.energy, m0 = motiv(st), b0 = st.company.balance;
    const member = st.members[this.rng.int(0, st.members.length - 1)]!;
    const next = replaceJob(w, st.day % 7, 'am', 0, this.rng.next() < 0.5 ? solo(member.id) : rest(), R);
    const c = editCost(st, w, next, R);
    const err = saveEdit(st, w, next, R);
    if (err) {
      // 일정이 안 맞아 못 저장하면 엔진이 매겼을 비용만 같은 이벤트로 적용
      const deltas = [
        ...(c.energy ? [{ kind: 'manager' as const, key: 'energy' as const, by: -c.energy }] : []),
        ...[...c.dropped].map((member) => ({ kind: 'state' as const, stat: 'motivation' as const, member, by: -R.weekPlan.motivation })),
      ];
      if (deltas.length) applyEvent(st, { id: 'sim-edit:' + st.day, day: st.day, minute: st.minute, kind: 'week_plan', deltas, contacts: [], memories: [], log: '' } as never, R);
      this.log.failed++;
    }
    this.log.edits++;
    this.log.cancelFees += c.fee;
    this.log.energy += e0 - st.manager.energy;
    this.log.motivation += m0 - motiv(st);
    this.log.won += b0 - st.company.balance;
  }
  /** 칸을 채운 뒤: 예약된 기회 카드(거래처 일)가 놓였으면 3%로 취소 — 위약금 · 거래처 실적 감소(editCost와 같은 값). 돌려주는 값 = 취소한 칸. */
  cancelBooked(st: GameState): ('am' | 'pm') | null {
    if (st.day < 7 || st.mode !== 'active' || !st.hand) return null;
    for (const slot of ['am', 'pm'] as const) {
      const p = st.hand.slots[slot];
      if (p?.type !== 'card' || this.rng.next() >= 0.03) continue;
      const card = st.hand.cards.find((x) => x.uid === p.card);
      if (!card || card.kind !== 'chance') continue;
      const neg = skillLevel(st, 'negotiate', R), fee = R.weekPlan.cancelWon[neg]!;
      if (st.company.balance < fee + R.support.minBalance) continue;
      applyEvent(st, { id: `sim-cancel:${st.day}:${slot}`, day: st.day, minute: st.minute, kind: 'week_plan', deltas: [{ kind: 'company', key: 'balance', by: -fee, cat: '위약금' }], contacts: [], memories: [], log: '' } as never, R);
      if (st.recog) st.recog.clients[card.task] = Math.max(0, (st.recog.clients[card.task] ?? 0) - R.weekPlan.clientLoss[neg]!);
      st.hand.cards = st.hand.cards.filter((x) => x.uid !== card.uid);
      st.hand.slots[slot] = { type: 'practice' };
      this.log.cancels++; this.log.won += fee; this.log.cancelFees += fee; this.log.clientLoss += R.weekPlan.clientLoss[neg]!;
      return slot;
    }
    return null;
  }
}
