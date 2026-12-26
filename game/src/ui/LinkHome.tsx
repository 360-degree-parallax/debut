import type { GameState } from '../core/model';
import { R } from '../game';
import { linkOpen } from '../core/chat';
import { linkLists } from './link-rooms';
import './link.css';

/** 알림 있는 대화방 + 알림 있는 새 연락(한 방은 한 번만 셈). 미리보기는 읽음이 아니라 숫자가 그대로. */
export const chatTabCount = (s: GameState): number => { const { counts } = linkLists(s); return counts.chats + counts.fresh; };
