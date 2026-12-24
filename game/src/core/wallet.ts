// 계정 지갑(DEC-139): 스토리 재화 · 대화권 · 영구 해금. GameState와 따로 — 새 판을 시작해도 남는다.
// 엔진은 시계 · 브라우저 API를 읽지 않는다. 날짜(YYYY-MM-DD)는 화면이 넘긴다. 저장은 화면 쪽(ui/wallet-store.ts).
// 값은 config/rules.json의 wallet(전부 가안, 대화권 묶음만 확정).

export interface Pack { id: string; price: number; amount: number; bonus: number }
export interface WalletRules {
  logMax: number;
  storyPacks: Pack[];
  chatPacks: Pack[];
  /** price null = 미정(DEC-049). */
  speedUnlock: { id: string; price: number | null };
  linkImageCost: number;
}

export type LogKind = 'story' | 'storyPaid' | 'chat' | 'chatFree' | 'unlock' | 'spend' | 'spendChat';
export interface WalletLog { at: string; kind: LogKind; amount: number; why: string }
export interface Wallet {
  version: 2;
  /** 무료분 스토리 재화(이벤트). */
  story: number;
  /** 유료분 스토리 재화(구매) — 따로 셈. */
  storyPaid: number;
  /** 무상 대화권(환불 대상 아님). */
  chatFree: number;
  /** 유상 대화권(구매, V5 장 수). */
  chat: number;
  speed?: 1 | 2 | 3;
  /** 자기 신고 나이(만, 계정 단위). null = 아직 안 밝힘(DEC-146). */
  age: number | null;
  unlocks: string[];
  log: WalletLog[];
}

export const WALLET_VERSION = 2 as const;

export const newWallet = (): Wallet => ({ version: WALLET_VERSION, speed: 1, story: 0, storyPaid: 0, chatFree: 0, chat: 0, age: null, unlocks: [], log: [] });

/** 스토리 재화 합(무료 + 유료). */
export const storyTotal = (w: Wallet) => w.story + w.storyPaid;
/** 대화권 합(무상 + 유상). */
export const chatTotal = (w: Wallet) => w.chatFree + w.chat;

function note(w: Wallet, R: WalletRules, at: string, kind: LogKind, amount: number, why: string) {
  w.log.push({ at, kind, amount, why });
  if (w.log.length > R.logMax) w.log.splice(0, w.log.length - R.logMax);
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

// 배속은 영구 해금(별도 상품)만(DEC-188). 유료판은 누구나(core/edition.ts).
export const canSpeedUp = (w: Wallet, R: WalletRules) => w.unlocks.includes(R.speedUnlock.id);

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
    if (j.version !== WALLET_VERSION || !Array.isArray(j.log) || !Array.isArray(j.unlocks)) return newWallet();
    const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
    const age = typeof j.age === 'number' && Number.isInteger(j.age) && j.age >= 0 && j.age <= 120 ? j.age : null;
    return { ...newWallet(), story: num(j.story), storyPaid: num(j.storyPaid), chatFree: num(j.chatFree), chat: num(j.chat), age,
      speed: j.speed === 2 || j.speed === 3 ? j.speed : 1,
      unlocks: j.unlocks.filter((x) => typeof x === 'string'), log: j.log.slice(-200).filter((e) => e && typeof e.why === 'string') };
  } catch { return newWallet(); }
}
