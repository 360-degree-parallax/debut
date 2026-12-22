// 계정 지갑(DEC-139): 스토리 재화 · 대화권 · 영구 해금 · 출석 도장(DEC-187: 보상은 활력뿐). GameState와 따로 — 새 판을 시작해도 남는다.
// 엔진은 시계 · 브라우저 API를 읽지 않는다. 날짜(YYYY-MM-DD)는 화면이 넘긴다. 저장은 화면 쪽(ui/wallet-store.ts).
// 값은 config/rules.json의 wallet(전부 가안, 대화권 묶음만 확정).

export interface Pack { id: string; price: number; amount: number; bonus: number }
export type Tier = 'silver' | 'gold';
export interface WalletRules {
  goldPass: { price: number; buy: number; daily: number };
  /** 출석 도장 보상(DEC-187): 누적 도장 1~7번째 활력, 7번째 뒤 처음으로. 7번째 값은 합계(1 + 3이 아님). */
  stampVigor: number[];
  /** 출석 광고 자리의 가짜 기다림 초(화면이 씀. 엔진은 광고를 모름). */
  adStubSeconds: number;
  logMax: number;
  storyPacks: Pack[];
  chatPacks: Pack[];
  /** price null = 미정(DEC-049). */
  speedUnlock: { id: string; price: number | null };
  linkImageCost: number;
  /** 매니저 패스(DEC-145). passLaunchDate null = 출시가 꺼짐. */
  passDays: number;
  passPrice: number;
  passLaunchPrice: number;
  passLaunchDate: string | null;
  passLaunchDays: number;
  passBuyChat: number;
  passDailyChat: number;
}

export type LogKind = 'story' | 'storyPaid' | 'chat' | 'chatFree' | 'unlock' | 'spend' | 'spendChat' | 'attend' | 'pass';
export interface WalletLog { at: string; kind: LogKind; amount: number; why: string }
/** count = 지금까지 받은 도장 수(누적, 빠진 날이 있어도 줄지 않음). last = 마지막으로 받은 날. */
export interface Attend { count: number; last: string | null }
export interface Wallet {
  version: 2;
  /** 무료분 스토리 재화(출석 · 이벤트). */
  story: number;
  /** 유료분 스토리 재화(구매) — 따로 셈. */
  storyPaid: number;
  /** 무상 대화권(패스 보너스 — 환불 대상 아님). */
  chatFree: number;
  /** 유상 대화권(구매, V5 장 수). */
  chat: number;
  /** 매니저 패스. until = 마지막으로 켜진 날(포함). lastClaim = 일일 대화권을 받은 날. launchUsed = 출시가를 이미 썼는지. */
  speed?: 1 | 2 | 3;
  pass: { tier?: Tier; until: string | null; lastClaim: string | null; launchUsed: boolean };
  /** 자기 신고 나이(만, 계정 단위). null = 아직 안 밝힘(DEC-146). */
  age: number | null;
  unlocks: string[];
  attend: Attend;
  log: WalletLog[];
}

export const WALLET_VERSION = 2 as const;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export const newWallet = (): Wallet => ({ version: WALLET_VERSION, speed: 1, story: 0, storyPaid: 0, chatFree: 0, chat: 0, pass: { until: null, lastClaim: null, launchUsed: false }, age: null, unlocks: [], attend: { count: 0, last: null }, log: [] });

/** 스토리 재화 합(무료 + 유료). */
export const storyTotal = (w: Wallet) => w.story + w.storyPaid;
/** 대화권 합(무상 + 유상). */
export const chatTotal = (w: Wallet) => w.chatFree + w.chat;

function parts(date: string): { y: number; m: number; d: number } {
  const x = DATE.exec(date);
  if (!x) throw new Error(`날짜 모양이 틀림: ${date}`);
  return { y: Number(x[1]), m: Number(x[2]), d: Number(x[3]) };
}
const dayNo = (date: string) => { const { y, m, d } = parts(date); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };

function note(w: Wallet, R: WalletRules, at: string, kind: LogKind, amount: number, why: string) {
  w.log.push({ at, kind, amount, why });
  if (w.log.length > R.logMax) w.log.splice(0, w.log.length - R.logMax);
}

/** 도장 n번째(1부터, 7을 넘으면 처음으로)에 받는 활력. */
export const stampReward = (n: number, R: WalletRules): number => R.stampVigor[(Math.max(1, n) - 1) % R.stampVigor.length]!;
/** 누적 도장 수 → 판 위 칸 번호(1~7). 0이면 0. */
const slotOf = (count: number, R: WalletRules) => (count <= 0 ? 0 : ((count - 1) % R.stampVigor.length) + 1);

export interface AttendCell { n: number; vigor: number; state: 'done' | 'today' | 'next' }
export interface AttendView {
  todayDone: boolean;
  /** 판에 찍힌 도장 수(0~7). 오늘 받았으면 오늘 도장까지, 안 받았으면 이어 가는 만큼(7번째를 받은 날은 7, 다음 날은 0). */
  stamps: number;
  /** 오늘 받을 도장 번호(1~7). 이미 받았으면 오늘 받은 번호. */
  today: number;
  /** 오늘 받을(받은) 활력. */
  vigor: number;
  /** 지금까지 받은 도장 수. */
  count: number;
  cells: AttendCell[];
}

/** 도장 판 데이터. 지갑을 바꾸지 않는다. 날짜는 오늘 받았는지 볼 때만 씀. */
export function attendState(w: Wallet, date: string, R: WalletRules): AttendView {
  const todayDone = w.attend.last === date;
  const len = R.stampVigor.length;
  const stamps = todayDone ? slotOf(w.attend.count, R) : w.attend.count % len;
  const today = todayDone ? stamps : stamps + 1;
  const cells: AttendCell[] = R.stampVigor.map((vigor, i) => ({ n: i + 1, vigor, state: i + 1 <= stamps ? 'done' : i + 1 === today ? 'today' : 'next' }));
  return { todayDone, stamps, today, vigor: stampReward(today, R), count: w.attend.count, cells };
}

export interface Stamp { stamp: number; vigor: number }
export type CheckIn = { ok: true; reward: Stamp } | { ok: false; why: 'already' | 'past' };

/**
 * 오늘 도장 한 개(DEC-187). 광고는 화면이 먼저 보여 주고 패스가 있으면 건너뜀 — 엔진은 모름.
 * 하루 한 번, 빠진 날이 있어도 도장은 줄지 않고 이어짐. 활력은 지갑 밖(vigor-store)에 있어, 받은 양만 돌려주고 올리는 일은 부른 쪽이 함.
 */
export function checkIn(w: Wallet, date: string, R: WalletRules): CheckIn {
  parts(date);
  if (w.attend.last && date < w.attend.last) return { ok: false, why: 'past' }; // 기기 시계가 거꾸로 간 경우
  if (w.attend.last === date) return { ok: false, why: 'already' };
  w.attend.count += 1;
  w.attend.last = date;
  const stamp = slotOf(w.attend.count, R);
  const vigor = stampReward(stamp, R);
  note(w, R, date, 'attend', vigor, `출석 도장 ${stamp}번째 · 활력 +${vigor}`);
  return { ok: true, reward: { stamp, vigor } };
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

/** 대화권을 쓴다: 무상분을 먼저, 모자라면 유상분. 모자라면 아무것도 바꾸지 않고 false. */
export function spendChat(w: Wallet, n: number, why: string, date: string, R: WalletRules): boolean {
  if (!Number.isInteger(n) || n <= 0 || n > chatTotal(w)) return false;
  const free = Math.min(w.chatFree, n);
  w.chatFree -= free;
  w.chat -= n - free;
  note(w, R, date, 'spendChat', -n, why);
  return true;
}

/** 재화를 더함(시험 · 나중에 결제가 붙는 자리). kind: story = 무료분, storyPaid = 유료분, chat = 유상 대화권, chatFree = 무상 대화권. */
export function grant(w: Wallet, kind: 'story' | 'storyPaid' | 'chat' | 'chatFree', n: number, why: string, date: string, R: WalletRules): boolean {
  if (!Number.isInteger(n) || n <= 0) return false;
  w[kind] += n;
  note(w, R, date, kind, n, why);
  return true;
}

function addDays(date: string, n: number): string {
  const { y, m, d } = parts(date);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  const p = (x: number) => String(x).padStart(2, '0');
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}`;
}

// ── 매니저 패스(DEC-145). 패스 대화권(구매 즉시 · 일일)은 전부 무상(chatFree): 보너스라 환불 대상이 아님.
/** 그날 패스가 켜져 있는가(until 날짜 포함). */
export const passActive = (w: Wallet, date: string) => w.pass.until !== null && date <= w.pass.until;
/** 남은 일수(오늘 포함). 꺼져 있으면 0. */
export const passDaysLeft = (w: Wallet, date: string) => (passActive(w, date) ? dayNo(w.pass.until!) - dayNo(date) + 1 : 0);
/** 출시가 구간인가: 출시일이 정해졌고, 그 뒤 passLaunchDays일 안이고, 이 계정이 아직 안 썼음. */
export const launchOpen = (w: Wallet, date: string, R: WalletRules) =>
  R.passLaunchDate !== null && !w.pass.launchUsed && date >= R.passLaunchDate && date < addDays(R.passLaunchDate, R.passLaunchDays);
/** 지금 사면 내는 값(원). */
export const passPrice = (w: Wallet, date: string, R: WalletRules) => (launchOpen(w, date, R) ? R.passLaunchPrice : R.passPrice);

export function passOffer(w: Wallet, date: string, R: WalletRules, tier: Tier) {
  const offer = tier === 'gold' ? R.goldPass :
    { price: passPrice(w,date,R), buy: R.passBuyChat, daily: R.passDailyChat };
  return { ...offer, total: offer.buy + R.passDays * offer.daily };
}

// 기존 단일 패스는 만료 전까지 종전 활력 상한을 유지한다.
export const boostedCap = (w: Wallet, date: string) => passActive(w,date) && w.pass.tier !== 'silver';
export const canSpeedUp = (w: Wallet, _date: string, R: WalletRules) =>
  w.unlocks.includes(R.speedUnlock.id); // DEC-188: 패스에는 배속이 없음. 영구 해금(별도 상품)만

export function buyPass(w: Wallet, date: string, R: WalletRules, tier: Tier = 'silver') {
  const active = passActive(w,date);
  if (active && (w.pass.tier ?? 'silver') !== tier) throw new Error('이용 중에는 다른 등급으로 연장할 수 없습니다.');
  const launch = tier === 'silver' && launchOpen(w,date,R);
  const { price, buy } = passOffer(w,date,R,tier);
  const from = active ? addDays(w.pass.until!, 1) : date;
  w.pass.until = addDays(from, R.passDays - 1);
  if (!active) w.pass.tier = tier;
  if (launch) w.pass.launchUsed = true;
  // 즉시분과 일일분은 별개. 연장 시에도 오늘 받은 일일분 기록을 유지한다.
  w.chatFree += buy;
  note(w,R,date,'pass',buy,tier === 'gold' ? '골드 매니저 패스 구매' : '실버 매니저 패스 구매');
  return { price, launch };
}

export function dailyDue(w: Wallet, date: string, R: WalletRules) {
  if (!passActive(w,date) || (w.pass.lastClaim && w.pass.lastClaim >= date)) return 0;
  return w.pass.tier === 'gold' ? R.goldPass.daily : R.passDailyChat;
}

/** 오늘 출석으로 받을 것: 도장 판 + 활력. 패스 일일 대화권은 스토어에서 따로 받음(출석과 묶지 않음). */
export function attendancePreview(w: Wallet, date: string, R: WalletRules) {
  const view = attendState(w, date, R);
  return { view, vigor: view.todayDone ? 0 : view.vigor, stamp: view.today };
}

/** 패스 일일 대화권: 켜진 날 접속해 아직 안 받았으면 한 번. 받은 양(못 받으면 0). */
export function claimPass(w: Wallet, date: string, R: WalletRules): number {
  const amount = dailyDue(w,date,R);
  if (!amount) return 0;
  w.pass.lastClaim = date;
  w.chatFree += amount;
  note(w,R,date,'pass',amount,'매니저 패스 일일');
  return amount;
}

/** 영구 해금(속도 같은 것). 이미 있으면 false. */
export function unlock(w: Wallet, id: string, why: string, date: string, R: WalletRules): boolean {
  if (w.unlocks.includes(id)) return false;
  w.unlocks.push(id);
  note(w, R, date, 'unlock', 0, `${id} · ${why}`);
  return true;
}
export const hasUnlock = (w: Wallet, id: string) => w.unlocks.includes(id);

/** 저장된 출석 칸 → 안전한 값. 없거나 모양이 틀리면 0(지갑을 지우지 않음). 도장이 없는데 날짜만 있으면 날짜도 비움. */
function attendOf(x: unknown): Attend {
  const a = (x && typeof x === 'object' ? x : {}) as Partial<Attend>;
  const count = typeof a.count === 'number' && Number.isFinite(a.count) && a.count >= 0 ? Math.floor(a.count) : 0;
  return { count, last: count > 0 && typeof a.last === 'string' && DATE.test(a.last) ? a.last : null };
}

/** 저장 글 → 지갑. 모양이 틀리면 새 지갑(저장 호환은 배포 전까지 풀어 둠). */
export function parseWallet(text: string | null): Wallet {
  if (!text) return newWallet();
  try {
    const j = JSON.parse(text) as Partial<Wallet>;
    if (j.version !== WALLET_VERSION || !Array.isArray(j.log) || !Array.isArray(j.unlocks)) return newWallet();
    const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
    const str = (x: unknown) => (typeof x === 'string' && DATE.test(x) ? x : null);
    const age = typeof j.age === 'number' && Number.isInteger(j.age) && j.age >= 0 && j.age <= 120 ? j.age : null;
    return { ...newWallet(), story: num(j.story), storyPaid: num(j.storyPaid), chatFree: num(j.chatFree), chat: num(j.chat), age,
      speed: j.speed === 2 || j.speed === 3 ? j.speed : 1,
      pass: { tier: j.pass?.tier === 'gold' || j.pass?.tier === 'silver' ? j.pass.tier : undefined, until: str(j.pass?.until), lastClaim: str(j.pass?.lastClaim), launchUsed: j.pass?.launchUsed === true }, unlocks: j.unlocks.filter((x) => typeof x === 'string'), attend: attendOf(j.attend), log: j.log.slice(-200).filter((e) => e && typeof e.why === 'string') };
  } catch { return newWallet(); }
}
