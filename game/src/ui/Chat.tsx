import { urgentHeld } from '../core/urgent-link';
import {createPortal} from 'preact/compat';
import {contactView,isContact} from '../core/contact-flow';
import {VnStage} from './VnStage';
import {OFFICE_BG,PRACTICE_BG} from './new-art';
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
import { LinkAlbum } from './LinkGallery';
import { LinkFaces, nextUnread } from './LinkFaces';
import { ReplyMark, RoomSide, StageUp } from './LinkSide';
import {LINK_THREAD,LEGACY_LINK} from '../core/fixed4';
import { firstNightContacts, nightFrame, nightCount, useLinkLines, weekendLines } from './first-night';
import {choices as personalOptions,pending as personalPending,respond as personalReply} from '../core/personal-pulse';
import { birthdayPhoto, storyAttachment } from './StoryArt';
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
import {firstContact} from '../core/tutorial-b';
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
} from '../core/chat';
import { firstChoices } from '../core/hint';
import type { ChatLine, ChatThread } from '../core/chat-model';
import { incidentDef, optionOpen } from '../core/incidents';
import type { GameState, Incident, Message } from '../core/model';
import { act, R } from '../game';
import { Pfp } from './Pfp'; // 방 안 얼굴 자리도 프사(사용자 2026-12-13)
import './chat.css';
import { Clock } from './num';
import { LinkTickets } from './LinkHome';
import { LinkCard, LinkWork } from './LinkCard';
import type { Choice } from './link-drafts';
import { unreadMine } from './link-rooms';
import { graphemes, perChar, typingOn } from './typing';
import { play } from './sfx';
import { playAlert } from './channel-alerts';
import { AI_UI, AiChatBar, AiMark, aiDelay, type AiSub } from './AiChatBar';
import { aiLog, noteNotice } from '../core/aichat';
import { Attendance } from './Attendance';
import { paidMode } from './edition-store';
import { rtReplied } from './rt-store';
import { Shop } from './Shop';
import { InviteTalk, INVITE_ROOM } from './InviteTalk';
import { weekendInvite } from '../core/weekend';
import { firstWeekend } from '../core/first-week08';
import INVITE from '../../data/invite-talk.json';
import { AgeGate } from './AgeGate';

type Run = (f: (s: GameState) => unknown) => void;
type Choose = (inc: Incident, opt: string) => void;

const dayLabel = (s: GameState, at: number) => {
  const d = Math.floor(at / 1440);
  return d === s.day ? '' : d === s.day - 1 ? '어제 ' : `DAY ${d + 1} `;
};
const lifeReactions: readonly { id: LinkLifeReaction; glyph: string; text: string }[] = [
  { id: 'heart', glyph: '♥', text: '하트' }, { id: 'laugh', glyph: '☺', text: '웃음' }, { id: 'surprise', glyph: '!', text: '놀람' },
];
/** 「입력 중…」 뒤에 감출 줄 수: 상대의 첫 말풍선부터 끝까지. 상대 말이 없으면(결과 줄 · 알림뿐) 0 — 바로 반응만 보임. */
export function heldLines(lines: ChatLine[], from: number): number {
  const i = lines.findIndex((l, n) => n >= from && l.from !== 'manager' && l.from !== 'system');
  return i < 0 ? 0 : lines.length - i;
}
const isMember = (s: GameState, id: string) => s.members.some((m) => m.id === id);
/** '오늘' 장면 링크에 쓰는 답할 연락 수(사건 + 톡). */
export { waitingCount as chatWaiting } from '../core/chat';

/** want.home = 홈 소식에서 연 방(뒤로 가면 홈으로). reset = 하단 LINK 탭을 누를 때마다 늘어나는 수(방을 닫고 첫 화면으로). */
export function Chat({ s, run, choose, want, goNote, goDay, goHome, reset, active=true }: { active?:boolean; s: GameState; run: Run; choose: Choose; want?: { room: string; n: number; home?: boolean } | {gallery:true;n:number} | null; goNote?: (id: string) => void; goDay?: () => void; goHome?: () => void; reset?: number }) {
  const [room, setRoom] = useState<string | null>(null);
  const [album, setAlbum] = useState<{ who?: string } | null>(null);
  const [card, setCard] = useState<string | null>(null); // 프로필 카드를 연 멤버
  const [fromHome, setFromHome] = useState(false);
  useEffect(() => {
    if (!want) return;
    setCard(null);
    if ('gallery' in want) {
      setAlbum({});
      setRoom(null);
      setFromHome(false);
    } else {
      setAlbum(null);
      setRoom(want.room);
      setFromHome(!!want.home);
    }
  }, [want?.n]);
  useEffect(() => { if (reset) { setRoom(null);setCard(null);setAlbum(null);setFromHome(false); } }, [reset]);
  const leave = () => { setRoom(null); if (fromHome) { setFromHome(false); goHome?.(); } }; // 첫 7일 대화 버튼이 방을 지목하면 그 방으로(core/firstweek.fwResolve)
  useEffect(()=>{
    if(saturdayMorning(s)&&!lunchThread(s))run(startLunch);
  },[s.day,reset]);
  const open = chatOpen(s, R);
  const groupLocked = !invitedGroup(s) && !featureOpen(s, 'social', R);
  const intro=firstContact(s)?tutPick(s,R,'night'):null;
  const showRoom=(id:string)=>{ setRoom(id);setCard(null);setAlbum(null);setFromHome(false); };
  const cardEl = card
    ? isMember(s, card)
      ? <LinkCard s={s} id={card} run={run} onClose={() => setCard(null)} onTalk={() => showRoom(card)} onProfile={() => { const id = card; setCard(null); goNote?.(id); }} />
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
  const introEl=intro&&introOpen?<FirstNight back={()=>{setRoom(null);closeIntro(intro.id)}} key={intro.id} inline active={active} initial={introCount} v={intro} run={run} finish={()=>{
    run(x=>act.tut.done(x,intro.id));
    if(intro.id==='d1.group')goHome?.();
  }}/>:null;
  if(introEl)return introEl;
  const fan=room==='T02'?fridayThread(s):undefined;
  if(fan&&!fan.read&&arrived(s,fan))return <FridayLink session={fan} run={run} page={fan.chosen.length} back={leave}/>;
  if (room === INVITE_ROOM) return <InviteTalk s={s} run={run} back={leave} />;
  if (room && (room !== 'group' || !groupLocked)) return <><Room key={room} s={s} run={run} choose={choose} room={room} back={leave} goDay={goDay} openCard={() => setCard(room)} openRoom={showRoom} openAlbum={() => setAlbum({ who: room })} album={album?.who === room} closeAlbum={() => setAlbum(null)} />{cardEl}</>;
  if (album) return (
    <section class="phone pane pane-chat chat lkx lkx-album" data-lk-section="gallery">
      <Back label="LINK" sub="사진첩" back={() => setAlbum(null)} />
      <LinkAlbum s={s} run={run} />
    </section>
  );
  const later = s.chat?.call?.status === 'later' ? s.chat.call : null;
  const meeting = open ? weekendInvite(s, R) : undefined;
  const enter = (id: string) => { setRoom(id); setFromHome(false); if(intro)closeIntro(intro.id); };
  const notices = <div class="lkx-notices">
    {open&&<SeriesDoor s={s} run={run} channel="L"/>}<LinkTickets s={s}/>
    {s.chat?.callbacks?.map(c=><p key={c.id} class="chat-later">
      {roomName(s,c.member)} · {c.urgent?'연습실 긴급 연락':'숙소 앞 안전 확인'}
      <button disabled={!!later} onClick={()=>run(x=>act.chat.callback(x,c.id))}>지금 다시 걸기</button>
    </p>)}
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
  inc?: Incident; key: string; at: number; from: string; text: string; kind?: ChatLine['kind']; meta?: string; mood?: string; thread?: ChatThread; lineIndex?: number; share?: ChatLine['share']; msg?: Message; folded?: boolean; ai?: number }

export function Room({ s, run, choose, room, back, openCard, goDay, openRoom, openAlbum, album, closeAlbum, embedded }: { s: GameState; run: Run; choose: Choose; room: string; back: () => void; openCard: () => void; goDay?: () => void; openRoom?: (id: string) => void; openAlbum?: () => void; album?: boolean; closeAlbum?: () => void; embedded?: boolean }) {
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
  const [showFolded, setShowFolded] = useState(false);
  const [typing, setTyping] = useState<{ id: string; hide: number } | null>(null);
  const [typeKey, setTypeKey] = useState<string | null>(null); // 내 새 말풍선 글자 하나씩(연출만)
  const logRef = useRef<HTMLDivElement>(null);
  const [sub, setSub] = useState<AiSub | null>(null); // AI 자유 대화 입구에서 연 나이 확인 · 출석 · 상점(방 안에서 보여 주고 돌아옴)
  const [aiHide, setAiHide] = useState(0); // 방금 온 AI 답 중 아직 안 보이는 수(입력 중 연출만)
  const threads = (s.chat?.threads ?? []).filter((t) => t.room === room && arrived(s, t) && linkLifeSection(t)!=='archived');
  const msgs = s.inbox.filter((m) => (room === 'group' ? m.channel === 'group' : m.channel === 'dm' && m.from === room));
  const out: Bubble[] = [];
  let folded = 0;
  for (const t of threads) {
    if(t.kind==='call'&&t.status==='done'){
      out.push({key:t.id+'#call',at:t.at,from:'system',text:'통화 기록',kind:'note',thread:t});
      continue;
    }
    const hideFrom = typing?.id === t.id ? t.lines.length - typing.hide : Infinity;
    const isFolded = t.status === 'ignored' && Math.floor(t.at / 1440) < s.day;
    if (isFolded) folded++;
    t.lines.forEach((l, i) => { if (i < hideFrom && (!isFolded || showFolded)) out.push({ key: `${t.id}#${i}`, at: t.id===ticketId ? Math.floor(t.at/1440)*1440+18*60 : l.at, from: l.from, text: l.text, kind: l.kind, meta: l.meta, mood: l.mood, thread: t, lineIndex: i, share: l.share, folded: isFolded }); });
  }
  for (const m of msgs) out.push({ key: m.id, at: m.day * 1440 + m.minute, from: m.from, text: m.text, msg: m });
  // DEC-213: 사건에 고른 답은 내 말풍선으로 남고, 그 아래에 두 불빛 · 바뀐 값이 붙음
  for (const i of s.incidents) if (i.status === 'done' && i.answeredAt !== undefined && msgs.some((m) => m.incident === i.uid)) out.push({ key: i.uid + '#me', at: i.answeredAt, from: 'manager', text: answerLabel(i), inc: i });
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
  const incs = s.incidents.filter((i) => i.status === 'open' && msgs.some((m) => m.incident === i.uid));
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
  // 첫 열람과 선택 직후에는 새 대화의 시작을 보여 준다. 기존 대화 재열람은 원래 위치를 쓴다.
  const firstSide=threads.find(t=>isContact(t)&&!t.read);
  const sideAnchor=useRef<string|null>(null);
  const newSide=firstSide?.id;
  const anchor=sideAnchor.current??(newSide?newSide+'#0':null);
  const {text,positions}=weekendLines(sequence?.lines??[],notes);
  // 투표·정기권은 보낸 순서대로 노출한다. 기존 기록의 키와 시각은 그대로 둔다.
  const seq=useLinkLines(sequence,text,sequence?.chosen.length ? text.length : 1);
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
    if(sequence && (seq.more || votedHere || openedTicket)){
      log.scrollTop=log.scrollHeight;
      return;
    }
    const first=inTicket&&log.querySelector(pendingTicket?'.ticket-start':'.ticket-reply');
    if(first){
      log.scrollTop+=first.getBoundingClientRect().top-log.getBoundingClientRect().top;
      return;
    }
    if(!typing&&anchor){
      const row=log.querySelector('[data-contact-start]');
      if(row){
        log.scrollTop+=row.getBoundingClientRect().top-log.getBoundingClientRect().top;
        sideAnchor.current=null;
        return;
      }
    }
    const start=poll&&log.querySelector('.lunch-start');
    const card=start&&log.querySelector('.lunch-poll');
    if(!start||!card){log.scrollTop=log.scrollHeight;return}
    // 작은 화면에서도 두 선택지를 함께 보여 준다. 선택 후에는 결과와 대화 첫 줄부터 읽는다.
    const origin=log.getBoundingClientRect().top-log.scrollTop;
    const top=(poll.chosen.length?card:start).getBoundingClientRect().top;
    log.scrollTop=Math.max(top,card.getBoundingClientRect().bottom-log.clientHeight+8)-origin;
  },[room,out.length,typing?.id,poll?.chosen.length,pendingTicket,seq.count,seq.more]);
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
    if (fresh) playAlert('receive');
  }, [out.map((b) => b.key).join('|')]);
  const manualReply=!!s.firstWeek08 && s.day<7 && !!typing;
  useEffect(() => {
    if (!typing || manualReply) return;
    const ms = isMember(s, room) ? typingMs(s, room, R) : 700;
    const id = setTimeout(() => setTyping(null), ms);
    return () => clearTimeout(id);
  }, [typing?.id, typing?.hide,manualReply]);
  // 탭 · 클릭(말풍선 영역) 또는 Enter/Space로 타이핑을 바로 끝냄
  useEffect(() => {
    if (!typeKey) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') setTypeKey(null); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [typeKey]);
  const aiOn = !paidMode() && isMember(s, room) && !closed && !personal; // 유료판 첫 출시는 AI 자유 대화를 뺌(DEC-182 · 189)
  useEffect(() => { if (aiOn) run((x) => { noteNotice(x, room); }); }, [room, aiOn]); // AI 고지 줄(첫 방 진입 때 한 번)
  // 답이 다 온 뒤: 단계가 올랐으면 한 번 크게, 게이지의 ▲▼는 잠시 뒤 거둠
  useEffect(() => {
    if (!live?.line.fx || typing) return;
    if (live.line.fx.up) { const a = setTimeout(() => setCheer(true), 700); const b = setTimeout(() => setCheer(false), 3400); return () => { clearTimeout(a); clearTimeout(b); }; }
    const id = setTimeout(() => setLive(null), 2600);
    return () => clearTimeout(id);
  }, [live, !!typing]);
  useEffect(() => {
    if (aiHide <= 0) return;
    const id = setTimeout(() => setAiHide(aiHide - 1), aiDelay());
    return () => clearTimeout(id);
  }, [aiHide]);
  const [reading,setReading]=useState<{thread:string;opt:string}>();
  const reply = (t: ChatThread, opt: string, finished=false) => {
    if(!finished&&contactView(s,t,opt)){
      setReading({thread:t.id,opt});
      return;
    }
    const previous=s.chat?.seq;
    play('send');
    const before = t.lines.length;
    if(isContact(t))sideAnchor.current=t.id+'#'+before;
    mark((x) => { act.chat.reply(x, t.id, opt); rtReplied(x, t.id); }); // 실시간 선톡: 빨리 답하면 호감도 +1(DEC-152)
    const after = s.chat?.threads.find((x) => x.id === t.id);
    const added = after ? heldLines(after.lines, before) : 0;
    if(isContact(t)&&previous!==s.chat?.seq){
      const next=s.chat?.threads.at(-1);
      if(next?.life===t.life&&next&&arrived(s,next)&&next.room!==room)openRoom?.(next.room);
    }
    if (added && t.tpl!==LINK_THREAD) setTyping({ id: t.id, hide: added });
    const mine = after ? after.lines.findIndex((l, i) => i >= before && l.from === 'manager' && l.kind !== 'note') : -1;
    setTypeKey(mine >= 0 && typingOn() ? `${t.id}#${mine}` : null);
  };
  const opts = waiting && !typing ? threadOptions(s, waiting) : [];
  // 답장 칩: 누르면 초안만 바뀜. 보내기는 따로(한 번만). 효과는 기존 선택 id에만 연결.
  const choices: Choice[] = [];
  if (!seq.more && !inTicket) {
    if(room==='T02'&&!personal&&!typing&&!waiting&&!plan&&!incs.length){
      for(const o of taegunOptions(s,R))choices.push({key:'w09:'+o.id,label:o.label,run:()=>{play('send');mark(x=>{answerTaegun(x,R,o.id)});}});
    }
    if (personal && !typing && !waiting && !plan && !incs.length) personalOptions[personal]?.forEach(([line], i) => choices.push({ key: `p:${i}`, label: line, run: () => { play('send'); mark(x => { personalReply(x, personal, i); }); } }));
    for (const inc of incs) for (const o of incidentDef(inc.id)!.options) choices.push({ key: `i:${inc.uid}:${o.id}`, label: o.label, run: () => { play('send'); choose(inc, o.id); } });
    if (waiting) for (const o of opts) choices.push({ key: `r:${o.id}`, label: o.label, run: () => reply(waiting, o.id) });
  }
  const pick = (c: Choice) => c.run(); // 누르면 바로 보냄(DEC-198). 누르고 손을 떼야 눌린 것으로 침
  const first = !typing ? firstChoices(s, room, R) : null; // 답할 것이 없을 때만(DEC-099)
  const [firstOpen, setFirstOpen] = useState(false); // ＋로 여는 먼저 보내기 아래 시트
  const sendFirst = (kind: string) => {
    play('send');
    let id: string | null = null;
    mark((x) => { id = act.chat.first(x, room, kind)?.id ?? null; });
    const t = id ? s.chat?.threads.find((x) => x.id === id) : undefined;
    const added = t ? heldLines(t.lines, 0) : 0;
    if (t && added && t.kind !== 'call') setTyping({ id: t.id, hide: added });
  };
  // 첫 주 대본 전화(DAY 2 승재)가 끝나 그 방이 열려 있는 밤: 뒤로 가기 없이 스케줄로(거기에 「하루 마치기」)
  const tc = s.chat?.call;
  const dayGo = !!goDay && s.phase === 'night' && !!tc && tc.status === 'done' && isTutCall(tc.script) && tc.member === room && !requiredWaiting && incs.length === 0 && !typing;
  // 「먼저 연락하기」 하나: 먼저 보내기(하루 횟수)와 일상 대화 시작(횟수 없음)을 눌러 연 시트에서 고름
  const canSend = !!first && opts.length === 0 && incs.length === 0;
  const canLife = !typing && canStartLinkLife(s, R, room);
  const sendable = isMember(s, room) && !closed && chatOpen(s, R);
  const sheetOn = firstOpen && (canSend || canLife);
  useEffect(() => {
    if (!sheetOn) return;
    signalFeedbackHost(FEEDBACK_CHANNEL.cover);
    return () => signalFeedbackHost(FEEDBACK_CHANNEL.uncover);
  }, [sheetOn]);
  const readingThread=reading&&threads.find(t=>t.id===reading.thread);
  const playback=readingThread&&reading&&contactView(s,readingThread,reading.opt);
  useBack('chat', playback?()=>setReading(undefined):sub ? ()=>setSub(null) : sheetOn ? ()=>setFirstOpen(false) : back);
  if(playback&&readingThread&&reading){
    const cast=[...new Set(playback.lines.map(l=>l.who))].filter(id=>isMember(s,id)).map(id=>({id,kind:'member' as const}));
    return createPortal(<VnStage state={s} modal="wide" label={playback.title} chapter={playback.place}
      bg={/연습실/.test(playback.place)?PRACTICE_BG:OFFICE_BG}
      cast={cast} lines={playback.lines} book={false}
      onClose={()=>setReading(undefined)}
      onFinish={()=>{setReading(undefined);reply(readingThread,reading.opt,true);}}/>,document.querySelector('.wrap.app')??document.body);
  }
  if (sub) {
    const close = () => setSub(null);
    return (
      <section class={embedded ? 'chat lkx lkx-embed' : 'phone pane pane-chat chat lkx'}>
        <div class="chat-sub">{sub === 'age' ? <AgeGate back={close} /> : sub === 'attend' ? <Attendance back={close} /> : <Shop tickets back={close} dev={false} />}</div>
      </section>
    );
  }
  const photos = isMember(s, room) ? galleryItems(s).filter((x) => x.who === room).length : 0;
  const next = !waiting && !opts.length && !incs.length && !choices.length && !sunThread?.lines.length ? nextUnread(s, room) : null;
  const liveNow = live?.line.fx ? { fx: live.line.fx, waiting: !!typing } : undefined;
  return (
    <section style={{ '--lk-room-bg': cssUrl('scene/portrait/practice-room.webp') } as Record<string, string>} class={(embedded ? 'chat chat-in lkx lkx-room lkx-embed' : 'phone pane pane-chat chat chat-in lkx lkx-room') + (liveNow && !liveNow.waiting ? ' moving' : '')} aria-label={name} data-lk-room={room}>
      {!embedded && <RoomSide s={s} id={room} live={liveNow} openCard={openCard} />}
      <div class="chat-bar lkx-bar">
        <button type="button" class="chat-back lkx-back" onClick={back} aria-label={embedded ? '대화 닫기' : '방 목록으로'}>‹ <b>{embedded ? name : 'LINK'}</b></button>
        <span class="lkx-tools">
          {album ? <button type="button" class="lkx-pill" onClick={closeAlbum}>대화로</button> : <>
            {photos > 0 && openAlbum && <button type="button" class="lkx-pill" data-lk-photos onClick={openAlbum}>사진 {photos}</button>}
            {(sendable || canStartLinkLife(s, R, room)) && <button type="button" class="lkx-pill" data-lk-first disabled={!canSend && !canLife} onClick={() => setFirstOpen(true)}>먼저 연락하기{sendable && <> <b>{firstLeft(s, R)}번</b></>}</button>}
            {room === 'junk' && <button type="button" class="lkx-pill" data-lk-act="delete" onClick={() => { run((x) => act.chat.dismissJunk(x)); back(); }}>지우기</button>}
          </>}
        </span>
      </div>
      <div class="lkx-main">
      {album ? <LinkAlbum s={s} run={run} who={room} /> : <>
      <div class="chat-log" ref={logRef} tabIndex={seq.more||manualReply?0:undefined} onKeyDown={stepKey} data-step={seq.more||manualReply?'manual':undefined} onClick={e=>{
        if((e.target as Element).closest('button,dialog'))return;
        if(typeKey)setTypeKey(null);
        else if(seq.more)seq.next();
        else if(manualReply&&typing)setTyping(typing.hide>1?{...typing,hide:typing.hide-1}:null);
      }}>
        {folded > 0 && <button class="chat-fold" onClick={() => setShowFolded(!showFolded)}>{CHAT.notes.folded} {folded}건 {showFolded ? '접기' : '펼치기'}</button>}
        {out.length === 0 && <p class="muted small">아직 대화가 없다.</p>}
        {out.map((b, i, all) => {
          // 반응이 남은 답 뒤의 결과 줄은 같은 말을 두 번 하는 것이라 감춤
          if (b.kind === 'result' && b.thread?.lines.slice(0, b.lineIndex).reverse().find((l) => l.from === 'manager')?.fx) return null;
          const line = b.thread && b.lineIndex !== undefined ? b.thread.lines[b.lineIndex] : undefined;
          const fresh = !!line && line === live?.line;
          const d = Math.floor(b.at / 1440);
          const chip = !isNote(b) && b.at >= 0 && (i === 0 || Math.floor(out[i - 1]!.at / 1440) !== d);
          return (
            <Fragment key={b.key}>
              {chip && <p class="chat-date"><span>{d === s.day ? '오늘' : d === s.day - 1 ? '어제' : `DAY ${d + 1}`}</span></p>}
              {b.key===anchor&&<span data-contact-start="" style={{height:0,display:'block'}} aria-hidden="true"/>}
              {pendingTicket&&b.key===ticketId+'#0'&&<span class="ticket-start" aria-hidden="true"/>}
              {sunThread&&b.key===ticketId+'#'+(sunThread.vars.follow?2:sunday.intro.length+2)&&<span class="ticket-reply" aria-hidden="true"/>}
              {b.key===pollId+'#0'&&<span class="lunch-start" aria-hidden="true"/>}
              {b.meta===pollId ? <SaturdayPoll reading={seq.more} s={s} run={run} onVote={()=>setVotedHere(true)}/> :
              <><BubbleView s={s} b={b} reactionOpen={reactionKey===b.key} onReaction={reactionControls(b)} prev={chip ? undefined : out[i - 1]} next={out[i + 1]} unread={unread.has(b.key)} typeIt={b.key === typeKey} onTyped={() => setTypeKey(null)} face={chip || all.slice(0, i).reverse().find((x) => !isNote(x))?.from !== b.from} />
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
        {aiHide > 0 && <div class="brow them head" aria-live="polite"><span class="bav" aria-hidden="true"><Pfp link who={room} photo={profileOf(s, room)?.photo} size={40} /></span><div class="bub them typing"><span class="chat-who">{name}</span><span class="txt">{AI_UI.ui.typing}</span></div></div>}
        {typing && !manualReply && <div class="brow them head" aria-live="polite"><span class="bav" aria-hidden="true">{<ChatAvatar s={s} id={room} size={40}/>}</span><div class="bub them typing"><span class="chat-who">{name}</span><span class="txt">입력 중…</span></div></div>}
        {choicesFor(null)}
        {closed && <p class="chat-note">{CHAT.notes.closed}</p>}
      </div>
      {!seq.more&&(personal||choices.some(c=>c.key.startsWith('w09:')))&&!typing&&!inTicket&&!waiting&&!plan&&!incs.length&&<Answers note={personal?'오늘 안에 답장':'태건의 질문 · 다음 주 촬영 전까지 답장'}>
        {choices.map(c=><ChipBtn key={c.key} c={c} pick={pick}/>)}
      </Answers>}
      {!seq.more&&plan&&!typing&&<div class="chat-opts">
        {!ticket?<button class="chat-opt" onClick={()=>{showPlanError('');reviewTicket(plan.token)}}>금요일 오전 일정 확인　›</button>:<>
          <small>DAY {plan.day+1}　{plan.from} → 승재 보컬 연습</small>
          {plan.cost.text&&<small>{plan.cost.text}</small>}
          {(planError||plan.error)&&<small role="alert">{planError||plan.error}</small>}
          <button class="chat-opt" onClick={()=>reviewTicket('')}>취소</button>
          <button class="chat-opt plan-accept" disabled={!!plan.error} onClick={()=>run(x=>{const err=acceptVocal(x,R,ticket);showPlanError(err);if(!err)reviewTicket('')})}>일정 확정하고 답장</button>
        </>}
      </div>}
      {typing && !manualReply && <p class="chat-wait muted" role="status"><i aria-hidden="true" />{name} · 답장 쓰는 중</p>}
      {!seq.more && !inTicket && (opts.length > 0 || incs.length > 0) && (
        <Answers note={sunThread && waiting && opts.length > 0 ? `이전 톡에 답장 · ${waiting.lines.at(-1)?.text}` : incs.map((inc) => incidentDef(inc.id)?.title).filter(Boolean).join(' · ')}>
          {incs.flatMap((inc) => incidentDef(inc.id)!.options.map((o) => {
            const c = choices.find((x) => x.key === `i:${inc.uid}:${o.id}`) ?? { key: `i:${inc.uid}:${o.id}`, label: o.label, run: () => {} };
            return <ChipBtn key={c.key} c={c} pick={pick} disabled={!optionOpen(s, o, R)} />;
          }))}
          {waiting && opts.map((o) => {
            const c = choices.find((x) => x.key === `r:${o.id}`) ?? { key: `r:${o.id}`, label: o.label, run: () => {} };
            return <ChipBtn key={c.key} c={c} pick={pick} line={!!o.line} />;
          })}
        </Answers>
      )}
      {sheetOn && (
        <div class="chat-sheet-wrap" onClick={() => setFirstOpen(false)}>
          <div class="chat-sheet" role="dialog" aria-modal="true" aria-label="먼저 연락하기" onClick={(e) => e.stopPropagation()}>
            <div class="chat-sheet-head">
              <b class="chat-first-head">{canSend && first ? `먼저 보내기 · 오늘 남은 ${first.left}번` : '먼저 연락하기'}</b>
              <button class="chat-sheet-x" aria-label="닫기" onClick={() => setFirstOpen(false)}>✕</button>
            </div>
            {canSend && first && <div class="chat-opts chat-first" role="group" aria-label="먼저 보내기">
              {first.kinds.map((k) => (
                <button key={k.id} class="chat-opt" data-first={k.id} disabled={k.disabled} onClick={() => { sendFirst(k.id); setFirstOpen(false); }}>
                  {k.label}
                </button>
              ))}
            </div>}
            {canLife && <button type="button" class="chat-opt lkx-life" data-link-life-start onClick={() => { run((x) => startLinkLife(x, R, room)); setFirstOpen(false); }}>먼저 말 걸기<small>횟수를 쓰지 않아요</small></button>}
          </div>
        </div>
      )}
      {next && openRoom && !seq.more && !typing && <button type="button" class="lkx-next" data-lk-next={next.id} onClick={() => openRoom(next.id)}>
        <Pfp link who={next.id} kind={next.kind} photo={next.photo} size={30} />다음 연락: {isMember(s, next.id) ? next.name.slice(-2) : next.name} ›
      </button>}
      {dayGo && <button class="chat-daygo primary" onClick={goDay}>스케줄로 · 하루 마치기</button>}
      {aiOn && !seq.more && !manualReply && !inTicket && <AiChatBar s={s} run={run} room={room} aiOn={aiOn} idle={!waiting && incs.length === 0 && !typing && aiHide === 0} plus={null} open={setSub} onSent={(n) => setAiHide(aiDelay() > 0 ? n : 0)} />}
      </>}
      </div>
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

const isNote = (b?: Bubble) => !!b && (b.kind === 'note' || (b.from === 'system' && !b.msg));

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
    if(tpl==='personal:T39')return [frame('T39-1','태건 옆에서 웃다가 고개를 숙인 매니저')];
    if(tpl==='personal:D33')return [frame('D33-1','눈을 살짝 감은 도하')];
  }
  return [];
}

function ChatAvatar({s,id,size}:{s:GameState;id:string;size:number}){
  const kind = isMember(s,id) ? 'member' : (id==='group'||id==='oldgroup') ? 'group' : id==='junk' ? 'junk' : 'outsider';
  return <Pfp link who={id} kind={kind} photo={kind==='member'?profileOf(s,id)?.photo:undefined} size={size}/>;
}

function BubbleView({ s, b, prev, next, unread, typeIt, onTyped, face = true, onReaction, reactionOpen }: { s: GameState; b: Bubble; prev?: Bubble; next?: Bubble; unread?: boolean; typeIt?: boolean; onTyped?: () => void; face?: boolean; reactionOpen?: boolean; onReaction?: {toggle:()=>void; pick:(reaction:LinkLifeReaction)=>void} }) {
  if(b.thread?.kind==='call'&&b.thread.status==='done'){
    const t=b.thread;
    return <details class="ph-history"><summary><Clock min={t.at}/> 통화 기록　⌄</summary>
      {t.lines.filter(l=>l.kind!=='note').map((l,i)=><p key={i}><b>{l.from==='manager'?'나':l.from==='system'?'':roomName(s,l.from)}</b>　{l.text}</p>)}
    </details>;
  }
  if (b.kind === 'result') return <p class="chat-result" role="status">{b.text}</p>; // 결과 한 줄(DEC-138): 말풍선 밖, 답 직후 한 번
  if (isNote(b)) return <p class="chat-note">{b.text}<span class="t">{dayLabel(s, b.at)}<Clock min={b.at} /></span></p>;
  const frames=personalAttachments(b.thread?.tpl,b.from,b.text);
  const pass=b.kind==='photo'&&b.thread?.id===ticketId;
  const captured = b.kind==='photo' && b.thread?.id==='intro:d5.taegun';
  const photo=b.kind==='photo' ? extraPhoto(b.thread?.tpl,b.from,b.meta) ?? attachment(b.thread?.tpl,b.from) ?? storyAttachment(b.thread?.tpl,b.from,b.thread?.vars?.['취미']) : birthdayPhoto(s,b.msg);
  const share = b.share;
  const sharedPhoto = share?.kind==='photo' ? galleryItems(s).find(it=>it.id===share.id) : undefined;
  const reaction = onReaction && b.thread && b.lineIndex!==undefined ? linkLifeReaction(s,b.thread.id,b.lineIndex) : undefined;
  const currentReaction = lifeReactions.find(item=>item.id===reaction);
  const mine = b.from === 'manager';
  const who = mine ? '' : b.msg ? (isMember(s, b.from) ? roomName(s, b.from) : '알림') : b.meta && b.from === 'junk' ? b.meta : roomName(s, b.from);
  const head = !prev || isNote(prev) || prev.from !== b.from;
  const tail = !next || isNote(next) || next.from !== b.from;
  const clock=b.thread?.id===pollId && b.meta==='lunch-reply'?10*60+32:b.at;
  const time = tail ? <span class="t">{dayLabel(s, b.at)}<Clock min={clock} /></span> : null;
  const aiTail = !mine && b.ai !== undefined && (tail || next?.ai === undefined); // AI 답 묶음의 마지막 말풍선에만 AI · 신고 한 번
  return (
    <div class={`brow ${b.thread?.id===pollId?'lunch-line':''} ${mine ? 'me' : 'them'} ${head ? 'head' : ''} ${b.folded ? 'folded' : ''}`}>
      {mine && (unread || time) && <span class="b-meta">{unread && <b class="b-unr" aria-label="상대가 아직 안 읽음">1</b>}{time}</span>}
      {!mine && <span class={`bav ${head && face ? '' : 'gap'}`} aria-hidden="true">{head && face && (<ChatAvatar s={s} id={b.from} size={40}/>)}</span>}
      <div class={`bub ${mine ? 'me' : 'them'}`} tabIndex={onReaction ? 0 : undefined}>
        {!mine && head && <span class="chat-who">{who}</span>}
        {share && <small class="lk-life-content-type">{share.kind==='photo'?'공유한 사진':share.kind==='news'?'공유한 POST':'공유한 게시물'}</small>}
        {sharedPhoto && <LinkPhoto id={{src:sharedPhoto.image,alt:sharedPhoto.title}} who={who} />}
        {frames.map(frame=><LinkPhoto key={frame.src} id={frame} who={who} meta={frame.alt}/>)}
        {pass ? <SundayTicket/> : captured ? <FridayCapture sent/> : photo ? <LinkPhoto key={typeof photo==='string'?photo:photo.src} id={photo} who={who} meta={b.meta}/> : b.kind === 'photo' && <span class="chat-photo" aria-label="사진"><i aria-hidden="true" />{b.meta}</span>}
        {b.kind === 'voice' && <span class="chat-voice" aria-label="음성메모"><i aria-hidden="true" />{b.meta}</span>}
        {pass||captured ? null : typeIt && !b.kind ? <TypedText text={b.text} done={onTyped} /> : <span class={`txt ${b.kind === 'deleted' ? 'deleted' : ''}`}>{b.text}</span>}
      </div>
      {onReaction && <div class="lk-life-reactions">
        <button type="button" class="lk-life-reaction" aria-label={currentReaction ? currentReaction.text+' 반응 변경' : '메시지에 반응'}
          aria-expanded={!!reactionOpen} data-link-life-reaction={reaction ?? ''} onClick={onReaction.toggle}>{currentReaction?.glyph ?? '☺'}</button>
        {reactionOpen && <div class="lk-life-reaction-list" role="group" aria-label="메시지 반응">
          {lifeReactions.map(item=><button key={item.id} type="button" aria-label={item.text} aria-pressed={reaction===item.id}
            onClick={()=>onReaction.pick(item.id)}>{item.glyph}</button>)}
        </div>}
      </div>}
      {!mine && (aiTail ? <span class="b-side">{time}<AiMark member={b.from} id={b.ai!} text={b.text} /></span> : time)}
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


function FridayLink({session,run,page,back}:{session:object;run:Run;page:number;back:()=>void}){
  const log=useRef<HTMLDivElement>(null);
  const done=page>=friday.pages.length;
  const lines=friday.pages.slice(0,page).flat();
  const seq=useLinkLines(session,lines.map(l=>l.text),lines.length);
  useEffect(()=>{
    const el=log.current;
    if(el)el.scrollTop=el.scrollHeight;
  },[page,seq.count]);
  const readMore=page>0&&page<friday.pages.length-1;
  const advance=()=>{seq.beginPage();run(x=>advanceFriday(x,page))};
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
          {l.who!=='manager'&&<span class="bav"><Pfp link who={l.who} size={40}/></span>}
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
