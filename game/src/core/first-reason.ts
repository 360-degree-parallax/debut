// 먼저 연락하기 「말 걸 이유」(DEC-244): 줄마다 언제 · 무슨 일이었는지 한 줄. 저장된 기록에서만 읽고 상태는 바꾸지 않는다.
// 숨김 값은 쓰지 않고, 오를 값을 미리 말하지 않는다. 화면 · 브라우저 API 없음. 글은 data/chat.json first.reason(초안 → Codex).
import chatJson from '../../data/chat.json';
import { render } from '../text/josa';
import type { Rules } from './config';
import { CHAT, profileOf } from './chat';
import { gradeOfScore } from './grade';
import { SKILL_LABEL } from './labels';
import { contact, campaign, partOf, workToday } from './link-scenes';
import { maState } from './link-status';
import type { GameState } from './model';
import { points } from './points';
import { bookedCalendar } from './post-state';
import type { Job } from './studio';
import { taskDef } from './tasks';
import { jobName } from './week-grid';
import { workKinds } from './work-receipt';

export const REASON_TEXT = (chatJson as unknown as { first: { reason: Record<string, string> } }).first.reason;
const T = REASON_TEXT;
export interface FirstReason { when: string; text: string }
const say = (key: string, vars: Record<string, string> = {}) => render(T[key]!, vars) ?? '';
const reason = (when: string, key: string, vars?: Record<string, string>): FirstReason => ({ when: T[when]!, text: say(key, vars) });

/** 연습으로 치는 업무(이번 주 칭찬의 근거가 없을 때) */
const PRACTICE = ['practice_group', 'train_solo', 'train_joint', 'train_team4', 'train_open', 'train_drill', 'train_variety', 'song_rehearsal'];

/** 업무 이름은 매니저 쪽 말이라, 멤버가 한 일로 읽히게 바꿔 부르는 것들. */
const AS_DONE: Record<string, string> = { ...workKinds, sched_rest: '휴식', care_clinic: '병원 진료' };

/** 화면에 쓰는 활동 이름(일정표의 jobName 기준, 괄호 설명은 뺌). 모르는 업무면 빈 글. */
function activityName(s: GameState, job: { id: string; task: string }): string {
  const approach = s.studio?.receipts.find((r) => r.id === job.id)?.approach ?? '';
  const def = taskDef(job.task);
  const name = AS_DONE[job.task] ?? (def || job.task === 'practice_group' ? jobName({ task: job.task, approach } as Job) : '');
  return name.replace(/\s*\(.*\)$/, '').replace(/^개인 연습 배분$/, '개인 연습');
}
/** 그날 그 멤버가 한 활동 이름(앞의 것부터). */
const didOn = (s: GameState, id: string, day: number): string[] =>
  workToday(s, day).filter((j) => partOf(j, id)).map((j) => activityName(s, j)).filter(Boolean);

/** 이번 주에 가장 최근 등급이 오른 공개 능력(first-takes 기록). */
function gradeUp(s: GameState, id: string, R: Rules): { 능력: string; 전: string; 후: string } | null {
  const takes = s.firstTakes?.[id];
  const m = s.members.find((x) => x.id === id);
  if (!takes || !m) return null;
  const monday = s.day - (s.day % 7);
  const floors = R.notebook.skillGrade;
  const rows = [...takes.promotions, ...(takes.later ?? [])]
    .filter((p) => p.day >= monday && p.day <= s.day)
    .sort((a, b) => b.day - a.day || b.minute - a.minute);
  for (const p of rows) {
    const after = gradeOfScore(p.after, floors);
    if (gradeOfScore(p.before, floors) === after || gradeOfScore(points(m.skills[p.skill], R), floors) !== after) continue; // 등급이 그대로거나 그 뒤에 또 달라졌으면 말하지 않음
    return { 능력: SKILL_LABEL[p.skill], 전: gradeOfScore(p.before, floors), 후: after };
  }
  return null;
}

export function firstReason(s: GameState, id: string, kind: string, R: Rules): FirstReason | null {
  if (!CHAT.first.kinds.some((k) => k.id === kind)) return null;
  if (kind === 'hi') return reason('today', 'hi');
  if (kind === 'status_ask') {
    const changed = maState(s, id)?.enteredDay === s.day ? s.day : profileOf(s, id)?.day ?? s.day;
    const ago = s.day - changed;
    return { when: ago <= 0 ? T.today! : ago === 1 ? T.yesterday! : say('daysAgo', { n: String(ago) }), text: say('status') };
  }
  if (kind === 'yesterday') {
    const first = didOn(s, id, s.day - 1)[0];
    return first ? reason('yesterday', 'did', { 활동: first }) : reason('yesterday', 'passed');
  }
  if (kind === 'praise') {
    const up = gradeUp(s, id, R);
    if (up) return reason('week', 'grade', up);
    const monday = s.day - (s.day % 7);
    for (let day = s.day; day >= monday; day--) {
      const job = workToday(s, day).filter((j) => partOf(j, id) && PRACTICE.includes(j.task)).at(-1);
      if (job) return reason('week', 'did', { 활동: activityName(s, job) });
    }
    return reason('lately', 'watched');
  }
  if (kind === 'plan') {
    // 첫 팀 이야기 판은 보내는 말이 「이번 주 일정표」라 이유도 이번 주 일정을 말한다.
    const source = campaign(s) ? contact(s, id, 'plan') : undefined;
    if (source?.startsWith('plan:')) {
      const task = source.split(':')[3]!;
      const name = activityName(s, { id: source, task });
      return name ? reason('week', 'planSet', { 활동: name }) : reason('week', 'planBooked');
    }
    const booked = Object.keys(bookedCalendar(s, Math.floor(s.day / 7) + 1)).length > 0;
    return reason('nextWeek', booked ? 'planBooked' : 'planSoon');
  }
  return null;
}

/** 화면 순서 = 있었던 때 순(오늘 → 다음 주). 전화는 아래 단추라 빠짐. */
const ORDER = ['hi', 'status_ask', 'yesterday', 'praise', 'plan'];
export const reasonOrder = <T extends { id: string }>(kinds: T[]): T[] =>
  kinds.filter((k) => k.id !== 'call').sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
/** 처음에 펴 두는 줄 = 가장 최근의 실제 일. */
export const reasonPick = (ids: string[]): string | undefined =>
  ['status_ask', 'yesterday', 'praise', 'hi', 'plan'].find((id) => ids.includes(id));
