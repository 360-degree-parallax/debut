// 월말 평가 화면(DEC-205, 첫째 · 둘째 월말 평가만): 화면이 보여 줄 값과 진행 단계. 순수 함수 — 판정(통과 · 평균 · 기준)은 opening.ts가 이미 했고 여기서 다시 하지 않음.
// 저장 = EvalScene.month(선택 칸). 숨김 값은 담지 않음(공개 실력 셋 · 의욕 변화만).
import type { Rules } from './config';
import type { EvalScene, GameState, MonthEval, MonthEvalSkills } from './model';
import { clamp } from './model';
import { defaultCut, photos } from './album';
import { note } from './story-mark';

export const EVAL_CORE = ['vocal', 'dance', 'rap'] as const;
/** 첫 순서 다음에 이어지는 순서(그 밖의 멤버는 팀에 있는 순서로 뒤에) */
const TURN = ['T01', 'T02', 'T03', 'T20'];

const pick = (s: Record<string, number>): MonthEvalSkills => ({ vocal: s.vocal!, dance: s.dance!, rap: s.rap! });
export const coreAverage = (s: MonthEvalSkills): number => (s.vocal + s.dance + s.rap) / 3;

/** 평가를 판정한 아침에 화면용 값을 적음. from = 첫 평가는 첫 주 기준(TEAM과 같은 opening.baseline), 둘째는 지난 평가 때의 값. */
export function monthEvalRecord(st: GameState): MonthEval {
  const o = st.opening!;
  const prior = [...(o.evals ?? [])].reverse().find((x) => !x.debut && x.step < o.step && x.month);
  const members = st.members.map((m) => {
    const now = pick(m.skills);
    const before = prior?.month!.members.find((x) => x.id === m.id)?.now ?? o.baseline?.skills[m.id];
    return { id: m.id, from: before ? pick(before) : now, now };
  });
  const mean = members.reduce((a, m) => a + coreAverage(m.from), 0) / Math.max(1, members.length);
  return {
    members,
    fromAvg: prior ? prior.avg : Math.round(mean * 10) / 10,
    prev: prior ? { pass: prior.pass } : null,
    first: null, boost: 0, stage: 'compare', at: 0, ...(o.step === 0 && !prior ? { staged: true as const } : {}),
  };
}

const rank = (id: string) => { const i = TURN.indexOf(id); return i < 0 ? TURN.length : i; };
/** 카드 · 얼굴 순서(고르기 전) */
export const lineup = (m: MonthEval): string[] => m.members.map((x) => x.id).sort((a, b) => rank(a) - rank(b));
/** 나가는 순서: 고른 멤버 먼저, 나머지는 lineup 순서 */
export const turnOrder = (m: MonthEval): string[] => (m.first ? [m.first, ...lineup(m).filter((id) => id !== m.first)] : lineup(m));

/** 끝난 멤버 done명까지의 팀 점수(내부 단위). 판정 점수를 본업 비율로 나눠 쌓아, 모두 끝나면 판정에 쓴 점수 그대로(DEC-417). */
export function teamSoFar(e: Pick<EvalScene, 'avg' | 'month'>, done: number): number {
  const m = e.month!;
  if (done >= m.members.length) return e.avg;
  const total = m.members.reduce((a, x) => a + coreAverage(x.now), 0);
  if (!total) return 0;
  return e.avg * turnOrder(m).slice(0, Math.max(0, done))
    .reduce((a, id) => a + coreAverage(m.members.find((x) => x.id === id)!.now), 0) / total;
}

/** 마지막 차례의 팀 막대는 앞 멤버까지의 값에서 멈춤 — 결과 화면보다 먼저 기준선을 넘는 것이 보이지 않게. t = 0~1 */
export function growTeam(e: Pick<EvalScene, 'avg' | 'month'>, at: number, t: number): number {
  const prior = teamSoFar(e, at);
  return at >= e.month!.members.length - 1 ? prior : prior + (teamSoFar(e, at + 1) - prior) * t;
}

/** 결과 화면에 나오는 한 사람. 통과 = 처음 나간 멤버, 미달 = 이번 달 가장 많이 큰 멤버.
 *  처음 나간 멤버가 기록에 없으면 통과에도 가장 많이 큰 멤버, 아무도 안 컸으면 순서 첫 멤버(grew = false). */
export function resultFace(m: MonthEval, pass: boolean): { id: string; grew: boolean } {
  const ids = m.members.map((x) => x.id);
  if (pass && m.first && ids.includes(m.first)) return { id: m.first, grew: false };
  let top = '', most = 0;
  for (const id of lineup(m)) {
    const x = m.members.find((y) => y.id === id)!;
    const d = coreAverage(x.now) - coreAverage(x.from);
    if (d > most) { top = id; most = d; }
  }
  return top ? { id: top, grew: true } : { id: turnOrder(m).find((id) => ids.includes(id)) ?? '', grew: false };
}

const open = (st: GameState): MonthEval | null => st.opening?.evals?.find((e) => !e.seen)?.month ?? null;

/** 첫 화면(첫날과 오늘) → 순서 고르기 */
export function monthEvalStart(st: GameState): boolean {
  const m = open(st);
  if (!m || m.stage !== 'compare') return false;
  m.stage = 'order';
  return true;
}

/** 순서를 굳히고 한 명씩 보여 주기 시작. 의욕은 이때 한 번만 오름(rules opening.evalFirst, 가안). 평가 점수는 바뀌지 않음. */
function begin(st: GameState, m: MonthEval, R: Rules): void {
  const member = st.members.find((x) => x.id === m.first);
  if (member) {
    const before = member.state.motivation;
    member.state.motivation = clamp(before + R.opening.evalFirst.motivation);
    m.boost = member.state.motivation - before;
  }
  m.stage = 'grow';
  m.at = 0;
  const ev = m.prev ? 'EVAL/month2' : 'EVAL/month1';
  note(st, R, ev, m.first!, 'order'); note(st, R, ev);
}
/** 누가 먼저 나갈지 고름. 첫 평가는 시작 전까지 바꿀 수 있고(DEC-343), 둘째 평가는 누르는 순간 시작. */
export function monthEvalFirst(st: GameState, id: string, R: Rules): boolean {
  const m = open(st);
  if (!m || m.stage !== 'order' || !m.members.some((x) => x.id === id) || (m.first && !m.staged)) return false;
  m.first = id;
  if (!m.staged) begin(st, m, R);
  return true;
}
/** 마지막에 담을 사진. null = 「넷을 한 화면에」 */
export function monthEvalPhoto(st: GameState, day: number | null): boolean {
  const m = open(st);
  if (!m?.staged || m.stage !== 'order' || (day !== null && !photos(st).some((p) => p.day === day))) return false;
  if (day === null) delete m.photo; else m.photo = day;
  return true;
}
/** 지금 고른 대로면 나올 마지막 장면 */
export const cutOf = (st: GameState, m: MonthEval): NonNullable<MonthEval['cut']> => m.cut ?? photos(st).find((p) => p.day === m.photo) ?? defaultCut(st);
/** 「평가 시작」: 순서와 마지막 장면을 굳힘. 다시 눌러도 한 번 */
export function monthEvalGo(st: GameState, R: Rules): boolean {
  const m = open(st);
  if (!m?.staged || m.stage !== 'order' || !m.first) return false;
  m.cut = structuredClone(cutOf(st, m));
  note(st, R, 'EVAL/month1', m.cut.key === 'default' ? 'four' : 'photo', 'cut');
  begin(st, m, R);
  return true;
}

/** 지금 보이는 차례(at)에서 다음 멤버로. 마지막이면 결과. at이 다르면(연타) 아무것도 안 함. */
export function monthEvalNext(st: GameState, at: number): boolean {
  const m = open(st);
  if (!m || m.stage !== 'grow' || m.at !== at) return false;
  if (at + 1 < m.members.length) m.at = at + 1;
  else m.stage = m.cut ? 'cut' : 'result';
  return true;
}

/** 마지막 장면이 끝남 → 결과 */
export function monthEvalCut(st: GameState): boolean {
  const m = open(st);
  if (!m || m.stage !== 'cut') return false;
  m.stage = 'result';
  return true;
}

/** 「결과만 보기」 */
export function monthEvalSkip(st: GameState): boolean {
  const m = open(st);
  if (!m || (m.stage !== 'grow' && m.stage !== 'cut')) return false;
  m.stage = 'result';
  return true;
}
