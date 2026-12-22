import { paidMode } from './edition-store';
import { LinkGalleryTab } from './LinkGallery';
import { type useTabs } from './kit';
// LINK 첫 화면(위 탭 셋: 친구 · 대화 · 사진첩). 새 연락은 대화 탭 맨 위의 접는 묶음. 배치만 메신저 연애 게임식 — 그림 · 아이콘 · 색 · 글씨는 우리 것.
// 친구 = 둥근 프사 · 관계 단계 아이콘 · 이름 · 오른쪽 상태 메시지 말풍선(비면 말풍선 없음). 대화 = 마지막 말 한 줄 · 안 읽음 빨간 원. 새 연락 = 잡연락 · 처음 온 바깥 인물.
// 숨김 값은 안 씀(관계는 단계 아이콘만). 글은 data/chat.json profiles.ui(자리글 → Codex).
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import {useWallet} from './wallet-store';
import {chatTotal} from '../core/wallet';
import {requestMePage} from './me-nav';
import {R} from '../game';
import { CHAT,linkOpen } from '../core/chat';
import { firstChoices } from '../core/hint';
import { linkLists, type RoomItem } from './link-rooms';
import { Pfp, StageIcon } from './Pfp';
import './link.css';

const UI = CHAT.profiles.ui as Record<string, string | Record<string, string>>;
const TABS = UI.tabs as Record<string, string>;
export type LinkTab = 'friends' | 'chats' | 'gallery';

const redN = (r: RoomItem): number => (r.badge?.kind === 'action' ? r.badge.n : r.unread);

function Count({ n }: { n: number }) {
  return n > 0 ? <i class="bn lk-cnt" aria-label={`${n}개`}>{n > 9 ? '9+' : n}</i> : null;
}

/** 대화권 남은 장수(#105). LINK 제목 줄 오른쪽에 둬 탭 위치(위에서 140px)를 지킴. */
export function LinkTickets({ s }: { s: GameState }) {
  return paidMode() ? null : <TicketCount s={s} />; // 유료판은 대화권이 없음
}
function TicketCount({ s }: { s: GameState }) {
  const tickets=chatTotal(useWallet());
  return <button class="link-tickets" disabled={!linkOpen(s,R)} onClick={()=>requestMePage('tickets')}>{linkOpen(s,R)?'대화권 '+tickets.toLocaleString('ko-KR')+'장　›':'LINK 잠김'}</button>;
}

/** 대화 탭 숫자 = 알림 있는 대화방 + 알림 있는 새 연락(한 방은 한 번만 셈). 미리보기는 읽음이 아니라 숫자가 그대로. */
export const chatTabCount = (s: GameState): number => { const { counts } = linkLists(s); return counts.chats + counts.fresh; };

export function LinkTabs({ s, tabProps }: { s: GameState; tabProps: ReturnType<typeof useTabs<LinkTab>>["button"] }) {
  const { counts } = linkLists(s);
  const n: Record<LinkTab, number> = { friends: 0, chats: counts.chats + counts.fresh, gallery: 0 };
  return (
    <nav class="lk-tabs" role="tablist" aria-label="LINK">
      {(['friends', 'chats', 'gallery'] as LinkTab[]).map((t) => {
        const props=tabProps(t);
        return <button key={t} {...props} class={props['aria-selected'] ? 'on' : ''} data-lk-tab={t}>
          <span>{TABS[t]}</span><Count n={n[t]} />
        </button>;
      })}
    </nav>
  );
}

/** 연락처 이름·프로필은 친구 목록과 첫날 수신 목록에서 같은 요소를 쓴다. */
export function FriendIdentity({ id, name, kind='member', photo, changed, stage }: Pick<RoomItem,'id'|'name'> & Partial<Pick<RoomItem,'kind'|'photo'|'changed'|'stage'>>) {
  return <><Pfp link who={id} photo={photo} kind={kind} ring={kind==='member'&&changed} name={name}/>
    <span class="lk-fname">{kind==='member'&&stage!==undefined&&<StageIcon stage={stage}/>}<b>{name}</b></span></>;
}

/** 친구 줄: 프사 · 단계 아이콘 · 이름 · 오른쪽 상태 말풍선 */
function FriendRow({ r, open, picked }: { r: RoomItem; open: () => void; picked?: boolean }) {
  const member = r.kind === 'member';
  return (
    <li>
      <button class="lk-friend" data-room={r.id} data-friend={r.id} aria-current={picked ? 'true' : undefined} onClick={open}>
        <FriendIdentity {...r}/>
        {member && r.status ? <span class="lk-say"><span>{r.status}</span></span> : null}
      </button>
    </li>
  );
}

/** 대화 줄: 프사 · 이름(굵게) · 마지막 말 한 줄 · 안 읽음 빨간 원 */
function ChatRow({ r, open, picked }: { r: RoomItem; open: () => void; picked?: boolean }) {
  return (
    <li>
      <button class={`chat-room lk-chat ${r.unread ? 'has-new' : ''}`} data-room={r.id} aria-current={picked ? 'true' : undefined} onClick={open}>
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

/** 새 연락 묶음(접을 수 있음). 줄을 누르면 미리보기만 열고 읽음 처리는 하지 않음. */
function FreshGroup({ rows, count, picked, preview }: { rows: RoomItem[]; count: number; picked: string | null; preview: (id: string) => void }) {
  const [open, setOpen] = useState(true);
  return (
    <li class="lk-fresh" data-lk-fresh>
      <button class="lk-fresh-head" aria-expanded={open} data-lk-fresh-toggle onClick={() => setOpen(!open)}>
        <b>{TABS.fresh}</b><Count n={count} /><i class="lk-caret" aria-hidden="true">{open ? '▾' : '▸'}</i>
      </button>
      {open && <ul class="lk-fresh-list">{rows.map((r) => <ChatRow key={r.id} r={r} picked={picked === r.id} open={() => preview(r.id)} />)}</ul>}
    </li>
  );
}

export function LinkList({ unreadOnly=false,s, run, tab, openRoom, previewRoom, openCard, showFriends, showAll, picked, groupLock, intro }: { unreadOnly?:boolean;s: GameState; run: (f: (s: GameState) => unknown) => void; tab: LinkTab; openRoom: (id: string) => void; previewRoom: (id: string) => void; openCard: (id: string) => void; showFriends: () => void; showAll: () => void; picked?: string | null; groupLock?: ComponentChildren; intro?: {room:RoomItem; open:()=>void; picked:boolean; received?:Pick<RoomItem,'id'|'name'>[]} }) {
  const L = linkLists(s);
  if (tab === 'gallery') return <LinkGalleryTab s={s} run={run} />;
  if (tab === 'friends') {
    return (
      <ul class="chat-rooms lk-list" data-lk-list="friends">
        {L.friends.length === 0 && <li class="lk-welcome">
          <strong>등록된 친구가 없어요</strong>
        </li>}
        {L.friends.map((r) => <FriendRow key={r.id} r={r} picked={picked === r.id} open={() => openCard(r.id)} />)}
      </ul>
    );
  }
  const chats=L.chats.filter(r=>!unreadOnly||redN(r)>0);
  const fresh=L.fresh.filter(r=>!unreadOnly||redN(r)>0);
  const empty=!chats.length&&!fresh.length&&!intro;
  const canContact=empty&&!unreadOnly&&linkOpen(s,R)&&L.friends.some(r=>firstChoices(s,r.id,R)?.kinds.some(k=>!k.disabled));
  return (
    <ul class="chat-rooms lk-list" data-lk-list="chats">
      {intro&&<ChatRow r={intro.room} picked={intro.picked} open={intro.open}/>}
      {intro?.received?.map(contact=><li key={contact.id} data-received-contact={contact.id}>
        <div class="chat-room lk-chat lk-received-contact">
          <Pfp link who={contact.id} kind="member" name={contact.name}/>
          <span class="chat-meta">
            <span class="chat-name">{contact.name}</span>
            <span class="chat-prev">준희가 보냄</span>
          </span>
        </div>
      </li>)}
      {!unreadOnly&&groupLock}
      {fresh.length > 0 && <FreshGroup rows={fresh} count={L.counts.fresh} picked={picked ?? null} preview={previewRoom} />}
      {empty && <li class="lk-welcome">
        <strong>{unreadOnly?'안 읽은 대화가 없어요':'아직 대화가 없어요'}</strong>
        <p>{unreadOnly?'전체 대화에서 지난 메시지를 볼 수 있어요.':canContact?'친구를 선택하면 먼저 연락할 수 있어요.':'첫 연락을 받으면 여기에 대화가 표시돼요.'}</p>
        {unreadOnly?<button type="button" onClick={showAll}>전체 대화 보기</button>:
          canContact&&<button type="button" onClick={showFriends}>친구 보기</button>}
      </li>}
      {chats.filter(r=>r.id!==intro?.room.id).map((r) => <ChatRow key={r.id} r={r} picked={picked === r.id} open={() => openRoom(r.id)} />)}
    </ul>
  );
}
