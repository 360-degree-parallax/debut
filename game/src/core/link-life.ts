import {sleeping} from './schedule';
import {careOptions,isCare,replyCare,sendCare,sweepCare} from './link-care';
import {askOptions,isAskThread,replyAsk,sendAsk,sweepAsk} from './life/ask';
import {inviteOptions,invitesSent,isInviteThread,replyInvite,resumeInvite,sendInvite,sweepInvite} from './life/invite';
import {isSpotThread,replySpot,sendPlaceNext,spotOptions,sweepSpot} from './life/place';
import {isMemoThread,memoOptions,replyMemo,sendMemo,sweepMemo} from './life/memo';
import {isStoryThread,replyStory,sendStory,storiesSent,storyOptions,sweepStory} from './life/story-link';
import {doorShare} from './door-story';
import { dailyPing } from './link-daily';
import {syncDebut,debutRooms} from './contact-debut';
import {monthRooms,publicFollow} from './contact-month';
import {contacts as contactBook} from './contact-book';
import {secondMonth,startContact,answerContact,isContact,contactOptions,dueContact,receiptDue,contactRoom} from './contact-flow';
import {firstMonth,freeScenes,logKey} from './free-contacts';
import {busyForExtras,hasDailyContact} from './daily-rhythm';
import raw from '../../data/link-life.json';
import { absNow, arrived, CHAT, chatOpen, ensureChat, invitedGroup, isClosed, linkOpen, roomTail } from './chat';
import type { ChatThread } from './chat-model';
import { RULES, type Rules } from './config';
import { GROUP_SHOT } from './gallery';
import { hasBlocking } from './incidents';
import type { GameState } from './model';
import { isSeenThread, replySeen, seenOptions } from './seen';
import { isPosterThread, posterOptions, replyPoster } from './poster-photo';
import { movedAt, open, when } from './story-mark';
import { condOk, mustSend, settle, type Sent } from './moved-due';
import { careForce } from './link-care';
import { partOf, workToday } from './link-scenes';
import { render } from '../text/josa';

export type LinkLifeReaction = 'heart' | 'laugh' | 'surprise';
export type LinkLifeShare = { kind: 'photo' | 'post' | 'news'; id: string };
type Scene = { id: string; room: string; source: string; title: string; lines: string[];
  trigger?: 'slot' | 'morning' | 'night'; afterDay?: number;
  choices: { text: string; reply: string[]; follow?: { text: string; reply: string[] } }[] };
type Choice = { id: string; label: string; line: boolean };
const stories: readonly Scene[] = [...raw.stories,...freeScenes];
const oldGroup = 'oldgroup';
const invitation = 'j_trainee_group';
const knownRooms = new Set(['crew', 'senior', 'trainer', 'writer', 'planner', 'producer']);

interface Progress {
  used: string[];
  pushDay?: number;
  pushWeek?: { week: number; count: number };
  sources?: string[];
  invitation?: 'pending' | 'accepted' | 'declined';
}
const progress = (s: GameState): Progress => (ensureChat(s).life ??= { used: [] });
const enabled = (s: GameState, R: Rules) => chatOpen(s,R) && linkOpen(s,R) && arrived(s,{at:absNow(s)});
const isInvite = (t: ChatThread) => t.tpl === invitation;
export const isLifeThread = (t: ChatThread) => t.kind==='life' || isInvite(t);
const fill = (s: GameState, text: string, room: string) => render(text, {
  그룹: s.group.name, 회사: s.company.name,
  이름: s.members.find(m=>m.id===room)?.name ?? '',
}) ?? text;

export function linkLifeSection(t: ChatThread): 'invite' | 'junk' | 'chat' | 'archived' {
  if (isInvite(t) && t.status==='ignored') return 'archived';
  if (isInvite(t) && t.status!=='done') return 'invite';
  if (!isInvite(t) && (t.kind === 'junk' || t.room === 'junk')) return 'junk';
  return 'chat';
}

export function linkLifeRooms(s: GameState, R: Rules): string[] {
  if (!enabled(s,R)) return [];
  const contacts = new Set((s.chat?.threads ?? []).filter(t=>knownRooms.has(t.room) && !t.life && arrived(s,t)).map(t=>t.room));
  if (s.chat?.life?.invitation === 'accepted') contacts.add(oldGroup);
  return [...contacts];
}

export function linkLifeShareRooms(s: GameState, R: Rules): string[] {
  if (!enabled(s,R)) return [];
  return [...s.members.filter(m=>!isClosed(s,m.id)).map(m=>m.id),
    ...(invitedGroup(s) || s.chat?.threads.some(t=>t.room==='group' && arrived(s,t)) ? ['group'] : []),
    ...linkLifeRooms(s,R)];
}

function add(s: GameState, room: string, scene?: Scene, share?: LinkLifeShare): ChatThread {
  const ch = ensureChat(s), at = share ? absNow(s) : Math.max(absNow(s),roomTail(s,room));
  const t: ChatThread = {
    id: `life:${ch.seq++}`, tpl: `life:${scene?.id ?? 'share'}`, life: scene?.id,
    room, kind: 'life', members: [], at, lines: [], read: false,
    turn: scene?.choices.length ? 0 : -1, status: scene?.choices.length ? 'wait' : 'done', chosen: [], vars: {},
  };
  if (share) t.lines.push({ at, from: 'manager', text: shareTitle(s,share)!, share });
  else t.lines.push(...(scene?.lines ?? []).map(text=>({ at, from: room, text: fill(s,text,room) })));
  t.read = !!share || !t.lines.length;
  ch.threads.push(t);
  if (scene) progress(s).used.push(scene.id);
  return t;
}

const evOf = (scene: { id: string }) => (scene.id.startsWith('free-') ? 'FREETALK/' : 'LINKLIFE/') + scene.id;
function eligible(s: GameState, scene: Scene) {
  // 정한 날에 답 대기로 못 보낸 것은 기간이 지나도 된다
  return (when(s, evOf(scene), s.day >= (scene.afterDay ?? 0)) || mustSend(s, evOf(scene))) && !s.chat?.life?.used.includes(scene.id) &&
    condOk(s, evOf(scene));
}
/** 첫 달 편성(free-)의 팀 조건에서 날을 뺀 것. 툴에서 옮긴 편은 이것만 본다 */
const freeTeam = (s: GameState) => !!s.firstWeek08?.free && s.company.debutDay == null &&
  ['T01', 'T02', 'T03', 'T20'].every((id) => s.members.some((m) => m.id === id));
const waits = (s: GameState, room: string) =>
  s.chat?.threads.some(t=>t.room===room && t.status==='wait' && arrived(s,t)) ?? false;
const starter = (s: GameState, room: string) =>
  stories.find(d=>d.room===room && !d.lines.length && d.choices.length && eligible(s,d) &&
    (d.source==='daily' || (d.source=== 'j_gym' || d.source==='j_luck') &&
      (s.chat?.life?.sources?.includes(d.source) || s.chat?.threads.some(t=>t.tpl===d.source && arrived(s,t)))));

export function rememberLifeSources(s: GameState): void {
  const found = s.chat?.threads.filter(t=>(t.tpl==='j_gym' || t.tpl==='j_luck') && arrived(s,t)) ?? [];
  if (!found.length) return;
  const p = progress(s);
  p.sources = [...new Set([...(p.sources ?? []), ...found.map(t=>t.tpl)])];
}

export function canStartLinkLife(s: GameState, R: Rules, room: string): boolean {
  if(sleeping(s,room))return false;
  return linkLifeShareRooms(s,R).includes(room) && !waits(s,room) && !!starter(s,room);
}
export function startLinkLife(s: GameState, R: Rules, room: string): boolean {
  const scene = starter(s,room);
  if (!scene || !canStartLinkLife(s,R,room)) return false;
  add(s,room,scene);
  return true;
}

const mailScene = (s: GameState, room: string) =>
  stories.find(d=>d.room===room && d.source==='mail' && !d.lines.length && d.choices.length && eligible(s,d));
export function linkLifeMailRooms(s: GameState, R: Rules): string[] {
  return linkLifeShareRooms(s,R).filter(room=>!waits(s,room) && !!mailScene(s,room));
}
export function startLinkLifeMail(s: GameState, R: Rules, room: string): boolean {
  const scene = mailScene(s,room);
  if (!scene || !linkLifeMailRooms(s,R).includes(room)) return false;
  add(s,room,scene);
  return true;
}

function shareTitle(s: GameState, share: LinkLifeShare): string | undefined {
  const now = absNow(s);
  if (share.kind==='photo' && share.id===GROUP_SHOT && (s.gallery?.[share.id]?.at ?? Infinity)<=now) return '첫 합동 연습 사진';
  if (share.kind==='post') return s.feed?.posts.find(p=>p.id===share.id && p.at<=now && !p.rx?.pending)?.text;
  if (share.kind==='news') {
    const id = share.id.replace(/^msg:/,'');
    return s.inbox.find(m=>m.id===id && m.channel==='news' && !m.incident && m.day*1440+m.minute<=now)?.text.split('\n')[0];
  }
}
export function canShareLink(s: GameState, share: LinkLifeShare): boolean {
  return shareTitle(s,share) !== undefined;
}
export function shareLink(s: GameState, R: Rules, room: string, share: LinkLifeShare): boolean {
  if (!linkLifeShareRooms(s,R).includes(room) || !canShareLink(s,share)) return false;
  const already = s.chat?.threads.some(t=>t.room===room && Math.floor(t.at/1440)===s.day &&
    t.lines.some(l=>l.share?.kind===share.kind && l.share.id===share.id));
  if (already) return false;
  const door=room==='T03'&&share.kind==='post'&&doorShare(s,share.id);
  if(door){
    if(waits(s,room))return false;
    const t=add(s,room,undefined,share);
    t.lines.push({at:t.at,from:'manager',text:'도하야 찾았다'});
    for(const [from,text] of [[room,'아'],[room,'저도 이거 봤어요'],['manager','벌써?'],[room,'네'],[room,'매니저님 근데 제가 저분한테 답글 달아도 돼요?'],['manager','뭐라고?'],[room,'무슨 사이였는지 물어보셔서요']] as const)
      t.lines.push({at:t.at,from,text});
    t.lines.push({at:t.at,from:'system',kind:'note',text:'집에 와서 씻고 누웠다가 문득 그 두 사람이 무슨 사이였는지 나도 좀 궁금해졌다. 8화 36분 12초. 어떤 친절한 사람이 적어 놓은 대로 영상을 돌렸다.'},
      {at:t.at,from:'system',kind:'note',text:'우리 남도하가 수영장 문을 잠그고 있었다. 이번에는 뒤에 오는 애를 보는 게 보였다.'});
    t.read=false;
    door.shared=true;
    return true;
  }
  if((movedAt('CONTACT/actor')?freeTeam(s):secondMonth(s))&&when(s,'CONTACT/actor',secondMonth(s))&&share.kind==='post'&&room==='T03'&&s.feed?.storyLog?.[logKey('actor')]===share.id&&open(s,'CONTACT/actor')){
    progress(s);
    return !!startContact(s,'actor',Math.max(absNow(s),roomTail(s,room)),share.id);
  }
  const match = share.kind==='post' ? freeScenes.find(d=>d.post && d.room===room &&
    (movedAt(evOf(d))?freeTeam(s):firstMonth(s)) && (when(s,evOf(d),s.day>=d.day && s.day<=d.end) || mustSend(s,evOf(d))) && s.feed?.storyLog?.[logKey(d.post)]===share.id && eligible(s,d)) : undefined;
  if (match && waits(s,room)) { if (mustSend(s,evOf(match))) settle(s,evOf(match),'wait'); return false; }
  const scene = !waits(s,room) ? match ?? stories.find(d=>d.room===room && d.source===share.kind && eligible(s,d)) : undefined;
  add(s,room,scene,share);
  return true;
}

export function linkLifeReaction(s: GameState, threadId: string, lineIndex: number): LinkLifeReaction | undefined {
  return s.chat?.threads.find(t=>t.id===threadId)?.lines[lineIndex]?.reaction;
}
export function canReactLink(s: GameState, threadId: string, lineIndex: number): boolean {
  const t = s.chat?.threads.find(x=>x.id===threadId);
  const line = t?.lines[lineIndex];
  return !!t && !!line && arrived(s,t) && linkLifeSection(t)==='chat' && t.kind!=='call' &&
    !['manager','system'].includes(line.from) && (!line.kind || line.kind==='photo' || line.kind==='voice');
}
export function reactLink(s: GameState, threadId: string, lineIndex: number, reaction: LinkLifeReaction): boolean {
  if (!['heart','laugh','surprise'].includes(reaction) || !canReactLink(s,threadId,lineIndex)) return false;
  const line = s.chat!.threads.find(t=>t.id===threadId)!.lines[lineIndex]!;
  if (line.reaction === reaction) delete line.reaction;
  else line.reaction = reaction;
  return true;
}

function selected(t: ChatThread, scene?: Scene) {
  return scene?.choices[Number(t.chosen[0]?.slice(1))];
}
export function lifeOptions(s: GameState, t: ChatThread): Choice[] {
  if (isCare(t)) return careOptions(s,t);
  if (isAskThread(t)) return askOptions(s,t,RULES);
  if (isInviteThread(t)) return inviteOptions(s,t);
  if (isSpotThread(t)) return spotOptions(s,t,RULES);
  if (isMemoThread(t)) return memoOptions(s,t,RULES);
  if (isStoryThread(t)) return storyOptions(s,t,RULES);
  if (isContact(t)) return contactOptions(t);
  if (isSeenThread(t)) return seenOptions(s,t);
  if (isPosterThread(t)) return posterOptions(t);
  if (isInvite(t)) return [{id:'join',label:'참여하기',line:false},{id:'decline',label:'참여하지 않기',line:true}];
  const scene = stories.find(d=>d.id===t.life);
  if (t.turn===1) {
    const follow = selected(t,scene)?.follow;
    return follow ? [{id:'follow',label:fill(s,follow.text,t.room),line:false},{id:'close',label:'여기까지',line:true}] : [];
  }
  return [...(scene?.choices ?? []).map((c,i)=>({id:`r${i}`,label:fill(s,c.text,t.room),line:false})),
    {id:'close',label:'여기까지',line:true}];
}
export function replyLife(s: GameState, t: ChatThread, choice: Choice): boolean {
  const at = Math.max(absNow(s),roomTail(s,t.room));
  if(isCare(t))return replyCare(s,t,choice.id,at);
  if(isAskThread(t))return replyAsk(s,t,choice.id,at,RULES);
  if(isInviteThread(t))return replyInvite(s,t,choice.id,at,RULES);
  if(isSpotThread(t))return replySpot(s,t,choice.id,at,RULES);
  if(isMemoThread(t))return replyMemo(s,t,choice.id,at,RULES);
  if(isStoryThread(t))return replyStory(s,t,choice.id,at,RULES);
  if(isContact(t))return answerContact(s,t,choice.id,at);
  if (isSeenThread(t)) return replySeen(s,t,choice.id,at);
  if (isPosterThread(t)) return replyPoster(t,choice.id,at);
  t.read = true;
  t.chosen.push(choice.id);
  if (isInvite(t)) {
    progress(s).invitation = choice.id==='join' ? 'accepted' : 'declined';
    t.status = choice.id==='join' ? 'done' : 'ignored';
    t.turn = -1;
    if (choice.id==='join') {
      const scene = stories.find(d=>d.room===oldGroup && d.source===invitation && eligible(s,d));
      if (scene) add(s,oldGroup,scene);
    }
    return true;
  }
  const c = selected(t,stories.find(d=>d.id===t.life));
  if (choice.id!=='close') t.lines.push({at,from:'manager',text:choice.label});
  const reply = t.turn===0 ? c?.reply : choice.id==='follow' ? c?.follow?.reply : undefined;
  if (reply) t.lines.push(...reply.map(text=>({at,from:t.room,text:fill(s,text,t.room)})));
  t.turn = t.turn===0 && c?.follow ? 1 : -1;
  t.status = t.turn===1 ? 'wait' : 'done';
  return true;
}

export function placeLifeInvite(s: GameState, t: ChatThread): void {
  const p = progress(s);
  if (p.invitation) {
    const existing = s.chat?.threads.find(x=>x.room===oldGroup && isInvite(x));
    if (existing!==t && p.invitation==='pending' && existing && t.at<existing.at) {
      existing.at=t.at;
      existing.lines=t.lines.map(l=>({...l,from:oldGroup}));
    }
    return;
  }
  const day = Math.floor(t.at/1440);
  t.kind = 'life';
  t.room = oldGroup;
  t.lines.forEach(l=>{l.from=oldGroup;});
  t.status = 'wait';
  t.turn = 0;
  p.invitation = 'pending';
  recordPush(p,day);
  ensureChat(s).threads.push(t);
}

function recordPush(p: Progress, day: number): void {
  const week = Math.floor(day/7);
  p.pushDay = day;
  p.pushWeek = {week,count:p.pushWeek?.week===week ? p.pushWeek.count+1 : 1};
}

export function pulseLinkLife(s: GameState, R: Rules, trigger: 'morning' | 'slot' | 'night', members: readonly string[] = []): void {
  if (!enabled(s,R)) return;
  const ch = ensureChat(s);
  const p = progress(s);
  rememberLifeSources(s);
  const legacy = ch.threads.filter(t=>isInvite(t) && t.room==='junk');
  if (legacy.length) {
    ch.threads = ch.threads.filter(t=>!legacy.includes(t));
    for (const t of legacy) placeLifeInvite(s,t);
  }
  syncDebut(s);
  sweepCare(s,R);
  sweepInvite(s);
  sweepSpot(s);
  sweepStory(s);
  sweepMemo(s,R);
  sweepAsk(s,R);
  if (s.pendingScene || hasBlocking(s) || ch.call?.status==='ring' || ch.call?.status==='live') return;
  // 정규 연락을 먼저 처리해 같은 방의 예정된 질문을 보호한다. 그 한도와 POST 순서는 공유하지 않는다.
  regularLife(s,R,trigger,members,p);
  if (!busyForExtras(s,'callback') && arrived(s,{at:absNow(s)})) dailyPing(s,absNow(s),room=>roomTail(s,room));
}

/** 먼저 오는 일상 대화가 지금 올 수 있나 */
function daily(s: GameState, R: Rules, d: Scene, trigger: string, members: readonly string[]) {
  return d.source==='daily' && !!d.lines.length && eligible(s,d) && !waits(s,d.room) &&
    (d.trigger ?? (s.members.some(m=>m.id===d.room) ? 'slot' : 'morning'))===trigger &&
    (linkLifeRooms(s,R).includes(d.room) || (members.includes(d.room) && !isClosed(s,d.room)));
}
// 툴에서 옮긴 대화는 첫 두 달 · 석 달째를 거르는 문보다 먼저 본다(초대를 지난 저장만).
function movedLife(s: GameState, R: Rules, trigger: string, members: readonly string[], p: Progress) {
  if (!p.invitation || p.invitation==='pending' && !s.chat!.threads.some(t=>isInvite(t) && arrived(s,t))) return false;
  const scene = stories.find(d=>movedAt(evOf(d)) && (d.id.startsWith('free-')
    ? freeTeam(s) && freeScenes.some(f=>f.id===d.id && !f.post) && eligible(s,d) && !busyForExtras(s) && !hasDailyContact(s) && !waits(s,d.room) && !isClosed(s,d.room)
    : daily(s,R,d,trigger,members)));
  if (!scene) return false;
  add(s,scene.room,scene);
  recordPush(p,s.day);
  return true;
}

/** 옮긴 연락 · 첫 달 편 · 일상 · 고민을 오늘 꼭 보낸다(주 두 번 · 하루 하나 · 바쁜 날은 건너뜀) */
export function lifeForce(s: GameState, R: Rules, ev: string): Sent {
  if (!s.chat || !enabled(s,R)) return false;
  const p = progress(s), [kind, id] = ev.split('/') as [string, string];
  const held = () => !!s.pendingScene || hasBlocking(s) || s.chat!.call?.status==='ring' || s.chat!.call?.status==='live';
  if (kind === 'CARE') {
    const r = careForce(s,R,ev,held());
    if (r === 'sent' && s.chat!.life!.care?.story?.[id as 'sj']?.day === s.day) recordPush(p,s.day);
    return r;
  }
  if (kind === 'CONTACT') {
    const room = condOk(s,ev) ? contactRoom(s,id) : undefined;
    if (room === 'sent') return 'sent';
    if (!room || isClosed(s,room)) return false;
    if (held() || s.chat.call?.status==='later' || waits(s,room)) return 'wait';
    startContact(s,id,Math.max(absNow(s),roomTail(s,room)));
    if (id !== 'receipt') recordPush(p,s.day);
    return 'sent';
  }
  if (p.used.includes(id)) return 'sent';
  const d = stories.find(x=>x.id===id);
  if (!d || !d.lines.length || !condOk(s,ev) || isClosed(s,d.room)) return false;
  if (!p.invitation || p.invitation==='pending' && !s.chat.threads.some(t=>isInvite(t) && arrived(s,t))) return false;
  if (kind === 'FREETALK'
    ? !freeTeam(s) || !freeScenes.some(f=>f.id===id && !f.post)
    : d.source !== 'daily' || !(linkLifeRooms(s,R).includes(d.room) || workToday(s).some(j=>partOf(j,d.room)))) return false;
  if (held() || waits(s,d.room)) return 'wait';
  add(s,d.room,d);
  recordPush(p,s.day);
  return 'sent';
}

/** 개인 이야기가 먼저지만, 한 통 보낸 주에는 만남 제안에도 한 자리를 내준다(#443) */
const nightLetter = (s: GameState, R: Rules): boolean =>
  storiesSent(s) && !invitesSent(s) ? sendInvite(s,R) || sendStory(s,R) : sendStory(s,R) || sendInvite(s,R);

function regularLife(s: GameState, R: Rules, trigger: 'morning' | 'slot' | 'night', members: readonly string[], p: Progress) {
  const ch = ensureChat(s);
  const week = Math.floor(s.day / 7);
  const limit=p.pushWeek?.week===week && p.pushWeek.count>=2;
  const second=secondMonth(s);
  if(s.day>=56)publicFollow(s);
  if(ch.call?.status!=='later'){
    const id=receiptDue(s)&&open(s,'CONTACT/receipt')?'receipt':dueContact(s,trigger);
    if(id&&open(s,'CONTACT/'+id)){
      const room=debutRooms[id]??monthRooms[id]??contactBook[id]!.room;
      if(!isClosed(s,room)&&(!limit||id==='receipt'||monthRooms[id])){
        const t=startContact(s,id,Math.max(absNow(s),roomTail(s,room)));
        if(t&&id!=='receipt')recordPush(p,s.day);
      }
      return;
    }
  }
  if (trigger==='night' && resumeInvite(s)) return; // 하루 미룬 만남은 그 멤버가 다시 묻는다(#442)
  if (trigger==='night' && sendAsk(s,R,['due'])) return; // 내가 잡은 약속은 다른 연락이 있던 날에도 묻는다(#454)
  if (p.pushDay===s.day) return;
  if ((s.day>=7||!!s.firstWeek08?.free)&&(busyForExtras(s)||hasDailyContact(s))) return; // DEC-237: 1주차도 하루 하나 · 바쁜 날 건너뜀
  if (sendCare(s,R,trigger,!!limit)) { recordPush(p,s.day); return; } // DEC-416: 이어지는 고민 · 불참 연락
  if (!limit && movedLife(s, R, trigger, members, p)) return; // 툴에서 날짜를 정한 연락이 먼저다
  // 지난 약속과 비밀(#445) · 지친 멤버와 대표의 질문(#454) · 개인 목표(#443). 하루 한 통은 지키고 원고 연락의 주 두 통 몫은 쓰지 않는다
  // 이번 주에 만남 제안이 없었으면 목요일부터는 제안이 개인 목표보다 먼저다(#454)
  if (p.invitation && (trigger==='night' && (sendMemo(s,R) || sendAsk(s,R,['boss','weary']) || s.day%7>=3 && !invitesSent(s) && sendInvite(s,R))
    || sendPlaceNext(s,R) || trigger==='night' && nightLetter(s,R))) { p.pushDay=s.day; return; }
  if (limit) return;
  if (second||(s.firstWeek08?.free&&s.day>=56&&s.day<84)) return;
  if (!p.invitation && trigger==='night') {
    const item = CHAT.junk.find(j=>j.id===invitation);
    const at = absNow(s);
    if (item) placeLifeInvite(s,{id:`life:${ch.seq++}`,tpl:invitation,kind:'life',room:oldGroup,at,
      members:[],lines:[{at,from:oldGroup,text:item.text}],turn:0,status:'wait',read:false,chosen:[],vars:{}});
    return;
  }
  if (!p.invitation) return;
  if (p.invitation==='pending' && !ch.threads.some(t=>isInvite(t) && arrived(s,t))) return;
  if (firstMonth(s)) {
    const featured=freeScenes.find(d=>!d.post && when(s,evOf(d),s.day>=d.day && s.day<=d.end) && eligible(s,d));
    if (featured && !busyForExtras(s) && !hasDailyContact(s) && !waits(s,featured.room) && !isClosed(s,featured.room)) {
      add(s,featured.room,featured);
      recordPush(p,s.day);
    }
    // 첫 달은 초대와 편성된 개인 연락만 먼저 보낸다. 직접 시작하는 대화는 유지한다.
    return;
  }
  const scene = stories.find(d=>daily(s,R,d,trigger,members));
  if (!scene) return;
  add(s,scene.room,scene);
  recordPush(p,s.day);
}
