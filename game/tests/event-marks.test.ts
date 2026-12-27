// 있던 이벤트에 「봤다 · 골랐다」 기록과 「나오는 조건」이 이어졌는지. 진짜 게임 함수로 지내 보고 답한다.
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { act, F, newTestGame, R } from '../src/game';
import { ensureActivity, resolveOrder } from '../src/core/activity';
import { answerTier, chooseCut, declineOffer, ensureOps } from '../src/core/company';
import { ensureBonds } from '../src/core/bonds';
import { pickNoon, sendBirthday } from '../src/core/birthday';
import { openFanEvent } from '../src/core/dorm';
import { ensureDorm } from '../src/core/dorm-state';
import { ensureCareer, raiseSalary } from '../src/core/manager-career';
import { devShow, rescueShow } from '../src/core/shows';
import { setRoles } from '../src/core/team';
import { closeFansign, fansignScene, giveNote } from '../src/core/activity-scenes';
import { chooseAfter, readAfter, recordAfterBroadcast } from '../src/core/after-broadcast';
import { recordMasked } from '../src/core/annual';
import { bondView } from '../src/core/bond-scenes';
import { callOptions, ensureChat, replyChat, threadOptions } from '../src/core/chat';
import { answerEve, eveView } from '../src/core/evening';
import { exitView } from '../src/core/exit';
import { deliverFollowups, scheduleFollowup } from '../src/core/fandom-followup';
import { currentPromise, decidePromise, dismissPromise } from '../src/core/fandom-promise';
import { chooseRepair, currentRepair } from '../src/core/fandom-repair';
import { answerFandom, fandomReplies } from '../src/core/fandom-reply';
import { currentResponse, respond as respondFandom } from '../src/core/fandom-response';
import { decidePersonal, ensureFeed, feedRelease, openTasks, publishEight } from '../src/core/feed';
import { clipKey, takeAfter } from '../src/core/free-eight';
import { ensureHand, placeCard, startHandDay } from '../src/core/hand';
import { hasDailyContact } from '../src/core/daily-rhythm';
import { minePair } from '../src/core/pair-practice';
import { launch } from '../src/core/studio';
import { incidentDef, openIncidents } from '../src/core/incidents';
import { ensureLife } from '../src/core/life';
import { pendingLife } from '../src/core/life-night';
import { answerCasual, casualOptions } from '../src/core/link-casual';
import { dailyChoices } from '../src/core/link-daily';
import { withReplyFx } from '../src/core/link-fx';
import { startLinkLife } from '../src/core/link-life';
import { finishIntro } from '../src/core/mission-flow';
import { pairKey, type GameState } from '../src/core/model';
import { morningKinds } from '../src/core/morning';
import { buildMonthReport, chooseSettle } from '../src/core/notebook';
import { chooseField, completeAssignment, currentField } from '../src/core/personal-settlement';
import { choices, pending, respond, reviewPersonal } from '../src/core/personal-pulse';
import { offerCards, sendReply } from '../src/core/post';
import { confirmCasting, contractKey, interveneCasting, recordRequest } from '../src/core/project-casting';
import { deliverDm } from '../src/core/realtime-dm';
import { Rng } from '../src/core/rng';
import { freshSeen } from '../src/core/seen';
import { seenNight } from '../src/core/seen-night';
import { libraryFor, readSeries } from '../src/core/series';
import { newGame } from '../src/core/setup';
import { DB, read, storyOf } from '../src/core/stat';
import { threadKey } from '../src/core/story-mark';
import { answerLocker, chooseEnding, afterStage, sit } from '../src/core/stage-day';
import { answerStory, candidates, openStory, tonight } from '../src/core/studio-events';
import { answerCheckIn, draft, pendingCheckIn } from '../src/core/studio';
import { tutPick } from '../src/core/tutscene';
import { answerWeekend, weekendInvite } from '../src/core/weekend';
import { roomDay } from '../src/core/weekend-room';
import { debuted } from '../src/dev/saves';
import days from '../data/event-days.json';
import pairJobs from '../data/casting-interventions.json';
import { confirm, monday, openMonday } from './week1';

const was = structuredClone(DB), STAT = { name: '소문', who: 'team', type: 'num', init: 0, min: 0, max: 999 } as const, ids = ['T01', 'T02', 'T03', 'T20'];
const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, from); };
const FILLED = ['stats', 'marks', 'events', 'maps', 'start'] as const, none = () => { for (const k of FILLED) put(DB[k], {}); };
none(); // 툴에서 더한 것이 있어도 시험은 빈 자료에서 시작한다
beforeEach(none);
afterAll(() => { for (const k of FILLED) put(DB[k], was[k]); });
/** 기록이 하나도 안 남는 판 */
const blind = (s: GameState) => Object.defineProperty(s, 'story', { get: () => ({ rng: 0, vars: {}, seen: {}, runs: {}, due: [] }), enumerable: false });
/** 기록의 이름 [이벤트, 대목, 답] */
const split = (k: string): [string, string, string] => { const [a, ans = ''] = k.split('='), [ev, beat = ''] = a!.split('#'); return [ev!, beat, ans]; };
const seen = (s: GameState) => Object.keys(storyOf(s).seen);
const kind = (k: string) => (/^[A-Z]\d\d|^[승태도준]\d\d/.test(k) ? k.replace(/\d\d.*/, '') : split(k)[0].split('/')[0]!);

// ── 여덟 주를 지내 본다. 답은 차례로 돌려 고른다 ──
let n = 0;
const pick = <T,>(xs: T[]) => xs[n++ % xs.length]!;
function answerAll(s: GameState) {
  for (let i = 0, did = true; did && i < 40; i++) {
    did = false;
    for (const inc of s.incidents.filter((x) => x.status === 'open')) {
      const os = incidentDef(inc.id)!.options, at = n++;
      did = os.some((_, k) => act.choose(s, inc.uid, os[(at + k) % os.length]!.id)) || did;
    }
    const v = tutPick(s, R, s.phase === 'night' ? 'night' : 'morning');
    if (v) { if (v.fresh) act.tut.start(s, v.id); if (v.choice && !v.choice.picked) act.tut.choose(s, v.id, pick(v.choice.options).id); act.tut.done(s, v.id); did = true; }
    if (weekendInvite(s, R)) { answerWeekend(s, R, s.day, n++ % 2 === 0); did = true; }
    if (pendingCheckIn(s)) { answerCheckIn(s, R, n++ % 2 === 0); did = true; }
    const c = s.chat?.call;
    if (c && ['ring', 'later', 'live'].includes(c.status)) {
      if (c.status === 'live' || act.chat.answer(s)) for (let k = 0; k < 9 && s.chat!.call?.status === 'live'; k++) act.chat.callChoose(s, pick(callOptions(s, R)).id);
      else act.chat.decline(s);
    }
    for (const t of s.chat?.threads ?? []) if (t.status === 'wait') { const o = threadOptions(s, t); did = !!o.length && act.chat.reply(s, t.id, pick(o).id) || did; }
    for (const m of [...s.members.map((x) => x.id), 'group']) act.chat.read(s, m);
    for (const t of openTasks(s)) did = !(t.kind === 'draft' ? act.feed.review(s, t.uid, pick(['ok', 'fix', 'block'])) : act.feed.troll(s, t.uid, pick(['ignore', 'notice', 'legal']), n % 2 === 0)) || did;
    const L = pendingLife(s);
    if (L) did = true;
    if (L?.kind === 'seen') { act.life.seenPick(s, n++ % 2); act.life.seenClose(s); }
    if (L?.kind === 'bond') { const b = bondView(s)!; if (!b.done) act.life.bondPick(s, pick(b.choices).id); act.life.bondClose(s); }
    if (L?.kind === 'exit') {
      const x = exitView(s, R)!;
      if (x.step === 'talk') act.life.talk(s, pick(x.talk).id); else if (x.step === 'money') act.life.money(s, x.money.find((m) => !m.block && m.id !== 'let')?.id ?? 'let'); else act.life.closeExit(s);
    }
    for (const m of s.members) { const o = casualOptions(s, m.id); if (o?.length) did = answerCasual(s, o[0]!.thread, n++ % o.length) || did; }
    for (const id of Object.keys(s.feed?.personal?.private ?? {})) if (pending(s, id)) { if (choices[id]) respond(s, id, n++ % 2); else decidePersonal(s, R, id, n++ % 2 === 0); }
    const e = s.phase === 'night' && s.studio ? eveView(s, R, F) : null;
    if (e?.options.length && !e.reply) did = !answerEve(s, R, F, pick(e.options).act) || did;
  }
  if (s.phase === 'night') for (const m of s.members) {
    const d = dailyChoices(s, m.id)[0], t = d && act.chat.first(s, m.id, d.id);
    if (t?.status === 'wait') act.chat.reply(s, t.id, pick(threadOptions(s, t)).id);
  }
  for (const c of offerCards(s)) sendReply(s, R, c.uid, { kind: 'decline' });
  deliverDm(s, { leftAt: s.day, dueAt: s.day + 1 }, R); // 앱을 나갔다 온 셈: 둘째 주 단톡의 뒷얘기가 온다
}
function walk(until = 56, start = (s: GameState) => s): GameState {
  n = 1; // 답을 돌려 고르는 첫 차례. 여덟 주에 모든 종류가 한 번은 나오는 차례로 둔다
  const s = start(monday());
  for (let g = 0; g < until * 8 && s.day < until; g++) {
    answerAll(s);
    for (const k of morningKinds(s, true)) if (k === 'evaluation') { act.evalSkip(s); act.closeEval(s); } else if (k === 'report') act.closeWeekReport(s); else if (k === 'ledger') act.closeNotebook(s);
    if (s.studio && s.phase === 'night') { openStory(s, R); const e = tonight(s); if (e?.options && e.answer === undefined) answerStory(s, e.id, e.source, n++ % e.options.length); }
    if (roomDay(s, R)) { act.weekendRoom.open(s); act.weekendRoom.go(s); act.weekendRoom.answer(s, n++ % 2); answerAll(s); act.weekendRoom.leave(s); continue; }
    if (s.day % 7 === 0 && s.phase === 'morning' && !(s.studio?.plan && s.studio.week === s.day / 7)) { openMonday(s); finishIntro(s.studio!); confirm(s); }
    if (s.phase === 'night') { if (s.day % 7 === 4) act.endDay(s); else act.week.next(s, s.day); } else act.week.run(s);
  }
  expect(s.day).toBe(until);
  return s;
}
const plain = (s: GameState) => { const x = structuredClone(s); delete x.story; return JSON.stringify(x); };

const LIVED = walk();
describe('여덟 주', () => {
  const lived = LIVED, log = seen(lived);
  /** 조건을 걸 수 있는 종류(툴 build.mjs의 gate) 가운데 여덟 주에 나온 것 */
  const GATE = /^(DAILY|CASUAL|LINK|CALL|TALK|WEEK2|MEMORY|FOLLOW|CARE|FREETALK|CONTACT|INC|FIELD|BOND|DRAFT|OFFER)\/|^[승태도준WDT]\d\d/;

  /** 날이 정해져 있어 막지 않는다(툴 build.mjs의 FIXED) */
  const FIXED = new Set(['INC/birthday', 'OFFER/ext_meeting', 'LINK/d2-first']);

  it('조건 · 지표가 없으면 저장과 난수가 기록이 없던 때와 똑같다', () => {
    const off = walk(56, blind);
    expect(off.story!.seen).toEqual({});
    expect(off.rng).toBe(lived.rng);
    expect(plain(off)).toBe(plain(lived));
  }, 60000);

  it('종류마다 고른 답이 남는다', () => {
    const picked = new Set(log.filter((k) => split(k)[2]).map(kind));
    for (const k of ['TUT', 'OFFER', 'POST', 'TASK', 'EVE', 'FOLLOW', 'DAILY', 'CASUAL', 'DRAFT', 'TROLL', 'INC', 'FIELD', 'CARE', 'URGENT', 'STATUS', 'LINK', 'CALL', 'WEEK2', 'BOND', 'FREETALK', 'TALK', 'MEMORY', 'CONTACT', 'ACT', 'WEEK', 'WEEKEND', 'W']) expect(picked, k).toContain(k);
    for (const k of ['MONTH', '준', '태', '도']) expect(log.map(kind), k).toContain(k);
  });

  it('답에 더한 지표를 준다: 종류마다', () => {
    const kinds = new Set<string>();
    for (const k of log) {
      const [ev, beat, ans] = split(k);
      if (!beat || kind(k) === 'TUT') continue;
      const id = 'v.' + kind(k);
      kinds.add(id);
      DB.stats[id] = { ...STAT };
      // DAILY#video처럼 대목만 적힌 종류는 어느 이벤트의 대목인지 상관없다
      ((DB.marks[(ev.includes('/') || !/^[A-Z2]+$/.test(ev) ? ev : ev + '/x') + '#' + beat] ??= {}).fx ??= {})[ans] = [{ stat: id, who: 'team', op: '+', a: 1 }];
    }
    const s = walk();
    expect(kinds.size).toBeGreaterThan(22);
    for (const id of kinds) expect(read(s, 'team', id), id).toBeGreaterThan(0);
    expect(s.rng).toBe(lived.rng);
    // 돌발 · 업무는 결과 카드에도 보인다
    expect(s.results.some((c) => c.changes.some((x) => x.label === '소문'))).toBe(true);
  }, 60000);

  it('LINK 답 옆에 바뀐 값이 새 지표까지 이름과 함께 보인다', () => {
    const go = () => {
      const s = structuredClone(lived), m = s.members.find((x) => dailyChoices(s, x.id).length)!;
      Object.assign(ensureChat(s), { day: s.day, firstLeft: 2 }); s.phase = 'night'; s.minute = 1300;
      for (const t of s.chat!.threads) t.status = 'done';
      const t = act.chat.first(s, m.id, dailyChoices(s, m.id)[0]!.id)!, key = threadKey(t)!;
      return { key, line: withReplyFx(s, m.id, () => act.chat.reply(s, t.id, 'daily-0'))! };
    };
    const { key: [ev, beat], line } = go();
    DB.stats = { 'v.a': { ...STAT }, 'v.b': { ...STAT, name: '컨디션', who: 'member' } };
    DB.marks[`${ev}#${beat ?? 'main'}`] = { fx: { 0: [{ stat: 'v.a', who: 'team', op: '+', a: 2 }], 'daily-0': [{ stat: 'v.a', who: 'team', op: '+', a: 2 }] } };
    expect(line.fx!.bits.some((b) => b.k === 'x')).toBe(false);
    expect(go().line.fx!.bits).toEqual([...line.fx!.bits, { id: 'team', k: 'x', d: 2, label: '소문' }]);
  });

  it('조건에 안 맞으면 나오지 않는다: 종류마다', () => {
    const evs = new Set(log.map((k) => (/^(DAILY|CASUAL|MEMORY)#/.test(k) ? k.split('=')[0]!.replace('#', '/') : split(k)[0])).filter((ev) => GATE.test(ev)));
    expect(new Set([...evs].map(kind)).size).toBeGreaterThan(17);
    // 이미 열린 대화의 다음 대목은 막지 않는다. 처음 나오는 것만 막는다
    for (const ev of evs) DB.marks[ev + '#main'] = { if: { ev: '없음/x' } };
    const s = walk(), left = seen(s).map((k) => split(k)[0]).filter((ev) => evs.has(ev) && !FIXED.has(ev));
    expect([...new Set(left)]).toEqual([]);
  }, 60000);
});

// ── 여덟 주 안에 나오지 않는 종류: 그 자리의 저장을 차려 놓고 답한다 ──
function team(day: number, seed = 9): GameState {
  const s = newGame(seed, ids, R, F);
  s.company.debutDay = 0; s.calendar = { day0Weekday: 0, comebacks: [] }; s.day = day;
  return s;
}
function onAir(low = false): GameState {
  const s = team(11, 3), a = ensureActivity(s, R, F)!;
  Object.assign(a, { phase: 'live', cycle: 1, comeback: 7, started: 7 });
  if (low) { s.endingRecords = [{ kind: 'duo', day: 11, show: 'music_lounge', cycle: 1, prepared: 8, ok: true }]; s.members.find((m) => m.id === 'T20')!.state.stamina = R.studio.lowStamina - 1; }
  a.sched[11] = { pm: { task: 'act_live', show: 'music_lounge', label: '음방', time: '18:00', approach: 'quick', members: [] } };
  resolveOrder(s, { uid: 'live11', task: 'act_live', members: [], approach: 'quick' }, 900, new Rng(4), R);
  return s;
}
const growCard = { uid: 'g1', kind: 'grow' as const, task: 'train_solo', approach: 'vocal', members: ['T01'], reason: '', need: null, days: 3, title: '표승재의 보컬 집중 연습' };
function withGrow(day: number): GameState {
  const s = team(day);
  s.phase = 'morning'; s.company.balance = 50_000_000;
  ensureHand(s, R);
  s.hand!.cards = [{ ...growCard, day, expires: day + 5 }];
  return s;
}

/** [이름, 저장, 답하기 → 남아야 할 기록] */
const CASES: [string, () => GameState, (s: GameState) => string[]][] = [
  ['GROW 손패', () => withGrow(30),
    (s) => { expect(placeCard(s, 'am', 'g1', R)).toBe(true); expect(startHandDay(s, R)).toBe(true); return ['GROW/gap#main=put', 'GROW/gap#main']; }],
  ['GROW 주간표', () => { const s = walk(14); ensureHand(s, R); s.hand!.cards = [{ ...growCard, day: s.day, expires: s.day + 5 }]; return s; },
    (s) => { expect(launch(s, { ...draft(s, R), jobs: [{ task: 'train_solo', approach: 'vocal', members: ['T01'], card: 'g1' }] }, R)).toBe(true); return ['GROW/gap#main=put', 'GROW/gap#main']; }],
  ['TOGETHER 내가 편성', () => { const s = team(35); s.memberPractice = { log: [], asked: {}, last: {}, pairs: { offer: { week: 5, key: pairKey('T01', 'T20'), focus: 'dance', basis: [24, 31] }, asked: {}, past: {}, seen: {} } } as never; return s; },
    (s) => { minePair(s); minePair(s); return ['TOGETHER/T01+T20#plan=mine', 'TOGETHER/T01+T20#main']; }],
  ['PP', () => { const s = debuted(); ensureChat(s); s.feed!.personal = { public: {}, private: { D33: { day: s.day } }, queue: [] } as never; s.chat!.threads.push({ id: 'personal:D33', room: 'T03', at: 0, lines: [], chosen: [], status: 'done' } as never); return s; },
    (s) => { respond(s, 'D33', 1); return ['PP/D33#main=1', 'PP/D33#main']; }],
  ['SERIES', debuted, (s) => { const e = libraryFor(s).find((x) => x.options.length)!; readSeries(s, e.id, 1); return [`SERIES/${e.id}#main=1`, `SERIES/${e.id}#main`]; }],
  ['SEEN', () => { const s = team(16); s.phase = 'night'; s.seen = { ...freshSeen(), night: { member: 'T02', step: 'start', day: 16, with: 'T20' } }; return s; },
    (s) => { act.life.seenPick(s, 0); act.life.seenClose(s); return ['SEEN/T02-start#main=0', 'SEEN/T02-start#main']; }],
  ['CLIP', () => { const s = team(42); s.firstWeek08 = { free: true } as never; s.filmBook = { tried: [], takes: [{ key: 'film', day: 42, code: 'G1' }] }; return s; },
    (s) => { expect(publishEight(s, R, 'film', 'keep')).toBe(true); return ['CLIP/G1#post=keep', 'CLIP/G1#main']; }],
  ['JOB 답', () => { const s = team(33); ensureActivity(s, R, F); s.processed.push('personal:fandom:33:editing:T01:split'); completeAssignment(s); s.day++; return s; },
    (s) => { const c = currentResponse(s)!; expect(respondFandom(s, c.key, 'team')).toBeTruthy(); return ['JOB/editing/reply#T01=team', 'JOB/editing/reply#main']; }],
  ['REPLY · PROMISE · REPAIR', () => { const s = team(28); for (const r of Object.values(s.rel.mgr)) r.rapport = r.chemi = r.guard = 30; ensureActivity(s, R, F); return s; }, (s) => {
    scheduleFollowup(s, 'T01', 'advert', 'wait'); s.day++; deliverFollowups(s);
    expect(answerFandom(s, 'T01', fandomReplies(s, 'T01').at(-1)!.key, 0, false)).toBe(true);
    if (!currentPromise(s)) s.day++;
    const p = currentPromise(s)!;
    expect(decidePromise(s, p.key, 'cancel')).toBe(true); dismissPromise(s, p.key); s.day++;
    expect(chooseRepair(s, currentRepair(s)!.key, 'skip')).toBe(true);
    return ['REPLY/T01/advert#main=0', 'REPLY/T01/advert#main', `PROMISE/${p.code}#main=cancel`, `PROMISE/${p.code}#main`, `REPAIR/${p.code}#open=skip`, `REPAIR/${p.code}#main`];
  }],
  ['JOB 현장', () => { const s = team(30), a = ensureActivity(s, R, F)!; a.pub.T01 = a.core.T01 = 54; s.processed.push('personal:book:1:T01', 'personal:date:1:3'); return s; },
    (s) => { const job = currentField(s)!.job.id; expect(chooseField(s, s.day, 'learn')).toBe(true); return [`JOB/${job}/field#T01=learn`, `JOB/${job}/field#main`]; }],
  ['CAST', () => { const s = team(55); delete s.calendar; s.processed.push(contractKey(1) + 'T02'); recordRequest(s, 2, 'acting', 'T02'); buildMonthReport(s, R, []); expect(confirmCasting(s, 2, 'acting', 'T02', 3, R, false)).toBe(true); return s; },
    (s) => { const id = pairJobs['T02:T20'][0]!.id; expect(interveneCasting(s, 2, false, id, R)).toBe(true); return [`CAST/T02:T20#main=${id}`, 'CAST/T02:T20#main']; }],
  ['SETTLE', () => { const s = team(55); buildMonthReport(s, R, []); return s; },
    (s) => { const row = s.reports!.at(-1)!.sheets!.find((x) => !x.done)!; chooseSettle(s, row.member, 'fix', R); return ['SETTLE/sheet#ask=fix', 'SETTLE/sheet#main']; }],
  ['STAGE', () => onAir(true), (s) => { sit(s, 'T20'); answerLocker(s, 'solo'); afterStage(s, R); chooseEnding(s, R, 'T01'); return ['STAGE/seat#seat=T20', 'STAGE/seat#duo=solo', 'STAGE/ending#pick=T01', 'STAGE/ending#main']; }],
  ['FANSIGN', () => { const s = team(55), a = ensureActivity(s, R)!; a.phase = 'live'; a.sched[55] = { pm: { task: 'act_fansign', approach: 'face', members: [], time: '15:00', label: '팬사인회' } }; s.phase = 'morning'; return s; },
    (s) => { const w = fansignScene(s)!.notes[0]!.wants; giveNote(s, 'T01'); closeFansign(s); return ['FANSIGN/how#how=face', `FANSIGN/${w}#note=T01`, `FANSIGN/${w}#main`]; }],
  ['AFTER', () => { const s = team(98); s.minute = 1180; s.opening = { ...s.opening, flow: 'fixed4' } as never; s.activity = { ...s.activity, sched: { 98: { am: { task: 'act_prerec', members: [], approach: 'quick', time: '08:30', label: '사전 녹화', show: 'music_lounge' } } } } as never; recordAfterBroadcast(s, R, { task: 'act_prerec', members: [], approach: 'quick', uid: 'a' } as never); return s; },
    (s) => { readAfter(s); chooseAfter(s, 1); return ['AFTER/prerec#main', 'AFTER/prerec#main=1']; }],
  ['LIFE 복면', () => { const s = team(30); ensureLife(s).masked.push({ id: 'mk1', offerDay: 30, status: 'offer', members: [], recordDay: null, airDay: null, results: [], leak: null, factor: 1, seen: [] }); return s; },
    (s) => { act.life.masked(s, 'mk1', ['T01']); const m = s.life!.masked[0]!; recordMasked(s, m, { ...R, life: { ...R.life, masked: { ...R.life.masked, leak: { ...R.life.masked.leak, base: 1 } } } }); s.day = m.leak!.day; act.life.leak(s, 'mk1', 'tease'); return ['LIFE/masked#offer=go', 'LIFE/masked#leak=tease']; }],
  ['LIFE 떠날 뻔', () => { const s = team(30); ensureLife(s).exit = { member: 'T01', name: '표승재', day: 30, reasons: [], step: 'talk', talk: null, money: null, result: null, lines: [] }; return s; },
    (s) => { act.life.talk(s, 'promise'); return ['LIFE/exit#talk=promise']; }],
  ['SONG', () => { const s = team(60, 5); s.company.debutDay = null; act.song.devOpen(s); return s; },
    (s) => { const id = s.song!.cands[0]!; expect(act.song.demo(s, id)).toBeNull(); expect(act.song.arrange(s, 'original')).toBeNull(); return [`SONG/demo#demo=${id}`, `SONG/demo#arrange-${id}=original`]; }],
  ['COMPANY', () => { const s = team(30); ensureOps(s).offer = { kind: 'restructure' }; return s; },
    (s) => { expect(chooseCut(s, R, 'room')).toBe(true); ensureOps(s).offer = { kind: 'invest' }; declineOffer(s); ensureOps(s).offer = { kind: 'tier', to: s.company.tier }; answerTier(s, R, true); return ['COMPANY/cut#main=room', 'COMPANY/invest#main=no', 'COMPANY/tier#main=go', 'COMPANY/tier#main']; }],
  ['CAREER 연봉', () => { const s = team(60); ensureCareer(s).review = { negotiated: false } as never; return s; },
    (s) => { raiseSalary(s, 5, R); return ['CAREER/pay#ask=5', 'CAREER/pay#main']; }],
  ['DORM 팬 이벤트', () => { const s = team(90); s.company.balance = 90_000_000; s.group.popularity = s.group.fandom = 100; ensureDorm(s).dev = true; return s; },
    (s) => { openFanEvent(s, 'host_small', R); return ['DORM/fan#pick=small', 'DORM/fan#main']; }],
  ['TEAM', () => team(30),
    (s) => { expect(setRoles(s, { leader: 'T01', center: 'T02', parts: { vocal: { T03: '메인' }, dance: { T02: '메인' }, rap: { T20: '메인' } } }, R)).toBeNull(); return ['TEAM/roles#leader=T01', 'TEAM/roles#center=T02', 'TEAM/roles#main-vocal=T03', 'TEAM/roles#main']; }],
  ['BDAY', () => { const s = team(30); ensureBonds(s).party = { id: 'T01', year: 1, day: 31, open: 'eve' }; return s; },
    (s) => { expect(sendBirthday(s, R, 'exact', 1)).toBe(true); s.day = 31; ensureBonds(s).party!.open = 'noon'; expect(pickNoon(s, 1)).toBe(true); return ['BDAY/T01.eve#wait=exact', 'BDAY/T01.noon#after=after1', 'BDAY/T01.noon#main']; }],
  ['SHOW 살리기', () => { const s = team(60); devShow(s, true, 0.1); return s; },
    (s) => { expect(rescueShow(s, R, 'invite')).toBe(true); return ['SHOW/rescue#pick=invite', 'SHOW/rescue#main']; }],
  ['PP 확인 글', () => { const s = debuted(); ensureChat(s); s.feed!.personal = { public: {}, private: { S45: { day: s.day } }, queue: [] } as never; s.inbox.push({ id: 'personal:S45', day: s.day, minute: 0, channel: 'link', from: 'T01', to: 'manager', text: '', read: false } as never); s.chat!.threads.push({ id: 'personal:S45', room: 'T01', at: 0, lines: [], chosen: [], status: 'done' } as never); return s; },
    (s) => { reviewPersonal(s, R, 'S45', false, () => ({ id: 'p', at: 0, lines: [] }) as never); return ['PP/S45#main=0', 'PP/S45#main']; }],
];

describe('그 밖의 종류', () => {
  it.each(CASES)('%s: 고른 답이 남고, 툴에서 더한 지표를 준다', (_, make, go) => {
    const s = make(), keys = go(s);
    expect(seen(s)).toEqual(expect.arrayContaining(keys));
    DB.stats['v.a'] = { ...STAT };
    for (const k of keys) { const [ev, beat, ans] = split(k); ((DB.marks[ev + '#' + beat] ??= {}).fx ??= {})[ans] = [{ stat: 'v.a', who: 'team', op: '+', a: 1 }]; }
    const t = make();
    go(t);
    expect(read(t, 'team', 'v.a')).toBeGreaterThanOrEqual(keys.length);
    none(); // 기록은 다른 값을 바꾸지 않는다
    const u = blind(make());
    go(u);
    expect(plain(u)).toBe(plain(s));
  });
});

/** 여덟 주에 나오지 않는 종류: 후보를 뽑는 함수 → 나온 이벤트 */
const POOLS: [string, () => string[]][] = [
  ['SERIES', () => libraryFor(debuted()).map((e) => 'SERIES/' + e.id)],
  ['PP', () => {
    const s = monday(); s.day = 7; s.minute = 540; Object.assign(s.firstWeek08!, { decision: 'posted', draft: 'team', video: true });
    ensureFeed(s, R); feedRelease(s, R);
    return s.feed!.posts.flatMap((p) => (p.personalId ? ['PP/' + p.personalId] : []));
  }],
  ['SEEN', () => {
    const s = monday(); s.day = 15; s.phase = 'night';
    s.studio = { ...draft(s, R), week: 2, plan: { daily: true } } as never;
    s.filmBook = { tried: [], takes: [], lowAtClose: 15 }; // 그날 밤 본편 장면에 자리를 내주지 않는 날
    s.visits = [{ day: 15, done: true, ids: ['T02', 'T20'], place: 'practice', source: 'chosen', task: 'train_solo', focus: 'rap' }] as never;
    seenNight(s, R);
    return s.seen!.night ? [`SEEN/${s.seen!.night.member}-start`] : [];
  }],
  ['PAIR', () => {
    const s = monday(); s.day = 15; s.phase = 'night';
    s.studio = { ...draft(s, R), week: 2, started: 15, mission: {}, receipts: [{ id: 'j', day: 15, task: 'train_solo', approach: 'vocal', members: ['T01', 'T03'], parallel: { T01: 'vocal', T03: 'vocal' }, minutes: 180, title: '연습', grade: 'success', note: '' }] } as never;
    return candidates(s, R).flatMap((e) => (e.id.startsWith('pair/') ? [e.id.replace('pair', 'PAIR')] : []));
  }],
  ['CLIP', () => {
    const s = team(42); s.firstWeek08 = { free: true } as never;
    const t = takeAfter(s, { uid: 'film', task: 'pr_fan', approach: 'letter', members: ids }, true);
    return t ? [clipKey(t)[0]] : [];
  }],
  ['GROW', () => { const s = newGame(7, ids, R, F); ensureHand(s, R); return s.hand!.cards.some((c) => c.kind === 'grow') ? ['weak', 'near', 'gap', 'pair'].map((x) => 'GROW/' + x) : []; }],
  ['LINKLIFE', () => {
    const s = structuredClone(LIVED);
    return s.members.flatMap((m) => (startLinkLife(s, R, m.id) ? [threadKey(s.chat!.threads.at(-1)!)![0]] : []));
  }],
  ['CHAT', () => {
    const s = newTestGame(81), out = new Set<string>();
    for (let d = 0; d < 40; d++) {
      act.start(s); for (let k = 0; k < 8 && s.phase === 'running'; k++) { act.finishAll(s); for (const i of openIncidents(s)) act.choose(s, i.uid, incidentDef(i.id)!.options[0]!.id); }
      for (const t of s.chat!.threads) while (t.status === 'wait' && replyChat(s, t.id, threadOptions(s, t)[0]?.id ?? '', R));
      for (const t of s.chat!.threads) if (t.arc) out.add('CHAT/arcs/' + t.arc.id);
      if (s.chat!.call) out.add('CHAT/calls/' + s.chat!.call.script);
      act.endDay(s);
    }
    return [...out];
  }],
];
describe('여덟 주에 나오지 않는 종류의 조건', () => {
  it.each(POOLS)('%s: 막으면 안 나오고 풀면 나온다', (_, draw) => {
    const all = draw();
    expect(all).not.toEqual([]);
    for (const ev of all) DB.marks[ev + '#main'] = { if: { stat: 'v.a', who: 'team', min: 1 } };
    DB.stats['v.a'] = { ...STAT };
    expect(draw().filter((ev) => all.includes(ev))).toEqual([]);
    DB.stats['v.a'] = { ...STAT, init: 1 };
    expect(draw()).toEqual(all);
  }, 60000);
});

it('일에 따라 글이 다른 후속 톡은 그 대목으로 적는다', () => {
  expect(threadKey({ tpl: 'fu:public_botch', room: 'T01', vars: { _task: 'pr_fan' } } as never)).toEqual(['FOLLOW/public_botch', 'task-pr_fan']);
});

// 겹치지 않으면 같이 나온다. 이벤트 톡이 온 날에도 있던 생활 연락을 막지 않고, 같은 방의 겹침은 contact-queue가 미룬다(event-overlap.test)
it('이벤트 톡은 하루의 생활 연락 자리를 쓰지 않는다', () => {
  const s = team(10);
  ensureChat(s).threads.push({ id: 'ev:e.a:0', tpl: 'ev:e.a', room: 'T01', kind: 'member', members: ['T01'], at: s.day * 1440 + 600, lines: [], turn: 0, status: 'wait', read: false, chosen: [], vars: {} });
  expect(hasDailyContact(s)).toBe(false);
});

// 같은 멤버의 메인이 날마다 겹쳐도, 미룬 기간 장면은 실제로 날을 넘기며 하면 마지막 날(토 · 일 포함)에 나온다
const table = days.scenes as Record<string, unknown>;
it.each((['morning', 'noon', 'night'] as const).flatMap((spot) => [[spot, 10, 11], [spot, 12, 14], [spot, 13, 14]] as const))('겹쳐 미룬 장면은 잃지 않는다: %s 칸 · %i일까지', (spot, until, stop) => {
  const lay = (id: string, row: object) => { DB.events[id] = { title: id, kind: '장면', who: ['T01'], cmds: [{ c: 'say', who: 'T01', text: '안녕하세요.' }] }; table[id] = { ...row, spot }; };
  lay('e.d', { day: 8, until });
  for (let d = 8; d < until; d++) lay('e.m' + d, { day: d });
  try { expect(walk(stop).story!.seen['e.d']).toBe(until); }
  finally { for (const id of Object.keys(DB.events)) delete table[id]; }
});
