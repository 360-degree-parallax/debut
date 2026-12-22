import type { GameState } from '../core/model';
import { paidMode } from './edition-store';
import { useWallet } from './wallet-store';
import { chatTotal } from '../core/wallet';
import { requestMePage } from './me-nav';
import { R } from '../game';
import { linkOpen } from '../core/chat';
import { linkLists } from './link-rooms';
import './link.css';

/** 대화권 남은 장수(#105). */
export function LinkTickets({ s }: { s: GameState }) {
  return paidMode() ? null : <TicketCount s={s} />; // 유료판은 대화권이 없음
}
function TicketCount({ s }: { s: GameState }) {
  const tickets=chatTotal(useWallet());
  return <button class="link-tickets" disabled={!linkOpen(s,R)} onClick={()=>requestMePage('tickets')}>{linkOpen(s,R)?'대화권 '+tickets.toLocaleString('ko-KR')+'장　›':'LINK 잠김'}</button>;
}

/** 알림 있는 대화방 + 알림 있는 새 연락(한 방은 한 번만 셈). 미리보기는 읽음이 아니라 숫자가 그대로. */
export const chatTabCount = (s: GameState): number => { const { counts } = linkLists(s); return counts.chats + counts.fresh; };
