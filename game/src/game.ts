import { goalIds } from './core/mission-flow';
import { eventStart } from './core/event-run';
import { eveMorning } from './core/evening';
import { replyRival } from './core/life/rival-post';
import type { Move } from './core/life/nova';
import { finishPersonalDay } from './core/week-plan';
import { withRelDelta } from './core/rel-delta';
import { openRoom, goOut, answerRoom, toNight, leaveRoom, closeBusy, settleRoom, drillSaturday } from './core/weekend-room';
import { seenFour } from './core/life/weekend-own';
import {deliverStory} from './core/story-channels';
import {normalizeWeeklyFanMail} from './core/hand';
import {editAlbum} from './core/album-board';
import {availableSong,bookmark,newReading} from './core/one-song';
import {annualDue} from './core/career-history';
import { confirmGraduation } from './core/group-level';
import { recordTaskPerformance } from './core/activity';

import { dismissRepair } from './core/fandom-repair';
import { dismissPromise } from './core/fandom-promise';
import { dismissResponse } from './core/fandom-response';

import { dismissField } from './core/project-field';
import {firstContact,shortIntro} from './core/tutorial-b';
import {countOrder,settlePlan} from './core/week-plan';
import { readWork, type WorkValues } from './core/work-receipt';
import { displayChange } from './core/points';
import { recordStudio } from './core/studio';
import { recordMemberWork } from './core/member-work';
// 엔진 + 글을 묶는 얇은 층. 화면은 이것만 부른다.
import { ensureFixedOffer } from './core/fixed-offer';
import { RULES, TEST_FIXTURE } from './core/config';
import { fwMark } from './core/firstweek';
import { sjOnCenterTake, sjOnShootPlaced, sjSync } from './core/seungjae';
import { introDone, introNext, laterLink, nameFandom, nameGroupFixed, nameManager, openLink, recordJoint, syncFixed } from './core/fixed4';
import {ticketThread} from './core/day7';
import { beginCameraDay, PRO_ANSWER, PRO_GENDER, tutCallClose, tutChoose, tutDone, tutFlags, tutIntroMark, tutMarkNamed, tutPosted, tutSetGender, managerNamed, tutSetMarker, tutTask, tutPick } from './core/tutscene';
import { idolBadge, type IdolChange } from './core/idol';
import { storyWait } from './core/story-wait';
import { advance, dequeue, endDay, enqueue, finishAll, runUrgent, startRun, type Hooks } from './core/day';
import { chooseIncident, type IncidentResult } from './core/incidents';
import { chooseSettle, closeNotebook, openReport } from './core/notebook';
import { submitReport } from './core/month-report';
import { pairKey, type Change, type GameState, type ResultCard } from './core/model';
import { diff, snapshot, type Snapshot } from './core/report';
import { defOf, joinGauges, storyOf } from './core/stat';
import { incKey, note } from './core/story-mark';
import { Rng } from './core/rng';
import { newGame } from './core/setup';
import {
  OPENING_TEXT, teamSize, askQuestion, castRoute, closeWeekReport, confirmTeam, meetMember, openingScene, finishPrologue, newOpeningGame, passCandidate, signCandidate, skipTips,
  togglePick, unlockedToday, closeEval,
} from './core/opening';
import { monthEvalFirst, monthEvalNext, monthEvalSkip, monthEvalStart, monthEvalPhoto, monthEvalGo, monthEvalCut } from './core/month-eval';
import type { CastRoute, ManagerGender, OpeningFlow } from './core/model';
import type { TaskResult } from './core/tasks';
import { forcedApproach } from './core/tasks';
import {
  SLOT_NAME, cardOf, clearSlot, devRedraw, devUrgent, ensureHand, placeCard, placeFixed, placeProgram, reroll, setApproach, slotTakenByIncident, startHandDay,
} from './core/hand';
import { coachOff } from './core/coach';
import { markAskResultsSeen } from './core/raising';
import type { ReportPick, SlotId, SlotPick } from './core/model';
import { render } from './text/josa';
import { sitBackstage, closeShowcase, pickArticle, closeArticle } from './core/road';
import { openingSocial, answerTroll, feedBirthday, feedNight, feedOnIncident, feedOnTask, feedRelease, postOfficial, reviewDraft, seenFeed, seenTab, setFav, toggleFav, type DraftChoice, type TimeId, type ToneId, type TrollChoice } from './core/feed';
import {
  returnCall, answerCall, chatAfterSlot, chatPulse as pulseChat, chooseCall, declineCall, laterCall, dismissJunk, readRoom, replyChat, seenProfile, sendFirst,
} from './core/chat';
import { noteCardOpen } from './core/link-status';
import { memberMessages, resultText } from './text/lines';
import { birthdayMorning, discoverFromChat } from './core/bonds';
import { nameCompany, nameGroup, startNaming } from './core/naming';
import { argText } from './core/playlog';
import { closeExit, exitMoney, exitTalk } from './core/exit';
import { pressOnIncident } from './core/press';
import { answerLeak, answerMasked, answerSports, seenAnnual, type AnnualScene } from './core/annual';
import { takeLifeBrief } from './core/life';
import { bondClose, bondPick } from './core/bond-scenes';
import { closeSeenScene, pickSeen } from './core/seen';
import { seenNight } from './core/seen-night';
import { cellOf, pickOneLiner, type Subject } from './text/oneliners';
import { ensureTeam, openRoleMeeting, roleMeetingDue, setRoles, type RoleDraft, type TitleId, type PartAxis } from './core/team';
import type { BudgetLevel } from './core/budget';
import ROOM_TEXT from '../data/meeting-room.json';
import { feedFandom } from './core/feed';
import { FAN_TASK, openFanEvent, upgradeDorm, type FanId } from './core/dorm';
import { closeMeeting, conceptDue, decideConcept, devConceptMeeting, meetingBudget, openConceptMeeting, pickCenter, pickTitle } from './core/concept';
import type { PartRank } from './core/profile';
import { runStrong, yesterdayLine } from './core/today';
import { chooseArrange, chooseTake, closeSummary, devOpenReview, devOpenSong, devOpenTake, keepOne, pickDemo, setParts, sjCanRetake, songHoldsRoles, songMorning, songRehearsed, songRolesDue, syncSong, type Arrange, type PartDraft } from './core/song';
import { sjNote } from './core/seungjae';
import { closeMock } from './core/signpost';

/** 아침: 데뷔 역할 회의 · 컴백 콘셉트 회의를 열어야 하면 엶(DEC-095, 창업 판). */
function teamMorning(st: GameState) {
  songMorning(st, R); // 데뷔곡 제작: 데모 · 편곡이 먼저, 그 뒤 역할 회의(새 저장만 — 곡 상태가 없으면 현행 그대로)
  if (songRolesDue(st, R)) openRoleMeeting(st); // 데뷔 전 곡 흐름: 편곡 다음 주가 아니라 역할 회의 주 월요일에(rules song.steps)
  if (roleMeetingDue(st) && !songHoldsRoles(st)) openRoleMeeting(st);
  if (conceptDue(st, R)) openConceptMeeting(st, R);
}

import { durationText } from './core/offer-card';
import { actFor, savePracticeFocus, type Focus } from './core/week-blocks';
import { jobLabel, gainsSince, dailyWeek, openDay, keepOffers } from './core/day-flow';
import { dayJobs } from './core/week-grid';
import { runWeekdays, nextDay, snap } from './core/week-auto';
export const R = { ...RULES, realMsPerGameHour: TEST_FIXTURE.prototype.realMsPerGameHour }; // 시험판 속도(DEC-073)
export const F = TEST_FIXTURE;
const MAX_RESULTS = 80;
/** 밤이 되면 오늘 직접 본 장면 · 방문 약속(DEC-341)을 먼저 정하고 나머지 LINK를 보냄 */
const chatPulse = (st: GameState, rules: typeof R) => { seenNight(st, rules); pulseChat(st, rules); };

export function newTestGame(seed = 20261211, ids: string[] = F.memberIds): GameState {
  const st = newGame(seed, ids, R, F);
  st.briefing = ['첫날 아침이다. 손패에서 카드를 골라 오전 · 오후 칸에 넣는다.', `${st.checkpoint.name}까지 ${st.checkpoint.day}일.`];
  for (const { s } of subjects(st)) pickOneLiner(st, s, R); // 첫 한줄평 저장
  handMorning(st);
  chatPulse(st, R);
  return st;
}

/**
 * 창업 판(DEC-076 · 077): 멤버 0명 · 프롤로그부터. 새 판 기본 = 고정 4인 + 첫 이틀 튜토리얼('fixed4', DEC-114).
 * 옛 흐름(후보 8명 셀렉)은 flow 'select' — 시험 · 개발자 도구 「옛 셀렉 흐름」.
 */
export function newStoryGame(seed = Date.now() % 1e9, flow: OpeningFlow = 'fixed4'): GameState {
  const st = newOpeningGame(seed, R, F, flow);
  startNaming(st, R); // 회사 · 그룹 이름은 플레이어가 지음(DEC-091)
  st.briefing = [];
  return st;
}

/** 오늘 열린 기능 안내(첫 주) — 장면 위 한 줄 안내 카드로 보임(브리핑에 넣지 않음). */
export function guideToday(st: GameState): string[] {
  const L = OPENING_TEXT.unlockLines as Record<string, string>;
  return unlockedToday(st, R).filter((f) => !(tutorialOn(st) && f === 'social')).map((f) => (f === 'approach' && forcedApproach(st, 'train_team4') ? L.approachFixed : L[f])!).filter(Boolean); // 방식이 정해진 날(DAY 2 합동)은 고정 안내 // 단톡 안내는 첫 7일 대화 DAY 5가 말함
}

/** 첫 주 아침 장면 한 줄 — 날짜가 아니라 실제 열림 · 보고 상태로(opening.ts openingScene). */
const dayScene = (st: GameState): string[] => openingScene(st, R, tutorialOn(st));
/** 첫 7일 대화(firstweek.ts)가 켜진 판: 창업 판 · 연습생기 · 안내 건너뛰기 아님. */
const tutorialOn = (st: GameState): boolean => st.opening?.stage === 'play' && !st.opening.skipTips;

export function subjects(st: GameState): { label: string; s: Subject; who: string[] }[] {
  const out: { label: string; s: Subject; who: string[] }[] = [];
  for (const m of st.members) out.push({ label: `${m.name} → 매니저`, s: { target: 'manager', member: m.id }, who: [m.id] });
  for (const p of Object.values(st.rel.pairs)) {
    const na = st.members.find((m) => m.id === p.a)!.name, nb = st.members.find((m) => m.id === p.b)!.name;
    out.push({ label: `${na} · ${nb}`, s: { target: 'pair', a: p.a, b: p.b }, who: [p.a, p.b] });
  }
  for (const m of st.members) out.push({ label: `${m.name} → 회사`, s: { target: 'company', member: m.id }, who: [m.id] });
  return out;
}

const subjectKey = (s: Subject) => (s.target === 'pair' ? `pair:${pairKey(s.a, s.b)}` : `${s.target}:${s.member}`);

/** 한줄평 셀이 바뀐 관계(숫자 대신 글로). 바뀐 것은 새 문장을 저장. */
function relationNotes(st: GameState, members: string[] | null): string[] {
  const out: string[] = [];
  for (const { label, s, who } of subjects(st)) {
    if (members && !who.some((w) => members.includes(w))) continue;
    const c = cellOf(st, s, R);
    const prev = st.textPicks[subjectKey(s)]?.key;
    if (prev !== undefined && prev !== `${c.state}|${c.band}`) {
      const line = pickOneLiner(st, s, R);
      if (line) out.push(`${label} — ${line.text}`);
    }
  }
  return out;
}

function pushCard(st: GameState, card: ResultCard) {
  st.results.push(card);
  if (st.results.length > MAX_RESULTS) st.results.splice(0, st.results.length - MAX_RESULTS);
}

const names = (st: GameState, ids: string[]) => ids.map((id) => st.members.find((m) => m.id === id)?.name ?? id).join(' · ');

/** 업무 · 돌발을 봤다고 적는다. 있던 지표가 바뀐 것은 diff가 세므로, 툴에서 만든 지표만 돌려준다 */
function mark(st: GameState, ev: string, ans?: string, beat?: string, actors?: string[]): Change[] {
  return joinGauges(ans === undefined ? [] : note(st, R, ev, ans, beat, false, actors), note(st, R, ev, undefined, 'main', false, actors)).filter((x) => defOf(x.key))
    .map((x) => ({ label: x.who === 'team' ? x.label : `${names(st, [x.who])} ${x.label}`, by: x.by }));
}

/** 확정한 주간표는 confirmWeek에서 기록한다. 확정 없이 하루씩 시작한 옛 경로만 실행 때 기록한다. */
function markPlan(st: GameState, { order }: TaskResult): Change[] {
  const w = st.studio;
  if (w?.started !== st.day || w.plan || st.day % 7 > 4 || order.concurrent || order.urgentHalf) return [];
  const act = actFor(st, R, order), goals = goalIds(w.mission), once = (ev: string, ans: string, from: number) =>
    (storyOf(st).seen[ev] ?? -1) >= from ? [] : mark(st, ev, ans);
  return [...(act ? once('ACT/' + act, 'put', st.day) : []), ...goals.flatMap((g) => once('WEEK/' + g, 'pick', w.week * 7))];
}

function onTask(st: GameState, r: TaskResult, before: Snapshot, work: WorkValues) {
  recordStudio(st, r, R);
  recordMemberWork(st, r, R); // PR #238 작업실 블록 횟수 · 점수
  countOrder(st,r,before);
  const extra=[...mark(st,'TASK/'+r.order.task,r.approach.id,undefined,r.order.members),...markPlan(st,r)];
  const changes=[...diff(before,snapshot(st,R),R),...extra];
  const contact=st.studio?.checkIn;
  if(contact?.day===st.day&&contact.uid===r.order.uid){
    const lead=st.members.find(m=>m.id===R.studio.leadByGoal[st.studio!.goal])?.name??'';
    contact.earned=changes.filter(x=>x.from!==undefined||/ (체력|멘탈|의욕)$/.test(x.label))
      .sort((a,b)=>Number(b.label.startsWith(lead))-Number(a.label.startsWith(lead)))
      .map(x=>x.label+' '+(x.by>0?'+':'')+displayChange(x, R));
  }
  const strong = runStrong(st, r.order, R); // 로그에 넣기 전에(첫 업무 판단)
  const fan = r.order.task === FAN_TASK ? openFanEvent(st, r.order.approach as FanId, R) : null; // A1: 주간표에 잡은 팬 행사 — 돈 · 효과 · 대표 결재는 여기서(DEC-129 ④), 결재 말은 결과 글 끝에
  recordTaskPerformance(st, R, r.order.task, r.roll.grade);
  const text = resultText(st, r) + (r.note ? ` ${r.note}` : '') + (fan ? ` ${fan.lines.join(' ')}` : '');
  st.log.push({ day: st.day, minute: st.minute, eventId: r.event.id, text });
  for (const msg of memberMessages(st, r, R)) if (!st.inbox.some((x) => x.id === msg.id)) st.inbox.push(msg);
  pushCard(st, {
    id: r.event.id, day: st.day, minute: st.minute,
    work: { task: r.order.task, before: work, after: readWork(st, r.order, R) },
    title: (r.order.slot ? `${SLOT_NAME[r.order.slot]} · ` : r.order.urgentHalf ? `일정 전 ${durationText(R.hand.urgentMinutes)} · ` : '') + (r.order.members.length ? `${r.def.name} — ${names(st, r.order.members)}` : r.def.name),
    approach: r.approach.label, text, roll: r.def.nocheck ? null : r.roll, changes,
    relationNotes: relationNotes(st, r.order.members.length ? r.order.members : null),
    ...(r.order.slot ? { slot: r.order.slot } : {}), ...(strong ? { strong } : {}), ...(r.combo ? { combo: r.combo } : {}),
  });
  feedOnTask(st, R, r); // SNS 신호(DEC-087)
  tutTask(st, r.order.task, r.order.members, r.roll.grade); // 첫 주 대본: 마친 업무 기록 · 지역 행사 미팅을 열었는지
  recordJoint(st, R, r.order.task, r.approach.id, r.roll.grade, r.event.id); // 첫 이틀 튜토리얼 기록(새 저장만, 결과마다 한 번)
  songRehearsed(st, r.order.task, R); // 데뷔곡 수정안 리허설을 마쳤는지(DEC-125 ②)
  chatAfterSlot(st, r.order.members, r.roll.grade, r.order.uid, R); // LINK 선연락: 칸 끝 뽑기(결과 카드 · 신호 · 후속 기록이 다 정해진 뒤, P0-3)
}

function onIncident(st: GameState, r: IncidentResult, before: Snapshot) {
  const who = r.incident.members[0] ? names(st, [r.incident.members[0]]) : '';
  const [ev, beat] = incKey(r.incident, st), extra = mark(st, ev, r.option.id, beat);
  const text = r.auto
    ? (who ? render(`답이 없어 {이름:이/가} 알아서 정했다: ${r.option.label}.`, { 이름: who }) : null) ?? `답하지 못한 채 지나갔다: ${r.option.label}.`
    : `「${r.option.label}」${r.note ? ` ${r.note}` : ''}`;
  pushCard(st, {
    id: r.event.id, day: st.day, minute: st.minute, title: r.def.title + (who ? ` — ${names(st, r.incident.members)}` : ''),
    approach: r.auto ? '시한 지남' : r.option.label, text, roll: r.roll, changes: [...diff(before, snapshot(st, R), R), ...extra],
    relationNotes: relationNotes(st, r.incident.members.length ? r.incident.members : null),
  });
  r.incident.card = r.event.id;
  r.incident.answeredAt = st.day * 1440 + st.minute;
  for (const m of st.inbox) if (m.incident === r.incident.uid) m.read = true;
  feedOnIncident(st, R, r.def.id, r.incident.members, r.incident.uid); // SNS 신호(DEC-087)
  pressOnIncident(st, R, r.incident, r.option.id); // 기사 대응: 덮기 · 밝히기 · 기다리기(DEC-093)
}

let idolNews: string[] = [];
let openingNews: string[] = [];
function onOpening(_st: GameState, lines: string[]) { openingNews.push(...lines); }
function onIdol(st: GameState, changes: IdolChange[]) {
  for (const c of changes) {
    const name = st.members.find((m) => m.id === c.member)?.name ?? c.member;
    const now = c.after.main ? idolBadge(c.after.main)?.name : undefined;
    const was = c.before.main ? idolBadge(c.before.main)?.name : undefined;
    if (now && now !== was) idolNews.push(`${name} — 요즘 「${now}」 소리를 듣는다.`);
    else if (!now && was) idolNews.push(`${name} — 「${was}」 소리가 뜸해졌다.`);
    else idolNews.push(`${name}의 평판이 조금 달라졌다.`);
  }
}

/** 아침 손패: 시한 지난 카드 정리 · 새 카드. 놓친 기회는 POST 알림, 미룬 급한 일은 브리핑 한 줄. */
function handMorning(st: GameState) {
  const n = ensureHand(st, R);
  ensureFixedOffer(st, R); // 새 저장 DAY 6: 첫 외부 섭외 제안 보장(DEC-117)
  sjSync(st, R); // 표승재 이벤트: 고른 답 기록 · 때가 된 후속 한 번
  st.briefing.push(...n.lines);
  n.news.forEach((text, i) => st.inbox.push({ id: `d${st.day}:lost${i}`, day: st.day, minute: st.minute, channel: 'system', from: 'system', to: 'manager', text, read: false }));
}

let monthNews: string[] = [];
const hooks: Hooks = { onTask, onIncident, onIdol, onOpening, onMonth: (_st, rep) => { monthNews.push(`${rep.month}달째 월말 — 노트북에 이달 보고서가 올라왔다.`); } };

/** 밤 정산 → 다음 날. 한줄평 셀이 바뀐 관계 하나 · 연락 · 평가일을 아침 브리핑에. */
function endDayWithBriefing(st: GameState) {
  tutCallClose(st); // 첫 주 대본 전화(DAY 2 승재)를 끝내지 않고 날을 넘겨도 부재중 없이 마무리(뒷줄은 그 방에)
  const yLine = yesterdayLine(st); // 칸 결과 요약(DEC-100) — 없으면 예전 「업무 n건」
  const doneToday = st.log.filter((l) => l.day === st.day && !l.eventId.startsWith('cast:') && !l.eventId.startsWith('select:')).length;
  const cpWas = st.checkpoint.done;
  const modeWas = st.mode;
  settlePlan(st,R);
  const feedLines = feedNight(st, R); // PULSE · BUZZ 밤 글 · 팬 계정(즐겨찾기 변화 줄)
  const sundayMessage=st.day===6?ticketThread(st):undefined;
  endDay(st, R, F, hooks);
  if(st.firstWeek08&&st.day>=R.feed.personal.start)feedRelease(st,R);
  if(sundayMessage&&st.day===7)sundayMessage.read=true;
  const turn = st.company.debutDay != null && modeWas !== st.mode // PR #237: 공백기 ↔ 컴백 준비가 바뀌는 아침 한 줄
    ? [st.mode === 'active' ? '공백기가 끝났다. 오늘부터 컴백 준비 기간이다.' : '활동이 끝나고 공백기가 시작됐다. 주말 이틀은 매니저 개인 일정이다.'] : [];
  const lines: string[] = [...turn, ...dayScene(st), ...monthNews, ...openingNews, ...idolNews, ...feedLines, ...takeLifeBrief(st)];
  idolNews = [];
  openingNews = [];
  monthNews = [];
  if (!st.opening && !cpWas && st.checkpoint.done) lines.push(`${st.checkpoint.name}: ${st.checkpoint.result}`);
  const changed = relationNotes(st, null);
  if (changed[0]) lines.push(`관계 변화 — ${changed[0]}`);
  const open = st.incidents.filter((i) => i.status === 'open').length;
  if (open) lines.push(`답해야 할 연락 ${open}건.`);
  const unread = st.inbox.filter((m) => !m.read && !m.incident).length;
  if (unread) lines.push(`안 읽은 톡 ${unread}건.`);
  if (yLine) lines.push(yLine);
  else if (st.day > 1 || !st.opening) lines.push(doneToday ? `어제 업무 ${doneToday}건을 마쳤다.` : '어제는 업무 없이 지나갔다.'); // 창업 첫날(인사만)은 뺌
  if (!st.checkpoint.done) lines.push(`${st.checkpoint.name}까지 ${st.checkpoint.day - st.day}일.`);
  if (st.opening?.stage === 'play' && st.members.length < teamSize(st, R)) lines.push(`데뷔조에 빈자리가 ${teamSize(st, R) - st.members.length}개 있다. 캐스팅으로 채운다.`);
  st.briefing = lines;
  for (const { s } of subjects(st)) pickOneLiner(st, s, R);
}

// ── 시험 플레이 기록(core/playlog.ts · ui/playlog-store.ts) ──
// act의 모든 행동을 감싸 한 줄씩 넘김(화면 층이 받아 localStorage에 둠). 시계 · 자동 뽑기처럼 저절로 도는 것은 빼고 기록.
export interface PlayLogCall { path: string; args: string[]; extra: Record<string, string | number | boolean | string[]> }
let logSink: ((st: GameState, call: PlayLogCall) => void) | null = null;
export function setPlayLogSink(f: typeof logSink): void { logSink = f; }
const NOLOG = new Set(['tick', 'chat.pulse', 'chat.read', 'chat.view', 'hand.ensure', 'feed.seen', 'feed.tab', 'raising.seen']);

function logged<T extends object>(obj: T, pre = ''): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const path = pre + k;
    if (typeof v === 'function' && !NOLOG.has(path)) {
      out[k] = (st: GameState, ...rest: unknown[]) => {
        if (!logSink) return (v as (...a: unknown[]) => unknown)(st, ...rest);
        const nRes = st.results.length, before = new Set(st.incidents.map((i) => i.uid));
        const extra: PlayLogCall['extra'] = {};
        if (path === 'choose' && typeof rest[0] === 'string') { const inc = st.incidents.find((i) => i.uid === rest[0]); if (inc) extra.inc = inc.id; }
        if (path === 'hand.place' && typeof rest[1] === 'string') { const c = st.hand?.cards.find((x) => x.uid === rest[1]); if (c) { extra.card = c.task; extra.cardKind = c.kind; } }
        if (path === 'hand.program' && typeof rest[1] === 'string') extra.program = rest[1];
        const ret = (v as (...a: unknown[]) => unknown)(st, ...rest);
        const fresh = st.results.slice(nRes);
        if (fresh.length) extra.g = fresh.map((c) => c.roll?.grade ?? '-');
        const opened = st.incidents.filter((i) => !before.has(i.uid)).map((i) => i.id);
        if (opened.length) extra.opened = opened;
        if (typeof ret === 'string') extra.say = ret.slice(0, 40); // 막힌 까닭 또는 결과 한 줄(행동마다 뜻이 다름)
        else if (ret === false || (ret === null && path === 'choose')) extra.err = 'no'; // 아무것도 안 됨
        logSink(st, { path, args: argText(rest), extra });
        return ret;
      };
    } else if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = logged(v as object, `${path}.`);
    else out[k] = v;
  }
  return out as T;
}

const prologueDo = (st: GameState, name: string, gender: ManagerGender, answer: string): boolean => {
  const ok = finishPrologue(st, name, gender, answer, R, F);
  if (ok) st.briefing = [OPENING_TEXT.prologue.after];
  if (ok && name.trim() && st.opening?.flow === 'fixed4') tutMarkNamed(st); // 이름이 이미 있는 시작(시험 · 옛 흐름)은 이름 칸을 다시 묻지 않음
  if (ok && st.opening?.flow === 'fixed4') {
    // 새 저장: 네 명이 이미 배정됨 → 첫 한줄평 저장 · 첫날 손패(첫 합동 연습 카드 보장)
    for (const { s } of subjects(st)) pickOneLiner(st, s, R);
    handMorning(st);
  }
  return ok;
};

export const act = logged({
  road: { // DEC-219 「데뷔까지」
    sit: (st: GameState, id: string) => sitBackstage(st, id, R),
    closeShowcase: (st: GameState) => closeShowcase(st, R),
    pickArticle: (st: GameState, art: string) => pickArticle(st, art, R),
    closeArticle: (st: GameState) => closeArticle(st),
  },
  // ── 창업 시작 흐름 ──
  prologue: (st: GameState, name: string, gender: ManagerGender, answer: string) => prologueDo(st, name, gender, answer),
  // ── 데뷔조 셀렉(DEC-081) ──
  ask: (st: GameState, id: string, q: string) => askQuestion(st, id, q, R),
  togglePick: (st: GameState, id: string) => togglePick(st, id, R),
  confirmTeam: (st: GameState) => {
    const r = confirmTeam(st, R, F);
    if (!r.error) {
      st.briefing = r.lines;
      for (const { s } of subjects(st)) pickOneLiner(st, s, R); // 새 관계의 첫 한줄평 저장
    }
    return r.error;
  },
  meet: (st: GameState, id: string) => meetMember(st, id), // 첫날 팀 소개 카드에서 프로필 열기(DEC-100 P0-1)
  // ── 첫 이틀 튜토리얼(DEC-114, core/fixed4.ts) — 기록만 바꿈(자원 · 일정은 그대로) ──
  t4: {
    next: (st: GameState) => introNext(st),
    done: (st: GameState, skip: boolean) => introDone(st, skip),
    nameGroup: (st: GameState, name: string) => { // DAY 1 그룹 이름(DEC-117). 이름이 생기면 첫 공개 소식이 뜬다(DEC-393: 월요일 오후)
      const e = nameGroupFixed(st, name, R);
      if (!e) openingSocial(st, R);
      return e;
    },
    nameFandom: (st: GameState, name: string) => { // 팬덤 이름(DEC-117 · 218): 정하면 PULSE에 팬 반응
      const had = !!st.naming?.fandomName;
      const e = nameFandom(st, name, R);
      if (!e && !had) feedFandom(st, R, ROOM_TEXT.fandom.replies);
      return e;
    },
    sync: (st: GameState) => syncFixed(st, R),
    openLink: (st: GameState) => openLink(st, R),
    later: (st: GameState) => laterLink(st),
  },
  // ── 첫 주 대본(Codex DAY 1~7, core/tutscene.ts) — 고른 답 · 장면 끝 기록만 저장(자원 · 일정은 그대로) ──
  tut: {
    gender: (st: GameState, g: ManagerGender) => tutSetGender(st, g),
    choose: (st: GameState, scene: string, opt: string) => tutChoose(st, scene, opt, R),
    /** 새 이벤트를 연다(첫 고르기까지). 화면이 fresh 장면을 만나면 부른다 */
    start: (st: GameState, id: string) => eventStart(st, R, id),
    done: (st: GameState, scene: string) => { const r = tutDone(st, R, scene); syncFixed(st, R); return r; },
    nameManager: (st: GameState, name: string) => nameManager(st, name, R),
    /** 프롤로그 끝: 회사 이름은 일신기획으로 고정, 성별 · SET 2 답은 장면에서 저장해 둔 칸에서 읽음(옛 nerve · head 판정 한 번) */
    finishPrologue: (st: GameState): boolean => {
      const fl = tutFlags(st);
      const gender = fl[PRO_GENDER] === 'm' ? 'm' : 'f';
      const answer = fl[PRO_ANSWER] === 'head' ? 'head' : 'nerve';
      if (st.opening?.stage !== 'prologue') return false;
      nameCompany(st, '일신기획', R);
      tutSetMarker(st);
      tutIntroMark(st, ['d1.pro-a', 'd1.pro-b']);
      return prologueDo(st, managerNamed(st) ? st.manager.name : '', gender, answer);
    },
    named: (st: GameState) => tutMarkNamed(st),
  },
  closeWeekReport: (st: GameState) => closeWeekReport(st),
  // 주간 일정 A+B(09-handoff/weekly-ab.md): 개인 연습 종목 저장 · 확정한 평일 이어 가기. 하루 명령은 아래 start · finishAll · endDay 그대로.
  weekendRoom: {
    open: (st: GameState) => { openRoom(st, R); },
    go: (st: GameState) => goOut(st, R),
    answer: (st: GameState, i: number) => answerRoom(st, R, i),
    night: (st: GameState) => toNight(st, R),
    met: (st: GameState) => seenFour(st),
    drill: (st: GameState) => drillSaturday(st, R, hooks),
    leave: (st: GameState, canAdvance: (nextDay: number) => boolean = () => true) => leaveRoom(st, R,
      (x) => { if (!canAdvance(x.day + 1)) return false; act.endDay(x); return true; },
      (x) => finishPersonalDay(x, R, x.day)),
    closeBusy: (st: GameState) => closeBusy(st, R),
    settle: (st: GameState) => settleRoom(st, R),
  },
  week: {
    focus: (st: GameState, f: Record<string, Focus>) => savePracticeFocus(st, R, f),
    run: (st: GameState, canAdvance: (nextDay: number) => boolean = () => true, opts: { morning?: true } = {}) => {
      const from = st.day, before = snap(st);
      const r = runWeekdays(st, R, {
        start: (x) => act.start(x),
        finish: (x) => { act.finishAll(x); },
        endDay: (x) => { if (storyWait(x) || !canAdvance(x.day + 1)) return false; act.endDay(x); return true; },
        ...opts,
      });
      const w = st.studio;
      // 같은 주에 이어 가면(사건 · 연락에 답한 뒤, 이미 결과 카드를 본 뒤에도) 한 주 기록으로 이어 붙임 — 카드는 늘 이번 주 합계
      const old = w?.runLog, prev = old && Math.floor(old.from / 7) === Math.floor(from / 7) && old.from <= from ? old : undefined;
      // 첫날 중간에 멈추면 아직 넘어간 날은 0일이다. 진행 기록이 있어야 LINK 뒤 자동 재개가 되고,
      // 첫날 업무·비용 이전의 스냅샷도 주간 결과 카드에 그대로 남는다.
      const firstDayPause = from === 0 && !!st.firstWeek08?.free && !!w?.plan &&
        (st.phase === 'running' || st.phase === 'night') && (r.stop === 'choice' || r.stop === 'event');
      if (w && (r.days > 0 || (prev && !prev.seen) || firstDayPause || !!w.plan?.daily)) w.runLog = { from: prev?.from ?? from, to: st.day, stop: r.stop, before: prev?.before ?? before };
      return r;
    },
    /** DEC-197: 보고 있는 날을 마감하고 다음 날 밤까지. 지난 날이면 아무것도 안 함 */
    next: (st: GameState, from: number, canAdvance: (nextDay: number) => boolean = () => true, opts: { morning?: true } = {}) => {
      const log = st.studio?.runLog, before = log?.before ?? snap(st), start = log?.from ?? from;
      const flow = st.dayFlow, done = st.day === from && flow?.day === from ? {
        day: from, title: jobLabel(st, R, st.studio ? dayJobs(st.studio, from % 7) : []),
        skill: gainsSince(st, R, flow.before).skill, popularity: st.group.popularity - flow.before.popularity,
      } : undefined;
      const r = nextDay(st, R, {
        start: (x) => act.start(x),
        finish: (x) => { act.finishAll(x); },
        endDay: (x) => { if (storyWait(x) || !canAdvance(x.day + 1)) return false; act.endDay(x); return true; },
        ...opts,
      }, from);
      if (done && st.day !== from && st.dayFlow) st.dayFlow.cuts = [...st.dayFlow.cuts.filter((c) => c.day !== from && Math.floor(c.day / 7) === Math.floor(from / 7)), done];
      const w = st.studio;
      if (r && w && w.week === Math.floor(st.day / 7)) w.runLog = { from: start, to: st.day, stop: r.stop, before };
      // 금요일 정리 화면이 주간 결과 카드를 대신함
      if (r && w?.plan?.daily && w.runLog && r.stop === 'weekend') act.week.seen(st);
      return r;
    },
    /** 주간 결과 카드를 봄. 그 기간 업무 결과도 본 것으로 둬서 하루 단위 결과 카드가 다시 뜨지 않게 함 */
    seen: (st: GameState) => {
      const log = st.studio?.runLog;
      if (!log) return;
      log.seen = true;
      for (const c of st.results) if (c.work && c.day >= log.from && c.day <= log.to) c.work.viewed = true;
    },
  },
  /** 첫 7일 대화 한 장면을 봄으로 저장(마지막 버튼 · 닫기 · 건너뛰기). 효과 · 난수 없음 */
  fw: { seen: (st: GameState, key: string) => fwMark(st, key) },
  /** 지난주 요청 결과를 한 번 보여 줬음(DEC-120 ⑥). 효과 · 난수 없음 */
  raising: { seen: (st: GameState) => markAskResultsSeen(st) },
  coachOff: (st: GameState) => coachOff(st),
  skipTips: (st: GameState) => { skipTips(st); st.briefing.push('안내를 건너뛰었다. 모든 기능이 열렸다.'); },
  cast: (st: GameState, route: CastRoute) => castRoute(st, route, R, F),
  sign: (st: GameState, id: string) => {
    const e = signCandidate(st, id, R, F);
    if (!e) for (const { s } of subjects(st)) pickOneLiner(st, s, R); // 새 관계의 첫 한줄평 저장
    return e;
  },
  pass: (st: GameState, id: string) => passCandidate(st, id, R),
  enqueue: (st: GameState, task: string, approach: string, members: string[]) => enqueue(st, task, approach, members, R),
  dequeue: (st: GameState, uid: string) => dequeue(st, uid),
  start: (st: GameState) => { if (dailyWeek(st)) { openDay(st); keepOffers(st); } else if (st.day < 7) openDay(st); runUrgent(st, R, hooks); startRun(st); chatPulse(st, R); },
  tick: (st: GameState, minutes: number) => { const r = advance(st, minutes, R, hooks); feedRelease(st, R); slotTakenByIncident(st, R); chatPulse(st, R); syncFixed(st, R); return r; },
  finishAll: (st: GameState) => { const r = finishAll(st, R, hooks); feedRelease(st, R); slotTakenByIncident(st, R); chatPulse(st, R); syncFixed(st, R); return r; },
  endDay: (st: GameState) => {
    if(st.day===2&&st.firstWeek08?.day3==='retry')return;
    if(st.day===1&&st.firstWeek08?.day2&&st.firstWeek08.day2!=='afternoon')return;
    if(shortIntro(st)&&st.day===0&&!st.opening?.t4?.flags?.['s:d1.group'])return;
    // 첫 주 금요일 화면의 요일 컷(DEC-213): 마친 날의 한 줄을 남김
    const flow=st.dayFlow;
    if(st.day<7&&flow?.day===st.day)flow.cuts=[...flow.cuts.filter(c=>c.day!==st.day),{day:st.day,title:jobLabel(st,R,st.studio?dayJobs(st.studio,st.day%7):[]),
      skill:gainsSince(st,R,flow.before).skill,popularity:st.group.popularity-flow.before.popularity}];
    if(firstContact(st)&&tutPick(st,R,'night'))return; // 첫날 밤 LINK(준희 첫 연락 · 단톡 초대)를 읽기 전에는 날을 넘기지 않음
    endDayWithBriefing(st);
    st.briefing.unshift(...birthdayMorning(st, R, (x, id, photo, text) => feedBirthday(x, R, id, photo, text))); // 생일(DEC-092)
    handMorning(st); beginCameraDay(st,R); chatPulse(st, R);
    eveMorning(st, R, F); // DEC-338 어젯밤 답이 바꾼 오늘 일정(오늘 손패가 정해진 뒤)
    teamMorning(st); // 역할 회의 · 콘셉트 회의(DEC-095)
  },
  // ── 이름 짓기(DEC-091) ──
  nameCompany: (st: GameState, name: string) => nameCompany(st, name, R),
  nameGroup: (st: GameState, name: string) => {
    const error = nameGroup(st, name, R);
    if (!error) openingSocial(st,R);
    return error;
  },
  // ── 숙소 개선 · 팬 이벤트(DEC-129 ④, core/dorm.ts): 큰돈은 대표 결재(품의) ──
  dorm: {
    upgrade: (st: GameState) => upgradeDorm(st, R),
    fan: (st: GameState, id: FanId) => openFanEvent(st, id, R),
  },
  // ── 팀 역할 · 콘셉트 회의(DEC-095, core/team.ts · core/concept.ts) ──
  team: {
    roles: (st: GameState, d: RoleDraft) => { const e = setRoles(st, d, R); if (!e) syncSong(st); return e; },
    center: (st: GameState, center: string, parts: Record<PartAxis, Record<string, PartRank>> | null) => pickCenter(st, center, parts, R),
    budget: (st: GameState, level: BudgetLevel) => meetingBudget(st, level, R),
    editAlbum,
    concept: (st: GameState, how: 'push' | 'members' | 'ceo', card: string | null) => decideConcept(st, how, card, R),
    title: (st: GameState, id: TitleId) => pickTitle(st, id, R),
    close: (st: GameState) => closeMeeting(st),
    devRoles: (st: GameState) => { const t = ensureTeam(st); t.set = false; openRoleMeeting(st); },
    devConcept: (st: GameState) => devConceptMeeting(st, R),
  },
  // ── 데뷔곡 제작(core/song.ts) ──
  song: {
    demo: (st: GameState, id: string) => pickDemo(st, id, R),
    arrange: (st: GameState, how: Arrange) => {
      const e = chooseArrange(st, how, R);
      if (!e && songRolesDue(st, R)) openRoleMeeting(st); // 역할 회의 날이 이미 됐으면(데뷔 뒤 · 늦게 연 판) 이어서 기존 역할 회의. 아니면 그 주 월요일 아침에(teamMorning)
      return e;
    },
    parts: (st: GameState, d: PartDraft) => setParts(st, d, R),
    /** 녹음 · 테이크(DEC-125 ④): T01 테이크 기록 → 표승재 센터 테이크 이벤트 → 출연 확정 · 도하 검토 사실을 알림. 센터는 바꾸지 않음. */
    take: (st: GameState, how: 'keep' | 'retake') => {
      const canRetake = sjCanRetake(st, R); // 고르기 전 상태로(시간이 남고 도하가 팀에 있나)
      const e = chooseTake(st, how, R);
      if (e) return e;
      if (st.song?.takes?.includes('T01')) {
        act.seungjae.centerTake(st, { canRetake });
        sjNote(st, R, 'castTake'); // 출연(곡 파트)이 확정됐고 찍힌 테이크가 있음
        if (st.members.some((m) => m.id === 'T03')) sjNote(st, R, 'dohaReview'); // 도하가 그 테이크를 볼 수 있음
      }
      return null;
    },
    summary: (st: GameState) => closeSummary(st),
    keep: (st: GameState, id: string) => keepOne(st, id, R),
    devOpen: (st: GameState) => devOpenSong(st, R),
    devReview: (st: GameState) => devOpenReview(st, R),
    devTake: (st: GameState) => devOpenTake(st, R),
  },
  // ── LINK 채팅(DEC-084 · 086 · 088, core/chat.ts) ──
  chat: {
    pulse: (st: GameState) => chatPulse(st, R),
    read: (st: GameState, room: string) => { readRoom(st, room); return discoverFromChat(st); }, // 힌트 톡을 읽으면 좋아함 · 싫어함을 알아냄
    reply: (st: GameState, thread: string, opt: string) => { const r = replyChat(st, thread, opt, R); sjSync(st, R); return r; },
    seen: (st: GameState, member: string) => seenProfile(st, member),
    dismissJunk: (st: GameState) => dismissJunk(st),
    view: (st: GameState, member: string) => noteCardOpen(st, member), // 프로필 카드를 열어 봄(상태 보고 묻기 조건, link-status.ts)
    first: (st: GameState, member: string, kind: string) => sendFirst(st, member, kind, R),
    callback: (st: GameState,id:string) => returnCall(st,id,R),
    answer: (st: GameState) => answerCall(st, R),
    later: (st: GameState) => { const r = laterCall(st); syncFixed(st, R); return r; },
    decline: (st: GameState) => { const r = declineCall(st, R); syncFixed(st, R); return r; },
    callChoose: (st: GameState, opt: string) => { const r = chooseCall(st, opt, R); syncFixed(st, R); return r; },
  },
  // ── 탈퇴 대화 · 연례 행사(DEC-093) ──
  life: {
    talk: (st: GameState, answer: string) => exitTalk(st, answer, R),
    money: (st: GameState, kind: string) => exitMoney(st, kind, R),
    closeExit: (st: GameState) => closeExit(st),
    sports: (st: GameState, key: string, members: string[]) => answerSports(st, key, members, R),
    masked: (st: GameState, id: string, members: string[]) => answerMasked(st, id, members, R),
    leak: (st: GameState, id: string, choice: 'hush' | 'ignore' | 'tease') => answerLeak(st, id, choice, R),
    seen: (st: GameState, sc: AnnualScene) => seenAnnual(st, sc),
    /** 관계 장면(B01~B18): 답 고르기 · 다 읽고 닫기(bond-scenes.ts) */
    bondPick: (st: GameState, choice: string) => bondPick(st, choice),
    bondClose: (st: GameState) => bondClose(st),
    seenPick: (st: GameState, choice: number) => pickSeen(st, choice),
    seenClose: (st: GameState) => closeSeenScene(st),
  },
  // ── 하루 업무 카드(DEC-078) ──
  hand: {
    ensure: (st: GameState) => handMorning(st),
    place: (st: GameState, slot: SlotId, uid: string) => {
      const task = cardOf(st, uid)?.task; // 촬영 칸 카드를 놓으면 표승재 촬영 이벤트(seungjae.ts)
      const ok = placeCard(st, slot, uid, R);
      if (ok && task === R.seungjae.shoot.task) sjOnShootPlaced(st, R);
      return ok;
    },
    fixed: (st: GameState, slot: SlotId, pick: SlotPick) => placeFixed(st, slot, pick),
    /** 직접 일정 잡기(DEC-101): 기본 프로그램 id + 대상 멤버 */
    program: (st: GameState, slot: SlotId, id: string, members: string[] = []) => placeProgram(st, slot, id, members, R),
    approach: (st: GameState, slot: SlotId, approach: string, member?: string | null) => setApproach(st, slot, approach, R, member),
    clear: (st: GameState, slot: SlotId) => clearSlot(st, slot),
    reroll: (st: GameState) => reroll(st, R),
    start: (st: GameState) => { if (st.day < 7) openDay(st); if (st.phase === 'morning' || st.phase === 'queue') runUrgent(st, R, hooks); const e = startHandDay(st, R); chatPulse(st, R); return e; },
    devRedraw: (st: GameState) => devRedraw(st, R),
    devUrgent: (st: GameState) => devUrgent(st, R),
  },
  /** 첫 곡 센터 테스트에서 표승재 테이크가 찍힌 직후(데뷔곡 제작 화면이 부름, seungjae.ts) */
  seungjae: { centerTake: (st: GameState, opts: { canRetake?: boolean } = {}) => sjOnCenterTake(st, R, opts) },
  finishYear: (st:GameState)=>{
    if(!annualDue(st))return;
    st.annual!.read=true;
  },
  graduate: (st: GameState, read=false) => {
    if(!confirmGraduation(st,R))return;
    if(availableSong(st,R)){
      if(!bookmark(st))st.oneSong=newReading(st,st.groupLevel!.graduation!.venue);
      if(read && !st.oneSong?.done){st.encoreOpen=true;return;}
    }
  },
  leaveEncore: (st:GameState)=>{
    if(!st.encoreOpen)return;
    delete st.encoreOpen;
  },
  repairDone: (st:GameState,key:string) => {
    dismissRepair(st,key);
  },
  promiseDone: (st:GameState,key:string) => {
    dismissPromise(st,key);
  },
  responseDone: (st: GameState,key:string) => {
    dismissResponse(st,key);
  },
  fieldDone: (st: GameState,day:number) => {
    dismissField(st,day);
  },
  /** 월말 노트북: 정산서 바로잡기 · 덮기, 닫기(답 안 한 정산서는 덮기로). */
  settle: (st: GameState, member: string, choice: 'fix' | 'cover') => chooseSettle(st, member, choice, R),
  /** 월말 결재 보고서(DEC-137): 꼭지 셋을 올림 */
  submitReport: (st: GameState, picks: ReportPick[]) => submitReport(st, R, picks),
  closeNotebook: (st: GameState) => {
    if (!openReport(st)) return;
    closeNotebook(st, R);
  },
  /** 평가 장면 카드 닫기(새 저장만, DEC-117) */
  closeEval: (st: GameState) => closeEval(st),
  /** DEC-205 월말 평가 화면 진행(month-eval.ts) */
  evalStart: (st: GameState) => monthEvalStart(st),
  evalFirst: (st: GameState, id: string) => monthEvalFirst(st, id, R),
  evalPhoto: (st: GameState, day: number | null) => monthEvalPhoto(st, day),
  evalGo: (st: GameState) => monthEvalGo(st, R),
  evalCut: (st: GameState) => monthEvalCut(st),
  evalNext: (st: GameState, at: number) => monthEvalNext(st, at),
  evalSkip: (st: GameState) => monthEvalSkip(st),
  /** DEC-131 모의 평가 닫기: 본 날을 적고 모자란 쪽 추천 카드 1장 */
  closeMock: (st: GameState) => closeMock(st, R),
  // ── SNS(DEC-087): 공식 글 · 멤버 글 검수 · 악플 대응 · 팬 계정 즐겨찾기 ──
  feed: {
    post: (st: GameState, photo: string, tone: ToneId, time: TimeId) => {
      const before = st.minute;
      const err = postOfficial(st, R, photo, tone, time);
      if (!err) tutPosted(st, R, photo==='intro08'?'group':photo, time, before); // 첫 주 대본: 사진 · 예약 여부 기록
      return err;
    },
    rival: (st: GameState, photo: string, move: Move, time: TimeId) => replyRival(st, R, photo, move, time),
    review: (st: GameState, uid: string, c: DraftChoice) => reviewDraft(st, R, uid, c),
    troll: (st: GameState, uid: string, c: TrollChoice, tell: boolean) => answerTroll(st, R, uid, c, tell),
    fav: (st: GameState, fan: string) => toggleFav(st, R, fan),
    /** 관심 등록을 켜고 끔(수첩 팬 계정 즐겨찾기와 같은 값, 이미 그 상태면 그대로) */
    interest: (st: GameState, fan: string, on: boolean) => setFav(st, R, fan, on),
    seen: (st: GameState) => { feedRelease(st, R); seenFeed(st); },
    tab: (st: GameState, tab: 'pulse' | 'buzz') => { feedRelease(st, R); seenTab(st, tab); }, // 칸을 열었음(안 읽은 글 세기, W04)
  },
  choose: (st: GameState, uid: string, opt: string) => {
    const before = snapshot(st, R);
    const rng = new Rng(st.rng);
    const cash = st.company.balance;
    const r = withRelDelta(st, R, () => {
      const out = chooseIncident(st, uid, opt, rng, R);
      st.rng = rng.state;
      if (out) onIncident(st, out, before);
      // 기사 「덮는다」처럼 카드 밖에서 나간 돈도 그 자리에 보이게(DEC-213)
      const card = st.results.at(-1), spent = st.company.balance - cash;
      if (out && card && spent && !card.changes.some((c) => c.unit === '원')) card.changes.push({ label: '회사 잔고', by: spent, unit: '원' });
      return out;
    });
    syncFixed(st, R); // 급한 사건을 정리한 뒤에야 튜토리얼 LINK(DEC-114)
    return r;
  },
});



/** DEC-237: 1주차를 잠금 없이 확정해 둔 저장은 2주차처럼 하루씩 이어 감(옛 「이번 주 평일 결과」도 띄우지 않음). */
function lockFirstWeek(st: GameState) {
  const w = st.studio;
  if (st.day >= 7 || w?.week !== 0 || !w.plan || w.plan.daily) return;
  w.plan.daily = true;
  if (w.runLog) w.runLog.seen = true;
}

/** 일반 플레이 진입점. 이미 진행한 날과 배정된 멤버, 결산 기록은 다시 만들지 않는다. */
export function enterMain(st: GameState): GameState {
  normalizeWeeklyFanMail(st,R);
  deliverStory(st,R);
  const o=st.opening, fixed=o?.t4;
  if (!fixed || !o || o.flow!=='fixed4' || st.day>=7) return st;
  // 면접·전화·첫 만남 도중 재접속하면 마지막 대사에서 이어 간다.
  if (o.stage!=='play') return st;
  if (st.firstWeek08?.free) {
    lockFirstWeek(st);
    openingSocial(st,R);
    return st;
  }
  if (st.day===0 && fixed.script && !fixed.skipped &&
      (fixed.intro==='door'||fixed.intro==='greet'||(fixed.intro==='name'&&(tutFlags(st)['s:d1.meet']||tutFlags(st)['s:d1.first-practice'])))) return st;
  o.skipTips=true;
  fixed.coachOff=true;
  fixed.intro='done';
  delete fixed.reading;
  if(fixed.link==='none')fixed.link='later';
  st.calendar??={...structuredClone(F.calendar),day0Weekday:0};
  const week=st.firstWeek08??={personal:[]};
  week.free=true;
  normalizeWeeklyFanMail(st,R);
  delete week.day3;
  // 이미 끝난 오전은 유지하고 오후 편성으로 이어간다.
  if (week.day2==='result'||week.day2==='junhee') week.day2='plan';
  openingSocial(st,R);
  return st;
}
