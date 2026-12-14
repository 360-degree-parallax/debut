// 홈 개선(DEC-115 · DEC-118): 매니저 감 띠 · 멤버 표정 · 카드 미리보기 한 줄 · 팀 등급 · 긴 시계. 화면 · 브라우저 API 없음, 난수 · 상태 변경 없음.
// 숨김 값(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐 · 센스)은 읽지 않는다. 성공 가능성은 띠(4칸)로만 내보내고 숫자는 안 냄.
import type { Rules } from './config';
import { ratioGrade, type TeamGradeLetter } from './grade';
import { CORE_SKILLS, type GameState } from './model';
import { debutTarget } from './opening';
import { band3 } from './relations';
import { approachOf, taskDef, type TaskPreview } from './tasks';
import { todayGoal } from './today';

// ── DEC-118: 성공 가능성 → 띠 · 표정 ─────────────────────
/** 4띠: high(자신 있다) · fair(해볼 만하다) · shaky(불안하다) · hard(무리다). 문구는 data/hand.json home.gut(자리글). */
export type GutBand = 'high' | 'fair' | 'shaky' | 'hard';
export const GUT_BANDS: GutBand[] = ['high', 'fair', 'shaky', 'hard'];

/** 성공 가능성(%) → 띠. 경계는 rules hand.homeView.gut(가안). 숫자는 화면에 안 나가고 띠만 나간다. */
export function gutBand(p: number, R: Rules): GutBand {
  const g = R.hand.homeView.gut;
  return p >= g.high ? 'high' : p >= g.fair ? 'fair' : p >= g.shaky ? 'shaky' : 'hard';
}
/** 띠 → 4칸 막대에서 채울 칸 수(4 = 가장 좋음). */
export const gutSteps = (b: GutBand): number => 4 - GUT_BANDS.indexOf(b);

/** 멤버 표정 3가지. */
export type Mood = 'up' | 'mid' | 'tense';
/**
 * 표정 = 이 업무의 감 띠(공개)에서 시작 — high → 신남 · fair → 보통 · shaky · hard → 긴장 —
 * 그 멤버의 공개 상태(체력 · 멘탈 · 의욕 중 하나라도 「낮음」 띠)면 한 단계 내려감. 관계 · 기질 같은 숨김 값은 안 읽음.
 */
export function moodOf(band: GutBand, low: boolean): Mood {
  const base: Mood = band === 'high' ? 'up' : band === 'fair' ? 'mid' : 'tense';
  if (!low) return base;
  return base === 'up' ? 'mid' : 'tense';
}
/** 멤버의 공개 상태 중 하나라도 낮음 띠인가(수첩 · 오늘 화면 상태 띠와 같은 기준). */
export function memberLow(st: GameState, id: string, R: Rules): boolean {
  const m = st.members.find((x) => x.id === id);
  if (!m) return false;
  return (['stamina', 'mental', 'motivation'] as const).some((k) => band3(m.state[k], R.bandEdges) === '낮음');
}
/** 대상 멤버마다 표정. 판정이 없는 업무(chance null)는 표정을 안 냄(빈 배열). */
export function moodsFor(st: GameState, ids: string[], chance: number | null, R: Rules): { id: string; mood: Mood }[] {
  if (chance === null) return [];
  const b = gutBand(chance, R);
  return ids.filter((id) => st.members.some((m) => m.id === id)).map((id) => ({ id, mood: moodOf(b, memberLow(st, id, R)) }));
}

// ── DEC-115 ①: 카드 미리보기 한 줄 ───────────────────────
const GROW_KEY = /^(m|all|others)\.grow(@\w+)?$/;
/**
 * 실력이 한 번에 늘 수 있는 범위(공개 기준값). 실제 성장은 센스 · 포텐까지 남은 거리(숨김)로 정해지므로
 * 그 자리에 rules hand.homeView.growRef의 기준값(남은 거리 · 의욕)을 넣어 계산 — 멤버마다의 숨김 값은 안 새어 나감.
 * 대성공 ~ 대실패 네 결과 중 가장 작은 값 ~ 큰 값. 성장이 없는 업무는 null.
 */
export function growRange(taskId: string, approachId: string, R: Rules): [number, number] | null {
  const def = taskDef(taskId);
  const appr = def && approachOf(def, approachId);
  if (!def || !appr) return null;
  const G = R.growth;
  const ref = R.hand.homeView.growRef;
  const mf = G.motivationFactor;
  const mot = mf ? mf.at0 + ((mf.at100 - mf.at0) * ref.motivation) / 100 : 1;
  const field = def.area !== '실력'; // 실제 성장(tasks.ts)과 같은 기준: 연습이 아니면 현장 성장 계수(fieldFactor)
  const refSkill = 100 - ref.gap * 100; // 기준 거리에서 가장 높을 수 있는 실력(포텐 100) — 이 값이 둔화 문턱 이상이면 둔화가 걸림
  const top = G.top && refSkill >= G.top.from ? G.top.factor : 1;
  const grades = def.nocheck ? (['success'] as const) : (['great', 'success', 'fail', 'botch'] as const);
  const vals = grades.map((g) => {
    const good = g === 'great' || g === 'success';
    const f = R.gradeScale[g] * (appr.scale ?? 1);
    let total = 0;
    const add = (eff: Record<string, number> | undefined, mul: number) => {
      for (const [k, raw] of Object.entries(eff ?? {})) {
        if (!GROW_KEY.test(k)) continue;
        const axis = k.includes('@') ? k.split('@')[1]! : appr.grow && appr.grow !== 'weakest' ? appr.grow : '';
        total += G.basePerSlot * ref.gap * raw * mul * ((field ? G.fieldFactor?.[axis] : undefined) ?? G.innateFactor[axis] ?? 1) * mot * top;
      }
    };
    add(good ? def.success : def.fail, f);
    add(appr.always, 1);
    return total;
  });
  const lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi <= 0) return null;
  const rl = Math.round(lo), rh = Math.max(Math.round(hi), 1);
  return [Math.min(rl, rh), rh];
}

const MINUS = '−';
const sgn = (v: number) => (v > 0 ? '+' : v < 0 ? MINUS : '');
/** 돈 표기: 1만 이상은 「n만」(소수 한 자리까지), 아래는 「n원」. 부호 포함. */
export function moneyText(v: number): string {
  if (v === 0) return '0';
  const a = Math.abs(v);
  const body = a >= 10000 ? `${Math.round((a / 10000) * 10) / 10}만` : `${Math.round(a).toLocaleString('ko-KR')}원`;
  return `${sgn(v)}${body}`;
}
function span(lo: number, hi: number, one: (v: number) => string): string {
  if (lo === hi) return one(lo);
  return `${one(lo)}~${one(hi)}`; // 예: 「−50만~−30만」
}
/** 줄 안 낱말(실력 · 기력 · 돈)은 data/hand.json home.line에서 받음. */
export interface LineWords { skill: string; energy: string; money: string }
/**
 * 칸에 넣었거나 고른 카드의 공개 값 변화 한 줄. 예: 「실력 +1~2 · 기력 −12 · 돈 −30만」.
 * 실력(growRange) · 기력(energy) · 돈(balance)만 — 체력 · 멘탈 · 의욕 · 인기 등은 칩이 따로 보여 주고, 관계 · 판정 확률은 안 넣음.
 * 보일 것이 없으면 null.
 */
export function valueLine(pv: TaskPreview | null, R: Rules, W: LineWords): string | null {
  if (!pv) return null;
  const parts: string[] = [];
  const gr = growRange(pv.task, pv.approach, R);
  if (gr) parts.push(`${W.skill} +${gr[0] === gr[1] ? gr[0] : `${gr[0]}~${gr[1]}`}`);
  const en = pv.effects.find((e) => e.key === 'energy' && e.who === 'me');
  const energy = en ? en : null;
  if (energy && (energy.lo !== 0 || energy.hi !== 0)) parts.push(`${W.energy} ${span(energy.lo, energy.hi, (v) => `${sgn(v)}${Math.abs(Math.round(v))}`)}`);
  else if (pv.energy) parts.push(`${W.energy} ${MINUS}${pv.energy}`);
  const bal = pv.effects.find((e) => e.key === 'balance' && e.who === 'company');
  if (bal) parts.push(`${W.money} ${span(bal.lo, bal.hi, moneyText)}`);
  return parts.length ? parts.join(' · ') : null;
}

// ── DEC-115 ②: 홈 상태 띠 ────────────────────────────────
/** 멤버 본업(보컬 · 댄스 · 랩) 평균 — 공개 값. */
export const coreAvg = (st: GameState, id: string): number => {
  const m = st.members.find((x) => x.id === id);
  return m ? CORE_SKILLS.reduce((a, k) => a + m.skills[k], 0) / CORE_SKILLS.length : 0;
};
export interface TeamGrade { letter: TeamGradeLetter; avg: number; target: number }
/**
 * 팀 등급: 팀 본업 평균 ÷ 지금 평가 기준 비율을 rules hand.homeView.teamGrade 경계로 S~D(1 이상 = 기준 충족 = A).
 * 평가가 진행 중이면 today.ts todayGoal(데뷔 평가는 상위 데뷔조 평균 · 연장 완화 반영)을 그대로 쓰고,
 * 데뷔 뒤처럼 평가 기준이 없으면 마지막(데뷔) 평가 기준 · 팀 전체 평균으로 잼. 멤버가 없으면 null.
 */
export function teamGrade(st: GameState, R: Rules): TeamGrade | null {
  if (!st.members.length) return null;
  const goal = todayGoal(st, R);
  let avg = goal.avg, target = goal.target;
  if (avg === null || target === null) {
    const C = R.opening.checkpoints;
    const last = C[C.length - 1];
    if (!last) return null;
    avg = Math.round((st.members.reduce((a, m) => a + coreAvg(st, m.id), 0) / st.members.length) * 10) / 10;
    target = debutTarget(last.target, 0, R);
  }
  if (target <= 0) return null;
  const e = R.hand.homeView.teamGrade;
  const letter = ratioGrade(avg / target, e);
  return { letter, avg, target };
}

// ── DEC-115 ④: 긴 시계 ───────────────────────────────────
export type ClockLabel = { kind: 'debut'; n: number } | { kind: 'year'; year: number };
/**
 * 위 줄 긴 시계. 데뷔 전 = 「데뷔까지 D-n」(n = 데뷔 평가 날 − 오늘, 평가를 못 넘어 연장하면 연장 일수만큼 늘어남).
 * 데뷔 뒤 = 「계약 n년차」(n = 데뷔한 날부터 한 해 364일씩 세어 1부터, 계약 5년을 넘지 않음). 둘 다 정할 수 없으면 null(예전 줄을 그대로 씀).
 */
export function clockLabel(st: GameState, R: Rules): ClockLabel | null {
  const d = st.company.debutDay;
  // 빠른 시작(시험 멤버) · 옛 저장은 창업 흐름(opening)이 없고 debutDay 0을 「이미 데뷔한 팀」 자리값으로 둠.
  // 첫 평가(checkpoint)가 안 끝났으면 데뷔한 것이 아님 → 데뷔일을 알 수 없으니 예전 줄(null). 「계약 n년차」는 데뷔 뒤에만.
  if (!st.opening && d === 0 && !st.checkpoint.done) return null;
  if (typeof d === 'number' && st.day >= d) {
    const year = Math.floor((st.day - d) / R.hand.homeView.contractYearDays) + 1;
    return { kind: 'year', year: Math.min(R.contractYears, Math.max(1, year)) };
  }
  if (typeof d === 'number') return { kind: 'debut', n: Math.max(0, d - st.day) };
  const o = st.opening;
  const def = R.opening.checkpoints.find((c) => c.debut);
  if (!o || !def) return null;
  return { kind: 'debut', n: Math.max(0, def.day + o.extensions * R.opening.extension.days - st.day) };
}

// ── DEC-115 ③: 진행 중 활동 움직임 ───────────────────────
/** 업무 id → 움직임(css 이름 · Codex 움직이는 그림 이름). data/hand.json home.motion: 정확히 일치 → id 앞 낱말 → default. */
export function motionOf(taskId: string, table: Record<string, { css: string; art: string }>): { css: string; art: string } {
  return table[taskId] ?? table[taskId.split('_')[0] ?? ''] ?? table.default ?? { css: 'sway', art: 'work' };
}
