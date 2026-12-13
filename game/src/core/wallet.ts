// 계정 지갑(DEC-139): 스토리 재화 · 대화권 · 영구 해금 · 출석. GameState와 따로 — 새 판을 시작해도 남는다.
// 엔진은 시계 · 브라우저 API를 읽지 않는다. 날짜(YYYY-MM-DD)는 화면이 넘긴다. 저장은 화면 쪽(ui/wallet-store.ts).
// 값은 config/rules.json의 wallet(전부 가안, 대화권 묶음만 확정).

export interface Pack { id: string; price: number; amount: number; bonus: number }
export interface WalletRules {
  dailyStory: number;
  milestoneDays: number[];
  milestoneStory: number;
  lastDayStory: number;
  milestoneChatDay: number;
  milestoneChat: number;
  /** 연속 출석 보너스: [연속 1일, 2일, …, 5일]. 5일을 넘으면 마지막 값 그대로(DEC-144). */
  streakStory: number[];
  logMax: number;
  storyPacks: Pack[];
  chatPacks: Pack[];
  /** price null = 미정(DEC-049). */
  speedUnlock: { id: string; price: number | null };
  linkImageCost: number;
}

export type LogKind = 'story' | 'storyPaid' | 'chat' | 'unlock' | 'spend' | 'attend';
export interface WalletLog { at: string; kind: LogKind; amount: number; why: string }
export interface Attend { month: string; days: number[]; last: string | null; streak: number }
export interface Wallet {
  version: 1;
  /** 무료분 스토리 재화(출석 · 이벤트). */
  story: number;
  /** 유료분 스토리 재화(구매) — 따로 셈. */
  storyPaid: number;
  /** 대화권(V5 장 수). */
  chat: number;
  unlocks: string[];
  attend: Attend;
  log: WalletLog[];
}

export const WALLET_VERSION = 1 as const;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export const newWallet = (): Wallet => ({ version: WALLET_VERSION, story: 0, storyPaid: 0, chat: 0, unlocks: [], attend: { month: '', days: [], last: null, streak: 0 }, log: [] });

/** 스토리 재화 합(무료 + 유료). */
export const storyTotal = (w: Wallet) => w.story + w.storyPaid;

function parts(date: string): { y: number; m: number; d: number } {
  const x = DATE.exec(date);
  if (!x) throw new Error(`날짜 모양이 틀림: ${date}`);
  return { y: Number(x[1]), m: Number(x[2]), d: Number(x[3]) };
}
export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** 0 = 일요일. */
export const weekdayOf = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
const dayNo = (date: string) => { const { y, m, d } = parts(date); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };

function note(w: Wallet, R: WalletRules, at: string, kind: LogKind, amount: number, why: string) {
  w.log.push({ at, kind, amount, why });
  if (w.log.length > R.logMax) w.log.splice(0, w.log.length - R.logMax);
}

export interface Reward { story: number; chat: number; /** 그중 연속 출석 보너스(출석할 때만, 달력 칸엔 0). */ streak?: number }
/** 그 달 날짜 하나의 출석 보상. 마일스톤 · 마지막 날 보너스는 겹치면 더함. */
export function rewardOf(day: number, daysInMo: number, R: WalletRules): Reward {
  let story = R.dailyStory;
  if (R.milestoneDays.includes(day)) story += R.milestoneStory;
  if (day === daysInMo) story += R.lastDayStory;
  return { story, chat: day === R.milestoneChatDay ? R.milestoneChat : 0 };
}

/** 연속 n일째 보너스(5일까지 오르고 그 뒤는 5일 값). */
export function streakBonus(streak: number, R: WalletRules): number {
  const t = R.streakStory;
  return streak <= 0 || !t.length ? 0 : t[Math.min(streak, t.length) - 1]!;
}
export interface AttendCell { day: number; reward: Reward; milestone: boolean; last: boolean; checked: boolean; today: boolean; missed: boolean }
export interface AttendView {
  month: string;
  year: number;
  monthNo: number;
  daysInMonth: number;
  /** 1일의 요일(0 = 일). 달력 앞 빈 칸 수. */
  firstWeekday: number;
  today: number;
  todayDone: boolean;
  checkedCount: number;
  streak: number;
  cells: AttendCell[];
}

/** 달력 데이터. 지갑을 바꾸지 않는다(달이 바뀌었으면 이번 달은 체크 없음으로 봄). */
export function attendState(w: Wallet, date: string, R: WalletRules): AttendView {
  const { y, m, d } = parts(date);
  const month = date.slice(0, 7);
  const n = daysInMonth(y, m);
  const days = w.attend.month === month ? w.attend.days : [];
  const cells: AttendCell[] = [];
  for (let day = 1; day <= n; day++) {
    const checked = days.includes(day);
    cells.push({ day, reward: rewardOf(day, n, R), milestone: R.milestoneDays.includes(day), last: day === n, checked, today: day === d, missed: day < d && !checked });
  }
  // 이어 온 날(어제 체크했으면 오늘도 이어짐). 오늘 아직 안 했어도 어제가 마지막이면 그대로 보임
  const gap = w.attend.last ? dayNo(date) - dayNo(w.attend.last) : Infinity;
  return { month, year: y, monthNo: m, daysInMonth: n, firstWeekday: weekdayOf(y, m, 1), today: d, todayDone: days.includes(d), checkedCount: days.length, streak: gap <= 1 ? w.attend.streak : 0, cells };
}

export type CheckIn = { ok: true; reward: Reward } | { ok: false; why: 'already' | 'past' };

/** 오늘 출석. 하루 한 번, 빠진 날은 채우지 않음, 달이 바뀌면 그 달 체크를 비움. */
export function checkIn(w: Wallet, date: string, R: WalletRules): CheckIn {
  const { y, m, d } = parts(date);
  const month = date.slice(0, 7);
  if (w.attend.last && date < w.attend.last) return { ok: false, why: 'past' }; // 기기 시계가 거꾸로 간 경우
  if (w.attend.month === month && w.attend.days.includes(d)) return { ok: false, why: 'already' };
  if (w.attend.month !== month) w.attend.days = [];
  w.attend.month = month;
  w.attend.streak = w.attend.last && dayNo(date) - dayNo(w.attend.last) === 1 ? w.attend.streak + 1 : 1;
  w.attend.days.push(d);
  w.attend.days.sort((a, b) => a - b);
  w.attend.last = date;
  const base = rewardOf(d, daysInMonth(y, m), R);
  const bonus = streakBonus(w.attend.streak, R);
  const reward: Reward = { ...base, story: base.story + bonus, streak: bonus };
  w.story += reward.story;
  note(w, R, date, 'attend', reward.story, `출석 ${d}일`);
  if (reward.chat) { w.chat += reward.chat; note(w, R, date, 'chat', reward.chat, `출석 ${d}일`); }
  return { ok: true, reward };
}

/** 스토리 재화를 쓴다: 무료분을 먼저, 모자라면 유료분. 모자라면 아무것도 바꾸지 않고 false. */
export function spendStory(w: Wallet, n: number, why: string, date: string, R: WalletRules): boolean {
  if (!Number.isInteger(n) || n <= 0 || n > storyTotal(w)) return false;
  const free = Math.min(w.story, n);
  w.story -= free;
  w.storyPaid -= n - free;
  note(w, R, date, 'spend', -n, why);
  return true;
}

/** 재화를 더함(시험 · 나중에 결제가 붙는 자리). kind: story = 무료분, storyPaid = 유료분, chat = 대화권. */
export function grant(w: Wallet, kind: 'story' | 'storyPaid' | 'chat', n: number, why: string, date: string, R: WalletRules): boolean {
  if (!Number.isInteger(n) || n <= 0) return false;
  w[kind] += n;
  note(w, R, date, kind, n, why);
  return true;
}

/** 영구 해금(속도 같은 것). 이미 있으면 false. */
export function unlock(w: Wallet, id: string, why: string, date: string, R: WalletRules): boolean {
  if (w.unlocks.includes(id)) return false;
  w.unlocks.push(id);
  note(w, R, date, 'unlock', 0, `${id} · ${why}`);
  return true;
}
export const hasUnlock = (w: Wallet, id: string) => w.unlocks.includes(id);

/** 저장 글 → 지갑. 모양이 틀리면 새 지갑(저장 호환은 배포 전까지 풀어 둠). */
export function parseWallet(text: string | null): Wallet {
  if (!text) return newWallet();
  try {
    const j = JSON.parse(text) as Partial<Wallet>;
    if (j.version !== WALLET_VERSION || !j.attend || !Array.isArray(j.attend.days) || !Array.isArray(j.log) || !Array.isArray(j.unlocks)) return newWallet();
    const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
    return { ...newWallet(), story: num(j.story), storyPaid: num(j.storyPaid), chat: num(j.chat), unlocks: j.unlocks.filter((x) => typeof x === 'string'), attend: { month: String(j.attend.month ?? ''), days: j.attend.days.filter((x) => Number.isInteger(x)), last: j.attend.last ?? null, streak: num(j.attend.streak) }, log: j.log.slice(-200).filter((e) => e && typeof e.why === 'string') };
  } catch { return newWallet(); }
}
