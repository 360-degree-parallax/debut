import {sleeping} from '../core/schedule';
import {roomCasualOptions} from './link-reply';
import {answerCasual} from '../core/link-casual';
import {allows8} from '../core/free-eight';
import {queued} from '../core/contact-queue';
import { urgentHeld } from '../core/urgent-link';
import {createPortal} from 'preact/compat';
import {contactView,isContact} from '../core/contact-flow';
import {VnStage} from './VnStage';
import {OFFICE_BG,PRACTICE_BG} from './new-art';
import { startVisit, visitOption } from '../core/life/place';
import { canReactLink, canStartLinkLife, isLifeThread, linkLifeReaction, linkLifeSection, reactLink, startLinkLife, type LinkLifeReaction } from '../core/link-life';
import { FEEDBACK_CHANNEL, signalFeedbackHost } from '../feedback-rail';
import { galleryItems } from './gallery-defs';
import { extraPhoto } from './link-extra';
import {SeriesDoor} from './Series';
import { ChipBtn } from './LinkReply';
import { portraitUrl, cssUrl } from './Face';
import { withReplyFx } from '../core/link-fx';
import { AnswerMark, answerLabel } from './incident-done';
import { readResultLines } from './result-pref';
import { LinkAlbum, type AlbumOpen } from './LinkGallery';
import { LinkFaces, nextUnread } from './LinkFaces';
import { MeRoom, type MeMemo } from './MeRoom';
import { ME_ROOM, meEntries } from './me-room';
import { ReplyMark, RoomSide, StageUp } from './LinkSide';
import {LINK_THREAD,LEGACY_LINK} from '../core/fixed4';
import { firstNightContacts, nightFrame, lineDelay, nightCount, spoken, useAuto, useLinkLines, weekendLines } from './first-night';
import {choices as personalOptions,pending as personalPending,respond as personalReply} from '../core/personal-pulse';
import { birthdayPhoto, storyAttachment } from './StoryArt';
import { isPosterThread, posterSaved } from '../core/poster-photo';
import { LinkPhoto } from './LinkPhoto';
import { attachment } from './link-frames';
import { useBack } from './navigation';
import {promiseStory} from '../core/fandom-promise';
import {answerFandom, fandomReplies} from '../core/fandom-reply';
import {openTicket,ticketNarration,sunday,sundayEvening,ticketId,ticketThread} from '../core/day7';
import {SundayTicket,TicketAnswers} from './SundayTicket';
import {lunchThread,pollId,saturday,saturdayMorning,startLunch} from '../core/day6';
import {SaturdayPoll} from './SaturdayPoll';
import {advanceFriday,friday,fridayThread} from '../core/day5';
import {contactScene} from '../core/tutorial-b';
import {taegunOptions,answerTaegun} from '../core/story-channels';
import {tutPick} from '../core/tutscene';
import {FirstNight} from './TutScene';
import {vocalRequest,acceptVocal} from '../core/weekly-link';
import { isTutCall } from '../core/tutscene';

// 채팅 탭(LINK, DEC-084 · 086 · 088, con-05-chat §6): 방 목록 → 방 안 말풍선 · 답 고르기 · 「먼저 보내기」(멤버 방 안, DEC-099) · 걸려 온 전화.
// 선택지마다 효과 한 줄(DEC-099, 글은 core/hint.ts).
// 화면은 엔진(core/chat.ts) 상태를 읽고 act.chat만 부른다. 숨김 값(관계 숫자 · 기질 · 화법)은 쓰지 않음 — 타자 속도(ms)만 연출에 씀.
import { TutorialLock } from './TutorialLock';
import { featureOpen, unlockDay } from '../core/opening';
import { Fragment, type ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import {
  CHAT, invitedGroup, arrived, chatOpen, firstLeft, isClosed, profileOf, roomName, threadOptions, typingMs, unreadCount,
  callOptions, liveCall, pendingInvite, redialOpen,
} from '../core/chat';
import { CallBand, MissedCard } from './LinkCall';
import { firstChoices } from '../core/hint';
import { FirstPanel, type Flight } from './FirstPanel';
import type { ChatLine, ChatThread } from '../core/chat-model';
import { incidentDef, optionOpen } from '../core/incidents';
import type { GameState, Incident, Message } from '../core/model';
import { act, F, R } from '../game';
import { answerEve, eveView } from '../core/evening';
import { signed as signedWon } from '../core/settle-fmt';
import { memberColor } from './vn-logic';
import { PixelIcon, PxFace } from './pixel';
import { Pfp } from './Pfp'; // 방 안 얼굴 자리도 프사(사용자 2026-12-13)
import './chat.css';
import { Clock } from './num';
import { LinkCard, LinkWork } from './LinkCard';
import type { Choice } from './link-drafts';
import { isMet, unreadMine } from './link-rooms';
import { graphemes, perChar, typingOn } from './typing';
import { play } from './sfx';
import { playAlert } from './channel-alerts';
import { playSign } from './member-sign';
import { paidMode } from './edition-store';
import { rtReplied } from './rt-store';
import { InviteTalk, INVITE_ROOM } from './InviteTalk';
import { weekendInvite } from '../core/weekend';
import { firstWeekend } from '../core/first-week08';
import INVITE from '../../data/invite-talk.json';

type Run = (f: (s: GameState) => unknown) => void;
type Choose = (inc: Incident, opt: string) => void;

const dayLabel = (s: GameState, at: number) => {
  const d = Math.floor(at / 1440);
  return d === s.day ? '' : d === s.day - 1 ? '어제 ' : `DAY ${d + 1} `;
};
const lifeReactions: readonly { id: LinkLifeReaction; glyph: string; text: string }[] = [
  { id: 'heart', glyph: '♥', text: '하트' }, { id: 'laugh', glyph: '☺', text: '웃음' }, { id: 'surprise', glyph: '!', text: '놀람' },
];
type Held = { id: string; hide: number; answer?: true };
/** 「입력 중…」 뒤에 감출 줄 수: 상대의 첫 말풍선부터 끝까지. 상대 말이 없으면(결과 줄 · 알림뿐) 0 — 바로 반응만 보임. */
export function heldLines(lines: ChatLine[], from: number): number {
  const i = lines.findIndex((l, n) => n >= from && l.from !== 'manager' && l.from !== 'system');
  return i < 0 ? 0 : lines.length - i;
}
const isMember = (s: GameState, id: string) => s.members.some((m) => m.id === id);
/** '오늘' 장면 링크에 쓰는 답할 연락 수(사건 + 톡). */
export { waitingCount as chatWaiting } from '../core/chat';

/** want.home = 홈 소식에서 연 방(뒤로 가면 홈으로). reset = 하단 LINK 탭을 누를 때마다 늘어나는 수(방을 닫고 첫 화면으로). */
export function Chat({ s, run, choose, want, goDay, goHome, reset, active=true }: { active?:boolean; s: GameState; run: Run; choose: Choose; want?: { room: string; n: number; home?: boolean; tab?: string } | {gallery:true;n:number;team?:boolean;cut?:string} | null; goDay?: () => void; goHome?: () => void; reset?: number }) {
  const [room, setRoom] = useState<string | null>(null);
  const [album, setAlbum] = useState<{ who?: string; open?: AlbumOpen; n?: number } | null>(null);
  const [card, setCard] = useState<string | null>(null); // 프로필 카드를 연 멤버
  const [fromHome, setFromHome] = useState(false);
  // 「나에게」(DEC-381): 거기서 원래 대화로 갔으면 뒤로 = 나에게. focus = 갈 말풍선
  const me = useRef<MeMemo>({ tab: 'all', top: {} });
  const [fromMe, setFromMe] = useState<{ line: string } | null>(null);
  useEffect(() => {
    if (!want) return;
    setFromMe(null);
    if (want && !('gallery' in want) && want.room === ME_ROOM) me.current = { tab: want.tab ?? 'all', top: {} };
    setCard(null);
    if ('gallery' in want) {
      setAlbum({ open: { team: want.team, cut: want.cut }, n: want.n });
      setRoom(null);
      setFromHome(false);
    } else {
      setAlbum(null);
      setRoom(want.room);
      setFromHome(!!want.home);
    }
  }, [want?.n]);
  useEffect(() => { if (reset) { setRoom(null);setCard(null);setAlbum(null);setFromHome(false);setFromMe(null);me.current.top={}; } }, [reset]);
  const leave = () => { setAlbum(null); if (fromMe) { setFromMe(null); setRoom(ME_ROOM); return; } setRoom(null); if (fromHome) { setFromHome(false); goHome?.(); } }; // 첫 7일 대화 버튼이 방을 지목하면 그 방으로(core/firstweek.fwResolve)
  useEffect(()=>{
    if(saturdayMorning(s)&&!lunchThread(s))run(startLunch);
  },[s.day,reset]);
  const open = chatOpen(s, R);
  const groupLocked = !invitedGroup(s) && !featureOpen(s, 'social', R);
  const contact=contactScene(s)?tutPick(s,R,s.phase==='night'?'night':'morning'):null;
  const intro=contact&&(contact.id==='d1.dm'||contact.id==='d1.group')?contact:null;
  const showRoom=(id:string)=>{ setRoom(id);setCard(null);setAlbum(null);setFromHome(false);setFromMe(null); };
  const openMe=(tab?:string)=>{ if(tab) me.current={tab,top:{}}; showRoom(ME_ROOM); };
  const cardEl = card
    ? isMember(s, card)
      ? <LinkCard s={s} id={card} run={run} onClose={() => setCard(null)} onTalk={() => showRoom(card)} />
      : <LinkWork s={s} id={card} onClose={() => setCard(null)} onTalk={() => showRoom(card)} />
    : null;
  const [closedIntro,closeIntro]=useState('');
  useEffect(()=>{if(reset&&intro)closeIntro(intro.id)},[reset]);
  const introRoom=intro?.id==='d1.group'?'group':'T20';
  const introOpen=!!intro&&closedIntro!==intro.id;
  const introCount=intro?nightCount(intro,s.opening?.t4?.reading):0;
  const frame=intro?nightFrame(intro,introCount):null;
  const introContacts=intro?.id==='d1.dm'&&frame?firstNightContacts(frame).filter(id=>id!==introRoom).map(id=>({id,name:roomName(s,id)})):[];
  const introRow=frame&&intro?{
    room:{id:introRoom,name:frame.title,preview:frame.shown.filter(l=>!!l.who&&l.who!=='system').at(-1)?.text
      ?? (introRoom==='group'?'단체 대화 초대':'첫 개인 메시지'),
      kind:introRoom==='group'?'group' as const:frame.title==='안준희'?'member' as const:'outsider' as const,
      last:-1,unread:!introOpen&&!introCount?1:0,status:null,photo:'',stage:0,changed:false,badge:null,closed:false},
    received:introContacts,open:()=>{setRoom(null);setAlbum(null);closeIntro('')},
  }:undefined;
  const introEl=intro&&introOpen?<FirstNight back={()=>{setRoom(null);closeIntro(intro.id)}} key={intro.id} inline={s} active={active} initial={introCount} v={intro} run={run} finish={()=>{
    run(x=>act.tut.done(x,intro.id));
    if(intro.id==='d1.group')goHome?.();
  }}/>:null;
  if(introEl)return introEl;
  const fan=room==='T02'?fridayThread(s):undefined;
  if(fan&&!fan.read&&arrived(s,fan))return <FridayLink active={active} session={fan} run={run} page={fan.chosen.length} back={leave}/>;
  if (room === ME_ROOM) return <MeRoom s={s} memo={me.current} back={() => setRoom(null)} openRoom={showRoom}
    openChat={(to) => { setFromMe({ line: to.line }); setRoom(to.room); }} />;
  if (room === INVITE_ROOM) return <InviteTalk key={s.day} s={s} run={run} back={leave} />; // 방을 안 닫고 지난 주의 대화가 남지 않게 날마다 새로
  if (room && (room !== 'group' || !groupLocked)) return <><Room key={room} active={active} s={s} run={run} choose={choose} room={room} back={leave} goDay={goDay} openCard={() => setCard(room)} openRoom={showRoom} focus={fromMe?.line} openAlbum={(shot) => setAlbum({ who: room, open: { shot } })} album={album?.who === room} albumOpen={album?.open} closeAlbum={() => setAlbum(null)} />{cardEl}</>;
  if (album) return (
    <section class="phone pane pane-chat chat lkx lkx-album" data-lk-section="gallery">
      <Back label="LINK" sub="사진첩" back={() => setAlbum(null)} />
      <LinkAlbum key={album.n} s={s} run={run} open={album.open} />
    </section>
  );
  const later = s.chat?.call?.status === 'later' ? s.chat.call : null;
  const meeting = open ? weekendInvite(s, R) : undefined;
  const enter = (id: string) => { setRoom(id); setFromHome(false); setFromMe(null); if(intro)closeIntro(intro.id); };
  const notices = <div class="lkx-notices">
    {open&&<SeriesDoor s={s} run={run} channel="L"/>}
    {later && (
      <p class="chat-later">
        {roomName(s, later.member)} · 다음 일정 시작 전까지
        <button onClick={() => run((x) => act.chat.answer(x))}>다시 걸기</button>
      </p>
    )}
  </div>;
  return (
    <section class="phone pane pane-chat chat lkx" data-lk-section="chats">
      <h2 class="lkx-title">LINK</h2>
      <LinkFaces s={s} open={enter} album={() => setAlbum({})} intro={introRow} notices={notices}
        me={{ count: meEntries(s).length, open: () => openMe() }}
        meet={meeting ? { person: meeting, ask: firstWeekend(s, s.day + 1) ? INVITE.askFirst : INVITE.ask } : undefined}
        groupLock={!intro && groupLocked ? <li><button class="chat-room lkx-row" data-room="group" disabled><span>단톡</span><TutorialLock day={unlockDay(s, 'social', R)} /></button></li> : null} />
      {cardEl}
    </section>
  );
}

function Back({ label, sub, back }: { label: string; sub?: string; back: () => void }) {
  useBack('chat', back);
  return <div class="lkx-head"><button type="button" class="chat-back lkx-back" onClick={back} aria-label="방 목록으로">‹ <b>{label}</b></button>{sub && <small>{sub}</small>}</div>;
}

function stepKey(e:KeyboardEvent){
  if(e.target===e.currentTarget&&!e.repeat&&(e.key==='Enter'||e.key===' ')){
    e.preventDefault();
    (e.currentTarget as HTMLElement).click();
  }
}

interface Bubble {
  inc?: Incident; key: string; at: number; from: string; text: string; kind?: ChatLine['kind']; meta?: string; mood?: string; thread?: ChatThread; lineIndex?: number; share?: ChatLine['share']; msg?: Message; folded?: boolean; }

export function Room({ s, run, choose, room, back, openCard, goDay, openRoom, focus, openAlbum, album, albumOpen, closeAlbum, embedded, active=true }: { active?: boolean; s: GameState; run: Run; choose: Choose; room: string; back: () => void; openCard: () => void; goDay?: () => void; openRoom?: (id: string) => void; /** 「나에게」에서 온 길: 이 말풍선(대화id#줄) 자리에서 시작 */ focus?: string; openAlbum?: (shot?: string) => void; album?: boolean; albumOpen?: AlbumOpen; closeAlbum?: () => void; embedded?: boolean }) {
  // 방금 누른 답의 반응 · 게이지 움직임(화면에서만). 반응 자체는 말풍선(line.fx)에 남음.
  const [live, setLive] = useState<{ line: ChatLine } | null>(null);
  const [cheer, setCheer] = useState(false);
  const mark = (fn: (x: GameState) => void) => {
    let line: ChatLine | undefined;
    run((x) => { line = withReplyFx(x, room, () => fn(x)); });
    setLive(line?.fx ? { line } : null);
  };
  const [reactionKey,setReactionKey]=useState<string>();
  const [ticket,reviewTicket]=useState('');
  const [planError,showPlanError]=useState('');
  const plan=room==='T01'?vocalRequest(s,R):undefined;
  const [showFolded, setShowFolded] = useState(() => !!focus && (s.chat?.threads ?? []).some((t) => focus.startsWith(t.id + '#') && t.status === 'ignored'));
  const focused = useRef(!focus);
  const [typeKey, setTypeKey] = useState<string | null>(null); // 내 새 말풍선 글자 하나씩(연출만)
  const logRef = useRef<HTMLDivElement>(null);
  const threads = (s.chat?.threads ?? []).filter((t) => t.room === room && arrived(s, t) && linkLifeSection(t)!=='archived');
  const msgs = s.inbox.filter((m) => (!m.incident||!queued(s,'post:inc:'+m.incident))&&(room === 'group' ? m.channel === 'group' : m.channel === 'dm' && m.from === room));
  // 아직 안 나온 말(DEC-354): 답장도, 방을 열 때 안 읽은 대화도 한 줄씩 저절로 나온다. hide = 그 대화 끝에서 감춘 줄 수. 저장에는 이미 다 있음
  const held = useRef<Held[]>([]);
  const known = useRef(new Set<string>());
  const [, tick] = useState(0);
  for (const t of threads) {
    if (t.vars.casual || t.read || known.current.has(t.id)) continue;
    known.current.add(t.id);
    const own = t.tpl===LINK_THREAD||t.tpl===LEGACY_LINK||t.id===pollId||t.id===ticketId; // useLinkLines가 따로 한 줄씩 보여 줌
    // 다음 날 덧붙인 말만 순차 재생한다. 전날부터 보이던 말풍선은 숨기지 않는다.
    const hide = t.vars.again ? t.lines.filter(l=>Math.floor(l.at/1440)===s.day).length
      : t.lines.length - 1 - t.lines.map(l => l.from).lastIndexOf('manager');
    if (!own && !focus?.startsWith(t.id + '#') && t.kind !== 'call' && t.status !== 'ignored' && hide > 0) held.current.push({ id: t.id, hide });
  }
  const typing = held.current[0] ?? null;
  const setTyping = (h: Held) => { held.current = [h, ...held.current.filter(x => x.id !== h.id)]; tick(n => n + 1); };
  const showNext = () => {
    const h = held.current[0];
    if (!h) return;
    held.current = h.hide > 1 ? [{ id: h.id, hide: h.hide - 1 }, ...held.current.slice(1)] : held.current.slice(1);
    tick(n => n + 1);
  };
  // 대화방 안에서 다시 건 통화(DEC-350): 대사를 c.cursor까지 말풍선으로, 답은 아래 자리에
  const rc = s.chat?.call;
  const talk = rc && rc.status === 'live' && rc.member === room ? threads.find((t) => t.id === rc.thread && t.vars._redial) : undefined;
  const voiceLines = talk?.lines.filter((l) => l.kind !== 'note' && l.kind !== 'result') ?? [];
  const spokeAt = Math.max(0, Math.min(rc?.cursor ?? 0, voiceLines.length - 1));
  const heardAll = spokeAt >= voiceLines.length - 1;
  const answerable = !!talk && (heardAll || !!rc?.urgent);
  const clock = useRef(0);
  const advance = () => run((x) => {
    const at = liveCall(x);
    if (at && at.id === rc?.id && (at.cursor ?? 0) === spokeAt) { at.cursor = spokeAt + 1; at.seconds = clock.current; }
  });
  useAuto(active && talk && !heardAll ? lineDelay({ who: room, text: voiceLines[spokeAt]!.text }, { who: room, text: voiceLines[spokeAt + 1]!.text }) : null, advance, talk ? talk.id + spokeAt : '');
  const out: Bubble[] = [];
  // 내 전송 내역은 수신 대기열과 별개. 질문과 답장 버튼은 도착할 때만 연다.
  for (const t of s.chat?.threads ?? []) {
    if (t.room !== room || t.kind !== 'life' || arrived(s,t)) continue;
    t.lines.forEach((l,i) => {
      if (l.share && l.from === 'manager') out.push({key:t.id+'#'+i,at:l.at,from:l.from,text:l.text,share:l.share,thread:t,lineIndex:i});
    });
  }
  let folded = 0;
  for (const t of threads) {
    if(t.kind==='call'&&t.status==='done'&&!t.vars._redial){
      out.push({key:t.id+'#call',at:t.at,from:'system',text:'통화 기록',kind:'note',thread:t});
      continue;
    }
    const hideFrom = t === talk ? t.lines.indexOf(voiceLines[spokeAt]!) + 1 : t.lines.length - (held.current.find(h => h.id === t.id)?.hide ?? 0);
    const isFolded = t.status === 'ignored' && Math.floor(t.at / 1440) < s.day;
    if (isFolded) folded++;
    t.lines.forEach((l, i) => { if (t.vars._redial && i === 0) return; if (i < hideFrom && (!isFolded || showFolded)) out.push({ key: `${t.id}#${i}`, at: t.id===ticketId ? Math.floor(t.at/1440)*1440+18*60 : l.at, from: l.from, text: l.text, kind: l.kind, meta: l.meta, mood: l.mood, thread: t, lineIndex: i, share: l.share, folded: isFolded }); });
  }
  for (const m of msgs) out.push({ key: m.id, at: m.day * 1440 + m.minute, from: m.from, text: m.text, msg: m });
  // DEC-213: 사건에 고른 답은 내 말풍선으로 남고, 그 아래에 두 불빛 · 바뀐 값이 붙음
  for (const i of s.incidents) if (i.status === 'done' && i.answeredAt !== undefined && msgs.some((m) => m.incident === i.uid)) out.push({ key: i.uid + '#me', at: i.answeredAt, from: 'manager', text: answerLabel(i), inc: i });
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
  const reactionControls = ({ thread, lineIndex, key }: Bubble) => {
    if (!thread || lineIndex === undefined || !canReactLink(s, thread.id, lineIndex)) return;
    return {
      toggle: () => setReactionKey(reactionKey === key ? undefined : key),
      pick: (reaction: LinkLifeReaction) => {
        run(x => reactLink(x, thread.id, lineIndex, reaction));
        setReactionKey(undefined);
      },
    };
  };
  const followups = fandomReplies(s,room);
  const choicesFor = (anchor:string|null) => followups.filter(row=>row.anchor===anchor).map(row=>
    <div key={row.key} class="sunday-answers" role="group" aria-label={anchor?'후일담 답장':'승재에게 먼저 연락하기'}>
      <small>{anchor?'후일담 답장':'아까 못다 한 얘기 · 승재에게 먼저 연락하기'}</small>
      {row.options.map((option,i)=><button key={i} class="chat-opt" disabled={!!typing}
        onClick={()=>mark(x=>{answerFandom(x,room,row.key,i,anchor===null)})}>
        {option.text}
        {promiseStory(option) && <small class="fx">약속 · {promiseStory(option)?.when==='today'?'오늘 홈에서':'내일'} · {promiseStory(option)?.title}</small>}
      </button>)}
    </div>);
  // 「지금은 안 넣기」로 남긴 급한 톡은 뒤로(새 연락의 답을 막지 않게)
  const pending = threads.filter(t => t.status === 'wait' && t.kind !== 'call').sort((a, b) => Number(urgentHeld(a)) - Number(urgentHeld(b)));
  const requiredWaiting = pending.find(t => !isLifeThread(t));
  const waiting = requiredWaiting ?? pending[0];
  const incs = s.incidents.filter((i) => i.status === 'open' && msgs.some((m) => m.incident === i.uid)).sort((a,b)=>Number(b.blocking)-Number(a.blocking)||a.deadline-b.deadline).slice(0,1);
  const name = roomName(s, room);
  const prof = isMember(s, room) ? profileOf(s, room) : undefined;
  const workContact=!['group','oldgroup','junk','family','friend','alumni'].includes(room.split(':')[0]??'');
  const closed = isMember(s, room) && isClosed(s, room);
  const unread = unreadMine(out, closed ? (s.chat?.closed[room] ?? 0) * 1440 : undefined); // 내 말풍선 옆 「1」: 상대가 아직 답하지 않음(닫힌 LINK로 보낸 말은 계속 남음)
  // 방을 열어 둔 동안 도착한 것은 읽음(사건 연락은 답해야 읽음)
  const sunThread=room==='T20'&&sundayEvening(s)?ticketThread(s):undefined;
  const pendingTicket=!!sunThread&&!sunThread.chosen.length;
  // 이번에 연 정기권 대화는 마지막 말풍선까지 독립적으로 보여 준다.
  // 방을 나갔다 들어오면 원래 기다리던 답장을 그대로 이어갈 수 있다.
  const [openedTicket,setOpenedTicket]=useState(pendingTicket);
  useEffect(()=>{if(pendingTicket)setOpenedTicket(true)},[pendingTicket]);
  const personal=threads.find(t=>t.id.startsWith('personal:')&&personalPending(s,t.id.slice(9)))?.id.slice(9);
  const inTicket=!!sunThread&&(pendingTicket||openedTicket);
  const fresh = unreadCount(s, room) + msgs.filter((m) => !m.read && !m.incident).length + (prof && !prof.seen ? 1 : 0);
  useEffect(() => {
    if (fresh||sunThread?.lines.length===1) run((x) => {
      if(sunThread)openTicket(x);
      act.chat.read(x, room); for (const m of x.inbox) if (!m.incident && (room === 'group' ? m.channel === 'group' : m.channel === 'dm' && m.from === room)) m.read = true; });
  }, [room, fresh, sunThread?.lines.length]);
  const [votedHere,setVotedHere]=useState(false);
  const poll=room==='group'&&saturdayMorning(s)?lunchThread(s):undefined;
  const openingThread=threads.find(t=>t.status==='wait'&&(t.tpl===LINK_THREAD||t.tpl===LEGACY_LINK));
  const sequence=poll??sunThread??openingThread;
  const notes = new Map<number,string[]>();
  if(poll && (votedHere || !poll.chosen.length)) notes.set(saturday.before.length+1,saturday.inner);
  const photoIndex=sunThread?.lines.findIndex(l=>l.kind==='photo') ?? -1;
  if(sunThread && inTicket){
    if(!sunThread.vars.follow) notes.set(0,[ticketNarration(s).thought]);
    if(photoIndex>=0) notes.set(photoIndex,ticketNarration(s).after);
  }
  const {text,positions}=weekendLines(sequence?.lines??[],notes);
  // 투표·정기권은 보낸 순서대로 노출한다. 기존 기록의 키와 시각은 그대로 둔다.
  const seq=useLinkLines(sequence,text,sequence?.chosen.length ? text.length : 1,active);
  const visibleNotes=(index:number)=> (notes.get(index)??[]).slice(0,Math.max(0,seq.count-positions[index]!-1));
  if(sequence && seq.more){
    for(let i=out.length-1;i>=0;i--){
      const row=out[i]!;
      if(row.thread===sequence && positions[Number(row.key.split('#').at(-1))]!>=seq.count)out.splice(i,1);
    }
  }
  useEffect(()=>{
    const log=logRef.current;
    if(!log)return;
    const mine=!focused.current&&log.querySelector('.me-focus');
    if(mine){
      focused.current=true;
      log.scrollTop+=mine.getBoundingClientRect().top-log.getBoundingClientRect().top;
      return;
    }
    if(sequence && (seq.more || votedHere || openedTicket)){
      log.scrollTop=log.scrollHeight;
      return;
    }
    const first=inTicket&&log.querySelector(pendingTicket?'.ticket-start':'.ticket-reply');
    if(first){
      log.scrollTop+=first.getBoundingClientRect().top-log.getBoundingClientRect().top;
      return;
    }
    const start=poll&&log.querySelector('.lunch-start');
    const card=start&&log.querySelector('.lunch-poll');
    if(!start||!card){log.scrollTop=log.scrollHeight;return}
    // 작은 화면에서도 두 선택지를 함께 보여 준다. 선택 후에는 결과와 대화 첫 줄부터 읽는다.
    const origin=log.getBoundingClientRect().top-log.scrollTop;
    const top=(poll.chosen.length?card:start).getBoundingClientRect().top;
    log.scrollTop=Math.max(top,card.getBoundingClientRect().bottom-log.clientHeight+8)-origin;
  },[room,answerable,out.length,typing?.id,typing?.hide,poll?.chosen.length,pendingTicket,seq.count,seq.more]);
  // 효과음: 방을 연 시점의 말풍선은 기록만(연 기록 · 접힌 대화는 소리 없음), 그 뒤 새로 생긴 멤버 말풍선마다 한 번
  const heard = useRef<Set<string> | null>(null);
  useEffect(() => {
    const seen = heard.current;
    const keys = out.filter((b) => !isNote(b) && !b.folded).map((b) => b.key);
    if (!seen) { heard.current = new Set(keys); return; }
    let fresh = false, from = '';
    for (const b of out) {
      if (isNote(b) || b.folded || seen.has(b.key)) continue;
      seen.add(b.key);
      if (b.from !== 'manager' && b.from !== 'system') { fresh = true; from = b.from; }
    }
    if (fresh && playAlert('receive') && from === room) playSign(room); // 단체방은 표식 없음
  }, [out.map((b) => b.key).join('|')]);
  // 한 줄씩 저절로. 내 답 바로 뒤 첫 말은 관계에 따른 「입력 중」 시간도 지킴. 대화를 누르면 바로 다음 줄
  const talkLines = typing ? threads.find(t => t.id === typing.id)?.lines : undefined;
  const nextLine = typing && talkLines?.[talkLines.length - typing.hide];
  const lastLine = typing && talkLines?.[talkLines.length - typing.hide - 1];
  const said = (l: ChatLine) => ({ who: l.from, text: l.text });
  const wait = !typing ? null : !nextLine ? 0 : nextLine.kind === 'result' ? 300
    : Math.max(typing.answer && isMember(s, room) ? typingMs(s, room, R) : 0, lineDelay(lastLine ? said(lastLine) : undefined, said(nextLine)));
  useAuto(active ? wait : null, showNext, typing ? typing.id + typing.hide : '');
  const incoming = !!nextLine && spoken(said(nextLine)) || seq.incoming;
  // 탭 · 클릭(말풍선 영역) 또는 Enter/Space로 타이핑을 바로 끝냄
  useEffect(() => {
    if (!typeKey) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') setTypeKey(null); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [typeKey]);
  // 답이 다 온 뒤: 단계가 올랐으면 한 번 크게, 게이지의 ▲▼는 잠시 뒤 거둠
  useEffect(() => {
    if (!live?.line.fx || typing) return;
    if (live.line.fx.up) { const a = setTimeout(() => setCheer(true), 700); const b = setTimeout(() => setCheer(false), 3400); return () => { clearTimeout(a); clearTimeout(b); }; }
    const id = setTimeout(() => setLive(null), 2600);
    return () => clearTimeout(id);
  }, [live, !!typing]);
  const [reading,setReading]=useState<{thread:string;opt:string}>();
  const reply = (t: ChatThread, opt: string, finished=false) => {
    if(!finished&&contactView(s,t,opt)){
      setReading({thread:t.id,opt});
      return;
    }
    const previous=s.chat?.seq;
    play('send');
    const before = t.lines.length;
    mark((x) => { if(act.chat.reply(x, t.id, opt))rtReplied(x, t.id); }); // 실시간 선톡: 빨리 답하면 호감도 +1(DEC-152)
    const after = s.chat?.threads.find((x) => x.id === t.id);
    const added = after ? heldLines(after.lines, before) : 0;
    if(isContact(t)&&previous!==s.chat?.seq){
      const next=s.chat?.threads.at(-1);
      if(next?.life===t.life&&next&&arrived(s,next)&&next.room!==room)openRoom?.(next.room);
    }
    if (added && !(t===sequence && after?.status==='wait')) setTyping({ id: t.id, hide: added, answer: true });
    const mine = after ? after.lines.findIndex((l, i) => i >= before && l.from === 'manager' && l.kind !== 'note') : -1;
    setTypeKey(mine >= 0 && typingOn() ? `${t.id}#${mine}` : null);
  };
  const opts = waiting && !typing && !incs.length ? threadOptions(s, waiting) : [];
  // DEC-338 밤에 온 물음: 답은 그 사람의 이 방에서 한다. 답하면 말풍선으로 남고, 바뀐 내일이 한 줄 붙는다
  const eve = s.phase === 'night' && s.studio?.eve?.who === room && !waiting && !plan && !incs.length && !personal ? eveView(s, R, F) : null;
  const asked = eve?.place === 'link' && eve.pick === undefined && eve.options.length > 0 && threads.some((t) => t.id === s.studio?.eve?.chat) ? eve : null;
  const answerAsked = (option: string) => {
    const t = threads.find((x) => x.id === s.studio?.eve?.chat)!, before = t.lines.length;
    play('send');
    run((x) => { answerEve(x, R, F, option); });
    const after = s.chat?.threads.find((x) => x.id === t.id), added = after ? heldLines(after.lines, before) : 0;
    if (added) setTyping({ id: t.id, hide: added, answer: true });
    setTypeKey(after && after.lines.length > before && typingOn() ? `${t.id}#${before}` : null);
  };
  // 답장 칩: 누르면 초안만 바뀜. 보내기는 따로(한 번만). 효과는 기존 선택 id에만 연결.
  const choices: Choice[] = [];
  if (!seq.more && !inTicket && !talk) {
    if (asked && !typing) for (const o of asked.options) choices.push({ key: `eve:${o.act || 'none'}`, label: o.label, note: o.cost ? signedWon(-o.cost) : undefined, run: () => answerAsked(o.act) });
    if(room==='T02'&&!asked&&!personal&&!typing&&!waiting&&!plan&&!incs.length){
      for(const o of taegunOptions(s,R))choices.push({key:'w09:'+o.id,label:o.label,run:()=>{play('send');mark(x=>{answerTaegun(x,R,o.id)});}});
    }
    if (personal && !typing && !waiting && !plan && !incs.length) personalOptions[personal]?.forEach(([line], i) => choices.push({ key: `p:${i}`, label: line, run: () => { play('send'); mark(x => { personalReply(x, personal, i); }); } }));
    for (const inc of incs) for (const o of incidentDef(inc.id)!.options) choices.push({ key: `i:${inc.uid}:${o.id}`, label: o.label, run: () => { play('send'); choose(inc, o.id); } });
    if (waiting&&!incs.length) for (const o of opts) choices.push({ key: `r:${o.id}`, label: o.label, run: () => reply(waiting, o.id) });
  }
  if (!choices.length && !seq.more && !inTicket && !talk && !typing && !waiting && !plan && !incs.length && !personal && !asked) {
    for (const o of roomCasualOptions(s,room) ?? []) {
      choices.push({key:'casual:'+o.thread+o.index,label:o.label,run:()=>{
        play('send');
        run(x=>{answerCasual(x,o.thread,o.index);});
      }});
    }
  }
  const pick = (c: Choice) => c.run(); // 누르면 바로 보냄(DEC-198). 누르고 손을 떼야 눌린 것으로 침
  const first = !typing ? firstChoices(s, room, R) : null; // 답할 것이 없을 때만(DEC-099)
  const [firstOpen, setFirstOpen] = useState(false); // ＋로 여는 먼저 연락하기(방 오른쪽 자리, DEC-244)
  const [flight, setFlight] = useState<Flight | null>(null); // 방금 보낸 말풍선이 대화 자리로 가는 연출만
  const sendFirst = (kind: string) => {
    play('send');
    let id: string | null = null;
    mark((x) => { id = act.chat.first(x, room, kind)?.id ?? null; });
    const t = id ? s.chat?.threads.find((x) => x.id === id) : undefined;
    const added = t ? heldLines(t.lines, 0) : 0;
    if (t && added && t.kind !== 'call') setTyping({ id: t.id, hide: added, answer: true });
  };
  // 첫 주 대본 전화(DAY 2 승재)가 끝나 그 방이 열려 있는 밤: 뒤로 가기 없이 스케줄로(거기에 「하루 마치기」)
  const tc = s.chat?.call;
  const dayGo = !!goDay && s.phase === 'night' && !!tc && tc.status === 'done' && isTutCall(tc.script) && tc.member === room && !requiredWaiting && incs.length === 0 && !typing;
  // 「먼저 연락하기」 하나: 먼저 보내기(하루 횟수)와 일상 대화 시작(횟수 없음)을 눌러 연 시트에서 고름
  const asleep=sleeping(s,room);
  const canSend = !asleep && !!first && opts.length === 0 && incs.length === 0 && !talk;
  const canLife = !typing && !talk && canStartLinkLife(s, R, room);
  const sendable = isMember(s, room) && !closed && chatOpen(s, R);
  // 저녁에 그 멤버가 있는 곳으로 만나러 가기(#438 · #444). 만나면 이 방에 장면이 이어진다
  const visit = !typing && !talk && !incs.length ? visitOption(s, room, R) : undefined;
  const goVisit = () => {
    play('send');
    let id: string | undefined;
    mark((x) => { id = startVisit(x, R, room)?.id; });
    const t = s.chat?.threads.find((x) => x.id === id), added = t ? heldLines(t.lines, 0) : 0;
    if (t && added) setTyping({ id: t.id, hide: added, answer: true });
  };
  const sheetOn = firstOpen && (canSend || canLife || !!visit);
  useEffect(() => {
    if (!sheetOn) return;
    signalFeedbackHost(FEEDBACK_CHANNEL.cover);
    return () => signalFeedbackHost(FEEDBACK_CHANNEL.uncover);
  }, [sheetOn]);
  const readingThread=reading&&threads.find(t=>t.id===reading.thread);
  const playback=readingThread&&reading&&contactView(s,readingThread,reading.opt);
  const closeFirst = () => setFirstOpen(false);
  const redialBusy = !!rc && (['ring', 'later', 'live'].includes(rc.status) || !!rc.receipt) || !!pendingInvite(s);
  const redialFor = (t: ChatThread) => {
    const c = s.chat?.callbacks?.find((x) => t.id === x.id + ':missed' && redialOpen(s, x, R) && !(rc?.id === x.id && rc.status === 'live'));
    return c && (() => { play('send'); run((x) => act.chat.callback(x, c.id)); });
  };
  const answerCallWith = (id: string) => {
    if (!talk || !rc) return;
    play('send');
    const key = talk.id;
    mark((x) => { const at = liveCall(x); if (at?.id === rc.id) { at.seconds = clock.current; act.chat.callChoose(x, id); } });
    const after = s.chat?.threads.find((x) => x.id === key);
    const mine = after ? after.lines.findIndex((l) => l.from === 'manager') : -1;
    const added = after && mine >= 0 ? heldLines(after.lines, mine) : 0;
    if (added) setTyping({ id: key, hide: added, answer: true });
  };
  useBack('chat', playback?()=>setReading(undefined):sheetOn ? closeFirst : back);
  if(playback&&readingThread&&reading){
    const cast=[...new Set(playback.lines.map(l=>l.who))].filter(id=>isMember(s,id)).map(id=>({id,kind:'member' as const}));
    return createPortal(<VnStage state={s} modal="wide" label={playback.title} chapter={playback.place}
      bg={/연습실/.test(playback.place)?PRACTICE_BG:OFFICE_BG}
      cast={cast} lines={playback.lines} book={false}
      onClose={()=>setReading(undefined)}
      onFinish={()=>{setReading(undefined);reply(readingThread,reading.opt,true);}}/>,document.querySelector('.wrap.app')??document.body);
  }
  const photos = isMember(s, room) ? galleryItems(s).filter((x) => x.who === room).length : 0;
  const next = !waiting && !opts.length && !incs.length && !choices.length && !sunThread?.lines.length ? nextUnread(s, room) : null;
  // 먼저 연락하기 판 위에 보이는 그 멤버의 마지막 말(DEC-295)
  const liveNow = live?.line.fx ? { fx: live.line.fx, waiting: !!typing } : undefined;
  return (
    <section style={{ '--lk-room-bg': cssUrl('scene/portrait/practice-room.webp'), '--mc': memberColor(room)?.bg ?? '#9b7bf0', '--mc-deep': ANSWER_ON[room] ?? '#5436aa' } as Record<string, string>} class={(embedded ? 'chat chat-in lkx lkx-room lkx-embed' : 'phone pane pane-chat chat chat-in lkx lkx-room') + (liveNow && !liveNow.waiting ? ' moving' : '') + (sheetOn ? ' first-on' : '')} aria-label={name} data-lk-room={room}>
      {!embedded && <RoomSide s={s} id={room} quad={room==='group'} live={liveNow} openCard={openCard} calm={sheetOn ? prof?.status ?? '' : undefined} />}
      <div class="chat-bar lkx-bar">
        <button type="button" class="chat-back lkx-back" onClick={sheetOn ? closeFirst : back} aria-label={sheetOn ? '먼저 연락하기 닫기' : embedded ? '대화 닫기' : '방 목록으로'}>‹ <b>{embedded ? name : 'LINK'}</b></button>
        <span class="lkx-tools">
          {album ? <button type="button" class="lkx-pill" onClick={closeAlbum}>대화로</button> : <>
            {photos > 0 && openAlbum && <button type="button" class="lkx-pill" data-lk-photos onClick={() => openAlbum()}><PixelIcon name="photo"/>사진 {photos}</button>}
            {(sendable || canStartLinkLife(s, R, room)) && <button type="button" class="lkx-pill" data-lk-first disabled={!canSend && !canLife && !visit} onClick={() => setFirstOpen(true)}>{asleep?'일찍 잠들었어요':'먼저 연락하기'}{!asleep && sendable && <> <b>{firstLeft(s, R)}번</b></>}</button>}
            {room === 'junk' && <button type="button" class="lkx-pill" data-lk-act="delete" onClick={() => { run((x) => act.chat.dismissJunk(x)); back(); }}>지우기</button>}
          </>}
        </span>
      </div>
      <div class="lkx-main">
      {album ? <LinkAlbum s={s} run={run} who={room} open={albumOpen} /> : <>
      <CallBand live={!!talk} start={rc?.seconds ?? 0} soft={!!rc && (rc.urgent || rc.script === 'call_fan_worry')} clock={clock} />
      <div class="chat-log" ref={logRef} tabIndex={seq.more||typing?0:undefined} onKeyDown={stepKey} data-step={seq.more||typing?'manual':undefined} onClick={e=>{
        if((e.target as Element).closest('button,dialog'))return;
        if(typeKey)setTypeKey(null);
        else if(talk&&!heardAll)advance();
        else if(seq.more)seq.next();
        else if(typing)showNext();
      }}>
        {folded > 0 && <button class="chat-fold" onClick={() => setShowFolded(!showFolded)}>{CHAT.notes.folded} {folded}건 {showFolded ? '접기' : '펼치기'}</button>}
        {out.length === 0 && folded === 0 && !typing && <p class="muted small">아직 나눈 대화가 없어요.</p>}
        {out.map((b, i, all) => {
          // 반응이 남은 답 뒤의 결과 줄은 같은 말을 두 번 하는 것이라 감춤
          if (b.kind === 'result' && b.thread?.lines.slice(0, b.lineIndex).reverse().find((l) => l.from === 'manager')?.fx) return null;
          const line = b.thread && b.lineIndex !== undefined ? b.thread.lines[b.lineIndex] : undefined;
          const fresh = !!line && line === live?.line;
          const d = Math.floor(b.at / 1440);
          const chip = !isNote(b) && b.at >= 0 && (i === 0 || Math.floor(out[i - 1]!.at / 1440) !== d);
          // 다른 톡이 시작되면 날짜 표시와 같은 모양으로 그 시각을 넣음. 앞 톡과 같은 시각이면 살짝 띄우기만
          const said = isNote(b) || chip ? undefined : all.slice(0, i).reverse().find((x) => !isNote(x));
          const other = !!said && talkOf(said) !== talkOf(b), mark = other && b.at >= 0 && Math.floor(said!.at) !== Math.floor(b.at);
          const missed = isMissed(b);
          return (
            <Fragment key={b.key}>
              {(chip || mark) && <p class={'chat-date' + (mark ? ' mid' : '')}><span>{d === s.day ? '오늘' : d === s.day - 1 ? '어제' : `DAY ${d + 1}`} <Clock min={b.at} /></span></p>}
              {pendingTicket&&b.key===ticketId+'#0'&&<span class="ticket-start" aria-hidden="true"/>}
              {sunThread&&b.key===ticketId+'#'+(sunThread.vars.follow?2:sunday.intro.length+2)&&<span class="ticket-reply" aria-hidden="true"/>}
              {b.key===pollId+'#0'&&<span class="lunch-start" aria-hidden="true"/>}
              {b.key===focus&&<span class="me-focus" aria-hidden="true"/>}
              {missed ? <div class="lk-missed-row">
                <span class="bav" aria-hidden="true"><ChatAvatar s={s} id={room} size={40}/></span>
                <MissedCard s={s} member={room} redial={redialFor(b.thread!)} busy={redialBusy} />
                <span class="t">{dayLabel(s, b.at)}<Clock min={b.at} /></span>
              </div> : b.meta===pollId ? <SaturdayPoll reading={seq.more} s={s} run={run} onVote={()=>setVotedHere(true)}/> :
              <><BubbleView s={s} b={b} openShot={openAlbum} reactionOpen={reactionKey===b.key} onReaction={reactionControls(b)} apart={other && !mark} timed={chip || mark} prev={chip ? undefined : out[i - 1]} next={out[i + 1]} unread={unread.has(b.key)} typeIt={b.key === typeKey} onTyped={() => setTypeKey(null)} face={!isMissed(all[i - 1]) && (chip || all.slice(0, i).reverse().find((x) => !isNote(x))?.from !== b.from)} />
              {b.inc && <AnswerMark s={s} inc={b.inc} room={room} />}
              {line?.fx && b.from === 'manager' && !(fresh && typing) && <ReplyMark s={s} room={room} fx={line.fx} live={fresh} numbers={readResultLines()} />}</>}
              {b.msg && choicesFor(b.key)}
              {pendingTicket&&visibleNotes(0).length>0&&b.key===ticketId+'#0'&&<p class="sunday-inner">{ticketNarration(s).thought}</p>}
              {pendingTicket&&b.thread?.id===ticketId&&b.kind==='photo'&&<>
                <div class="sunday-inner">{visibleNotes(photoIndex).map(line=><p key={line}>{line}</p>)}</div>
                {!seq.more && <TicketAnswers run={run}/>}
              </>}
              {poll&&(votedHere||!poll.chosen.length)&&b.key===pollId+'#'+(saturday.before.length+1)&&
                <div class="lunch-inner">{visibleNotes(saturday.before.length+1).map(line=><p key={line}>{line}</p>)}</div>}
            </Fragment>
          );
        })}
        {incoming && <div class="brow them head" aria-live="polite"><span class="bav" aria-hidden="true">{<ChatAvatar s={s} id={room} size={40}/>}</span><div class="bub them typing"><span class="chat-who">{name}</span><span class="txt">입력 중…</span></div></div>}
        {choicesFor(null)}
        {closed && <p class="chat-note">{CHAT.notes.closed}</p>}
      </div>
      {choices[0]?.key.startsWith('casual:') && <Answers note="답장하지 않아도 돼요">
        {choices.map(c=><ChipBtn key={c.key} c={c} pick={pick}/>)}
      </Answers>}
      {!seq.more&&(personal||asked||choices.some(c=>c.key.startsWith('w09:')))&&!typing&&!inTicket&&!waiting&&!plan&&!incs.length&&<Answers note={personal?'오늘 안에 답장':asked?undefined:'태건의 질문 · 다음 주 촬영 전까지 답장'}>
        {choices.map(c=><ChipBtn key={c.key} c={c} pick={pick}/>)}
      </Answers>}
      {!seq.more&&plan&&!waiting?.vars.daily&&!typing&&<div class={'chat-opts'+(ticket?' lkx-plan':'')}>
        {!ticket?<button class="chat-opt" onClick={()=>{showPlanError('');reviewTicket(plan.token)}}>금요일 오전 일정 확인　›</button>:<>
          <small>DAY {plan.day+1}　{plan.from} → 승재 보컬 연습</small>
          {plan.cost.text&&<small>{plan.cost.text}</small>}
          {(planError||plan.error)&&<small role="alert">{planError||plan.error}</small>}
          <button class="chat-opt" onClick={()=>reviewTicket('')}>취소</button>
          <button class="chat-opt plan-accept" disabled={!!plan.error} onClick={()=>run(x=>{const err=acceptVocal(x,R,ticket);showPlanError(err);if(!err)reviewTicket('')})}>일정 확정하고 답장</button>
        </>}
      </div>}
      {!seq.more && !inTicket && (opts.length > 0 || incs.length > 0) && (
        <Answers note={sunThread && waiting && opts.length > 0 ? `이전 톡에 답장 · ${waiting.lines.at(-1)?.text}` : incs.map((inc) => incidentDef(inc.id)?.title).filter(Boolean).join(' · ')}>
          {incs.flatMap((inc) => incidentDef(inc.id)!.options.map((o) => {
            const c = choices.find((x) => x.key === `i:${inc.uid}:${o.id}`) ?? { key: `i:${inc.uid}:${o.id}`, label: o.label, run: () => {} };
            return <ChipBtn key={c.key} c={c} pick={pick} disabled={!optionOpen(s, o, R)||!allows8(s,inc,o.id,R)} />;
          }))}
          {waiting && opts.map((o) => {
            const c = choices.find((x) => x.key === `r:${o.id}`) ?? { key: `r:${o.id}`, label: o.label, run: () => {} };
            return <ChipBtn key={waiting.id+':'+waiting.turn+':'+waiting.vars.page+':'+c.key} c={c} pick={pick} line={!!o.line} />;
          })}
        </Answers>
      )}
      {answerable && !typing && <div class="lk-call-opts" role="group" aria-label="통화 답">
        {callOptions(s, R).map((o) => <button type="button" key={o.id} class="lk-call-opt" data-lk-call-opt={o.id} onClick={() => answerCallWith(o.id)}>{o.label}</button>)}
      </div>}
      {next && openRoom && !seq.more && !typing && !talk && !(plan && ticket) && <button type="button" class="lkx-next" data-lk-next={next.id} onClick={() => openRoom(next.id)}>
        {isMember(s, next.id) ? <PxFace id={next.id} /> : <Pfp link who={next.id} kind={next.kind} photo={next.photo} size={30} />}다음 연락: {isMember(s, next.id) ? next.name.slice(-2) : next.name} ›
      </button>}
      {dayGo && <button class="chat-daygo primary" onClick={goDay}>스케줄로 · 하루 마치기</button>}
      </>}
      </div>
      {sheetOn && <FirstPanel s={s} room={room} name={name} onClose={closeFirst} kinds={canSend && first ? first.kinds : []} waiting={!first && firstLeft(s, R) > 0} canLife={canLife} visit={visit}
        onVisit={() => { goVisit(); closeFirst(); }}
        onSend={(kind, from) => { sendFirst(kind); closeFirst(); setFlight(from ?? null); }}
        onLife={() => { run((x) => startLinkLife(x, R, room)); closeFirst(); }} />}
      {flight && <p class="fp-flight" aria-hidden="true" onAnimationEnd={() => setFlight(null)} style={{ top: flight.top + 'px', left: flight.left + 'px', width: flight.width + 'px', height: flight.height + 'px' }}>{flight.text}</p>}
      {cheer && live?.line.fx?.up && <StageUp s={s} up={live.line.fx.up} bits={live.line.fx.bits} close={() => setCheer(false)} />}
    </section>
  );
}

/** 답장 줄: 두 개가 한 줄에 안 들어가면 글을 자르지 않고 위아래로 쌓음. */
function Answers({ note, children }: { note?: string; children: ComponentChildren }) {
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    el.classList.remove('stack');
    const items = [...el.children] as HTMLElement[];
    if (items.length > 1 && items.some((c) => c.offsetTop !== items[0]!.offsetTop)) el.classList.add('stack');
  });
  return <div class="chat-opts lk-chips lkx-answers">{note && <small>{note}</small>}<div class="lkx-answer-row" ref={row}>{children}</div></div>;
}

const isMissed = (b?: Bubble) => !!b && b.lineIndex === 0 && b.thread?.kind === 'call' && b.thread.id.endsWith(':missed');
/** 같은 톡인지 가리는 값. 대화가 아닌 연락은 온 시각으로 나눔 */
const talkOf = (b: Bubble) => b.thread?.id ?? 'm' + b.at;
const isNote = (b?: Bubble) => !!b && (b.kind === 'note' || (b.from === 'system' && !b.msg));

/** 고른 답 말풍선의 바탕(멤버 색을 흰 글이 읽히게 짙게) */
const ANSWER_ON: Record<string, string> = { T01: '#5436aa', T02: '#2a7f46', T03: '#2c5ab0', T20: '#9c5a0e' };

/** 말풍선 한 줄(메신저식): 멤버는 왼쪽 둥근 얼굴 · 묶음(같은 사람 연속) 첫 말풍선에만 얼굴 · 이름, 시간은 묶음 마지막 옆. */
// 기존 저장본도 실제로 전달된 사진 설명 줄에서만 첨부를 연다.
export function personalAttachments(tpl:string|undefined,from:string,text:string){
  if(from==='manager')return [];
  const frame=(name:string,alt:string)=>({src:'art/link-personal/'+name+'.webp',alt});
  if(tpl==='personal:S41'&&text.startsWith('사진 3장 ·'))return [
    {src:'art/pulse/personal/portrait-1.webp',alt:'정면을 본 승재'},
    frame('S41-2','준희 손이 걸린 채 웃으며 돌아보는 승재'),
    frame('S41-3','승재만 남긴 정사각형 사진'),
  ];
  if(text.startsWith('사진 · ')){
    if(tpl==='personal:D33')return [frame('D33-1','눈을 살짝 감은 도하')];
  }
  return [];
}

function ChatAvatar({s,id,size}:{s:GameState;id:string;size:number}){
  if (isMember(s,id)) return <PxFace id={id}/>;
  const kind = (id==='group'||id==='oldgroup') ? 'group' : id==='junk' ? 'junk' : 'outsider';
  return <Pfp link who={id} kind={kind} size={size}/>;
}

function BubbleView({ s, b, apart, timed, prev, next, unread, typeIt, onTyped, face = true, onReaction, reactionOpen, openShot }: { openShot?: (id: string) => void; s: GameState; b: Bubble; /** 앞 말풍선과 다른 톡(시각 표시가 없을 때) */ apart?: boolean; /** 바로 위에 같은 시각이 보임 */ timed?: boolean; prev?: Bubble; next?: Bubble; unread?: boolean; typeIt?: boolean; onTyped?: () => void; face?: boolean; reactionOpen?: boolean; onReaction?: {toggle:()=>void; pick:(reaction:LinkLifeReaction)=>void} }) {
  if(b.thread?.kind==='call'&&b.thread.status==='done'&&!b.thread.vars._redial){
    const t=b.thread;
    return <details class="ph-history"><summary><Clock min={t.at}/> 통화 기록　⌄</summary>
      {t.lines.filter(l=>l.kind!=='note').map((l,i)=><p key={i}><b>{l.from==='manager'?'나':l.from==='system'?'':roomName(s,l.from)}</b>　{l.text}</p>)}
    </details>;
  }
  if (b.kind === 'result') return <p class="chat-result" role="status">{b.text}</p>; // 결과 한 줄(DEC-138): 말풍선 밖, 답 직후 한 번
  // DEC-377 실력 사진: 안내 줄에는 시각을 붙이지 않고, 큰 사진 아래에 사진첩으로 가는 줄
  const skill = !!b.thread && isPosterThread(b.thread);
  const met = isMet(b.thread?.life); // 만나서 본 장면: 안내 줄보다 크게 읽힌다(#443)
  if (isNote(b)) return <p class={met ? 'chat-note met' : 'chat-note'}>{b.text}{!skill && !(isNote(prev) && prev!.at === b.at) && <span class="t">{dayLabel(s, b.at)}<Clock min={b.at} /></span>}</p>; // 이어진 지문은 첫 줄에만 시각
  const frames=personalAttachments(b.thread?.tpl,b.from,b.text);
  const pass=b.kind==='photo'&&b.thread?.id===ticketId;
  const captured = b.kind==='photo' && b.thread?.id==='intro:d5.taegun';
  const shot = skill && b.kind==='photo' ? galleryItems(s).find(it=>it.id===b.thread!.tpl) : undefined;
  const photo=b.kind==='photo' && !skill ? extraPhoto(b.thread?.tpl,b.from,b.meta) ?? attachment(b.thread?.tpl,b.from) ?? storyAttachment(b.thread?.tpl,b.from,b.thread?.vars?.['취미']) : birthdayPhoto(s,b.msg);
  const share = b.share;
  const sharedPhoto = share?.kind==='photo' ? galleryItems(s).find(it=>it.id===share.id) : undefined;
  const reaction = onReaction && b.thread && b.lineIndex!==undefined ? linkLifeReaction(s,b.thread.id,b.lineIndex) : undefined;
  const currentReaction = lifeReactions.find(item=>item.id===reaction);
  const mine = b.from === 'manager';
  const who = mine ? '' : b.msg ? (isMember(s, b.from) ? roomName(s, b.from) : '알림') : b.meta && b.from === 'junk' ? b.meta : roomName(s, b.from);
  const head = !prev || isNote(prev) || prev.from !== b.from;
  const tail = !next || isNote(next) || next.from !== b.from;
  const clock=b.thread?.id===pollId && b.meta==='lunch-reply'?10*60+32:b.at;
  const time = tail && !timed ? <span class="t">{dayLabel(s, b.at)}<Clock min={clock} /></span> : null;
  return (
    <div class={`brow ${b.thread?.id===pollId?'lunch-line':''} ${mine ? 'me' : 'them'} ${head ? 'head' : ''} ${apart ? 'apart' : ''} ${b.folded ? 'folded' : ''}`}>
      {mine && (unread || time) && <span class="b-meta">{unread && <b class="b-unr" aria-label="상대가 아직 안 읽음">1</b>}{time}</span>}
      {!mine && <span class={`bav ${head && face ? '' : 'gap'}`} aria-hidden="true">{head && face && (<ChatAvatar s={s} id={b.from} size={40}/>)}</span>}
      <div class={`bub ${mine ? 'me' : 'them'}`} tabIndex={onReaction ? 0 : undefined}>
        {!mine && head && <span class="chat-who">{who}</span>}
        {share && <small class="lk-life-content-type">{share.kind==='photo'?'공유한 사진':share.kind==='news'?'공유한 POST':'공유한 게시물'}</small>}
        {sharedPhoto && <LinkPhoto id={{src:sharedPhoto.image,alt:sharedPhoto.title}} who={who} />}
        {frames.map(frame=><LinkPhoto key={frame.src} id={frame} who={who} meta={frame.alt}/>)}
        {shot && <>
          <LinkPhoto wide id={{src:shot.image,alt:b.meta ?? shot.title}} who={who} />
          {openShot ? <button type="button" class="lk-shot-saved" data-lk-saved onClick={()=>openShot(shot.id)}>{posterSaved} ›</button> : <small class="lk-shot-saved">{posterSaved}</small>}
        </>}
        {pass ? <SundayTicket week={Math.floor(b.at/10080)+2}/> : captured ? <FridayCapture sent/> : photo ? <LinkPhoto key={typeof photo==='string'?photo:photo.src} id={photo} who={who} meta={b.from==='T01' && /^ma:push:[12]$/.test(b.thread?.tpl??'') && typeof photo!=='string'?photo.alt:b.meta}/> : b.kind === 'photo' && !skill && <span class="chat-photo" aria-label="사진"><i aria-hidden="true" />{b.meta}</span>}
        {b.kind === 'voice' && <span class="chat-voice" aria-label="음성메모"><i aria-hidden="true" />{b.meta}</span>}
        {pass||captured||(skill&&b.kind==='photo') ? null : typeIt && !b.kind ? <TypedText text={b.text} done={onTyped} /> : <span class={`txt ${b.kind === 'deleted' ? 'deleted' : ''}`}>{b.text}</span>}
      </div>
      {onReaction && <div class="lk-life-reactions">
        <button type="button" class="lk-life-reaction" aria-label={currentReaction ? currentReaction.text+' 반응 변경' : '메시지에 반응'}
          aria-expanded={!!reactionOpen} data-link-life-reaction={reaction ?? ''} onClick={onReaction.toggle}>{currentReaction?.glyph ?? '☺'}</button>
        {reactionOpen && <div class="lk-life-reaction-list" role="group" aria-label="메시지 반응">
          {lifeReactions.map(item=><button key={item.id} type="button" aria-label={item.text} aria-pressed={reaction===item.id}
            onClick={()=>onReaction.pick(item.id)}>{item.glyph}</button>)}
        </div>}
      </div>}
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

export {IncomingCall} from './Call';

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


function FridayLink({session,run,page,back,active}:{active:boolean;session:object;run:Run;page:number;back:()=>void}){
  const log=useRef<HTMLDivElement>(null);
  const done=page>=friday.pages.length;
  const lines=friday.pages.slice(0,page).flat();
  const seq=useLinkLines(session,lines.map(l=>({who:l.who??'',text:l.text})),lines.length,active);
  useEffect(()=>{
    const el=log.current;
    if(el)el.scrollTop=el.scrollHeight;
  },[page,seq.count]);
  const readMore=page>0&&page<friday.pages.length-1;
  const advance=()=>{seq.beginPage();run(x=>advanceFriday(x,page))};
  const upcoming=friday.pages[page]?.[0];
  useAuto(active&&readMore&&!seq.more&&upcoming?lineDelay(lines.at(-1),{who:upcoming.who??'',text:upcoming.text}):null,advance,'page'+page+seq.count);
  return <section class="phone pane pane-chat chat chat-in" data-scene="d5.link">
    <header class="chat-bar">
      <button class="chat-back" aria-label="대화 목록" onClick={back}>‹</button>
      <Pfp link who="T02" size={40}/><b>진태건</b>
    </header>
    <div ref={log} class="chat-log friday-log" tabIndex={seq.more||readMore?0:undefined} onKeyDown={stepKey} data-step={seq.more||readMore?"manual":undefined} aria-live="polite" onClick={e=>{
      if(!(e.target as Element).closest('button,dialog')){if(seq.more)seq.next();else if(readMore)advance()}
    }}>
      <p class="friday-inner">{friday.opening}</p>
      <FridayCapture/>
      {lines.slice(0,seq.count).map((l,i)=>!l.who
        ? <p key={i} class="friday-inner">{l.text}</p>
        : <div key={i} class={l.who==='manager'?'brow me':'brow them head'}>
          {l.who!=='manager'&&<span class="bav"><PxFace id={l.who}/></span>}
          <div class={l.who==='manager'?'bub me':'bub them'}>
            {l.capture&&<FridayCapture sent/>}
            <span class="txt">{l.text}</span>
          </div>
        </div>)}
    </div>
    <div class="chat-opts">
      {!seq.more&&!readMore&&<button class="chat-opt" onClick={advance}>
        {done?'대화 기록 보기':page===0?'태건이 메시지 읽기':'댓글 캡처 보내기'}
      </button>}
    </div>
  </section>;
}

/** 대화에 첨부한 이미지는 첫 댓글만 잘라 보낸다. 확대와 대화 기록도 같은 원본을 쓴다. */
function FridayCapture({sent=false}:{sent?:boolean}){
  const viewer=useRef<HTMLDialogElement>(null);
  const lines=sent?friday.comments.slice(0,1):friday.comments;
  const label=sent?'보낸 사진 · 산들바람 댓글':'PULSE 첫 인사 댓글';
  const picture=()=>(
    <svg viewBox={sent?'0 0 308 116':'0 0 308 194'} role="img" aria-label={lines.join(', ')}>
      <rect width="100%" height="100%" fill="#19191f"/>
      <path d="M16 20h4l4-9 4 18 4-9h4" stroke="#c2a6ff" stroke-width="2" fill="none" stroke-linejoin="round"/>
      <text x="42" y="25" font-size="15" font-weight="800" fill="#c2a6ff">PULSE</text>
      <text x="292" y="25" text-anchor="end" font-size="13" fill="#c4c2cf">첫 인사 · 댓글</text>
      {lines.map((text,i)=>{
        const [author,body]=text.split('　');
        return <g key={text} transform={`translate(0 ${38+78*i})`}>
          <path d="M14 0H294" stroke="#393941"/>
          <circle cx="31" cy="32" r="17" fill={i?'#483d5e':'#294e4b'}/>
          <text x="31" y="37" font-size="14" text-anchor="middle" font-weight="700" fill={i?'#eadfff':'#b5e9da'}>{author?.[0]}</text>
          <text x="58" y="29" font-size="14" font-weight="700" fill="#cccbd6">{author}</text>
          <text x="58" y="54" font-size="16" fill="#faf9ff">{body}</text>
        </g>;
      })}
    </svg>
  );
  return <>
    <button class={`friday-capture${sent?' sent':''}`} aria-label={label+' 확대'} onClick={()=>viewer.current?.showModal()}>
      {picture()}
      <svg class="friday-expand" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3H8 M12 3H17V8 M17 12V17H12 M8 17H3V12" stroke="currentColor" fill="none" stroke-width="1.6"/></svg>
    </button>
    <dialog class="friday-view" ref={viewer} aria-label={label} onClick={()=>viewer.current?.close()}>
      <button aria-label="사진 닫기">×</button>
      {picture()}
    </dialog>
  </>;
}
