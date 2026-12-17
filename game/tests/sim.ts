// 밸런스 자동 진행(시험 전용). 전략마다 하루 업무를 짜고, 사건은 정해 둔 규칙으로 답한다.
// 엔진 난수(st.rng)와 플레이어 흉내 난수(policy)는 따로 둔다 → 시드가 같으면 같은 판.
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { advance, endDay, enqueue, queueMinutes, skillAverage, startRun } from '../src/core/day';
import { chooseIncident, incidentDef, openIncidents, optionOpen } from '../src/core/incidents';
import { CORE_SKILLS, type GameState } from '../src/core/model';
import { Rng } from '../src/core/rng';
import { newGame } from '../src/core/setup';
import { taskDef, taskMinutes } from '../src/core/tasks';

export type Plan = [task: string, approach: string, members: string[]][];
export type Strategy = (st: GameState, day: number) => Plan;

const ids = (st: GameState) => st.members.map((m) => m.id);
const tired = (st: GameState, id: string) => (st.members.find((m) => m.id === id)?.state.stamina ?? 100) < 35;
const low = (st: GameState, id: string, k: 'mental' | 'motivation') => (st.members.find((m) => m.id === id)?.state[k] ?? 100) < 40;
const coreOf = (d: number, i: number) => CORE_SKILLS[(d + i) % CORE_SKILLS.length]!;

/** 연습 위주: 멤버마다 본업 개인 연습 + 합동 연습, 지치면 쉼. */
export const practice: Strategy = (st, d) => {
  const [a, b, c] = ids(st) as [string, string, string];
  const plan: Plan = [];
  for (const [i, id] of [a, b, c].entries()) {
    if (tired(st, id)) plan.push(['sched_rest', 'half', [id]]);
    else plan.push(['train_solo', coreOf(d, i), [id]]);
  }
  const flat = [a, b, c].find((id) => low(st, id, 'motivation'));
  if (flat) plan.push(['care_talk', 'listen', [flat]]); // 의욕이 바닥이면 면담 하나
  const pair = [[a, b], [b, c], [a, c]][d % 3]!;
  if (!pair.some((id) => tired(st, id))) plan.push(['train_joint', 'order', pair]);
  for (const [i, id] of [a, b, c].entries()) if (!tired(st, id)) plan.push(['train_solo', coreOf(d, i + 1), [id]]);
  plan.push(['pr_monitor', 'quick', []]);
  return plan;
};

/** 고르게: 연습 · 돌봄 · 현장 · 대외 · 여론을 돌아가며. */
export const balanced: Strategy = (st, d) => {
  const [a, b, c] = ids(st) as [string, string, string];
  const who = [a, b, c][d % 3]!;
  const plan: Plan = [];
  for (const [i, id] of [a, b, c].entries()) {
    if (tired(st, id)) plan.push(['sched_rest', 'half', [id]]);
    else if (id !== who) plan.push(['train_solo', coreOf(d, i), [id]]); // 그날 바깥일 맡은 멤버는 연습 빠짐
  }
  if (low(st, who, 'mental') || low(st, who, 'motivation')) plan.push(['care_talk', 'listen', [who]]);
  const side: Plan = [
    ['field_escort', 'route', [who]],
    ['pr_fan', 'live', [who]],
    ['ext_meeting', 'small', []],
    ['train_variety', 'drill', [who]],
    ['field_shoot', 'breaks', []],
    ['rel_meal', 'store', [a, b]],
  ];
  plan.push(side[d % side.length]!, side[(d + 2) % side.length]!);
  plan.push(['pr_monitor', 'quick', []]);
  return plan;
};

/** 현장 위주: 동행 · 촬영 · 섭외 · 팬 소통, 연습은 가끔. */
export const field: Strategy = (st, d) => {
  const [a, b, c] = ids(st) as [string, string, string];
  const who = [a, b, c][d % 3]!;
  const plan: Plan = [];
  if (!tired(st, who)) plan.push(['field_escort', 'route', [who]]);
  plan.push(['field_shoot', d % 2 ? 'tight' : 'breaks', []]);
  plan.push(['pr_fan', 'live', [[a, b, c][(d + 1) % 3]!]]);
  plan.push(['ext_meeting', 'small', []]);
  if (d % 3 === 0) plan.push(['train_solo', coreOf(d, 0), [[a, b, c][(d + 2) % 3]!]]);
  for (const id of [a, b, c]) if (tired(st, id)) plan.push(['sched_rest', 'half', [id]]);
  return plan;
};

export interface SimResult {
  st: GameState;
  incidents: Record<string, number>;
  total: number;
  avgCore: number;
  passed: boolean;
  /** 하루 끝마다 평균 상태(멤버 평균). */
  days: { stamina: number; mental: number; motivation: number }[];
  errors: string[];
}

/** 전략대로 n일 진행. 사건은 policy 난수로 답(blocking은 늘, 나머지는 answerRate 확률). */
export function simulate(strategy: Strategy, seed: number, n = F.checkpoint.day, answerRate = 0.7, prepare?: (st: GameState) => void): SimResult {
  const st = newGame(seed, F.memberIds, R, F);
  prepare?.(st); // 시험이 시작 상태를 손봄(예: 매니저 값 잠그기)
  const policy = new Rng(seed ^ 0x5a5a);
  const errors: string[] = [];
  const days: SimResult['days'] = [];
  const answer = () => {
    for (const inc of openIncidents(st)) {
      if (!inc.blocking && policy.next() > answerRate) continue;
      const opts = incidentDef(inc.id)!.options.filter((o) => optionOpen(st, o, R));
      const o = opts[policy.int(0, opts.length - 1)]!;
      const rng = new Rng(st.rng);
      if (!chooseIncident(st, inc.uid, o.id, rng, R)) errors.push(`답 실패 ${inc.id}/${o.id}`);
      st.rng = rng.state;
    }
  };
  for (let d = 0; d < n; d++) {
    answer();
    for (const [task, appr, mem] of strategy(st, d)) {
      if (!taskDef(task)) { errors.push(`없는 업무 ${task}`); continue; }
      if (queueMinutes(st) + taskMinutes({ task, approach: appr }) > R.workdayMinutes) continue;
      const e = enqueue(st, task, appr, mem, R);
      if (e && e !== '시간') errors.push(`${task}/${appr}: ${e}`);
    }
    startRun(st);
    for (let g = 0; g < 200 && st.phase === 'running'; g++) {
      advance(st, 30, R);
      answer();
    }
    if (st.phase === 'running') errors.push(`하루가 끝나지 않음 d${d}`);
    endDay(st, R, F);
    const avg = (k: 'stamina' | 'mental' | 'motivation') => st.members.reduce((a, m) => a + m.state[k], 0) / st.members.length;
    days.push({ stamina: avg('stamina'), mental: avg('mental'), motivation: avg('motivation') });
  }
  const incidents: Record<string, number> = {};
  for (const i of st.incidents) incidents[i.id] = (incidents[i.id] ?? 0) + 1;
  const total = st.incidents.length;
  const avgCore = skillAverage(st);
  return { st, incidents, total, avgCore, passed: avgCore >= F.checkpoint.skillTarget, days, errors };
}
