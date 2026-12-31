// move/link.mjs의 종류마다 대표. 원래 날 조건이 있는 것은 out(그 날 밖의 저장)도 본다. 틀: harness.ts.
import { R } from '../../src/game';
import { drawChat, ensureChat } from '../../src/core/chat';
import { dueContact } from '../../src/core/contact-flow';
import { followDraw } from '../../src/core/followup';
import { firstCalls } from '../../src/core/first-calls';
import { allEvents, drawFirstCall, ensureLink, lkDraw } from '../../src/core/link-events';
import casualBank from '../../data/link-casual.json';
import { pulseCasual } from '../../src/core/link-casual';
import { sendCare } from '../../src/core/link-care';
import { pulseLinkLife, shareLink } from '../../src/core/link-life';
import { memoryTick, prepareEve, prepareUrgent } from '../../src/core/link-memory';
import { introFor, personalFor, sceneCandidate, stories } from '../../src/core/link-scenes';
import { maTick } from '../../src/core/link-status';
import { Rng } from '../../src/core/rng';
import { threadKey } from '../../src/core/story-mark';
import { syncUrgentLink } from '../../src/core/urgent-link';
import { offerVocal } from '../../src/core/weekly-link';
import linkLife from '../../data/link-life.json';
import type { ChatThread } from '../../src/core/chat-model';
import type { GameState } from '../../src/core/model';
// @ts-ignore 툴 모듈에는 타입이 없다
import list from '../../tools/event-tool/move/link.mjs';
import type { Case } from './harness';
import { on as base } from './harness';
import { monday } from '../../src/dev/saves';
import { ensureHand } from '../../src/core/hand';

/** 실제 새 판처럼 첫 주 기능이 모두 열린 저장(enterMain이 켠다) */
const on = (day: number, seed?: number) => { const s = base(day, seed); s.opening!.skipTips = true; return s; };
const members = ['T01', 'T02', 'T03', 'T20'];
const names = (kind: string) => (list as Record<string, string>)[kind]!.trim().split(/\s+/);
/** draw 동안 새로 온 톡 → 이벤트 id */
const talks = (s: GameState, run: () => unknown) => { const n = s.chat!.threads.length; run(); return s.chat!.threads.slice(n).flatMap((t) => threadKey(t)?.[0] ?? []); };
const seeds = <T>(n: number, f: (rng: number) => T[]) => [...new Set(Array.from({ length: n }, (_, i) => f(i + 1)).flat())];
const each = (ids: string[], f: (id: string) => string[]) => () => [...new Set(ids.flatMap(f))];
/** 데뷔 전 첫 팀의 day일 */
const pre = (day: number, more?: (s: GameState) => void) => { const s = on(day); s.company.debutDay = null; more?.(s); return s; };
const life = (s: GameState, used: string[], more: object = {}) => { s.chat!.life = { used, ...more } as never; };
const done = { start: 0, i: 0, due: 0, wait: null, picks: {}, done: true };
const work = (s: GameState, ...tasks: string[]) => tasks.forEach((t, i) => s.processed.push(`d1:${t}.${i}:${members.join('+')}:`));
const post = (s: GameState, id: string, more: object = {}) => s.feed!.posts.push({ id, at: 0, kind: 'fan', author: 'fan', text: 'x', photo: null, likes: 0, comments: 0, lines: [], signal: null, ...more } as never);
const thread = (s: GameState, room: string, tpl: string) => ({ id: 'x', room, tpl, at: s.day * 1440, vars: {}, lines: [] }) as unknown as ChatThread;

// ── LINK 사건 ──
const link = (day: number, ids: string[], morning = day) => () => each(ids, (id) => {
  const s = on(morning); s.company.debutDay = 15;
  work(s, 'train_joint', 'ext_meeting', 'ext_meeting');
  const L = ensureLink(s);
  for (const e of allEvents()) if (e.id !== id) L.ev[e.id] = { ...done };
  return talks(s, () => { for (let k = 1; k < 40 && !L.ev[id]; k++) { s.rng = k; lkDraw(s, R, 'morning'); } });
});
const linkCase = (day: number, out: number, ids: string[]): Case => () => ({ day, draw: link(day, ids)(), out: { day: out, draw: link(out, ids)() } });

// ── 전화 ──
const call = (id: string, day: number) => () => {
  const s = on(day), L = ensureLink(s);
  work(s, 'train_solo', 'ext_meeting');
  if (day < 56) for (const e of firstCalls) delete L.ev[e.id];
  const before=s.chat!.threads.length;
  drawFirstCall(s, R, new Rng(1), new Set(firstCalls.map((e) => e.beats[0]!.who ?? '').filter((w) => w !== firstCalls.find((e) => e.id === id)!.beats[0]!.who)));
  if(s.chat!.threads.slice(before).some(t=>t.tpl==='lk:'+id+':talk'))return ['CALL/'+id];
  return s.chat!.call ? ['CALL/' + s.chat!.call.script.split(':')[1]] : [];
};
const callCase = (id: string, day: number, out: number): Case => () => ({ day, draw: call(id, day), out: { day: out, draw: call(id, out) } });
/** 승재 참고 영상(전화 01)은 아침 톡으로 시작한다 */
const reference = (day: number) => () => {
  const s = on(day), L = ensureLink(s);
  work(s, 'train_team4', 'train_team4');
  for (const e of allEvents()) if (e.id !== 'phone01') L.ev[e.id] = { ...done };
  for (const e of firstCalls.slice(1)) if (day < 56) delete L.ev[e.id];
  return talks(s, () => lkDraw(s, R, 'morning')).map((x) => x.replace('LINK/', 'CALL/'));
};

// ── 안부 ──
const rows = casualBank as { id: string; tasks?: string[]; after?: string; aside?: string; close?: boolean }[];
const plain = names('CASUAL').filter((id) => { const r = rows.find((x) => x.id === id)!; return !r.tasks && !r.after && !r.aside && !r.close; });
const casual = (day: number) => each(plain, (id) => {
  const s = on(day); s.phase = 'night'; s.minute = 1200;
  for (const r of rows) if (r.id !== id) s.chat!.used['casual:' + r.id] = 0;
  return talks(s, () => pulseCasual(s));
});

// ── 일 뒤의 장면 ──
const scenes = [...names('TALK')];
const talk = (day: number, ids: string[]) => each(ids, (id) => {
  const s = on(day), ch = s.chat!;
  const tasks = [...new Set([...(stories.find((r) => r[0] === id)?.[1].split(' ') ?? []), ...(stories.some((r) => r[0] === id) ? [] : ['train_solo', 'train_joint', 'train_variety'])])];
  s.studio!.receipts = tasks.map((task, i) => ({ id: 'r' + i, day, task, members, title: '' })) as never;
  for (const x of scenes) if (x !== id) ch.used['scene:' + x] = 0;
  const got = sceneCandidate(s, ch)?.row[0] ?? personalFor(s, ch)?.row[0];
  return got ? ['TALK/' + got] : [];
});

// ── 연락 ──
const due = (day: number, used: string[], more?: (s: GameState) => void, debut: number | null = null) => () => {
  const s = on(day); s.company.debutDay = debut; life(s, used.map((x) => 'side:' + x)); more?.(s);
  const id = dueContact(s, 'night');
  return id ? ['CONTACT/' + id] : [];
};
const contact = (day: number, out: number, used: string[], more?: (s: GameState) => void, debut: number | null = null): Case =>
  () => ({ day, draw: due(day, used, more, debut), out: { day: out, draw: due(out, used, more, debut) } });
const flags = (...ids: string[]) => (s: GameState) => { s.opening!.t4!.flags = Object.fromEntries(ids.map((x) => ['s:' + x, '1'])) as never; };
const evals = (extension: boolean) => (s: GameState) => { s.opening!.evals = [{ debut: true, day: 83, seen: true, extension, pass: true }] as never; post(s, 'o', { kind: 'official', text: '데뷔를 확정했습니다' }); };
const actor = (day: number) => () => {
  const s = pre(day); post(s, 'a'); s.feed!.storyLog = { ...s.feed!.storyLog, 'free-post:actor': 'a' };
  return talks(s, () => shareLink(s, R, 'T03', { kind: 'post', id: 'a' }));
};

const receipt = (day: number) => () => {
  const s = pre(day); s.phase = 'morning'; life(s, ['side:dinner:0']);
  s.results.push({ work: { task: 'care_dinner' }, day, minute: 1 } as never);
  return talks(s, () => pulseLinkLife(s, R, 'morning'));
};

// ── 생활 LINK ──
const featured = (day: number, id: string) => () => {
  // 그 무렵 원래 오는 연락(side:)은 이미 받은 것으로 둔다. 남아 있으면 그게 먼저 간다.
  const s = pre(day); life(s, [...linkLife.stories.map((x) => x.id), ...names('CONTACT:day').map((x) => 'side:' + x)], { invitation: 'accepted' });
  s.chat!.life!.used = s.chat!.life!.used.filter((x) => x !== id);
  return talks(s, () => pulseLinkLife(s, R, 'morning'));
};
const shared = (day: number, id: string, room: string) => () => {
  const s = pre(day); post(s, 'p'); s.feed!.storyLog = { ...s.feed!.storyLog, ['free-post:' + id]: 'p' };
  return talks(s, () => shareLink(s, R, room, { kind: 'post', id: 'p' }));
};
const free = (day: number, out: number, draw: (day: number) => () => string[]): Case => () => ({ day, draw: draw(day), out: { day: out, draw: draw(out) } });
const daily = (day: number) => each(names('LINKLIFE:day'), (id) => {
  const s = on(day); if (day < 56) s.company.debutDay = null;
  life(s, linkLife.stories.map((x) => x.id).filter((x) => x !== id), { invitation: 'accepted' });
  return talks(s, () => { for (const t of ['morning', 'slot'] as const) pulseLinkLife(s, R, t, [...members, 'crew', 'senior', 'trainer']); });
});

// ── 고민 ──
const care = (who: 'sj' | 'jh', day: number) => () => {
  const s = pre(day); s.phase = 'night';
  Object.assign(s.members.find((m) => m.id === 'T01')!.state, { stamina: 20 });
  Object.assign(s.rel.mgr['T01']!, { rapport: 90, chemi: 90, guard: 0 });
  life(s, [], who === 'jh' ? { care: { story: { sj: { step: 3, day, end: true } } } } : {});
  if (who === 'jh') for (let i = 0; i < 9; i++) s.chat!.threads.push({ ...thread(s, 'T01', 'x'), id: 'a' + i, chosen: ['x'], status: 'done' });
  sendCare(s, R, 'night', false);
  return s.chat!.life!.care?.story?.[who]?.step === 1 ? ['CARE/' + who] : [];
};

// ── 기억 이야기 ──
const memory: Record<string, (day: number) => () => string[]> = {
  tg: (day) => () => { const s = on(day), t = thread(s, 'T02', 'urgent:motivation'); s.chat!.threads.push(t); prepareUrgent(s, t); return t.vars.story ? ['MEMORY/tg'] : []; },
  sj: (day) => () => { const s = on(day), t = thread(s, 'T01', 'eve:duo'); s.chat!.threads.push(t); prepareEve(s, t, 'T02', 'rap'); return t.vars.story ? ['MEMORY/sj'] : []; },
  doha: (day) => () => { const s = on(day); s.phase = 'night'; post(s, 'i', { kind: 'official', material: 'intro08', photo: '프로필 4장' }); return talks(s, () => memoryTick(s)); },
  friend: (day) => () => { const s = on(day); s.phase = 'night'; s.feed!.storyLog = { ...s.feed!.storyLog, 'free-post:school': 'p' }; return talks(s, () => memoryTick(s)); },
};

// ── 일 결과 뒤의 톡 ──
const follow = (day: number) => each(names('FOLLOW:day'), (tag) => {
  const s = on(day), ch = ensureChat(s);
  s.followups = { list: [{ sourceEventId: 'e1', day, minute: 0, task: 'pr_fan', members: ['T01'], target: 'T01', publicOutcomeTag: tag, tier: tag.endsWith('good') ? 'obs' : 'option', causes: [], expiry: day + 2 }] } as never;
  Object.assign(ch, { quota: 3, maxReply: 3, count: 0, replyable: 0, per: {} });
  return talks(s, () => ch.threads.push(...followDraw(s, ch, R, 2, 'slot', () => 0)));
});

// ── 전화(일반) ──
const phone = (day: number, variants: number) => () => seeds(80, (k) => {
  const s = on(day, 12345), L = ensureLink(s);
  for (const e of firstCalls) L.ev[e.id] = { ...done };
  s.rng = k; s.phase = 'night'; s.minute = 1320;
  // 잘한 연습(좋은 소식) · 내일 일정(잠이 안 와) 조건
  s.studio!.receipts = [{ id: 'r', day, task: 'practice_group', members, title: '', grade: 'great' }] as never;
  (s.studio!.calendar ??= {} as never)[(day % 7) + 1] = { task: 'practice_group', members } as never;
  const mid = k % variants === 1;
  for (const m of s.members) Object.assign(m.state, { mental: mid ? 50 : 20, motivation: 95, stamina: 90 });
  for (const rel of Object.values(s.rel.mgr)) Object.assign(rel!, { rapport: 80, chemi: 80, guard: 10 });
  for (const p of Object.values(s.rel.pairs)) p.crack = 90;
  drawChat(s, 'night', R);
  return s.chat!.call ? ['CHAT/calls/' + s.chat!.call.script] : [];
});

// ── 사연 · 급한 말 · 스팸 ──
const arcs = (day: number) => () => { const s = on(day); return [...new Set(talks(s, () => maTick(s, R)).filter((x) => x.startsWith('STATUS/')))]; };
const urgent = each(names('URGENT'), (key) => {
  const [need, who] = key.split(':') as [string, string];
  const s = on(224);
  s.hand!.cards = [{ uid: 'u', kind: 'urgent', need, members: who === 'ceo' ? [] : [who], task: 'sched_rest', approach: null, reason: '', day: 224, expires: 226 }] as never;
  return talks(s, () => syncUrgentLink(s, R));
});
const junk = () => seeds(80, (k) => {
  const s = on(224); s.rng = k; s.phase = 'morning';
  return talks(s, () => drawChat(s, 'morning', R)).filter((x) => x.startsWith('JUNK/'));
});

// 보컬 편성 요청(weekly-link.ts)
const vocal = (day: number) => () => {
  const s = monday(); Object.assign(s, { day, hand: null, minute: R.dayStartMinute, phase: 'morning' }); ensureHand(s, R);
  const ch = ensureChat(s); ch.threads = [];
  offerVocal(s, ch, R);
  return ch.threads.some((t) => t.id === 'weekly-vocal:T01') ? ['LINK/vocal-request'] : [];
};

// ── 옮길 수 있는 범위의 첫날 · 끝날(event-move-link-range.test.ts) ──
/** ids를 그날로 옮기고 draw(day)하면 모두 나와야 한다 */
export const edges: { ids: string[]; draw: (day: number) => () => string[] }[] = [
  ...['phone02', 'phone07'].map((id) => ({ ids: ['CALL/' + id], draw: (d: number) => call(id, d) })),
  { ids: ['CHAT/calls/call_night_talk'], draw: (d) => phone(d, 2) },
  { ids: ['TALK/tag'], draw: (d) => talk(d, ['tag']) },
  { ids: ['CASUAL/w01'], draw: (d) => () => {
    const s = on(d); s.phase = 'night'; s.minute = 1200;
    for (const r of rows) if (r.id !== 'w01') s.chat!.used['casual:' + r.id] = 0;
    s.studio!.receipts = [{ id: 'r', day: d, task: (casualBank as { id: string; tasks?: string[] }[]).find((r) => r.id === 'w01')!.tasks![0], members, title: '' }] as never;
    return talks(s, () => pulseCasual(s));
  } },
  ...names('WEEK2').map((n) => ({ ids: ['WEEK2/' + n], draw: (d: number) => () => { const x = introFor(pre(d)); return x ? ['WEEK2/' + x[0]] : []; } })),
  ...['mom', 'card', 'school', 'job', 'rent', 'clip', 'pick', 'dot', 'familyPhoto', 'guide', 'follow', 'draft', 'hall']
    .map((id) => ({ ids: ['CONTACT/' + id], draw: (d: number) => due(d, []) })),
  { ids: ['CONTACT/wedding'], draw: (d) => due(d, [], flags('d6.visit')) },
  { ids: ['CONTACT/pay'], draw: (d) => due(d, [], flags('w08')) },
  { ids: ['CONTACT/team'], draw: (d) => due(d, ['pay'], flags('w08')) },
  { ids: ['CONTACT/receipt'], draw: receipt },
  { ids: ['CONTACT/actor'], draw: actor },
  { ids: ['CONTACT/passed'], draw: (d) => due(d, ['draft:done'], evals(false), 83) },
  { ids: ['CONTACT/extended'], draw: (d) => due(d, ['draft:done'], evals(true)) },
  { ids: ['CONTACT/pinkBag'], draw: (d) => due(d, ['sawPrerec'], undefined, 83) },
  { ids: ['CONTACT/secondLeft'], draw: (d) => due(d, ['practiceFile'], undefined, 83) },
  { ids: ['CONTACT/sixCards'], draw: (d) => due(d, ['delivered'], undefined, 83) },
  { ids: ['CONTACT/resolution'], draw: (d) => due(d, ['practiceFile', 'secondLeft', 'delivered', 'sixCards'], undefined, 83) },
  { ids: ['FREETALK/free-search'], draw: (d) => featured(d, 'free-search') },
  { ids: ['FREETALK/free-birthday'], draw: (d) => shared(d, 'birthday', 'T02') },
  { ids: ['FREETALK/free-rewatch'], draw: (d) => shared(d, 'again', 'T03') },
  { ids: names('LINKLIFE:day').map((n) => 'LINKLIFE/' + n), draw: daily },
  { ids: ['CARE/sj'], draw: (d) => care('sj', d) },
  ...['sj', 'friend', 'doha'].map((n) => ({ ids: ['MEMORY/' + n], draw: memory[n]! })),
  { ids: ['URGENT/settle:T01'], draw: (d) => () => {
    const s = on(d);
    s.hand!.cards = [{ uid: 'u', kind: 'urgent', need: 'settle', members: ['T01'], task: 'sched_rest', approach: null, reason: '', day: d, expires: d + 2 }] as never;
    return talks(s, () => syncUrgentLink(s, R));
  } },
  { ids: ['LINK/vocal-request'], draw: vocal },
];

export default {
  'LINK:vocal': [free(8, 3, vocal)],
  'LINK:day': [
    linkCase(224, 4, ['g1', 'g2', 'g3', 'l03', 'g4', 'ep01']), // 첫날(7일) 전으로도
    linkCase(16, 40, ['rice']), // 원고의 끝 날 뒤로
  ],
  CALL: [
    callCase('phone02', 8, 224), callCase('phone07', 100, 30), callCase('phone17', 680, 100),
    () => ({ day: 30, draw: reference(30), out: { day: 224, draw: reference(224) } }),
  ],
  CASUAL: [free(10, 1, casual)],
  TALK: [
    () => ({ day: 224, draw: talk(224, scenes) }),
    () => ({ day: 10, draw: talk(10, ['tag']), out: { day: 3, draw: talk(3, ['tag']) } }),
  ],
  WEEK2: names('WEEK2').map((_, i): Case => {
    const draw = (day: number) => () => { const x = introFor(pre(day)); return x ? ['WEEK2/' + x[0]] : []; };
    return free(7 + i, 70, draw);
  }),
  'CONTACT:day': [
    contact(30, 100, []), contact(32, 100, []), contact(35, 20, []), contact(40, 100, [], flags('d6.visit')),
    contact(45, 100, []), contact(46, 100, []), contact(49, 100, [], flags('w08')), contact(50, 100, ['pay'], flags('w08')),
    contact(58, 40, []), contact(60, 40, ['clip']), contact(63, 40, []), contact(66, 40, ['dot']),
    contact(70, 40, []), contact(73, 40, ['guide']), contact(77, 40, []), contact(80, 40, ['draft']),
    contact(90, 83, ['draft:done'], evals(true)), contact(90, 83, ['draft:done'], evals(false)),
    contact(91, 200, ['sawPrerec'], undefined, 83), contact(98, 200, ['practiceFile'], undefined, 83),
    contact(101, 200, ['delivered'], undefined, 83), contact(105, 200, ['practiceFile', 'secondLeft', 'delivered', 'sixCards'], undefined, 83),
    free(40, 60, actor),
    () => ({ day: 52, draw: receipt(52) }),
  ],
  FREETALK: [
    free(4, 40, (d) => featured(d, 'free-search')),
    free(9, 4, (d) => featured(d, 'free-flowers')),
    free(25, 100, (d) => featured(d, 'free-letter')),
    free(19, 40, (d) => shared(d, 'birthday', 'T02')),
    free(22, 100, (d) => shared(d, 'again', 'T03')),
  ],
  'LINKLIFE:day': [free(224, 40, daily)],
  'CARE:story': [free(40, 10, (d) => care('sj', d)), () => ({ day: 40, draw: care('jh', 40) })],
  MEMORY: [free(20, 80, memory['tg']!), free(22, 80, memory['sj']!), free(35, 80, memory['doha']!), free(30, 80, memory['friend']!)],
  'FOLLOW:day': [free(3, 40, follow)],
  'CHAT:call': [
    () => ({ day: 224, draw: phone(224, 2) }),
    () => ({ day: 224, draw: phone(224, 0), out: { day: 30, draw: phone(30, 0) } }),
  ],
  STATUS: [() => ({ day: 40, draw: arcs(40) })],
  URGENT: [() => ({ day: 224, draw: urgent })],
  JUNK: [() => ({ day: 224, draw: junk })],
} satisfies Record<string, Case[]>;
