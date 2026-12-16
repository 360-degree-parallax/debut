import { LinkGallery } from './LinkGallery';
import { type useTabs } from './kit';
// LINK 첫 화면(위 탭 셋: 친구 · 대화 · 새 연락). 배치만 메신저 연애 게임식 — 그림 · 아이콘 · 색 · 글씨는 우리 것.
// 친구 = 둥근 프사 · 관계 단계 아이콘 · 이름 · 오른쪽 상태 메시지 말풍선(비면 말풍선 없음). 대화 = 마지막 말 한 줄 · 안 읽음 빨간 원. 새 연락 = 잡연락 · 처음 온 바깥 인물.
// 숨김 값은 안 씀(관계는 단계 아이콘만). 글은 data/chat.json profiles.ui(자리글 → Codex).
import type { ComponentChildren } from 'preact';
import type { GameState } from '../core/model';
import {useWallet} from './wallet-store';
import {chatTotal} from '../core/wallet';
import {requestMePage} from './me-nav';
import {R} from '../game';
import { CHAT,linkOpen } from '../core/chat';
import { linkLists, type RoomItem } from './link-rooms';
import { Pfp, StageIcon } from './Pfp';
import './link.css';

const UI = CHAT.profiles.ui as Record<string, string | Record<string, string>>;
const TABS = UI.tabs as Record<string, string>;
export type LinkTab = 'friends' | 'chats' | 'fresh';

const redN = (r: RoomItem): number => (r.badge?.kind === 'action' ? r.badge.n : r.unread);

function Count({ n }: { n: number }) {
  return n > 0 ? <i class="bn lk-cnt" aria-label={`${n}개`}>{n > 9 ? '9+' : n}</i> : null;
}

/** 대화권 남은 장수(#105). LINK 제목 줄 오른쪽에 둬 탭 위치(위에서 140px)를 지킴. */
export function LinkTickets({ s }: { s: GameState }) {
  const tickets=chatTotal(useWallet());
  return <button class="link-tickets" disabled={!linkOpen(s,R)} onClick={()=>requestMePage('tickets')}>{linkOpen(s,R)?'대화권 '+tickets.toLocaleString('ko-KR')+'장　›':'LINK 잠김'}</button>;
}

export function LinkTabs({ s, tabProps }: { s: GameState; tabProps: ReturnType<typeof useTabs<LinkTab>>["button"] }) {
  const { counts } = linkLists(s);
  const n: Record<LinkTab, number> = { friends: 0, chats: counts.chats, fresh: counts.fresh };
  return (
    <nav class="lk-tabs" role="tablist" aria-label="LINK">
      {(['friends', 'chats', 'fresh'] as LinkTab[]).map((t) => {
        const props=tabProps(t);
        return <button key={t} {...props} class={props['aria-selected'] ? 'on' : ''} data-lk-tab={t}>
          <span>{TABS[t]}</span><Count n={n[t]} />
        </button>;
      })}
    </nav>
  );
}

/** 친구 줄: 프사 · 단계 아이콘 · 이름 · 오른쪽 상태 말풍선 */
function FriendRow({ r, open }: { r: RoomItem; open: () => void }) {
  const member = r.kind === 'member';
  return (
    <li>
      <button class="lk-friend" data-room={r.id} data-friend={r.id} onClick={open}>
        <Pfp link who={r.id} photo={r.photo} kind={r.kind} ring={member && r.changed} name={r.name} />
        <span class="lk-fname">{member && <StageIcon stage={r.stage} />}<b>{r.name}</b></span>
        {member && r.status ? <span class="lk-say"><span>{r.status}</span></span> : null}
      </button>
    </li>
  );
}

/** 대화 줄: 프사 · 이름(굵게) · 마지막 말 한 줄 · 안 읽음 빨간 원 */
function ChatRow({ r, open }: { r: RoomItem; open: () => void }) {
  return (
    <li>
      <button class={`chat-room lk-chat ${r.unread ? 'has-new' : ''}`} data-room={r.id} onClick={open}>
        <Pfp link who={r.id} photo={r.photo} kind={r.kind} name={r.name} />
        <span class="chat-meta">
          <span class="chat-name">{r.name}</span>
          {r.follow&&<small class="lk-follow" data-action={r.badge?.kind==='action'}>{r.follow.stamp} · {r.follow.label} {r.follow.until}</small>}
          <span class="chat-prev">{r.preview || ' '}</span>
        </span>
        <Count n={redN(r)} />
      </button>
    </li>
  );
}

export function LinkList({ s, tab, openRoom, openCard, groupLock }: { s: GameState; tab: LinkTab; openRoom: (id: string) => void; openCard: (id: string) => void; groupLock?: ComponentChildren }) {
  const L = linkLists(s);
  if (tab === 'friends') {
    return (
      <ul class="chat-rooms lk-list" data-lk-list="friends">
        {L.friends.length === 0 && <li class="muted small chat-empty">{UI.empty as string}</li>}
        {L.friends.map((r) => <FriendRow key={r.id} r={r} open={() => (r.kind === 'member' ? openCard(r.id) : openRoom(r.id))} />)}
        {s.day>=7 && <LinkGallery/>}
      </ul>
    );
  }
  const xs = tab === 'chats' ? L.chats : L.fresh;
  return (
    <ul class="chat-rooms lk-list" data-lk-list={tab}>
      {tab === 'chats' && groupLock}
      {xs.length === 0 && !groupLock && <li class="muted small chat-empty">{UI.empty as string}</li>}
      {xs.map((r) => <ChatRow key={r.id} r={r} open={() => openRoom(r.id)} />)}
    </ul>
  );
}
