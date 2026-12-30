import { linkLifeRooms, linkLifeSection } from '../core/link-life';
import {followInfo} from '../core/link-follow';
import {linkOpen} from '../core/chat';
// LINK 첫 화면(친구 · 대화 · 새 연락)이 읽는 목록 계산. 화면 없음(DOM 없음) — 시험 가능한 순수 함수만.
// 숨김 값은 읽지 않는다. 관계는 단계 번호만(core/chat.ts stageOfMember), 숫자는 안 냄.
import { absNow, arrived, isClosed, profileOf, ringing, roomName, stageOfMember } from '../core/chat';
import type { ChatLine } from '../core/chat-model';
import type { GameState } from '../core/model';
import { RULES as R } from '../core/config';
import { badgeOf, chatTabBadge, roomBadge, type Badge } from './badges';

export interface RoomItem {
  follow?:ReturnType<typeof followInfo>;
  id: string; name: string; last: number; preview: string; unread: number;
  status: string | null; photo: string; stage: number; /** 프로필이 바뀜(안 본 것) */ changed: boolean;
  badge: Badge; closed: boolean; kind: 'member' | 'group' | 'outsider' | 'junk';
}

const isMember = (s: GameState, id: string) => s.members.some((m) => m.id === id);
export const lineText = (l: ChatLine) => (l.kind === 'photo' ? `사진 · ${l.text}` : l.kind === 'voice' ? `음성메모 · ${l.text}` : l.text);

/** 모든 방(멤버는 연락이 없어도 한 칸). 순서는 멤버 → 단톡 → 바깥 → 잡연락, 같은 묶음 안에서는 최근 순. */
export function rooms(s: GameState): RoomItem[] {
  const locked=!linkOpen(s,R);
  const threads = locked ? [] : (s.chat?.threads ?? []).filter((t) => arrived(s, t) && linkLifeSection(t)!=='archived');
  const map = new Map<string, RoomItem>();
  const touch = (id: string, kind: RoomItem['kind'], at: number, text: string, unread: boolean) => {
    const r = map.get(id) ?? { id, name: roomName(s, id), last: -1, preview: '', unread: 0, status: null, photo: '', stage: 0, changed: false, badge: null, closed: false, kind };
    if (at >= r.last) { r.last = at; r.preview = text; }
    if (unread) r.unread++;
    map.set(id, r);
  };
  for (const m of s.members) touch(m.id, 'member', -1, '', false);
  for (const t of threads) {
    const l = t.lines.filter((x) => x.kind !== 'result' && (x.at <= absNow(s) || arrived(s, x))).at(-1) ?? t.lines[0]; // 「먼저 말 걸기」 방은 고르기 전까지 줄이 없음
    const kind = (t.room === 'group'||t.room==='oldgroup') ? 'group' : t.room === 'junk' ? 'junk' : isMember(s, t.room) ? 'member' : 'outsider';
    if (kind === 'member' && !isMember(s, t.room)) continue;
    touch(t.room, kind, l?.at ?? t.at, l ? lineText(l) : '', !t.read);
  }
  for (const m of locked ? [] : s.inbox) {
    if (m.channel !== 'dm' && m.channel !== 'group') continue;
    const room = m.channel === 'group' ? 'group' : m.from;
    if (room !== 'group' && !isMember(s, room)) continue;
    touch(room, room === 'group' ? 'group' : 'member', m.day * 1440 + m.minute, m.text, !m.read);
  }
  for (const r of map.values()) {
    if (r.kind !== 'member') continue;
    const p = profileOf(s, r.id);
    r.closed = isClosed(s, r.id);
    r.status = p && !r.closed ? p.status : null;
    r.photo = p?.photo ?? '';
    r.changed = !!p && !p.seen;
    r.stage = stageOfMember(s, r.id, R);
  }
  for (const r of map.values()) r.badge = locked ? null : roomBadge(s, r.id, r.unread);
  const order = { member: 0, group: 1, outsider: 2, junk: 3 };
  const mi = (id: string) => s.members.findIndex((m) => m.id === id);
  return [...map.values()].sort((a, b) => order[a.kind] - order[b.kind] || (a.kind === 'member' ? mi(a.id) - mi(b.id) : b.last - a.last));
}

/** 새 연락 = 잡연락 + 아직 안 읽은 바깥 인물(읽고 나면 친구로 옮겨 감) */
export const isFresh = (r: RoomItem): boolean => r.kind === 'junk' || (r.kind === 'outsider' && r.unread > 0);

export interface LinkLists { friends: RoomItem[]; chats: RoomItem[]; fresh: RoomItem[]; counts: { chats: number; fresh: number } }
/**
 * 친구 = 멤버(고정 순서) → 연락한 바깥 인물. 대화 = 말이 오간 방(최근 순, 멤버 · 단톡 · 바깥, 새 연락 제외).
 * 새 연락 = 잡연락 + 처음 연락 온 바깥 인물. 탭 숫자 = 알림이 있는 방 수.
 */
export function linkLists(s: GameState): LinkLists {
  const all = rooms(s).filter(r=>!s.firstWeek08||s.day>0||r.last>=0);
  for(const r of all)if(r.last>=0)r.follow=followInfo(s,r.id,r.last,r.badge?.kind==='action',r.unread);
  const priority=(a:RoomItem,b:RoomItem)=>Number(b.badge?.kind==='action')-Number(a.badge?.kind==='action')||
    (a.follow?.due??Infinity)-(b.follow?.due??Infinity)||b.last-a.last;
  const inviteRooms = new Set(s.chat?.threads.filter(t => !t.read && arrived(s, t) && linkLifeSection(t) === 'invite').map(t => t.room));
  const freshRoom = (r: RoomItem) => isFresh(r) || inviteRooms.has(r.id);
  const fresh = all.filter(freshRoom).sort(priority);
  const friends = all.filter((r) => (r.kind === 'member' || (r.kind === 'outsider' && r.last >= 0)) && !freshRoom(r));
  if (linkOpen(s,R)) for (const id of linkLifeRooms(s, R)) {
    if (id==='group'||id==='junk'||id.startsWith('invite:')||friends.some(r=>r.id===id)||fresh.some(r=>r.id===id)) continue;
    const known = all.find(r=>r.id===id);
    friends.push(known ?? { id, name:roomName(s,id), kind:'outsider', last:-1, unread:0, status:null, photo:'', stage:0, changed:false, badge:null, closed:false, preview:'' });
  }
  const chats = all.filter((r) => r.last >= 0 && r.kind !== 'junk' && !freshRoom(r)).sort(priority);
  const n = (xs: RoomItem[]) => xs.filter((r) => r.badge).length;
  return { friends, chats, fresh, counts: { chats: n(chats), fresh: n(fresh) } };
}

/** 검색은 방 이름과 이미 받은 대화만 읽고 수신 여부를 바꾸지 않는다. */
export function searchLinkRooms(s:GameState,lists:LinkLists,query:string):LinkLists {
  const q=query.trim().normalize('NFC').toLocaleLowerCase();
  if(!q)return lists;
  const matches=(text:string)=>text.normalize('NFC').toLocaleLowerCase().includes(q);
  const visible=new Set(linkOpen(s,R)?[...lists.chats,...lists.friends].map(r=>r.id):[]);
  const found=new Set<string>();
  for(const t of s.chat?.threads??[]){
    if(!visible.has(t.room)||!arrived(s,t)||(t.kind==='call'&&t.status==='done')||
      (t.status==='ignored'&&Math.floor(t.at/1440)<s.day))continue;
    if(t.lines.some(l=>arrived(s,l)&&matches(lineText(l))))found.add(t.room);
  }
  for(const m of s.inbox){
    if(m.channel!=='dm'&&m.channel!=='group')continue;
    const id=m.channel==='group'?'group':m.from;
    if(visible.has(id)&&arrived(s,{at:m.day*1440+m.minute})&&matches(m.text))found.add(id);
  }
  for(const r of lists.friends){
  }
  const include=(r:RoomItem)=>matches(r.name)||found.has(r.id);
  return {
    friends:lists.friends.filter(include),
    chats:lists.chats.filter(include),
    fresh:lists.fresh.filter(r=>matches(r.name)||previewLines(s,r.id).some(l=>matches(l.text))),
    counts:lists.counts
  };
}

/** A-2 행에 표시하는 미열람 수신 메시지 수. 엔진의 미열람 묶음 및 배지는 그대로 둔다. */
export function unreadLinkMessages(s:GameState):ReadonlyMap<string,number> {
  const counts=new Map<string,number>();
  if(!linkOpen(s,R))return counts;
  const add=(id:string,n:number)=>{if(n)counts.set(id,(counts.get(id)??0)+n)};
  for(const t of s.chat?.threads??[]){
    if(t.read||t.kind==='call'||!arrived(s,t))continue;
    const incoming=t.lines.filter(l=>l.from!=='manager'&&l.from!=='system'&&l.kind!=='note'&&l.kind!=='result'&&arrived(s,l));
    add(t.room,incoming.length);
  }
  for(const m of s.inbox){
    if(m.read||(m.channel!=='dm'&&m.channel!=='group')||!arrived(s,{at:m.day*1440+m.minute}))continue;
    add(m.channel==='group'?'group':m.from,1);
  }
  return counts;
}

/** 하단 「메시지」 탭 숫자 = 대화 탭 숫자 + 새 연락 탭 숫자(+ 울리는 전화). 둘 다 0이면 예전 규칙(점 · 없음). */
export function linkTabBadge(s: GameState): Badge {
  if(!linkOpen(s,R)) return null;
  const { chats, fresh } = linkLists(s);
  // 일상 연락만 안 읽은 방은 하단 숫자를 늘리지 않는다. 방 안의 읽음 표시는 그대로 둔다.
  const casual = new Map<string,number>();
  for(const t of s.chat?.threads ?? [])if(t.vars.casual&&!t.read&&arrived(s,t))
    casual.set(t.room,(casual.get(t.room)??0)+1);
  const n = [...chats,...fresh].filter(r=>r.badge && (r.badge.kind==='action' || r.unread>(casual.get(r.id)??0))).length + (ringing(s) ? 1 : 0);
  return n > 0 ? badgeOf(n, 0) : chatTabBadge(s);
}

/** 내가 보낸 말풍선 중 상대가 아직 답하지 않은 것(방 안 「1」). `closedAt` = 상대가 LINK를 닫은 시각(절대 분) — 그 뒤 내 말은 답이 와도 안 읽은 것으로 남음. */
type Said = { key: string; at: number; from: string; kind?: string; thread?: { life?: string } };
/** 톡이 아니라 직접 만나서 본 장면(지문으로 이어짐) */
export const isMet = (life?: string): boolean => /^(story|ask|meet|spot):/.test(life ?? '');
export function unreadMine(bubbles: Said[], closedAt?: number): Set<string> {
  const out = new Set<string>();
  const theirs = (b: Said) => b.kind === 'note' && isMet(b.thread?.life) || b.from !== 'manager' && b.from !== 'system' && b.kind !== 'note' && b.kind !== 'result';
  bubbles.forEach((b, i) => {
    if (b.from !== 'manager' || b.kind === 'note' || b.kind === 'result') return;
    if (closedAt !== undefined && b.at >= closedAt) { out.add(b.key); return; }
    if (!bubbles.slice(i + 1).some(theirs)) out.add(b.key);
  });
  return out;
}

/** 새 연락 미리보기에 보일 줄: 도착했지만 아직 안 읽은 말(읽음 상태는 건드리지 않는 읽기 전용). 잡연락은 보낸 곳 이름도 같이. */
export function previewLines(s: GameState, room: string): { key: string; text: string; from: string }[] {
  const out: { key: string; at: number; text: string; from: string }[] = [];
  for (const t of s.chat?.threads ?? []) {
    if (t.room !== room || !arrived(s, t) || t.read || linkLifeSection(t)==='archived') continue;
    t.lines.forEach((l, i) => { if (l.kind !== 'result' && l.from !== 'manager' && (l.at <= absNow(s) || arrived(s, l))) out.push({ key: `${t.id}#${i}`, at: l.at, text: lineText(l), from: l.meta && room === 'junk' ? l.meta : roomName(s, room) }); });
  }
  return out.sort((a, b) => a.at - b.at);
}
