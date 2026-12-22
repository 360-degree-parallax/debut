// AI 대화(DEC-146 · 148): 나이 확인(1단계, 자기 신고 · 계정 단위) · 대화권 차감 · 가짜 답 · 호감도 하루 상한. 화면 · 시계 없음.
// 값은 config/rules.json의 aiChat(가안). 보내기 한 번 = sendAi. 지갑(w)과 판(st)은 따로 저장되니 호출하는 쪽이 둘 다 저장함.
import { mockReply } from './aichat-mock';
import { checkSafety, type SafetyCategory } from './aichat-safety';
import { applyChatEffects, absNow, isClosed } from './chat';
import type { Rules } from './config';
import type { GameState } from './model';
import { hashStr } from './rng';
import { chatTotal, spendChat, type Wallet } from './wallet';
import { normalizeManagerAddress } from '../text/link-voice';

export interface AiChatRules { minAgeFreeChat: number; relationDailyCap: number; relationGain: number; maxChars: number; logMax: number; typingMs: number }

/** 저장하는 AI 대화 줄. from = 'manager' | 멤버 id | 'system'(notice). ai = AI가 만든 답. */
export interface AiLine { id: number; at: number; from: string; text: string; ai?: boolean; kind?: 'notice' }
/** GameState.aiChat(선택 칸). gained = 오늘(day) 멤버별로 오른 호감도. */
export interface AiChatState { day: number; gained: Record<string, number>; seq: number; log: Record<string, AiLine[]> }
export const freshAi = (): AiChatState => ({ day: -1, gained: {}, seq: 0, log: {} });
export function ensureAi(st: GameState): AiChatState {
  if (!st.aiChat) st.aiChat = freshAi();
  return st.aiChat;
}
export const aiLog = (st: GameState, member: string): AiLine[] => st.aiChat?.log[member] ?? [];
/** 오늘 이 멤버에게서 이미 오른 양. */
export const gainedToday = (st: GameState, member: string): number => (st.aiChat?.day === st.day ? st.aiChat.gained[member] ?? 0 : 0);

/** 무료 AI 대화를 열어도 되는가: 나이를 밝혔고 기준 이상. */
export const freeChatAllowed = (w: Wallet, R: AiChatRules): boolean => w.age !== null && w.age >= R.minAgeFreeChat;

/** 하루 상한 안에서 실제로 반영할 증가분. 오늘 이미 받은 만큼을 빼고 남은 칸까지만(음수 · 0 입력은 0). */
export function capDaily(gainedToday: number, gain: number, cap: number): number {
  if (!(gain > 0) || !(cap > 0)) return 0;
  return Math.max(0, Math.min(gain, cap - Math.max(0, gainedToday)));
}

/** 나이 신고(만 나이, 0~120 정수). 틀린 값이면 false. 자기 신고라 확인은 하지 않음(1단계). */
export function declareAge(w: Wallet, age: number): boolean {
  if (!Number.isInteger(age) || age < 0 || age > 120) return false;
  w.age = age;
  return true;
}

export type AiGate = 'age' | 'locked' | 'tickets' | 'ok';
/** 입력줄 상태: 나이 안 밝힘 → age · 기준 미만 → locked · 대화권 0 → tickets · 아니면 ok. */
export function aiGate(w: Wallet, R: AiChatRules): AiGate {
  if (w.age === null) return 'age';
  if (!freeChatAllowed(w, R)) return 'locked';
  return chatTotal(w) < 1 ? 'tickets' : 'ok';
}

export type AiSend =
  | { ok: true; replies: string[]; gain: number }
  | { ok: false; why: AiGate | 'empty' | 'long' | 'safety' | 'member'; category?: SafetyCategory };

/** 첫 방 진입 때 AI 고지 줄을 한 번 남김(글은 화면이 data/aichat-ui.json에서). 이미 있으면 아무것도 안 함. */
export function noteNotice(st: GameState, member: string): boolean {
  const a = ensureAi(st);
  const log = (a.log[member] ??= []);
  if (log.some((l) => l.kind === 'notice')) return false;
  log.push({ id: ++a.seq, at: absNow(st), from: 'system', text: '', kind: 'notice' });
  return true;
}

/**
 * 자유 대화 한 번 보내기. 막히면 아무것도 안 바꿈(대화권 · 관계 · 기록). 통과하면 대화권 1(무상분 먼저) → 가짜 답 → 호감도(chemi)를 하루 상한 안에서 올림.
 * 순서: 멤버 · 닫힌 방 → 나이 문 → 빈 글 · 길이 → 안전 거르기 → 대화권. 답을 기다리는 톡이 있는지는 화면이 먼저 봄.
 */
export function sendAi(st: GameState, w: Wallet, member: string, raw: string, date: string, R: Rules): AiSend {
  const C = R.aiChat;
  if (!st.members.some((m) => m.id === member) || isClosed(st, member)) return { ok: false, why: 'member' };
  const gate = aiGate(w, C);
  if (gate === 'age' || gate === 'locked') return { ok: false, why: gate };
  const text = raw.trim();
  if (!text) return { ok: false, why: 'empty' };
  if ([...text].length > C.maxChars) return { ok: false, why: 'long' };
  const category = checkSafety(text);
  if (category) return { ok: false, why: 'safety', category };
  if (gate === 'tickets') return { ok: false, why: 'tickets' };
  if (!spendChat(w, 1, `AI 대화 ${member}`, date, R.wallet)) return { ok: false, why: 'tickets' };
  const a = ensureAi(st);
  if (a.day !== st.day) { a.day = st.day; a.gained = {}; }
  const at = absNow(st);
  const replies = mockReply(member, text, hashStr(`${st.day}:${a.seq}`)).map(normalizeManagerAddress);
  const log = (a.log[member] ??= []);
  log.push({ id: ++a.seq, at, from: 'manager', text });
  for (const t of replies) log.push({ id: ++a.seq, at, from: member, text: t, ai: true });
  if (log.length > C.logMax) log.splice(0, log.length - C.logMax);
  const gain = capDaily(a.gained[member] ?? 0, C.relationGain, C.relationDailyCap);
  if (gain > 0) {
    a.gained[member] = (a.gained[member] ?? 0) + gain;
    applyChatEffects(st, `ai:${member}:${st.day}:${a.seq}`, [member], { 'm.chemi': gain }, R); // chemi = 화면의 「호감도」
  }
  return { ok: true, replies, gain };
}
