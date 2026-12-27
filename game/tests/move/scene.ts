// C: 장면. 종류 이름은 tools/event-tool/move/scene.mjs와 같게, 대표 저장을 한 개 이상.
import { act, newStoryGame, R } from '../../src/game';
import { nightDays } from '../../src/core/career-scenes';
import { bondNight, pendingBond } from '../../src/core/bond-scenes';
import { RULES, TEST_FIXTURE as F } from '../../src/core/config';
import { planDuo } from '../../src/core/duo';
import { eveNight } from '../../src/core/evening';
import { pitch, takeAfter, clipKey } from '../../src/core/free-eight';
import { startBye } from '../../src/core/friday-bye';
import { confirmMorning, visitRooms } from '../../src/core/morning-detail';
import { seenNight } from '../../src/core/seen-night';
import { sjOnCenterTake, sjOnShootPlaced, CENTER_EVENT, SHOOT_EVENT } from '../../src/core/seungjae';
import { signpostNight } from '../../src/core/signpost';
import { ensureSignpost } from '../../src/core/signpost-state';
import { tutPick } from '../../src/core/tutscene';
import { weekendInvite, weekendStage } from '../../src/core/weekend';
import { ensureHand } from '../../src/core/hand';
import { missionPool } from '../../src/core/mission-flow';
import type { GameState } from '../../src/core/model';
import { newGame } from '../../src/core/setup';
import { draft, routine } from '../../src/core/studio';
import { settle } from '../../src/core/studio-scenes';
import { candidates, catalog } from '../../src/core/studio-events';
import { confirmWeek } from '../../src/core/week-plan';
import { assignBlock } from '../../src/core/week-blocks';
import { needsChoice } from '../../src/core/week-auto';
import { on, type Case } from './harness';

const IDS = ['T01', 'T02', 'T03', 'T20'];
const job = (task: string, members: string[] = []) => ({ ...routine(), task, members });

/** 데뷔 뒤 평일, 둘 장면이 되는 업무를 모두 잡은 날 */
const duo = (day: number, since: number) => () => {
  const s = on(day);
  s.company.debutDay = day - since;
  s.duo = [];
  const jobs = ['practice_group', 'field_shoot', 'fan_meeting', 'rest_out'].map((t) => job(t));
  return planDuo(s, jobs, R) ? [planDuo(s, jobs, R)!.scene.id] : [];
};

/** 숙소 저녁: W15의 업무를 마친 밤 */
const night = (day: number, since: number) => () => {
  const s = on(day), def = catalog.find((d) => d.id === 'W15')!;
  s.company.debutDay = day - since;
  s.phase = 'night'; s.queue = []; s.incidents = [];
  const w = s.studio = draft(s, R);
  w.mission = undefined; w.week = Math.floor(day / 7); w.started = w.day = day; w.stories = [];
  w.receipts = [{ id: 'job', day, task: def.tasks[0]!, approach: def.approach ?? '', members: IDS, parallel: {}, minutes: 120, title: '', grade: 'success', note: '' }];
  s.feed!.posts.push({ kind: 'official', at: 1 } as never);
  return candidates(s, R).map((e) => e.id).filter((id) => nightDays[id] !== undefined);
};

const parallel = (day: number, mode: string, id: string[]) => () => {
  const s = on(day);
  s.phase = 'night'; s.queue = [];
  const w = s.studio = draft(s, R);
  w.mission = undefined; w.week = Math.floor(day / 7); w.started = w.day = day; w.requests = []; w.history = [];
  w.receipts = [{ id: 'job', day, task: 'co_report', approach: '', members: [], parallel: Object.fromEntries(id.map((m) => [m, mode])), minutes: 120, title: '', grade: 'success', note: '' } as never];
  return s;
};

const studioAsk = (day: number) => () => {
  const s = parallel(day, 'vocal', ['T01'])();
  settle(s, s.studio!, R);
  return s.studio!.requests!.map((r) => 'STUDIO/' + r.id);
};

const bond = (day: number) => () => {
  const s = newGame(11, IDS, R, F);
  s.day = day; s.company.debutDay = 0;
  for (const id of IDS) Object.assign(s.rel.mgr[id]!, { chemi: 90, rapport: 90, guard: 0, stage: undefined });
  for (const [i, t] of ['train_solo', 'train_joint', 'train_team4', 'practice_group', 'care_talk', 'care_dinner', 'field_shoot', 'song_rehearsal', 'rest_dorm'].entries()) s.processed.push(`d${day}:${t}.basic:${IDS.join('+')}:u${i}`);
  bondNight(s, RULES);
  const p = pendingBond(s);
  return p ? ['BOND/' + p.id] : [];
};

const eve = () => {
  const s = on(231), w = s.studio = draft(s, R), d = s.day % 7;
  s.phase = 'night';
  w.plan = { ...(w.plan ?? {}), daily: true } as never; w.week = Math.floor(s.day / 7); w.started = s.day;
  (w.actual ??= {})[d] = [{ ...job('train_team4', IDS), approach: 'free' }];
  w.receipts = [{ id: 'job', day: s.day, task: 'train_team4', approach: '', members: IDS, parallel: {}, minutes: 120, title: '', grade: 'success', note: '' }];
  eveNight(s, R);
  return w.eve ? ['EVE/' + w.eve.act] : [];
};

/** 하루씩 확정한 11주차의 금요일 밤(tests/friday-bye.test.ts와 같은 흐름) */
function friday() {
  const s = newStoryGame(3), monday = 70;
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = monday; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
  s.calendar ??= { comebacks: [], day0Weekday: 0 } as never;
  s.firstWeek08 ??= { personal: [], free: true } as never;
  ensureHand(s, R);
  let w = draft(s, R);
  for (const b of [0, 1]) w = assignBlock(s, w, R, b, 'live').next;
  s.studio = w;
  confirmWeek(s, draft(s, R), R, { daily: true });
  if (needsChoice(s, R)) { act.chat.decline(s); s.incidents = []; s.chat = null; }
  act.week.run(s);
  s.day = monday + 4; s.dayFlow!.day = s.day;
  return s;
}
let fridayState: GameState | undefined;
const bye = () => {
  const s = structuredClone(fridayState ??= friday());
  startBye(s, R);
  return (s.fridayBye?.byes ?? []).filter((b) => b.line).map((b) => 'BYE/' + b.id);
};

const week = () => {
  const s = on(231);
  return [...missionPool(s, draft(s, R), R).feasible].map((id) => 'WEEK/' + id);
};

/** 첫 팀의 3주차에 준희의 보컬 연습실을 찾아간 날 밤(tests/seen-live.test.ts와 같은 흐름) */
function visited() {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  const pass = (at: 'morning' | 'night') => { for (let i = 0; i < 40; i++) { const t = tutPick(s, R, at); if (!t) break; if (t.choice && !t.choice.picked) act.tut.choose(s, t.id, t.choice.options[0]!.id); if (!act.tut.done(s, t.id)) break; } };
  const quiet = () => { s.incidents = s.incidents.filter((i) => i.status !== 'open'); const was = s.phase; pass('morning'); s.phase = 'night'; pass('night'); s.phase = was; if (needsChoice(s, R) === 'morning' || s.chat) act.chat.decline(s); };
  s.day = 14; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
  s.calendar ??= { comebacks: [], day0Weekday: 0 } as never; s.firstWeek08 = { ...(s.firstWeek08 ?? { personal: [] }), free: true } as never;
  ensureHand(s, R); quiet();
  let w = draft(s, R); for (let b = 0; b < 4; b++) w = assignBlock(s, w, R, b, 'duo').next; s.studio = w;
  confirmWeek(s, draft(s, R), R, { daily: true });
  s.studio = draft(s, R);
  const vocal = ['T20', 'T02'], pair: Record<string, string> = { T20: 'T02', T02: 'T20', T01: 'T03', T03: 'T01' };
  for (const j of [s.studio.calendar![0], s.studio.afternoons?.[0], ...s.studio.jobs]) for (const x of j ? [j, ...(j.alongside ?? [])] : []) { const id = x.members[0]!; x.approach = vocal.includes(id) ? 'vocal' : 'rap'; if (x.duoSync) x.duoSync = { ...x.duoSync, with: pair[id]! }; }
  quiet();
  confirmMorning(s, R, visitRooms(s, draft(s, R), R).findIndex((r) => r.ids.includes('T20')));
  for (let i = 0; i < 10 && (s.phase as string) !== 'night'; i++) { quiet(); act.week.run(s, () => true, { morning: true }); }
  quiet();
  return s;
}
let seenState: GameState | undefined;
const seen = () => {
  const s = structuredClone(seenState ??= visited());
  Reflect.deleteProperty(s, 'seen'); // 그날 밤 판정을 다시
  const had = Object.keys(s.seen?.links ?? {});
  seenNight(s, R);
  const n = s.seen?.night;
  return [...(n?.day === s.day ? [`SEEN/${n.member}-${n.step}`] : []), ...Object.keys(s.seen?.links ?? {}).filter((k) => !had.includes(k)).map((k) => 'SEEN/link-' + k.replace('.', '-'))];
};

/** 첫 팀의 2~8주 평일(tests/free-eight.test.ts와 같은 저장) */
function eight(day: number) {
  const s = newGame(521, IDS, R, F);
  s.firstWeek08 = { ...s.firstWeek08, free: true } as GameState['firstWeek08'];
  s.day = day; s.minute = 540; s.phase = 'running';
  return s;
}
const order = (task: string, approach: string, uid = 'a') => ({ uid, task, approach, members: IDS });
const clip = () => { const t = takeAfter(eight(14), order('pr_fan', 'letter'), true); return t ? [clipKey(t)[0]] : []; };
/** 현장 일은 30% 확률이라 업무 uid를 바꿔 가며 처음 걸리는 것 */
const field = () => {
  for (let i = 0; i < 60; i++) { const p = pitch(eight(14), order('train_team4', 'dance', 'u' + i)); if (p?.id.startsWith('set8_')) return ['FIELD/' + p.id.slice(5)]; }
  return [];
};

/** 첫 팀의 3주 금요일 아침 · 토요일 */
const weekend = (day: number) => () => {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.firstWeek08 ??= { personal: [] } as never; s.mode = 'active'; s.phase = 'morning'; s.queue = []; s.running = null; s.hand = null; s.minute = R.dayStartMinute;
  s.day = day; ensureHand(s, R);
  if (day % 7 === 4) return weekendInvite(s, R) ? ['WEEKEND/invite'] : [];
  return ['out-0', 'out-1', 'out-2', 'out-3', 'meet-0', 'meet-1', 'meet-2', 'meet-3'].filter((id) => weekendStage(s, id)).map((id) => 'WEEKEND/' + id);
};

const sj = () => {
  const s = on(231);
  s.seungjae = undefined; s.incidents = [];
  const a = structuredClone(s);
  return [...(sjOnShootPlaced(s, RULES) ? ['SJ/' + SHOOT_EVENT] : []), ...(sjOnCenterTake(a, RULES) ? ['SJ/' + CENTER_EVENT] : [])];
};

/** 인기 예보가 며칠째 내려간 밤 */
const forecast = () => {
  const s = on(231);
  s.company.debutDay = null as never; s.opening!.stage = 'play'; s.opening!.step = R.opening.checkpoints.findIndex((c) => c.debut); s.checkpoint = { ...s.checkpoint, day: 240, done: false };
  s.group.popularity = 1;
  const sp = ensureSignpost(s);
  Object.assign(sp, { down: 99, ceoDay: undefined, mock: {}, pop: Array.from({ length: 10 }, (_, i) => ({ d: s.day - 9 + i, v: 1 })) });
  signpostNight(s, RULES);
  return sp.ceoDay === s.day + 1 ? ['CEO/forecast'] : [];
};

export default {
  ':둘': [() => ({ day: 231, draw: duo(231, 8), out: { day: 231, draw: duo(231, 1) } })],
  ':숙소': [() => ({ day: 231, draw: night(231, 11), out: { day: 231, draw: night(231, 1) } })],
  PAIR: [() => ({ day: 231, draw: () => candidates(parallel(231, 'vocal', IDS)(), R).map((e) => 'PAIR/' + e.id.slice(5)) })],
  BOND: [() => ({ day: 24, draw: bond(24), out: { day: 3, draw: bond(3) } })],
  STUDIO: [() => ({ day: 24, draw: studioAsk(24), out: { day: 3, draw: studioAsk(3) } })],
  EVE: [() => ({ day: 231, draw: eve })],
  BYE: [() => ({ day: 74, draw: bye })],
  WEEK: [() => ({ day: 231, draw: week })],
  SEEN: [() => ({ day: 14, draw: seen })],
  CLIP: [() => ({ day: 14, draw: clip })],
  FIELD: [() => ({ day: 14, draw: field })],
  WEEKEND: [() => ({ day: 18, draw: weekend(18) }), () => ({ day: 19, draw: weekend(19) })],
  SJ: [() => ({ day: 231, draw: sj })],
  CEO: [() => ({ day: 231, draw: forecast })],
} satisfies Record<string, Case[]>;
