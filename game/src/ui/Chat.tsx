import { rewardHint } from '../core/points';
import { isTutCall } from '../core/tutscene';
import { SignalIcon } from './SignalIcon';
// 채팅 탭(LINK, DEC-084 · 086 · 088, con-05-chat §6): 방 목록 → 방 안 말풍선 · 답 고르기 · 「먼저 보내기」(멤버 방 안, DEC-099) · 걸려 온 전화.
// 선택지마다 효과 한 줄(DEC-099, 글은 core/hint.ts).
// 화면은 엔진(core/chat.ts) 상태를 읽고 act.chat만 부른다. 숨김 값(관계 숫자 · 기질 · 화법)은 쓰지 않음 — 타자 속도(ms)만 연출에 씀.
import { TutorialLock } from './TutorialLock';
import { featureOpen, unlockDay } from '../core/opening';
import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  CHAT, absNow, arrived, callDefOf, chatOpen, firstLeft, isClosed, liveCall, callOptions, profileOf, ringing, roomName, threadOptions, typingMs, unreadCount,
} from '../core/chat';
import { callReplyHint, callSkill, firstChoices, optionHint, replyHint, replySkill } from '../core/hint';
import { Fx } from './Fx';
import type { ChatLine, ChatThread } from '../core/chat-model';
import { incidentDef, optionOpen } from '../core/incidents';
import type { GameState, Incident, Message } from '../core/model';
import { act, R } from '../game';
import { MemberFace, PreloadArt } from './Face';
import { ChatFace, IllustOr } from './Illust';
import { faceSpec } from '../core/face';
import './chat.css';
import { Clock } from './num';
import { BadgeMark } from './BadgeMark';
import { roomBadge, type Badge } from './badges';
import { graphemes, perChar, typingOn } from './typing';
import { play } from './sfx';
import { AI_UI, AiChatBar, AiMark, aiDelay, type AiSub } from './AiChatBar';
import { aiLog, noteNotice } from '../core/aichat';
import { Attendance } from './Attendance';
import { Shop } from './Shop';
import { AgeGate } from './AgeGate';

type Run = (f: (s: GameState) => unknown) => void;
type Choose = (inc: Incident, opt: string) => void;

const dayLabel = (s: GameState, at: number) => {
  const d = Math.floor(at / 1440);
  return d === s.day ? '' : d === s.day - 1 ? '어제 ' : `DAY ${d + 1} `;
};
const isMember = (s: GameState, id: string) => s.members.some((m) => m.id === id);
/** '오늘' 장면 링크에 쓰는 답할 연락 수(사건 + 톡). */
export { waitingCount as chatWaiting } from '../core/chat';

interface RoomItem { id: string; name: string; last: number; preview: string; unread: number; status: string | null; dot: boolean; badge: Badge; closed: boolean; kind: 'member' | 'group' | 'outsider' | 'junk' }

function rooms(s: GameState): RoomItem[] {
  const threads = (s.chat?.threads ?? []).filter((t) => arrived(s, t));
  const map = new Map<string, RoomItem>();
  const touch = (id: string, kind: RoomItem['kind'], at: number, text: string, unread: boolean) => {
    const r = map.get(id) ?? { id, name: roomName(s, id), last: -1, preview: '', unread: 0, status: null, dot: false, badge: null, closed: false, kind };
    if (at >= r.last) { r.last = at; r.preview = text; }
    if (unread) r.unread++;
    map.set(id, r);
  };
  for (const m of s.members) touch(m.id, 'member', -1, '', false);
  for (const t of threads) {
    const l = t.lines.filter((x) => x.kind !== 'result' && (x.at <= absNow(s) || arrived(s, x))).at(-1) ?? t.lines[0]!;
    const kind = t.room === 'group' ? 'group' : t.room === 'junk' ? 'junk' : isMember(s, t.room) ? 'member' : 'outsider';
    if (kind === 'member' && !isMember(s, t.room)) continue;
    touch(t.room, kind, l.at, lineText(l), !t.read);
  }
  for (const m of s.inbox) {
    if (m.channel !== 'dm' && m.channel !== 'group') continue;
    const room = m.channel === 'group' ? 'group' : m.from;
    if (room !== 'group' && !isMember(s, room)) continue;
    touch(room, room === 'group' ? 'group' : 'member', m.day * 1440 + m.minute, m.text, !m.read);
  }
  for (const r of map.values()) {
    if (r.kind !== 'member') continue;
    const p = profileOf(s, r.id);
    r.status = p ? p.status : null;
    r.dot = !!p && !p.seen;
    r.closed = isClosed(s, r.id);
  }
  for (const r of map.values()) r.badge = roomBadge(s, r.id, r.unread);
  const order = { member: 0, group: 1, outsider: 2, junk: 3 };
  return [...map.values()].sort((a, b) => order[a.kind] - order[b.kind] || b.last - a.last);
}

const lineText = (l: ChatLine) => (l.kind === 'photo' ? `사진 · ${l.text}` : l.kind === 'voice' ? `음성메모 · ${l.text}` : l.text);

export function Chat({ s, run, choose, want }: { s: GameState; run: Run; choose: Choose; want?: { room: string; n: number } | null }) {
  const [room, setRoom] = useState<string | null>(null);
  useEffect(() => { if (want) setRoom(want.room); }, [want?.n]); // 첫 7일 대화 버튼이 방을 지목하면 그 방으로(core/firstweek.fwResolve)
  const open = chatOpen(s, R);
  const groupLocked = !featureOpen(s, 'social', R);
  if (room && (room !== 'group' || !groupLocked)) return <Room s={s} run={run} choose={choose} room={room} back={() => setRoom(null)} />;
  const list = rooms(s);
  const left = firstLeft(s, R);
  const later = s.chat?.call?.status === 'later' ? s.chat.call : null;
  return (
    <section class="phone pane pane-chat chat">
      <div class="chat-top">
        <h2>LINK</h2>
      </div>
      {open && <p class="chat-left muted small">먼저 보내기 · 오늘 남은 {left}번</p>}
      {later && (
        <p class="chat-later">
          {roomName(s, later.member)}에게 다시 걸기로 했다.
          <button onClick={() => run((x) => act.chat.answer(x))}>다시 걸기</button>
        </p>
      )}
      <ul class="chat-rooms">
        {groupLocked && <li><button class="chat-room" data-room="group" disabled><span>단톡</span><TutorialLock day={unlockDay(s, 'social', R)} /></button></li>}
        {!open && list.every((r) => r.last < 0) && <li class="muted small chat-empty">아직 연락이 없다.</li>}
        {list.filter((r) => r.kind !== 'junk' && (!groupLocked || r.kind !== 'group')).map((r) => <RoomRow key={r.id} r={r} onOpen={() => setRoom(r.id)} />)}
        {list.filter((r) => r.kind === 'junk').map((r) => (
          <li key={r.id} class="chat-junk"><button onClick={() => setRoom(r.id)}><span>잡연락</span><span class="muted small">{r.preview}</span></button></li>
        ))}
      </ul>
    </section>
  );
}

function RoomRow({ r, onOpen }: { r: RoomItem; onOpen: () => void }) {
  return (
    <li>
      <button class={`chat-room ${r.unread ? 'has-new' : ''}`} data-room={r.id} onClick={onOpen}>
        <span class="chat-ava">{r.kind === 'member' ? <ChatFace id={r.id} fallback={<MemberFace id={r.id} size={32} />} /> : <i class={`chat-glyph g-${r.kind}`} aria-hidden="true" />}
          {r.dot && <b class="chat-dot" aria-label="프로필이 바뀜" />}</span>
        <span class="chat-meta">
          <span class="chat-name">{r.name}</span>
          {r.kind === 'member' && <span class={`chat-status ${r.status ? '' : 'empty'}`}>{r.closed ? '' : r.status || ' '}</span>}
          <span class="chat-prev">{r.preview || ' '}</span>
        </span>
        <BadgeMark b={r.badge} />
      </button>
    </li>
  );
}

interface Bubble { key: string; at: number; from: string; text: string; kind?: ChatLine['kind']; meta?: string; mood?: string; thread?: ChatThread; msg?: Message; folded?: boolean; ai?: number }

function Room({ s, run, choose, room, back }: { s: GameState; run: Run; choose: Choose; room: string; back: () => void }) {
  const [showFolded, setShowFolded] = useState(false);
  const [typing, setTyping] = useState<{ id: string; hide: number } | null>(null);
  const [typeKey, setTypeKey] = useState<string | null>(null); // 내 새 말풍선 글자 하나씩(연출만)
  const logRef = useRef<HTMLDivElement>(null);
  const [sub, setSub] = useState<AiSub | null>(null); // AI 자유 대화 입구에서 연 나이 확인 · 출석 · 상점(방 안에서 보여 주고 돌아옴)
  const [aiHide, setAiHide] = useState(0); // 방금 온 AI 답 중 아직 안 보이는 수(입력 중 연출만)
  const threads = (s.chat?.threads ?? []).filter((t) => t.room === room && arrived(s, t));
  const msgs = s.inbox.filter((m) => (room === 'group' ? m.channel === 'group' : m.channel === 'dm' && m.from === room));
  const out: Bubble[] = [];
  let folded = 0;
  for (const t of threads) {
    const hideFrom = typing?.id === t.id ? t.lines.length - typing.hide : Infinity;
    const isFolded = t.status === 'ignored' && Math.floor(t.at / 1440) < s.day;
    if (isFolded) folded++;
    t.lines.forEach((l, i) => { if (i < hideFrom && (!isFolded || showFolded)) out.push({ key: `${t.id}#${i}`, at: l.at, from: l.from, text: l.text, kind: l.kind, meta: l.meta, mood: l.mood, thread: t, folded: isFolded }); });
  }
  for (const m of msgs) out.push({ key: m.id, at: m.day * 1440 + m.minute, from: m.from, text: m.text, msg: m });
  const aiLines = isMember(s, room) ? aiLog(s, room) : [];
  const aiShown = aiLines.length - aiHide;
  aiLines.forEach((l, i) => {
    if (i >= aiShown) return;
    out.push(l.kind === 'notice' ? { key: `ai${l.id}`, at: l.at, from: 'system', text: AI_UI.notice.line, kind: 'note' } : { key: `ai${l.id}`, at: l.at, from: l.from, text: l.text, ai: l.ai ? l.id : undefined });
  });
  out.sort((a, b) => a.at - b.at);
  // 접힌 대화(읽씹)를 숨기면 그 앞뒤의 같은 사람 같은 말이 붙어 보임 — 바로 앞 말풍선과 같은 사람 · 같은 글이면 한 번만
  // 사이에 놓친 전화 같은 알림 줄(note)만 끼어 있어도 같은 말풍선으로 봄 — 말풍선(.brow)만 이어 읽으면 같은 글이 연달아 보임
  for (let i = out.length - 1; i > 0; i--) {
    const b = out[i]!;
    if (isNote(b) || b.from === 'manager' || b.from === 'system') continue;
    let j = i - 1;
    while (j >= 0 && isNote(out[j])) j--;
    const a = out[j];
    if (a && a.from === b.from && a.text === b.text) out.splice(i, 1);
  }
  const waiting = threads.find((t) => t.status === 'wait' && t.kind !== 'call');
  const incs = s.incidents.filter((i) => i.status === 'open' && msgs.some((m) => m.incident === i.uid));
  const name = roomName(s, room);
  const prof = isMember(s, room) ? profileOf(s, room) : undefined;
  const closed = isMember(s, room) && isClosed(s, room);
  // 방을 열어 둔 동안 도착한 것은 읽음(사건 연락은 답해야 읽음)
  const fresh = unreadCount(s, room) + msgs.filter((m) => !m.read && !m.incident).length + (prof && !prof.seen ? 1 : 0);
  useEffect(() => {
    if (fresh) run((x) => { act.chat.read(x, room); for (const m of x.inbox) if (!m.incident && (room === 'group' ? m.channel === 'group' : m.channel === 'dm' && m.from === room)) m.read = true; });
  }, [room, fresh]);
  useEffect(() => { logRef.current?.scrollTo?.({ top: logRef.current.scrollHeight }); }, [out.length, typing?.id]);
  // 효과음: 방을 연 시점의 말풍선은 기록만(연 기록 · 접힌 대화는 소리 없음), 그 뒤 새로 생긴 멤버 말풍선마다 한 번
  const heard = useRef<Set<string> | null>(null);
  useEffect(() => {
    const seen = heard.current;
    const keys = out.filter((b) => !isNote(b) && !b.folded).map((b) => b.key);
    if (!seen) { heard.current = new Set(keys); return; }
    let fresh = false;
    for (const b of out) {
      if (isNote(b) || b.folded || seen.has(b.key)) continue;
      seen.add(b.key);
      if (b.from !== 'manager' && b.from !== 'system') fresh = true;
    }
    if (fresh) play('receive');
  }, [out.map((b) => b.key).join('|')]);
  useEffect(() => {
    if (!typing) return;
    const ms = isMember(s, room) ? typingMs(s, room, R) : 700;
    const id = setTimeout(() => setTyping(null), ms);
    return () => clearTimeout(id);
  }, [typing?.id, typing?.hide]);
  // 탭 · 클릭(말풍선 영역) 또는 Enter/Space로 타이핑을 바로 끝냄
  useEffect(() => {
    if (!typeKey) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') setTypeKey(null); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [typeKey]);
  const aiOn = isMember(s, room) && !closed;
  useEffect(() => { if (aiOn) run((x) => { noteNotice(x, room); }); }, [room, aiOn]); // AI 고지 줄(첫 방 진입 때 한 번)
  useEffect(() => {
    if (aiHide <= 0) return;
    const id = setTimeout(() => setAiHide(aiHide - 1), aiDelay());
    return () => clearTimeout(id);
  }, [aiHide]);
  const reply = (t: ChatThread, opt: string) => {
    play('send');
    const before = t.lines.length;
    run((x) => act.chat.reply(x, t.id, opt));
    const after = s.chat?.threads.find((x) => x.id === t.id);
    const added = after ? after.lines.slice(before).filter((l) => l.from !== 'manager').length : 0;
    if (added) setTyping({ id: t.id, hide: added });
    const mine = after ? after.lines.findIndex((l, i) => i >= before && l.from === 'manager' && l.kind !== 'note') : -1;
    setTypeKey(mine >= 0 && typingOn() ? `${t.id}#${mine}` : null);
  };
  const opts = waiting && !typing ? threadOptions(s, waiting) : [];
  const first = !typing ? firstChoices(s, room, R) : null; // 답할 것이 없을 때만(DEC-099)
  const sendFirst = (kind: string) => {
    play('send');
    let id: string | null = null;
    run((x) => { id = act.chat.first(x, room, kind)?.id ?? null; });
    const t = id ? s.chat?.threads.find((x) => x.id === id) : undefined;
    const added = t ? t.lines.filter((l) => l.from !== 'manager' && l.kind !== 'note').length : 0;
    if (t && added && t.kind !== 'call') setTyping({ id: t.id, hide: added });
  };
  if (sub) {
    const close = () => setSub(null);
    return (
      <section class="phone pane pane-chat chat chat-in">
        <div class="chat-sub">{sub === 'age' ? <AgeGate back={close} /> : sub === 'attend' ? <Attendance back={close} /> : <Shop back={close} dev={false} />}</div>
      </section>
    );
  }
  return (
    <section class="phone pane pane-chat chat chat-in">
      <div class="chat-bar">
        <button class="chat-back" onClick={back} aria-label="방 목록으로">‹</button>
        <span class="chat-hav" aria-hidden="true">{isMember(s, room) ? <ChatFace id={room} fallback={<MemberFace id={room} size={36} />} /> : <i class={`chat-glyph g-${room === 'group' ? 'group' : 'outsider'}`} />}</span>
        <span class="chat-title"><b>{name}</b>{prof?.status ? <span class="chat-status">{prof.status}</span> : null}</span>
      </div>
      <div class="chat-log" ref={logRef} onClick={() => typeKey && setTypeKey(null)}>
        {folded > 0 && <button class="chat-fold" onClick={() => setShowFolded(!showFolded)}>{CHAT.notes.folded} {folded}건 {showFolded ? '접기' : '펼치기'}</button>}
        {out.length === 0 && <p class="muted small">아직 대화가 없다.</p>}
        {out.map((b, i, all) => {
          const d = Math.floor(b.at / 1440);
          const chip = !isNote(b) && b.at >= 0 && (i === 0 || Math.floor(out[i - 1]!.at / 1440) !== d);
          return (
            <Fragment key={b.key}>
              {chip && <p class="chat-date"><span>{d === s.day ? '오늘' : d === s.day - 1 ? '어제' : `DAY ${d + 1}`}</span></p>}
              <BubbleView s={s} b={b} prev={chip ? undefined : out[i - 1]} next={out[i + 1]} typeIt={b.key === typeKey} onTyped={() => setTypeKey(null)} face={chip || all.slice(0, i).reverse().find((x) => !isNote(x))?.from !== b.from} /* 얼굴은 말하는 사람이 바뀌거나 날짜가 바뀔 때(알림 줄은 묶음을 안 끊음, 내가 말하면 끊김) */ />
            </Fragment>
          );
        })}
        {aiHide > 0 && <div class="brow them head" aria-live="polite"><span class="bav" aria-hidden="true"><ChatFace id={room} fallback={<MemberFace id={room} size={40} />} /></span><div class="bub them typing"><span class="chat-who">{name}</span><span class="txt">{AI_UI.ui.typing}</span></div></div>}
        {typing && <div class="brow them head" aria-live="polite"><span class="bav" aria-hidden="true">{isMember(s, room) ? <ChatFace id={room} fallback={<MemberFace id={room} size={40} />} /> : <i class="chat-glyph g-outsider" />}</span><div class="bub them typing"><span class="chat-who">{name}</span><span class="txt">입력 중…</span></div></div>}
        {closed && <p class="chat-note">{CHAT.notes.closed}</p>}
      </div>
      {typing && <p class="chat-wait muted" role="status"><i aria-hidden="true" />{name} · 답장 쓰는 중</p>}
      {(opts.length > 0 || incs.length > 0) && (
        <div class="chat-opts">
          {incs.map((inc) => (
            <div key={inc.uid} class="chat-inc">
              <span class="muted small">{incidentDef(inc.id)?.title}</span>
              {incidentDef(inc.id)!.options.map((o) => (
                <button key={o.id} class="chat-opt" disabled={!optionOpen(s, o, R)} onClick={() => { play('send'); choose(inc, o.id); }}>
                  {o.label}<Fx text={optionHint(s, o, inc.members, R)} />{rewardHint(o)&&<small class="st-reward">{rewardHint(o)}</small>}
                </button>
              ))}
            </div>
          ))}
          {waiting && opts.map((o) => (
            <button key={o.id} class={`chat-opt ${o.line ? 'line' : ''}`} onClick={() => reply(waiting, o.id)}>
              {o.label}<Fx text={replyHint(s, waiting, o.id, R)} /><SkillTag text={replySkill(s, waiting, o.id, R)} />
            </button>
          ))}
        </div>
      )}
      {first && opts.length === 0 && incs.length === 0 && (
        <div class="chat-opts chat-first" role="group" aria-label="먼저 보내기">
          <p class="muted small chat-first-head">먼저 보내기 · 오늘 남은 {first.left}번</p>
          {first.kinds.map((k) => (
            <button key={k.id} class="chat-opt" disabled={k.disabled} onClick={() => sendFirst(k.id)}>
              {k.label}<Fx text={k.hint} /><SkillTag text={k.skill} />
            </button>
          ))}
        </div>
      )}
      {aiOn && <AiChatBar s={s} run={run} room={room} idle={!waiting && incs.length === 0 && !typing && aiHide === 0} open={setSub} onSent={(n) => setAiHide(aiDelay() > 0 ? n : 0)} />}
    </section>
  );
}

/** 답 앞에 작게 보이는 기술 이름(DEC-138). 관계 증감은 답 뒤에 공개. 빈 글이면 안 그림 */
const SkillTag = ({ text }: { text: string }) => (text ? <small class="chat-skill">{text}</small> : null);

const isNote = (b?: Bubble) => !!b && (b.kind === 'note' || (b.from === 'system' && !b.msg));

/** 말풍선 한 줄(메신저식): 멤버는 왼쪽 둥근 얼굴 · 묶음(같은 사람 연속) 첫 말풍선에만 얼굴 · 이름, 시간은 묶음 마지막 옆. */
function BubbleView({ s, b, prev, next, typeIt, onTyped, face = true }: { s: GameState; b: Bubble; prev?: Bubble; next?: Bubble; typeIt?: boolean; onTyped?: () => void; face?: boolean }) {
  if (b.kind === 'result') return <p class="chat-result" role="status">{b.text}</p>; // 결과 한 줄(DEC-138): 말풍선 밖, 답 직후 한 번
  if (isNote(b)) return <p class="chat-note">{b.text}<span class="t">{dayLabel(s, b.at)}<Clock min={b.at} /></span></p>;
  const mine = b.from === 'manager';
  const who = mine ? '' : b.msg ? (isMember(s, b.from) ? roomName(s, b.from) : '알림') : b.meta && b.from === 'junk' ? b.meta : roomName(s, b.from);
  const head = !prev || isNote(prev) || prev.from !== b.from;
  const tail = !next || isNote(next) || next.from !== b.from;
  const time = tail ? <span class="t">{dayLabel(s, b.at)}<Clock min={b.at} /></span> : null;
  return (
    <div class={`brow ${mine ? 'me' : 'them'} ${head ? 'head' : ''} ${b.folded ? 'folded' : ''}`}>
      {mine && time}
      {!mine && <span class={`bav ${head && face ? '' : 'gap'}`} aria-hidden="true">{head && face && (isMember(s, b.from) ? <ChatFace id={b.from} mood={b.mood} fallback={<MemberFace id={b.from} size={40} />} /> : <i class="chat-glyph g-outsider" />)}</span>}
      <div class={`bub ${mine ? 'me' : 'them'}`}>
        {!mine && head && <span class="chat-who">{who}</span>}
        {!mine && b.ai !== undefined && <AiMark member={b.from} id={b.ai} text={b.text} />}
        {b.kind === 'photo' && <span class="chat-photo" aria-label="사진"><i aria-hidden="true" />{b.meta}</span>}
        {b.kind === 'voice' && <span class="chat-voice" aria-label="음성메모"><i aria-hidden="true" />{b.meta}</span>}
        {typeIt && !b.kind ? <TypedText text={b.text} done={onTyped} /> : <span class={`txt ${b.kind === 'deleted' ? 'deleted' : ''}`}>{b.text}</span>}
      </div>
      {!mine && time}
    </div>
  );
}

/** 글자(자소)를 하나씩 보임. 전체 글은 aria-label로 바로 읽히고, 아래에 안 보이는 전체 글이 자리를 잡아 줄 바꿈이 흔들리지 않음. */
function TypedText({ text, done }: { text: string; done?: () => void }) {
  const g = graphemes(text);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= g.length) { done?.(); return; }
    const id = setTimeout(() => setN(n + 1), perChar(g.length));
    return () => clearTimeout(id);
  }, [n]);
  return (
    <span class="txt typed" role="img" aria-label={text}>
      <span class="typed-full" aria-hidden="true">{text}</span>
      <span class="typed-live" aria-hidden="true">{g.slice(0, n).join('')}</span>
    </span>
  );
}

/** 걸려 온 전화(밤 · 위기에만, 하루 최대 1통): 도트 얼굴 + 짧은 대화 + 받기 / 나중에 걸기 / 안 받기. 다른 창이 없을 때만 뜸. */
export function IncomingCall({ s, run, onEnd }: { s: GameState; run: Run; onEnd?: (room: string) => void }) {
  const ring = ringing(s);
  const live = liveCall(s);
  const c = live ?? ring;
  if (!c) return null;
  const def = callDefOf(c.script);
  const name = roomName(s, c.member);
  const t = live ? s.chat?.threads.find((x) => x.id === live.thread) : undefined;
  const scripted = isTutCall(c.script); // 첫 주 대본 전화(DAY 2 승재): 받기만 · 끝나면 그 방으로
  return (
    <div class="modal call-modal" role="dialog" aria-modal="true" aria-label={`${name} 전화`}>
      <div class="modal-card call-card">
        {ring && <PreloadArt src={faceSpec(c.member, def?.face ?? 'flat').portrait} />}
        <div class="call-face"><IllustOr id={c.member} mood={live ? def?.face ?? 'flat' : 'flat'} className="call-illust" fallback={<MemberFace id={c.member} mood={live ? def?.face ?? 'flat' : 'flat'} size={96} />} /></div>
        <p class="call-name"><b>{name}</b><span><SignalIcon name={live ? 'call-active' : 'call-incoming'} />{live ? '통화 중'  : c.urgent ? '전화가 온다 · 급한 듯하다' : '전화가 온다'}</span></p>
        {t && <div class="call-lines">{t.lines.filter((l) => l.kind !== 'note').map((l, i) => <p key={i} class={l.from === 'manager' ? 'me' : ''}>{l.text}</p>)}</div>}
        <div class="call-acts">
          {ring && <>
            <button class="primary" onClick={() => run((x) => act.chat.answer(x))}>받기</button>
            {!scripted && <button onClick={() => run((x) => act.chat.later(x))}>나중에 걸기</button>}
            {!scripted && <button class="ghost" onClick={() => run((x) => act.chat.decline(x))}>안 받기</button>}
          </>}
          {live && callOptions(s, R).map((o) => <button key={o.id} class="chat-opt" onClick={() => { run((x) => act.chat.callChoose(x, o.id)); if (scripted) onEnd?.(c.member); }}>{o.label}<Fx text={callReplyHint(s, o.id, R)} /><SkillTag text={callSkill(s, o.id, R)} /></button>)}
        </div>
      </div>
    </div>
  );
}

/** 수첩 '들은 것': 멤버 · 바깥 인물 · 잡연락이 흘린 조각(교차 언급). 최근 것부터. */
export function HeardNotes({ s }: { s: GameState }) {
  const list = (s.chat?.heard ?? []).slice(-12).reverse();
  if (!list.length) return null;
  return (
    <>
      <h2>들은 것</h2>
      <ul class="heard">
        {list.map((h, i) => <li key={i}><span class="muted small">{h.from} · {dayLabel(s, h.day * 1440) || '오늘'}</span><br />{h.text}</li>)}
      </ul>
    </>
  );
}
