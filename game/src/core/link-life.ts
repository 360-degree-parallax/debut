import {careOptions,isCare,replyCare,sendCare,sweepCare} from './link-care';
import {invitesSent,inviteOptions,isInviteThread,replyInvite,resumeInvite,sendInvite,sweepInvite} from './life/invite';
import {isMemoThread,memoOptions,replyMemo,sendMemo,sweepMemo} from './life/memo';
import {askOptions,isAskThread,replyAsk,sendAsk,sweepAsk} from './life/ask';
import {sendPlaceNext} from './life/place';
import {isStoryThread,replyStory,sendStory,storiesSent,storyOptions,sweepStory} from './life/story-link';
import {doorShare} from './door-story';
import { dailyPing } from './link-daily';
import {syncDebut,debutRooms} from './contact-debut';
import {monthRooms,publicFollow} from './contact-month';
import {contacts as contactBook} from './contact-book';
import {secondMonth,startContact,answerContact,isContact,contactOptions,dueContact,receiptDue} from './contact-flow';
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

function eligible(s: GameState, scene: Scene) {
  return s.day >= (scene.afterDay ?? 0) && !s.chat?.life?.used.includes(scene.id);
}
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
  if(secondMonth(s)&&share.kind==='post'&&room==='T03'&&s.feed?.storyLog?.[logKey('actor')]===share.id){
    progress(s);
    return !!startContact(s,'actor',Math.max(absNow(s),roomTail(s,room)),share.id);
  }
  const match = share.kind==='post' && firstMonth(s) ? freeScenes.find(d=>d.post && d.room===room &&
    s.day>=d.day && s.day<=d.end && s.feed?.storyLog?.[logKey(d.post)]===share.id && eligible(s,d)) : undefined;
  if (match && waits(s,room)) return false;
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
  if (isInviteThread(t)) return inviteOptions(s,t);
  if (isMemoThread(t)) return memoOptions(s,t,RULES);
  if (isAskThread(t)) return askOptions(s,t,RULES);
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
  if(isInviteThread(t))return replyInvite(s,t,choice.id,at,RULES);
  if(isMemoThread(t))return replyMemo(s,t,choice.id,at,RULES);
  if(isAskThread(t))return replyAsk(s,t,choice.id,at,RULES);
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

/** P1-02: 개인 이야기가 먼저지만, 한 통 보낸 주에는 만남 제안에도 한 자리를 내준다. */
function nightLetter(s: GameState, R: Rules): boolean {
  return storiesSent(s) > 0 && !invitesSent(s) ? sendInvite(s,R) || sendStory(s,R) : sendStory(s,R) || sendInvite(s,R);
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
  sweepStory(s);
  sweepMemo(s,R);
  sweepAsk(s,R);
  const week = Math.floor(s.day / 7);
  if (s.pendingScene || hasBlocking(s) || ch.call?.status==='ring' || ch.call?.status==='live') return;
  if (trigger==='night' && resumeInvite(s)) return; // P1-01: 하루 미룬 만남
  const limit=p.pushWeek?.week===week && p.pushWeek.count>=2;
  const second=secondMonth(s);
  if(s.day>=56)publicFollow(s);
  if(ch.call?.status!=='later'){
    const id=receiptDue(s)?'receipt':dueContact(s,trigger);
    if(id){
      const room=debutRooms[id]??monthRooms[id]??contactBook[id]!.room;
      if(!isClosed(s,room)&&(!limit||id==='receipt'||monthRooms[id])){
        const t=startContact(s,id,Math.max(absNow(s),roomTail(s,room)));
        if(t&&id!=='receipt')recordPush(p,s.day);
      }
      return;
    }
  }
  if (p.pushDay===s.day) return;
  if ((s.day>=7||!!s.firstWeek08?.free)&&(busyForExtras(s)||hasDailyContact(s))) return; // DEC-237: 1주차도 하루 하나 · 바쁜 날 건너뜀
  if (sendCare(s,R,trigger,!!limit)) { recordPush(p,s.day); return; } // DEC-415: 이어지는 고민 · 불참 연락
  if (trigger==='night' && sendAsk(s,R,['due'])) { p.pushDay=s.day; return; } // 기한이 다가온 약속
  if (trigger==='night' && sendMemo(s,R)) { p.pushDay=s.day; return; } // P1-04: 평가 전 · 면담 전 · 갈등에서 돌아오는 기억
  if (trigger==='night' && sendAsk(s,R,['case','weary'])) { p.pushDay=s.day; return; } // 불참 면담 · 회복 동행
  // 이번 주에 만남 제안이 아직 없으면 목요일부터는 제안이 먼저다. 다른 연락에 밀려 멤버가 한 주 내내 조용해지지 않게 한다.
  if (trigger==='night' && s.day%7>=3 && !invitesSent(s) && sendInvite(s,R)) { p.pushDay=s.day; return; }
  if (sendPlaceNext(s,R)) { p.pushDay=s.day; return; } // P1-03: 전날 장소에서 나눈 말의 뒷이야기
  // P1-01: 만남 제안은 하루 한 통은 지키고, 원고 연락의 주 2통 몫은 쓰지 않는다(자체 상한 주 2회).
  if (trigger==='night' && nightLetter(s,R)) { p.pushDay=s.day; return; }
  if (limit) return;
  if (ch.call?.status!=='later' && dailyPing(s,Math.max(absNow(s),roomTail(s,'T01')))) {
    recordPush(p,s.day);
    return;
  }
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
    const featured=freeScenes.find(d=>!d.post && s.day>=d.day && s.day<=d.end && eligible(s,d));
    if (featured && !busyForExtras(s) && !hasDailyContact(s) && !waits(s,featured.room) && !isClosed(s,featured.room)) {
      add(s,featured.room,featured);
      recordPush(p,s.day);
    }
    // 첫 달은 초대와 편성된 개인 연락만 먼저 보낸다. 직접 시작하는 대화는 유지한다.
    return;
  }
  const contacts = linkLifeRooms(s,R);
  const scene = stories.find(d=>d.source==='daily' && d.lines.length && eligible(s,d) && !waits(s,d.room) &&
    (d.trigger ?? (s.members.some(m=>m.id===d.room) ? 'slot' : 'morning'))===trigger &&
    (contacts.includes(d.room) || (members.includes(d.room) && !isClosed(s,d.room))));
  if (!scene) return;
  add(s,scene.room,scene);
  recordPush(p,s.day);
}
