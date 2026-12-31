import {delivery} from '../core/link-delivery';
// 이벤트 툴의 테스트 플레이: 고른 이벤트가 바로 나오는 저장을 만든다. 화면은 게임 것을 그대로 쓴다(TestPlay.tsx).
import casual from '../../data/link-casual.json';
import daily from '../../data/link-daily.json';
import life from '../../data/link-life.json';
import days from '../../data/event-days.json';
import care from '../../data/link-care.json';
import { act, enterMain, R } from '../game';
import { ensureBond, type BondPending } from '../core/bond-scenes';
import { absNow, CHAT, ensureChat } from '../core/chat';
import type { ChatThread } from '../core/chat-model';
import { debutRooms } from '../core/contact-debut';
import { startContact } from '../core/contact-flow';
import { monthRooms } from '../core/contact-month';
import { sceneById, scenes as duos } from '../core/duo';
import { deliverEvents, isEvent, type Place } from '../core/event-run';
import { ensureFeed } from '../core/feed';
import { freeScenes } from '../core/free-contacts';
import { firstWeekend } from '../core/first-week08';
import { forceIncident, incidentDef } from '../core/incidents';
import { beginDaily } from '../core/link-daily';
import { allEvents, send } from '../core/link-events';
import { CORE_SKILLS, SAVE_VERSION, type GameState } from '../core/model';
import { deserialize } from '../core/save';
import { choices, postChecks, releasePersonal, stories, waiting } from '../core/personal-pulse';
import { publishDue } from '../core/project-release';
import { Rng } from '../core/rng';
import { fillSeen, freshSeen, SEEN } from '../core/seen';
import { libraryFor } from '../core/series';
import { baseId } from '../core/event-expand';
import { applySets, DB, eventOf, storyOf, type Say } from '../core/stat';
import { note } from '../core/story-mark';
import { draft, ST } from '../core/studio';
import { songMeetingOpen } from '../core/song';
import { deliverStory } from '../core/story-channels';
import { catalog } from '../core/studio-events';
import { idle } from '../core/weekend';
import { tutPick, tutScene } from '../core/tutscene';
import { weeklyStill } from '../ui/WeeklyStill';
import type { TestPlay } from './mine';
import { arrived, debuted, met, monday } from './saves';

type Line = [who: string, text: string, only?: string, ...rest: unknown[]];
/** 툴의 자료(events.html) 한 개. 아직 바로 못 여는 종류를 읽는 데만 쓴다 */
export interface ToolEvent {
  id: string; title: string; day?: [number, number | null];
  beats: { id: string; wait?: string; lines?: Line[]; ask?: { id: string; label: string; lines?: Line[]; fx?: string[] }[]; after?: Line[] }[];
}
export interface Start {
  /** 없으면 저장 없이 새 판(프롤로그) */
  s: GameState | null;
  /** 게임의 원래 자리가 아니라 읽기 화면으로 연 것 */
  read?: true;
  /** 처음 열 곳: LINK 방 · PULSE 글 · 차례로 누를 단추 */
  room?: string; post?: string; tap?: string[];
  /** 게임에서는 여러 번 눌러야 나오는 것을 위에 바로 편다 */
  over?: { series: string } | { duo: string } | { studio: true };
}
const PULSE = '[data-tab="pulse"]';
/** 방금 온 메일을 편다. 답할 것이 없는 메일은 하루의 빈 칸에 놓이므로 지금 온 것으로 둔다 */
const mail = (s: GameState): string[] => {
  const m = s.inbox.at(-1)!, id = m.incident ? 'inc:' + m.incident : 'msg:' + m.id;
  ensureChat(s).delivery = { day: s.day, active: '', wait: [], last: -1440, slots: { [id]: absNow(s) } };
  return ['[data-tab="mail"]', `.po-row[data-case="${id}"]`];
};
type Phase = 'morning' | 'night';
type Answers = NonNullable<TestPlay['answers']>;

// ── 그날까지 온 저장 ──
/** 먼저 뜨는 사건 · 전화 · 회의를 치운다 */
const calm = (s: GameState) => {
  s.incidents = []; s.queue = [];
  if (s.chat) s.chat.call = null;
  if (songMeetingOpen(s)) s.song = null; // 다음 날 아침에 다시 열린다
  if (s.team) Object.assign(s.team, { meeting: null, roleOpen: false });
};
function place(s: GameState, day: number, phase: Phase): GameState {
  calm(s);
  Object.assign(s, { day, phase, minute: phase === 'night' ? 1200 : R.dayStartMinute });
  for (const t of s.chat?.threads ?? []) Object.assign(t, { read: true }, t.status === 'wait' ? { status: 'done', turn: -1 } : {});
  if (firstWeekend(s)) { // 첫 주말은 내내 아침 상태로 간다. 오후 칸까지 채우면 밤이다
    s.phase = 'morning';
    s.firstWeek08!.weekend = phase === 'night' ? { day, am: idle.name, pm: idle.name, result: idle.name } : undefined;
  }
  s.studio = draft(s, R);
  return s;
}
/** 앞 이야기를 게임이 내는 차례대로 읽는다. 답은 툴에서 고른 것, 없으면 첫째. stop 앞에서 멈춘다 */
function near(day: number, phase: Phase, answers: Answers, stop?: string, s = monday()): GameState {
  if (moved !== undefined) {
    if (moved >= 84) return place(debuted(), moved, phase);
    day = moved;
  }
  for (let d = s.day; d <= day; d++) for (const slot of ['morning', 'night'] as const) {
    if (d === day && slot === 'night' && phase === 'morning') break;
    Object.assign(s, { day: d, phase: slot, minute: slot === 'night' ? 1200 : R.dayStartMinute });
    for (let n = 0; n < 60; n++) {
      calm(s);
      const v = tutPick(s, R, slot);
      if (!v) break;
      if (v.id === stop) return place(s, day, phase);
      if (v.fresh) { act.tut.start(s, v.id); continue; }
      const want = answers.find((a) => a.ev === (isEvent(v.id) ? v.id : 'TUT/' + v.id))?.ans, opts = v.choice?.picked ? [] : v.choice?.options ?? [];
      if (opts.length) act.tut.choose(s, v.id, (opts.find((o) => o.id === want) ?? opts[0]!).id);
      if (!act.tut.done(s, v.id) && !opts.length) break;
    }
  }
  return place(s, day, phase);
}
const late = (): GameState => place(debuted(), moved ?? 224, 'morning');
/** 툴에서 날을 옮긴 있던 이벤트를 여는 동안: 그날의 저장으로 연다 */
let moved: number | undefined;
/** 대화를 지금 온 것으로 넣는다 */
function talk(s: GameState, t: Partial<ChatThread> & Pick<ChatThread, 'tpl' | 'room'>, lines: [who: string, text: string][]): ChatThread {
  const ch = ensureChat(s), at = absNow(s), group = t.room === 'group';
  const made: ChatThread = {
    id: `test:${ch.seq++}`, kind: group ? 'group' : 'member', members: group ? s.members.map((m) => m.id) : [t.room],
    turn: -1, status: 'read', read: false, chosen: [], vars: {}, at, lines: lines.map(([from, text]) => ({ at, from, text })), ...t,
  };
  ch.threads.push(made);
  return made;
}

// ── 종류마다 여는 법. 못 열면 null → 읽기 화면 ──
type Open = (name: string, answers: Answers, id: string) => Start | null;

const INTRO = ['d1.door', 'd1.call', 'd1.call-b', 'd1.meet', 'd1.name', 'd1.named']; // 아직 편성 앞인 첫날
const main: Open = (name, answers) => {
  if (name.startsWith('d1.pro-')) return { s: null };
  if (!tutScene(name)) return null;
  const first = INTRO.indexOf(name);
  if (first >= 0) {
    const s = first < 4 ? arrived() : enterMain(met());
    if (first < 3) s.opening!.t4!.reading = { scene: name, page: 0, furthest: 0 };
    else if (name === 'd1.meet') act.t4.next(s);
    else {
      if (name === 'd1.named') { act.t4.nameGroup(s, '여름'); act.tut.done(s, 'd1.name'); }
      (s.opening!.t4!.flags ??= {})['test:scene'] = name;
    }
    return { s };
  }
  const row = (days.scenes as Record<string, Place>)[name];
  const s = near(row?.day ?? Number(/^d(\d)/.exec(name)?.[1] ?? 1) - 1, row?.spot === 'morning' ? 'morning' : 'night', answers, name);
  if (row?.send) { // 장면이 아니라 톡이나 메일로 오는 이야기
    const talks = s.chat?.threads.length ?? 0, mails = s.inbox.length;
    deliverStory(s, R);
    const talk = s.chat?.threads.slice(talks).find((t) => t.tpl.startsWith('intro:' + name));
    if (talk) return { s, room: talk.room };
    if (s.inbox.length > mails) return { s, tap: mail(s) };
  }
  (s.opening!.t4!.flags ??= {})['test:scene'] = name;
  return { s, room: s.chat?.threads.find((t) => t.tpl === 'intro:' + name)?.room }; // LINK로 나가는 이야기
};

/** 새 이벤트: 정한 날 · 칸에서, 조건과 상관없이 */
const made: Open = (id, answers) => {
  const d = eventOf(id), row = (days.scenes as Record<string, Place>)[baseId(id)];
  if (!d) return null;
  const phase = row?.spot === 'morning' ? 'morning' : 'night', day = row?.day ?? 14;
  const s = day < 84 ? near(day, phase, answers, id) : place(debuted(), day, phase), g = storyOf(s);
  g.due = [id];
  if (d.kind === '장면') return { s };
  const post = new Set(s.feed?.posts.map((p) => p.id));
  deliverEvents(s, R);
  return { s, ...(d.kind === 'LINK' ? { room: d.room ?? d.who?.[0] } : d.kind === 'PULSE' ? { post: s.feed?.posts.find((p) => !post.has(p.id))?.id } : d.kind === '메일' ? { tap: mail(s) } : {}) };
};

const incident = (id: string, answers: Answers): Start | null => {
  const def = incidentDef(id);
  if (!def) return null;
  const s = /^(act_|live_|sports|exit_|after_|hair_|name_|ceo_(fansign|prerec|diet|overseas|award))/.test(id) ? late() : near(16, 'morning', answers);
  const inc = forceIncident(s, id, /^door_|\{이름B\}/.test(id + def.text) ? ['T01', 'T03'] : ['T01']);
  if (!inc) return null;
  if (def.channel === 'system' || def.channel === 'news') inc.blocking = true; // 한 줄 알림 대신 바로 펴진다
  return { s, ...(def.channel === 'dm' ? { room: inc.members[0] } : def.channel === 'group' ? { room: 'group' } : def.channel === 'mail' ? { tap: mail(s) } : def.channel === 'news' ? { tap: [PULSE] } : {}) };
};

const link: Open = (name, answers) => {
  const e = allEvents().find((x) => x.id === name), first = e?.beats[0];
  const b = first && delivery(name,first);
  if (!e || !b) return null;
  const s = near(name.startsWith('phone') ? 36 : 16, 'night', answers), now = absNow(s);
  send(s, R, new Rng(s.rng), { e, b, es: null, i: 0 });
  const got = b.ch === 'call' ? s.chat!.call! : s.chat!.threads.at(-1)!;
  if ('lines' in got) for (const l of got.lines) l.at += now - got.at;
  got.at = now;
  return { s, ...('room' in got ? { room: got.room } : {}) };
};
const call: Open = (name, answers) => {
  const kind = name.startsWith('calls/') && CHAT.calls.find((c) => c.id === name.slice(6));
  if (!kind) return null;
  const s = near(59, 'night', answers), ch = ensureChat(s), member = kind.id === 'studio_frame' ? 'T20' : 'T01';
  ch.callDay = s.day;
  ch.call = { id: `call${s.day}:${member}:test`, member, script: kind.id, at: absNow(s), status: 'ring', urgent: false, thread: null };
  return { s };
};

const chatty: Open = (name, answers) => {
  const c = casual.find((x) => x.id === name);
  if (!c) return null;
  const s = near(16, 'night', answers);
  talk(s, { tpl: 'casual:' + c.id, room: c.room, vars: { casual: c.id } }, c.lines as [string, string][]);
  return { s, room: c.room };
};
const everyday: Open = (name, answers) => {
  const row = daily[name as keyof typeof daily];
  if (!row) return null;
  const s = near(16, 'night', answers), room = name.includes('-') ? name.split('-')[0]! : 'T01', mine = row.tag !== '선연락';
  ensureChat(s).life ??= { used: [] };
  const t = talk(s, { tpl: 'daily:' + name, room, kind: mine ? 'first' : 'life' }, mine ? [['manager', row.open]] : []);
  beginDaily(s, t, name as keyof typeof daily);
  return { s, room };
};
const living: Open = (name, answers) => {
  const scene = [...life.stories, ...freeScenes].find((x) => x.id === name);
  if (!scene) return null;
  const s = near(16, 'night', answers), wait = scene.choices.length > 0;
  ensureChat(s).life ??= { used: [] };
  talk(s, { tpl: 'life:' + name, life: name, room: scene.room, kind: 'life', members: [], turn: wait ? 0 : -1, status: wait ? 'wait' : 'done' }, scene.lines.map((text) => [scene.room, text]));
  return { s, room: scene.room };
};
const contact: Open = (name, answers) => {
  const s = debutRooms[name] ? late() : near(monthRooms[name] ? 60 : 36, 'night', answers);
  ensureChat(s).life ??= { used: [] };
  const t = startContact(s, name, absNow(s));
  return t ? { s, room: t.room } : null;
};
const caring: Open = (name, answers) => {
  const member = name.startsWith('absent-') ? name.slice(7) : '', key = member ? 'absent' : name + '1';
  const row = member ? care.absent[member as 'T01'] : care.story[key as 'sj1'];
  if (!row) return null;
  const s = near(30, 'night', answers), room = member || (row as typeof care.story.sj1).from;
  talk(s, { tpl: 'life:care:' + key, life: 'care:' + key, room, kind: 'life', turn: 0, status: 'wait' }, row.lines.map((text) => [room, text]));
  return { s, room };
};

const bond: Open = (name, answers) => {
  const s = near(48, 'morning', answers), [id, member = ''] = name.split('-') as [string, string?], b = ensureBond(s);
  if (/^B1[78]$/.test(id)) {
    const step = id === 'B17' ? 'start' : 'repair';
    b.chain[member] = { step, day: s.day, picks: {} };
    b.pending = { id: 'B17-' + member, member, step, day: s.day };
  } else b.pending = { id: name, member: 'T20', day: s.day } satisfies BondPending;
  return { s };
};
const seen: Open = (name, answers) => {
  const key = name.replace('link-', '').replaceAll('-', '.'), link = SEEN.links[key] ?? SEEN.ends[key.replace('end.', '')];
  if (link) {
    const s = near(16, 'night', answers), pal = link.room === 'T02' ? 'T20' : 'T02';
    s.seen = freshSeen();
    talk(s, { tpl: 'life:seen:' + key, life: 'seen:' + key, room: link.room, kind: 'life', members: [], turn: 0, status: 'wait', vars: { 짝: pal } }, link.lines.map((t) => [link.room, fillSeen(s, t, pal)]));
    return { s, room: link.room };
  }
  const [member, step] = name.split('-') as [string, string];
  if (step !== 'start' && step !== 'next') return null;
  const s = near(16, 'night', answers), pal = member === 'T03' ? 'T02' : 'T03';
  s.seen = { ...freshSeen(), night: { member, step, day: s.day, with: pal } };
  if (step === 'next') s.seen.stories[member] = { day: s.day - 2, with: pal, pick: 0 };
  return { s };
};
/** 하루 끝에 읽는 짧은 이야기 */
const studio: Open = (name, answers, id) => {
  const pair = id.startsWith('PAIR/') ? ST.pairs[Number(name)] : undefined, def = catalog.find((x) => x.id === id);
  if (!pair && !def) return null;
  const s = near(23, 'night', answers), cast = pair ? [pair.a, pair.b] : s.members.map((m) => m.id);
  const lead = pair?.a ?? ({ S: 'T01', T: 'T02', D: 'T03', J: 'T20' } as Record<string, string>)[id[0]!] ?? 'T01';
  s.studio!.stories = [{ id, day: s.day, source: 'visit/' + s.day, lead, cast, title: def?.title ?? '연습실에서', body: def?.body ?? pair!.text, ...(def?.options ? { options: def.options } : {}) }];
  return { s, over: { studio: true } };
};

const personal: Open = (name, answers) => {
  const story = stories[name];
  if (!story) return null;
  const s = /^P[P2]/.test(name) ? late() : near(36, 'night', answers), at = absNow(s), feed = ensureFeed(s, R);
  const state = feed.personal = { day: s.day, public: {}, private: {}, queue: [{ id: name, at }] } as NonNullable<typeof feed.personal>;
  if (postChecks[name]) {
    state.queue = [];
    state.private[name] = { day: s.day };
    s.inbox.push({ id: 'personal:' + name, day: s.day, minute: s.minute, from: story.member, to: 'manager', channel: 'mail', read: false, text: story.text });
    return { s, tap: mail(s) };
  }
  // 사진을 기다리느라 게임이 아직 안 올리는 글
  if (waiting.has(name)) feed.posts.push({ id: `p${feed.seq++}`, personalId: name, at, kind: 'member', author: story.member, text: story.text, photo: null, likes: 0, comments: 0, lines: [], signal: null });
  act.feed.tab(s, 'pulse');
  return choices[name] ? { s, room: story.member } : { s, post: feed.posts.find((p) => p.personalId === name)?.id };
};
const review = (kind: 'draft' | 'troll'): Open => (name, answers) => {
  const s = near(16, 'morning', answers), uid = 'test:' + name;
  ensureFeed(s, R).tasks = [{ uid, kind, member: 'T01', day: s.day, item: Number(name), status: 'open', chosen: null }];
  return { s, tap: [PULSE, `[data-task="${uid}"]`] };
};
const job: Open = (name) => {
  const [kind, step] = name.split('/') as [string, string], s = late(), had = new Set(s.feed?.posts.map((p) => p.id));
  if (step === 'reply') s.processed.push(`published:personal:fandom:${s.day - 1}:${kind}:T01:split`);
  else if (step === 'release' || step === 'fan') {
    s.processed.push(step === 'fan' ? `personal:fandom:${s.day}:${kind}:T01:split` : `personal:release:${s.day}:${kind}:T01:solid`);
    publishDue(s);
    if (step === 'fan') return { s, post: s.feed!.posts.find((p) => !had.has(p.id))?.id };
  } else return null;
  return { s };
};

const series: Open = (name, answers, id) => {
  if (stories[name]) return personal(name, answers, id);
  const s = late();
  (s.series ??= {})[name] = { day: s.day };
  return libraryFor(s).some((x) => x.id === name) ? { s, over: { series: name } } : null;
};

/** 평가 전날 밤까지 가서 게임이 스스로 채점하게 한다 */
function graded(step: number, answers: Answers, pass = true): GameState {
  const cp = R.opening.checkpoints[step]!, s = near(cp.day - 1, 'night', answers);
  s.opening!.step = step; s.opening!.evals = []; s.reports = [];
  s.checkpoint = { day: cp.day, name: cp.name, done: false, result: null };
  for (const m of s.members) for (const k of CORE_SKILLS) m.skills[k] = cp.target + (pass ? 8 : -3);
  if (pass) s.group.popularity = Math.max(s.group.popularity, R.opening.debutStage.popularity + 5);
  act.endDay(s); calm(s);
  return s;
}
const exam: Open = (name, answers) => ({ s: graded(['month1', 'month2', 'debut'].indexOf(name), answers) });
const final: Open = (name, answers) => {
  const lost = name === 'time' || name === 'shoot';
  const s = name === 'train' ? near(74, 'night', answers) : graded(name === 'month' ? 0 : name === 'preview' ? 1 : 2, answers, !lost), flags = (s.opening!.t4!.flags ??= {});
  act.closeEval(s); act.closeNotebook(s);
  if (name === 'shoot') { place(s, 89, 'morning'); Object.assign(flags, { 'main:w12': '1', 'resume:seen': '1', 'shoot:day': '89' }); }
  return { s };
};
/** 데뷔 뒤 주간 그림은 데뷔일부터 센다. 데뷔 전 셋은 새 저장에서 본편 장면이 대신 나온다 */
const still: Open = (name) => {
  const s = debuted();
  s.company.debutDay = 83;
  for (let day = 84; day < 740; day += 7) {
    s.day = day;
    if (weeklyStill(s)?.key === name) return { s: place(s, day, 'morning') };
  }
  return null;
};

const OPEN: Record<string, Open> = {
  TUT: main, INC: incident, DOOR: (name, a) => (name === 'offer' ? null : incident('door_' + name, a)), LINK: link, CALL: link, CHAT: call,
  CASUAL: chatty, DAILY: everyday, LINKLIFE: living, FREETALK: living, CONTACT: contact, CARE: caring,
  BOND: bond, SEEN: seen, PAIR: studio, PP: personal, DRAFT: review('draft'), TROLL: review('troll'), JOB: job, SERIES: series,
  EVAL: exam, FINAL: final, STILL: still,
};
const openOf = (id: string): Open | undefined => (isEvent(id) ? made : /^[WSTDJH]\d\d$/.test(id) ? studio
  : duos.some((x) => x.id === id) ? (_, answers) => ({ s: near(16, 'night', answers), over: { duo: sceneById(id).id } }) : OPEN[id.split('/')[0]!]);

// ── 발생 테스트: 조건 · 앞의 답을 맞춰 주지 않고 놓인 날 아침부터 실제 규칙대로 ──
function real(id: string, from = 14): Start | null {
  const d = eventOf(id), key = baseId(id), row = (days.scenes as Record<string, Place>)[key];
  if (!d) return null;
  const day = row?.day ?? from, def = DB.events[key]!;
  let s: GameState;
  delete DB.events[key]; // 그 전날까지 읽어 오는 동안 고른 이벤트가 먼저 나와 버리지 않게
  try { s = day >= 84 ? place(debuted(), day, 'morning') : day ? place(near(day - 1, 'night', []), day, 'morning') : monday(); } finally { DB.events[key] = def; }
  const post = new Set(s.feed?.posts.map((p) => p.id)), talks = s.chat?.threads.length ?? 0, mails = s.inbox.length;
  deliverEvents(s, R); // 게임이 열리자마자 하는 것과 같다
  const t = s.chat?.threads.slice(talks).find((x) => x.tpl === 'ev:' + id);
  if (t) return { s, room: t.room };
  if (d.kind === 'PULSE' && storyOf(s).seen[id] !== undefined) return { s, post: s.feed?.posts.find((p) => !post.has(p.id))?.id };
  return { s, ...(s.inbox.slice(mails).some((m) => m.id === 'story:' + id) ? { tap: mail(s) } : {}) };
}

// ── 읽기 화면: 툴의 글을 새 이벤트로 바꿔 그대로 돌린다 ──
const READ = 'e.test-play', WHO: Record<string, string> = { 나: 'manager', 대표: 'ceo', 표승재: 'T01', 진태건: 'T02', 남도하: 'T03', 안준희: 'T20' };
const say = ([who, text, only]: Line): Say => ({ c: 'say', who: WHO[who] ?? who, text: only ? `〔${only}〕 ${text}` : text });
function reading(ev: ToolEvent, answers: Answers): Start {
  const day = ev.day?.[0] ?? 16, s = day < 84 ? near(day, 'night', answers) : late();
  const cmds = ev.beats.flatMap((b) => [
    ...(b.wait ? [say(['', `〔${b.wait}〕`])] : []), ...(b.lines ?? []).filter((l) => l[1] !== '—').map(say),
    ...(b.ask?.length ? [{ c: 'ask' as const, opts: b.ask.map((o) => ({ id: o.id, label: o.label, list: (o.lines ?? []).map(say) })) }] : []), ...(b.after ?? []).map(say),
  ]);
  DB.events[READ] = { title: ev.title, kind: '장면', who: [], cmds: cmds.length ? cmds : [say(['', ev.title])] };
  storyOf(s).due = [READ];
  s.opening!.t4!.flags = { ...s.opening!.t4!.flags, 'main:w11': '1' }; // 그날의 본편이 위에 겹치지 않게
  return { s, read: true };
}

/** 보관한 상태를 그대로. 못 여는 판이면 까닭을 던진다(화면이 이벤트 앞에서 다시 연다) */
function restored(save: string, room?: string): Start {
  let version: unknown;
  try { version = (JSON.parse(save) as { version?: unknown }).version; } catch { /* 아래에서 알린다 */ }
  if (typeof version !== 'number') throw new Error('보관한 상태가 깨져 있어요');
  if (version > SAVE_VERSION) throw new Error(`더 새 게임(저장 ${version}판)에서 보관한 상태예요`);
  try { return { s: deserialize(save), ...(room ? { room } : {}) }; } catch { throw new Error(`저장 ${version}판은 이 게임(${SAVE_VERSION}판)에서 이어 열 수 없어요`); }
}

/** 바로 열 수 있으면 연다. 못 열고 툴의 글도 없으면 null(글을 받아 다시 부른다) */
export function prepare({ id, answers = [], mode, day, save, room }: TestPlay, ev?: ToolEvent): Start | null {
  if (mode === 'kept') return restored(save ?? '', room);
  if (mode === 'week' && day !== undefined) return { s: day >= 84 ? place(debuted(), day, 'morning') : day ? near(day, 'morning', []) : monday() };
  if (!id) return { s: null };
  if (mode === 'real' && isEvent(id)) return real(id, day);
  moved = isEvent(id) ? undefined : DB.marks[id + '#main']?.at?.day;
  const got = openOf(id)?.(isEvent(id) ? id : id.slice(id.indexOf('/') + 1), answers, id) ?? (ev ? reading(ev, answers) : null);
  moved = undefined;
  if (got?.s) for (const a of answers) if (a.ev !== id) {
    if (isEvent(a.ev)) applySets(got.s, R, eventOf(a.ev)?.cmds.flatMap((c) => (c.c === 'ask' ? c.opts : [])).find((o) => o.id === a.ans)?.fx ?? [], '');
    note(got.s, R, a.ev, a.ans, a.beat);
  }
  return got;
}
