// 원래 정해진 날이 없는 것(move/na.mjs).
import { F, R } from '../../src/game';
import { absNow, drawChat, ensureChat } from '../../src/core/chat';
import { feedNight } from '../../src/core/feed';
import { followDraw } from '../../src/core/followup';
import { drawCards, ensureHand } from '../../src/core/hand';
import { lkDraw, ensureLink, allEvents } from '../../src/core/link-events';
import { pulseLinkLife, startLinkLife } from '../../src/core/link-life';
import { planExtra } from '../../src/core/personal-pulse';
import { newGame } from '../../src/core/setup';
import { threadKey } from '../../src/core/story-mark';
import type { GameState } from '../../src/core/model';
import { sendCare } from '../../src/core/link-care';
import { dailyChoices } from '../../src/core/link-daily';
import { nextPublication } from '../../src/core/conditional';
import { checkIncidents } from '../../src/core/incidents';
import { Rng } from '../../src/core/rng';
import { libraryFor } from '../../src/core/series';
import pp80 from '../../data/series-80.json';
import type { Case } from './harness';
import { on } from './harness';

const members = ['T01', 'T02', 'T03', 'T20'];
/** draw 동안 새로 온 톡 → 이벤트 id */
const talks = (s: GameState, run: () => unknown) => { const n = s.chat!.threads.length; run(); return s.chat!.threads.slice(n).flatMap((t) => threadKey(t)?.[0] ?? []); };
const seeds = <T>(n: number, f: (rng: number) => T[]) => [...new Set(Array.from({ length: n }, (_, i) => f(i + 1)).flat())];
const parents = pp80.flatMap((p) => p.parent || []);
const extra = (s: GameState) => {
  s.feed!.personal = { day: s.day, public: {}, private: {}, queue: [] };
  return s.feed!.personal!;
};

export default {
  LINK: [() => ({ day: 224, draw: () => ['l04', 'paper'].flatMap((id) => {
    const s = on(224); s.company.debutDay = 15; s.phase = 'night';
    const L = ensureLink(s);
    for (const e of allEvents()) if (e.id !== id) L.ev[e.id] = { start: 0, i: 0, due: 0, wait: null, picks: {}, done: true };
    s.processed.push('x:train_joint.1', `song:parts:1:changed`);
    s.song = { record: {}, keepUsed: true, openedDay: 1 } as never;
    return seeds(1, () => { L.lastStart = -99; return talks(s, () => { for (let k = 1; k < 40 && !L.ev[id]; k++) { s.rng = k; lkDraw(s, R, 'morning'); } }); });
  }) })],
  CHAT: [() => ({ day: 224, draw: () => seeds(60, (k) => {
    const s = on(224); s.rng = k; s.phase = 'night'; s.minute = 1200;
    for (const m of s.members) m.state.mental = 5;
    s.studio = { ...s.studio!, sharedAt: 100 };
    s.feed!.posts.push({ id: 'o', at: 100, kind: 'official', author: 'official', text: '', photo: null, likes: 0, comments: 0, lines: [], signal: null });
    drawChat(s, 'night', R);
    return s.chat!.call ? ['CHAT/calls/' + s.chat!.call.script] : [];
  }) })],
  DAILY: [() => ({ day: 224, draw: () => members.flatMap((m) => dailyChoices(on(224), m).map((c) => 'DAILY/' + c.id.replace(/^daily[:-]/, ''))) })],
  LINKLIFE: [() => ({ day: 224, draw: () => members.flatMap((m) => { const s = on(224); return talks(s, () => startLinkLife(s, R, m)); }) })],
  CARE: [() => ({ day: 40, draw: () => members.flatMap((m) => {
    const s = on(40); s.company.debutDay = null; s.phase = 'morning';
    s.chat!.life = { used: [], care: { absent: { [m]: 36 } } } as never;
    Object.assign(s.members.find((x) => x.id === m)!.state, { stamina: 5, motivation: 5 });
    return talks(s, () => sendCare(s, R, 'morning', false));
  }) })],
  FOLLOW: [() => ({ day: 224, draw: () => {
    const s = on(224), ch = ensureChat(s);
    s.followups = { list: [{ sourceEventId: 'e1', day: 224, minute: 0, task: 'pr_fan', approach: 'letter', members: ['T01'], target: 'T01', actualGrade: 'botch', publicOutcomeTag: 'public_botch', tier: 'must', causes: [], eligibleChannel: 'link', expiry: 230 }] } as never;
    Object.assign(ch, { quota: 3, maxReply: 3, count: 0, replyable: 0, per: {} });
    return talks(s, () => ch.threads.push(...followDraw(s, ch, R, 2, 'morning', () => 0)));
  } })],
  CONTACT: [['hallway', 1], ['junior', 1]].map(([id]) => () => ({ day: 84, draw: () => {
    const s = on(84); s.company.debutDay = 83; s.phase = 'morning';
    s.activity = { ...s.activity!, stages: [{ day: 83 }] as never };
    if (id === 'junior') s.chat!.life = { used: ['side:hallway', 'side:metFive'] } as never;
    return talks(s, () => pulseLinkLife(s, R, 'morning'));
  } })),
  SERIES: [
    // 〈한 곡만요〉를 읽은 뒤의 이야기
    () => ({ day: 224, draw: () => { const s = on(224); s.oneSong = { done: true, seat: 'seat' } as never; return libraryFor(s).map((e) => 'SERIES/' + e.id); } }),
    // PULSE의 뒤 글(PP80): 앞 글이 올라와 댓글까지 달린 저장
    () => ({ day: 225, draw: () => seeds(12, (k) => {
      const s = on(225), state = extra(s);
      s.feed!.salt = k as never;
      const posted = { post: 'x', at: 200 * 1440 };
      for (const p of parents) state.public[p] = posted;
      state.archive = { x: { lines: ['댓글'], replyAt: [200 * 1440] } } as never;
      planExtra(s, state);
      return [...state.queue.map((q) => q.id), ...Object.keys(state.private)].map((id) => 'SERIES/' + id);
    }) }),
  ],
  INC: [() => ({ day: 224, draw: () => seeds(20, (k) => {
    const s = on(224);
    for (const m of s.members) Object.assign(m.state, { stamina: 5, mental: 5, motivation: 5 });
    return checkIncidents(s, new Rng(k), 99).map((i) => 'INC/' + i.id);
  }) }),
    // 급한 일 카드를 넘겨서 열리는 길(hand.ts)
    () => ({ day: 224, draw: () => ['sick', 'late_night', 'skip_practice'].flatMap((id) => {
      const s = on(224), need = { sick: 'stamina', late_night: 'mental', skip_practice: 'motivation' }[id]!;
      for (const m of s.members) Object.assign(m.state, { stamina: 5, mental: 5, motivation: 5 });
      s.hand!.day = 223;
      s.hand!.cards = [{ uid: 'u1', kind: 'urgent', task: 'sched_rest', approach: null, members: ['T01'], need, reason: '', day: 222, expires: 223 } as never];
      ensureHand(s, R);
      return s.incidents.map((i) => 'INC/' + i.id);
    }) }),
  ],
  DRAFT: [() => ({ day: 224, draw: () => seeds(40, (k) => {
    const s = on(224, k); s.phase = 'night';
    feedNight(s, R);
    return s.feed!.tasks.filter((t) => t.kind === 'draft' && !t.cutId).map((t) => 'DRAFT/' + t.item);
  }) })],
  OFFER: [() => ({ day: 224, draw: () => seeds(60, (k) => {
    const s = on(224); s.rng = k; s.hand!.cards = [];
    return drawCards(s, 6, R, {}).filter((c) => c.kind === 'chance').map((c) => 'OFFER/' + c.task);
  }) })],
  GROW: [() => ({ day: 0, draw: () => { const s = newGame(7, members, R, F); ensureHand(s, R); return s.hand!.cards.some((c) => c.kind === 'grow') ? ['weak', 'near', 'gap', 'pair'].map((x) => 'GROW/' + x) : []; } })],
} satisfies Record<string, Case[]>;
