// 실시간 선톡 기록 저장(DEC-152 ①): localStorage `debut-rt`. 게임 저장(`debut-save`) · 지갑(`debut-wallet`)과 따로.
// 엔진(core/realtime-dm.ts)은 시계를 안 읽으므로 지금 시각 · 오늘 날짜는 여기서 만들어 넘긴다. 페이지가 숨겨지면 「나감」, 다시 보이면 「돌아옴」.
import { useEffect } from 'preact/hooks';
import { RULES } from '../core/config';
import { backCheck, deliverDm, markDelivered, parseRt, planLeave, rtAfterReply, type RtRecord } from '../core/realtime-dm';
import type { GameState } from '../core/model';
import type { ChatThread } from '../core/chat-model';
import { todayStr as localDate } from './wallet-store';

const KEY = 'debut-rt';
const store = () => { try { return localStorage; } catch { return null; } };
const read = (): RtRecord => parseRt(store()?.getItem(KEY) ?? null);
const write = (r: RtRecord): void => { try { store()?.setItem(KEY, JSON.stringify(r)); } catch { /* 저장 못 하는 환경이면 이번 창에서만 */ } };

/** 자리를 비움: 선톡이 올 시각을 정해 적음. */
export function rtLeave(): void {
  const r = read();
  planLeave(r, Date.now(), RULES.returnLoop);
  write(r);
}

/** 돌아옴: 도착 시각이 지났고 오늘 몫이 남았으면 LINK에 한 통 넣고 true. 아니면 기록만 정리. */
export function rtBack(st: GameState): boolean {
  const r = read();
  const now = Date.now(), date = localDate();
  const res = backCheck(r, now, date, st.day, RULES);
  if (res === 'none' || res === 'wait') return false;
  if (res === 'drop') { r.plan = null; write(r); return false; }
  const t = deliverDm(st, r.plan!, RULES);
  if (!t) return false; // LINK가 아직 안 열렸거나 방이 닫힘 — 기록을 두고 다음에 다시
  markDelivered(r, date);
  write(r);
  return true;
}

/**
 * 게임을 열 때 한 번(DEC-310): 오래(awayHours 이상) 비웠고 그사이 온 선톡이 있으면 LINK에 넣고 그 연락을 돌려줌. 없으면 null(기록은 rtBack이 정리).
 */
export function rtReturn(st: GameState): { thread: ChatThread; at: number } | null {
  const plan = read().plan;
  if (!plan || Date.now() - plan.leftAt < RULES.returnLoop.awayHours * 3600000) return null;
  const before = new Set(st.chat?.threads.map((t) => t.id));
  if (!rtBack(st)) return null;
  const thread = st.chat?.threads.find((t) => !before.has(t.id) && t.rt && t.status === 'wait');
  return thread ? { thread, at: plan.dueAt } : null;
}

/** 답한 뒤: 빨리 답했으면 호감도 +1(엔진이 따짐). */
export const rtReplied = (st: GameState, threadId: string): boolean => rtAfterReply(st, threadId, Date.now(), RULES);

/** App이 한 번 부름: 열 때 · 다시 보일 때 돌아옴 처리, 숨겨지거나 닫힐 때 나감 처리. 건넸으면 redraw. */
export function useRealtimeDm(st: { current: GameState }, redraw: () => void): void {
  useEffect(() => {
    const back = () => { if (rtBack(st.current)) redraw(); };
    const vis = () => (document.visibilityState === 'hidden' ? rtLeave() : back());
    document.addEventListener('visibilitychange', vis);
    addEventListener('pagehide', rtLeave);
    back();
    return () => { document.removeEventListener('visibilitychange', vis); removeEventListener('pagehide', rtLeave); };
  }, []);
}
