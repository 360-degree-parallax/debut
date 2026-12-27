// LINK 첫 화면(DEC-198): 멤버 네 명 얼굴이 곧 대화 목록. 오른쪽 줄에 사진첩 · 단체방 · 업무 연락.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import TEXT from '../../data/invite-talk.json';
import type { Activity } from '../core/weekend';
import { INVITE_ROOM, meetingArt } from './InviteTalk';
import type { GameState } from '../core/model';
import { portraitUrl } from './Face';
import { bigPhoto, GroupPhoto, placeStyle } from './LinkSide';
import { PixelIcon } from './pixel';
import { redialOpen } from '../core/chat';
import { R } from '../game';
import './link-call.css';
import { linkLists, unreadLinkMessages, type RoomItem } from './link-rooms';
import { roomCasualOptions } from './link-reply';
import { Pfp } from './Pfp';
import { memberColor } from './vn-logic';
import { MANAGER_ART, ME, meCountLabel } from './me-room';

/** 이름 글자색(확정 시안) */
const NAME_INK: Record<string, string> = { T01: '#c3adff', T02: '#6fd890', T03: '#8fbbff', T20: '#ffc65c' };
const stamp = (s: GameState, at: number) => {
  if (at < 0) return '';
  const d = Math.floor(at / 1440);
  if (d < s.day - 1) return `DAY ${d + 1}`;
  if (d === s.day - 1) return '어제';
  return String(Math.floor(at % 1440 / 60)).padStart(2, '0') + ':' + String(at % 60).padStart(2, '0');
};

export interface Intro { room: RoomItem; open: () => void; received?: Pick<RoomItem, 'id' | 'name'>[] }

export function LinkFaces({ s, open, album, intro, groupLock, notices, me, meet }: {
  s: GameState; open: (id: string) => void; album: () => void; intro?: Intro; groupLock?: ComponentChildren; notices?: ComponentChildren;
  /** 「나에게」(DEC-381): 안 읽음 숫자 없이 들어가는 줄만 */
  me: { count: number; open: () => void };
  /** 금요일 주말 약속이 온 상대(DEC-238): 멤버 옆 다섯 번째 칸. 그 밖의 연락은 단추 뒤 판으로 */
  meet?: { person: Activity; ask: string };
}) {
  const [more, openMore] = useState(false);
  const lists = linkLists(s);
  const known = new Map<string, RoomItem>([...lists.friends, ...lists.chats, ...lists.fresh].map((r) => [r.id, r]));
  const unread = unreadLinkMessages(s);
  const count = (r: RoomItem) => unread.get(r.id) ?? r.unread;
  const others = [...known.values()].filter((r) => !s.members.some((m) => m.id === r.id) && r.id !== intro?.room.id && (r.last >= 0 || lists.friends.includes(r)))
    .sort((a, b) => Number(count(b) > 0) - Number(count(a) > 0) || b.last - a.last);
  const badge = (n: number) => n > 0 && <i class="lkx-n" role="img" aria-label={`안 읽은 메시지 ${n}개`}>{n > 9 ? '9+' : n}</i>;
  const mine = <button type="button" class="lkx-row lkx-me-entry" data-lk-me onClick={me.open}>
    <img class="me-face" src={portraitUrl(MANAGER_ART)} alt="" />
    <span class="chat-meta"><span class="chat-name">{ME.title}</span><span class="chat-prev">{meCountLabel(me.count)}</span></span>
  </button>;
  return (
    <div class={'lkx-home' + (meet ? ' has-meet' + (more ? ' is-more' : '') : '')} data-lk-list="chats">
      <ul class="lkx-faces">
        {s.members.map((m) => {
          const r = known.get(m.id);
          const n = r ? count(r) : 0;
          const reply = r && !intro && roomCasualOptions(s, m.id);
          const time = r && <time>{stamp(s, r.last)}</time>;
          const missed = s.chat?.callbacks?.filter((c) => c.member === m.id && redialOpen(s, c, R)).length ?? 0;
          return (
            <li key={m.id} style={{ '--mc': memberColor(m.id)?.bg ?? '#cdbfe6', '--lk-name': NAME_INK[m.id] ?? '#fff', ...placeStyle(m.id) } as Record<string, string>}>
              <button type="button" class={'chat-room lkx-facecard' + (n ? ' has-new' : '')} data-room={m.id} disabled={!r} onClick={() => open(m.id)}>
                <img {...bigPhoto(m.id, 'big', 0.47)} alt="" decoding="async" />
                <span class="lkx-facetext">
                  {missed > 0 && <i class="lk-missed-n">부재중 {missed}</i>}
                  <b>{m.name.slice(1)}{badge(n)}</b>
                  {r && <span class="chat-prev">{r.preview}</span>}
                  {reply ? <span class="lkx-reply-meta">
                    <span class="lkx-reply-hint">답장 가능</span>{time}
                  </span> : time}
                </span>
              </button>
            </li>
          );
        })}
        {meet && <li class="lkx-meet">
          <button type="button" class="chat-room lkx-meetcard has-new" data-room={INVITE_ROOM} onClick={() => open(INVITE_ROOM)}>
            <img src={portraitUrl(meetingArt(meet.person.image!))} alt="" decoding="async" />
            <span class="lkx-facetext"><b>{meet.person.name}</b><span class="chat-prev">{meet.ask}</span></span>
          </button>
        </li>}
      </ul>
      {meet && <div class="lkx-meetbar">
        <button type="button" class="lkx-pill" data-lk-others aria-expanded={more} onClick={() => openMore(!more)}>{TEXT.others}
          {badge(others.reduce((n, r) => n + count(r), 0) + (s.chat?.call?.status === 'later' ? 1 : 0))}</button>
        <button type="button" class="lkx-pill" data-lk-album onClick={album}>사진첩</button>
        <button type="button" class="lkx-pill" data-lk-me onClick={me.open}>{ME.title}</button>
      </div>}
      <div class="lkx-others">
        {!meet && <button type="button" class="lkx-pill" data-lk-album aria-label="사진첩" onClick={album}><PixelIcon name="photo" /></button>}
        {notices}
        {!meet && mine}
        <h3>그 밖의 연락</h3>
        <ul class="chat-rooms">
          {intro && <li><button type="button" class="chat-room lkx-row" data-room={intro.room.id} onClick={intro.open}>
            <Pfp link who={intro.room.id} kind={intro.room.kind} name={intro.room.name} />
            <span class="chat-meta"><span class="chat-name">{intro.room.name}</span><span class="chat-prev">{intro.room.preview}</span></span>
            {badge(intro.room.unread)}
          </button></li>}
          {intro?.received?.map((c) => <li key={c.id} data-received-contact={c.id}><div class="chat-room lkx-row">
            <Pfp link who={c.id} kind="member" name={c.name} />
            <span class="chat-meta"><span class="chat-name">{c.name}</span><span class="chat-prev">준희가 보냄</span></span>
          </div></li>)}
          {groupLock}
          {others.map((r) => <li key={r.id}>
            <button type="button" class={'chat-room lkx-row' + (count(r) ? ' has-new' : '')} data-room={r.id} onClick={() => open(r.id)}>
              {r.kind === 'group' ? <GroupPhoto small ids={s.members.map((m) => m.id)} />
                : <Pfp link who={r.id} photo={r.photo} kind={r.kind} name={r.name} />}
              <span class="chat-meta"><span class="chat-name">{r.name}</span><span class="chat-prev">{r.preview || ' '}</span></span>
              {badge(count(r))}
            </button>
          </li>)}
        </ul>
      </div>
    </div>
  );
}

/** 답을 마친 방에서: 안 읽은 연락이 남아 있으면 다음 사람(없으면 null). */
export function nextUnread(s: GameState, room: string): RoomItem | null {
  const lists = linkLists(s), unread = unreadLinkMessages(s);
  const left = [...lists.chats, ...lists.fresh].filter(r => r.id !== room && r.id !== 'junk' && (unread.get(r.id) ?? r.unread) > 0);
  return left.find(r => r.badge?.kind === 'action') ?? left[0] ?? null;
}
