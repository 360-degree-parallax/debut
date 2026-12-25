// 며칠 만에 다시 켰을 때의 LINK 문자(07-ideation/return-screen): 상황 고르기 · 문장 채우기. 저장을 바꾸지 않는 순수 함수.
// 일정 이름 · 시각은 HOME이 쓰는 계산(home-slots · studio.draft · slotOrder)을 그대로 씀. 모르는 것은 말하지 않음:
// 문장의 전제나 빈 칸을 하나라도 못 채우면 그 상황을 건너뛰고, 다 안 맞으면 null(호출하는 쪽이 일상 문자).
// 「마지막으로 본 이야기의 주인공」은 저장에 한곳으로 남지 않아 고르지 않음 → 오늘 첫 일정에 나가는 멤버 → 나머지.
import data from '../../data/return-loop.json';
import { render } from '../text/josa';
import { ensureActivity, todaySchedule } from './activity';
import { arrived } from './chat';
import type { Rules } from './config';
import { SLOTS, handActive, slotOrder } from './hand';
import { handSlotName, jobRows, showOf, slotTime } from './home-slots';
import type { GameState, SlotId } from './model';
import { hashStr } from './rng';
import { available, draft, participants, type StudioState } from './studio';
import { taskMinutes } from './tasks';
import { dailyFrom, dailyWeek, jobName } from './week-grid';
import { personalDay } from './week-plan';

export type Situation = 'night' | 'show' | 'empty' | 'exam' | 'rest' | 'amOnly' | 'both';
/** 위에서부터 처음 맞는 것(밤에 멈춘 저장은 「오늘」 문장이 모두 지난 얘기라 night만). */
export const MORNING_ORDER: Situation[] = ['show', 'empty', 'exam', 'rest', 'amOnly', 'both'];
interface Text { open: string; reply: string; say: string }
const TEXTS = (data as unknown as { away: Record<Situation, Record<string, Text>> }).away;

export interface ReturnLine { who: string; situation: Situation; lines: string[]; reply: string; say: string }

/** 「8시」 · 「8시 30분」(12시간). */
export function spokenTime(minute: number): string {
  const h = Math.floor(minute / 60) % 24, m = minute % 60;
  return `${h % 12 || 12}시${m ? ` ${m}분` : ''}`;
}

interface Item { task: string; title: string; minute: number; ids: string[]; show: boolean }
/** 하루의 HOME 두 칸. empty = 이번 주 표를 아직 안 짬, rest = 쉬는 날로 정해진 날, spill = 오전 일이 오후까지 이어짐. */
export interface DayLook { am: Item | null; pm: Item | null; rest: boolean; empty: boolean; spill: boolean }
const NONE: DayLook = { am: null, pm: null, rest: false, empty: false, spill: false };
const RESTS = ['rest_dorm', 'rest_out', 'rest_one', 'sched_rest', 'care_leave'];
const isRest = (x: Item | null) => !!x && RESTS.includes(x.task);
const isPractice = (task: string) => task === 'practice_group' || task.startsWith('train_');
const everyone = (s: GameState, ids: string[]) => (ids.length ? ids : s.members.map((m) => m.id));
const minuteOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const settled = (am: Item | null, pm: Item | null) => [am, pm].every((x) => !x || isRest(x));

/** 손패 칸(회사 일정 HOME)에 잡힌 하루. */
function fromHand(s: GameState, R: Rules): DayLook {
  const item = (slot: SlotId): Item | null => {
    // 빈 칸은 HOME에도 빈 칸(slotOrder는 시작할 때 채워지는 자율 연습을 돌려주므로 먼저 거름)
    const o = s.hand?.slots[slot] ? slotOrder(s, slot, R) : null;
    return o && { task: o.task, title: handSlotName(s, slot, o.task), minute: minuteOf(slotTime(s, R, slot)), ids: everyone(s, participants(s, { task: o.task, approach: o.approach, members: o.members })), show: !!showOf(s, slot) };
  };
  return { ...NONE, am: item('am'), pm: item('pm') };
}

/** 주간표(Studio HOME)의 하루. */
function fromJobs(s: GameState, R: Rules, w: StudioState): DayLook {
  const rows = jobRows(s, R, w.jobs, taskMinutes);
  const item = (slot: SlotId): Item | null => {
    const r = rows.find((x) => x.slot === slot);
    return r ? { task: r.job.task, title: jobName(r.job), minute: r.start, ids: everyone(s, participants(s, r.job)), show: false } : null;
  };
  const am = item('am'), pm = item('pm');
  const spill = rows.filter((x) => x.slot === 'am').reduce((n, x) => n + x.minutes, 0) > R.hand.slotMinutes.am;
  // 확정한 주의 비운 날 · 매니저만 일하는 주말은 쉬는 날. 확정 전의 빈 칸은 모르는 것
  const rest = settled(am, pm) && (w.jobs.length > 0 || !!w.plan || personalDay(s));
  return { am, pm, rest, empty: false, spill };
}

const hasSlots = (s: GameState) => s.hand?.day === s.day && SLOTS.some((x) => s.hand!.slots[x]);

/** 오늘 아침 HOME에 보이는 하루. */
export function today(s: GameState, R: Rules): DayLook {
  if (hasSlots(s)) return fromHand(s, R);
  if (available(s, R)) {
    const w = draft(s, R);
    // 월요일에 이번 주를 아직 안 정했으면 HOME은 주간표(HomeStudio · MondayWeek)라 오늘 일정이 없음
    if (dailyFrom(s) && s.firstWeek08 && s.day % 7 === 0 && !w.plan && !w.receipts.length) {
      const booked = Object.keys(w.calendar).length + Object.keys(w.afternoons ?? {}).length;
      return { ...NONE, empty: !booked };
    }
    return fromJobs(s, R, w);
  }
  return { ...NONE, rest: s.activity?.phase === 'live' && !!s.activity.sched[s.day]?.rest };
}

/** 앞날(내일 이후)의 아침에 HOME에 보일 하루. 정해진 것(회사 고정 일정 · 확정한 주)만, 나머지는 빈 값. 저장은 복제본만 씀. */
export function dayAhead(s: GameState, R: Rules, day: number): DayLook {
  const c = structuredClone(s);
  Object.assign(c, { day, minute: R.dayStartMinute, phase: 'morning', queue: [], running: null });
  if (c.hand) Object.assign(c.hand, { day, slots: { am: null, pm: null } });
  if (c.activity) {
    ensureActivity(c, R);
    const sc = todaySchedule(c, R);
    if (sc.am || sc.pm) {
      if (!c.hand) return NONE;
      for (const slot of SLOTS) {
        const it = sc[slot];
        if (it) c.hand.slots[slot] = { type: 'fixed', task: it.task, approach: it.approach, members: it.members, time: it.time, label: it.label };
      }
      return fromHand(c, R);
    }
    if (sc.rest) return { ...NONE, rest: true };
  }
  const fixed4 = c.opening?.flow === 'fixed4' && handActive(c, R);
  if (!fixed4 || !c.studio?.plan || c.studio.week !== Math.floor(day / 7)) return NONE;
  return fromJobs(c, R, draft(c, R));
}

/** 쉬는 날 뒤에 처음 잡혀 있는 일정 이름(일주일 안). */
function nextTitle(s: GameState, R: Rules): string {
  for (let d = s.day + 1; d <= s.day + 7; d++) {
    const look = dayAhead(s, R, d);
    const x = [look.am, look.pm].find((i) => i && !isRest(i));
    if (x) return x.title;
  }
  return '';
}

/** 그 상황을 그 멤버가 말할 때 채울 값. 전제가 안 맞으면 null. */
function premise(s: GameState, R: Rules, kind: Situation, who: string, look: DayLook): Record<string, string> | null {
  const cp = s.checkpoint;
  const left = cp.done ? 0 : cp.day - s.day;
  const exam: Record<string, string> = left >= 1 ? { 평가: cp.name, n: String(left) } : {};
  const { am, pm } = look;
  const first = [am, pm].find((x) => x && !isRest(x));
  const mine = (x: Item | null | undefined): x is Item => !!x && !isRest(x) && x.ids.includes(who);
  const at = (x: Item) => ({ 시각: spokenTime(x.minute), 일정: x.title });
  switch (kind) {
    case 'night': return mine(first) ? at(first) : null; // look = 내일
    case 'show': { const x = [am, pm].find((i) => i?.show); return x ? at(x) : null; }
    case 'empty': return look.empty ? exam : null;
    case 'exam': return left >= 1 && left <= 7 && mine(first) ? { ...exam, ...at(first) } : null;
    case 'rest': return look.rest ? { '다음 일정': nextTitle(s, R) } : null;
    case 'amOnly': {
      if (!mine(am) || pm || look.spill || !isPractice(am.task)) return null;
      if (dailyWeek(s) && s.day % 7 !== 4) return null; // 확정한 주는 금요일 빈칸 말고는 못 바꿈(DEC-197) → 「지금 넣을게」가 틀린 말이 됨
      if (who !== 'T01' && am.ids.length < 2) return null; // 「애들」 · 「저희」
      if (who === 'T20' && (s.members.length !== 4 || am.ids.length !== 4)) return null; // 「넷이」
      return at(am);
    }
    case 'both': return mine(am) && mine(pm) && am.title !== pm.title ? // 같은 일이 이어지면 「A이고 오후에는 A」가 됨
      { ...at(am), 전: am.title, 후: pm.title } : null;
  }
}

/** 문자를 보낼 수 있는 멤버: 글이 있고, 방이 열려 있고, 답을 기다리는 대화가 없음. 오늘 첫 일정에 나가는 사람 먼저. */
function senders(s: GameState, look: DayLook, seed: number): string[] {
  const free = s.members.map((m) => m.id).filter((id) => s.chat?.closed[id] === undefined
    && !s.chat?.threads.some((t) => t.room === id && t.status === 'wait' && arrived(s, t)));
  const turn = (ids: string[]) => (ids.length ? [...ids.slice(seed % ids.length), ...ids.slice(0, seed % ids.length)] : ids);
  const going = [look.am, look.pm].find((x) => x && !isRest(x))?.ids ?? [];
  return [...turn(free.filter((id) => going.includes(id))), ...turn(free.filter((id) => !going.includes(id)))];
}

/** 상황 문자 한 통. 아침 준비 · 밤에만. seed = 같은 값이면 같은 멤버. */
export function returnLine(s: GameState, R: Rules, seed: string): ReturnLine | null {
  if (s.phase !== 'morning' && s.phase !== 'night') return null;
  const night = s.phase === 'night';
  const look = night ? dayAhead(s, R, s.day + 1) : today(s, R);
  const order = senders(s, look, hashStr(`rt:who:${seed}`));
  for (const situation of night ? ['night' as const] : MORNING_ORDER) {
    for (const who of order) {
      const text = TEXTS[situation][who];
      const vars = text && premise(s, R, situation, who, look);
      if (!vars) continue;
      const open = render(text.open, vars);
      if (open) return { who, situation, lines: open.split('|'), reply: text.reply, say: text.say };
    }
  }
  return null;
}
