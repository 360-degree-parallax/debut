import { recordWork } from './path';
import {countEvening} from './life/drop-in';
import {rememberDiscovery} from './discovery';
import {afterBroadcast} from './broadcast';
import {learnFit} from './life/aptitude';
import { earnTask, settleChat } from './exchange';
import { settleLevels } from './member-level';
import {lifeNight as operationsNight} from './life/index'
import {afterPair,nextPractice,pitches,offDay,fiftieth} from './first-team-stories';
import {fieldAt,trainingOrders,follow8,takeAfter} from './free-eight';
import {openEight} from './incidents';
import {publishEight,doorFanPost} from './feed';
import { closeMonths } from './ledger';
import { posterEvening } from './poster-photo';
import {deliverStory} from './story-channels';
import {deliverEvents} from './event-run';
import {sideUid} from './week-grid';
import {recordMorning} from './weekly-record';
import {answerCheckIn} from './studio';
import { closeAudience } from "./audience";
import { deliverFollowups } from './fandom-followup';
import {recordAfterBroadcast} from './after-broadcast';
import {attachDuo} from './duo';
import {completeStudy} from './week-plan';
import {firstWeekend} from './first-week08';
import {boostOpportunity} from './opportunity';
import { SKILL_LABEL } from "./labels";
import { points } from './points';
import {recordGrowth} from "./team-growth";
// 하루 흐름: 아침 → 업무 큐 짜기 → 진행(게임 분 단위) → 밤 정산 → 다음 날.
// 진행 중 급한 사건(blocking)이 열리면 시계가 멈추고, 답하면 다시 간다.
// 공백기 한 주 = 안에서 7일을 하루씩 돈다(7일 일괄 = 하루씩 7번).
import { readWork, type WorkValues } from './work-receipt';
import { activityNight, resolveOrder } from './activity';
import { duoDone } from './duo-practice';
import { lifeNight } from './life-night';
import { teamNight } from './concept';
import { memberWorkNight } from './member-work';
import { modeFor } from './calendar';
import { RULES, type Fixture, type Rules } from './config';
import { finishShoot, openShoot, shootStop, startShoot } from './shoot-partner';
import { applyEvent, type GameEvent } from './events';
import { evaluateMonth, type IdolChange } from './idol';
import { checkIncidents, dayStop, expireIncidents, hasBlocking, nextDeadline, nowAbs, type IncidentResult } from './incidents';
import { expireMemories, pruneMemories } from './memory';
import { recordTask } from './followup';
import { expireConflicts } from './personal-settlement';
import { buildMonthReport, chargeDaily } from './notebook';
import type { MonthReport } from './model';
import { featureOpen, openingNight } from './opening';
import { mendRift } from './team-care';
import { absenceTask } from './absence';
import { share } from './life/shared';
import { recoveryStep } from './recovery';
import { clamp, CORE_SKILLS, type GameState, type TaskOrder } from './model';
import { decayOneDay, reclassify, thawGuardWeekly } from './relations';
import { asksNight, familiarNight, recordTaskDone, shapeTaskResult } from './raising';
import { bandGains, partsOf } from './gain-band';
import { snapshot, type Snapshot } from './report';
import { boredomNight, debtNight } from './pressure';
import { dormNotice } from './dorm-night';
import { dormRecovery } from './dorm-state';
import { signpostNight } from './signpost';
import { pairMonday, pairNight, recordPair } from './pair-practice';
import { eveNight } from './evening';
import { recordWeekGoal } from './week-result';
import { practiceMonday, practiceNight, recordPractice } from './member-practice';
import { Rng } from './rng';
import { evaluateTags } from './tags';
import { rollRelSnap } from './relsnap';
import { approachOf, approachOpen, forcedApproach, taskDef, taskMinutes, type TaskResult } from './tasks';

export interface Hooks {
  onTask?: (st: GameState, r: TaskResult, before: Snapshot, work: WorkValues) => void;
  onIncident?: (st: GameState, r: IncidentResult, before: Snapshot) => void;
  /** 월말 아이돌 유형 판정에서 프로필이 바뀐 멤버(브리핑 연결은 game.ts). */
  onIdol?: (st: GameState, changes: IdolChange[]) => void;
  /** 월말 노트북 보고서가 만들어짐(화면은 노트북을 열고, 닫을 때까지 기다림). */
  onMonth?: (st: GameState, rep: MonthReport) => void;
  /** 창업 판 밤 정산 줄(놓친 후보 · 월말 · 데뷔 평가). */
  onOpening?: (st: GameState, lines: string[]) => void;
}

export function queueMinutes(st: GameState): number {
  return st.queue.reduce((a, o) => a + taskMinutes(o), 0);
}

export type QueueError = '인원' | '시간' | '단계' | '중복 인원' | '잠김' | '없는 업무';

export function enqueue(st: GameState, task: string, approach: string, members: string[], R: Rules): QueueError | null {
  if (st.phase !== 'morning' && st.phase !== 'queue') return '단계';
  approach = forcedApproach(st, task) ?? approach; // DAY 2 합동 연습: 방식 고르기 없이 order
  const t = taskDef(task);
  const a = t && approachOf(t, approach);
  if (!t || !a) return '없는 업무';
  if (!approachOpen(st, a, R)) return '잠김';
  if (members.length !== t.arity) return '인원';
  if (new Set(members).size !== members.length) return '중복 인원';
  const used = st.minute - R.dayStartMinute; // 창업 판: 오늘 캐스팅에 쓴 시간
  if (used + queueMinutes(st) + taskMinutes({ task, approach }) > R.workdayMinutes) return '시간';
  let n = st.queue.length + st.processed.filter((p) => p.startsWith(`d${st.day}:`)).length;
  while (st.queue.some(o => o.uid === `q${n}`)) n++;
  st.queue.push({ uid: `q${n}`, task, approach, members: [...members] });
  st.phase = 'queue';
  return null;
}

export function dequeue(st: GameState, uid: string): void {
  if (st.phase !== 'queue') return;
  st.queue = st.queue.filter((o) => o.uid !== uid);
  if (st.queue.length === 0) st.phase = 'morning';
}

export function startRun(st: GameState, R: Rules = RULES): void {
  if (st.phase !== 'queue' && st.phase !== 'morning') return;
  st.phase = 'running';
  startNext(st, R);
}

function startNext(st: GameState, R: Rules): void {
  const next = st.queue.shift();
  if (!next) {
    st.running=null;
    if(st.day===1&&st.firstWeek08?.day2==='training'&&st.studio?.started===st.day){
      // 오전 결과를 정산하되 밤 이벤트나 LINK를 시작하지 않는다.
      st.firstWeek08.day2=st.firstWeek08.free?'plan':'result';
      st.studio.jobs=[];
      delete st.studio.started;
      st.phase='morning';
    }else{st.phase='night';posterEvening(st,R);} // DEC-377 저녁에 오는 실력 사진
    return;
  }
  const start=st.studio?.started===st.day?Math.max(st.minute,st.studio.starts?.[next.uid]??0):st.minute;
  st.running = { order: next, startedAt:start, endsAt:start+taskMinutes(next) };
  startShoot(st, R);
}

function withRng<T>(st: GameState, f: (rng: Rng) => T): T {
  const rng = new Rng(st.rng);
  const out = f(rng);
  st.rng = rng.state;
  return out;
}

function expireDue(st: GameState, R: Rules, hooks: Hooks, force = false) {
  const before = snapshot(st, R);
  const res = withRng(st, (rng) => expireIncidents(st, rng, R, force));
  for (const r of res) hooks.onIncident?.(st, r, before);
}

// 네 번의 연속 일요일부터 지금까지 팀 전체 본업이 그대로일 때만 회복 효과를 붙인다.
// 보정도 기존 업무 사건에 함께 기록한다. 반영 후 현재 실력이 달라져 같은 주에 다시 받을 수 없다.
export function recoveryGrowth(st: GameState, res: TaskResult, R: Rules) {
  const bonus = R.growth.recoveryPoints ?? 0;
  if (bonus <= 0 || st.company.debutDay == null || !st.growthMarks) return;
  if (!['rest_dorm', 'rest_out', 'rest_one', 'sched_rest', 'care_talk'].includes(res.def.id)) return;
  if (res.roll.grade !== 'success' && res.roll.grade !== 'great') return;
  const sunday = st.day - st.day % 7 - 1;
  if (sunday - 21 < st.company.debutDay) return;
  for (let day = sunday; day >= sunday - 21; day -= 7) {
    const mark = st.growthMarks.find(v => v.day === day);
    if (!mark || Object.keys(mark.members).length !== st.members.length) return;
    if (st.members.some(m => CORE_SKILLS.some(k => mark.members[m.id]?.[k] !== m.skills[k]))) return;
  }
  const gains: string[] = [];
  for (const m of st.members) {
    if (res.def.arity && !res.order.members.includes(m.id)) continue;
    const skill = [...CORE_SKILLS].sort((a,b) => m.skills[a] - m.skills[b])
      .find(k => points(m.potential.ceiling[k],R) >= points(m.skills[k],R) + bonus);
    if (!skill) continue;
    const by = Math.min(bonus / R.studio.pointScale, m.potential.ceiling[skill] - m.skills[skill]);
    res.event.deltas.push({ kind: 'skill', member: m.id, skill, by });
    gains.push(m.name + ' ' + SKILL_LABEL[skill] + ' +' + bonus);
  }
  if (gains.length) res.note = [res.note, (res.def.id === 'care_talk' ? '면담 효과 · ' : '회복 효과 · ') + gains.join(' · ')].filter(Boolean).join('\n');
}

/** 업무 하나의 판정 → 반영 → 기록. 시간은 흘리지 않음(시간 · 급한 사건은 부르는 쪽: advance, 주말 보충 연습). */
export function completeOrder(st: GameState, order: TaskOrder, R: Rules, hooks: Hooks = {}): TaskResult {
  const before = snapshot(st, R);
  const work = readWork(st, order, R);
  const res = withRng(st, (rng) => resolveOrder(st, order, st.minute, rng, R)); // 활동기 무대는 멤버 판정(activity.ts)
  shapeTaskResult(st, res, R); // DEC-120 익숙함 배율 · 조합 보너스(반영 전)
  if(order.noXp)res.event.deltas=res.event.deltas.filter(d=>d.kind!=='xp'); // DEC-236
  boostOpportunity(st,res,R);
  bandGains(res.event.deltas,res.def.id,R,partsOf(res.order,st.members.length),res.order); // DEC-408 한 번에 오르는 폭
  attachDuo(st,res.order.uid,res.event,R);
  recoveryGrowth(st, res, R);
  if (applyEvent(st, res.event, R).applied) earnTask(st,order);
  rememberDiscovery(st,res.discovery);
  const response=[...afterBroadcast(st,res,R),...recoveryStep(st,res)];
  if(response.length&&res.def.nocheck)res.note=[res.note,...response].filter(Boolean).join('\n');
  else if(response.length)(res.roll.review??=[]).push(...response);
  learnFit(st, res.order.task, res.order.members, res.def.area !== '실력', !!res.order.duoSync); // 맞는 훈련을 알아 감(#439)
  duoDone(st, R, res.order); // DEC-210 호흡
  recordPractice(st, res.order, res.event.id, R); // 멤버가 고른 연습(T1): 끝낸 연습만
  recordPair(st, res.order.members[0]); // 둘이 정한 연습(T2)
  finishShoot(st, res.order); // 기획 #371 실제로 보낸 사진
  recordTaskDone(st, res, R); // 익숙함 셈 · 오전 기록 · 주간 요청 진행
  recordTask(st, res, R); // 결과 후속 기록(P0-3): 결과가 정해진 뒤 · 화면 해금과 상관없이 한 번
  recordAfterBroadcast(st,R,res.order);
  offDay(st,order);
  if(R.worldMemo.share.includes(res.def.id)&&res.order.members.length<3)for(const id of res.order.members)share(st,id); // 함께한 날(#437)
  const extra=nextPractice(st,order)??follow8(st,order);
  const mended=[...mendRift(st,R,res.def.id,res.order.members),...absenceTask(st,res.def.id,res.order.members)];
  if(extra||mended.length)res.note=[res.note,extra,...mended].filter(Boolean).join('\n');
  recordWork(st,res.def.id); // 끝낸 일의 기록: 끝낸 업무만
  countEvening(st,R,order.task,order.members); // 저녁에 같이 보낸 시간은 그날의 만남 한 번
  hooks.onTask?.(st, res, before, work);
  return res;
}

/**
 * DEC-235: 들어준 급한 일을 그날 일정 전에 처리(하루를 시작할 때, 시작 없이 넘어간 날은 마감 때).
 * 판정 · 효과 · 기록은 업무와 같은 길(completeOrder). 시계와 일정 칸은 쓰지 않고, 건마다 한 번.
 */
export function runUrgent(st: GameState, R: Rules, hooks: Hooks = {}): TaskResult[] {
  if (!st.urgentBooked) return [];
  st.urgentBooked = st.urgentBooked.filter((b) => !b.done || b.day >= st.day); // 지난 날 것은 치움
  const out: TaskResult[] = [];
  for (const b of st.urgentBooked) {
    if (b.done || b.day > st.day) continue;
    b.done = true;
    b.day = st.day;
    const { card } = b;
    if (!card.members.every((id) => st.members.some((m) => m.id === id))) continue; // 그 사이 팀에서 빠짐
    out.push(completeOrder(st, { uid: 'urg-' + card.uid, task: card.task, approach: b.approach, members: [...card.members], minutes: R.hand.urgentMinutes, card: card.uid, urgentHalf: true }, R, hooks));
    const thread=st.chat?.threads.find(t=>t.vars.card===card.uid&&t.vars.story==='tg');
    if(thread)thread.vars.completed=String(st.day);
  }
  return out;
}

/**
 * 게임 시간을 minutes만큼 흘린다. 끝난 업무는 판정 → 사건 반영 → 문턱 사건 검사.
 * 급한 사건이 열려 있으면 멈춘다(남은 분은 버림 — 화면 시계도 멈춤).
 */
export function advance(st: GameState, minutes: number, R: Rules, hooks: Hooks = {}): TaskResult[] {
  const out: TaskResult[] = [];
  let left = minutes;
  while (st.phase === 'running' && st.running && left > 0) {
    if (hasBlocking(st) || dayStop(st) || (st.studio?.started===st.day && st.studio.paused)) break;
    const at8=fieldAt(st);
    const dl = nextDeadline(st);
    const endAbs = st.day * 1440 + st.running.endsAt;
    // 주간표에서 연락을 받으면 건너뛰기와 앱 복귀도 같은 시점에 멈춘다.
    const c=st.studio?.checkIn;
    const stop=c&&c.day===st.day&&!c.answer?c.at:Infinity;
    if(st.minute>=stop)break;
    const shoot=shootStop(st,R); // 기획 #371 촬영이 끝나기 20분 전
    const target = Math.min(endAbs, st.day*1440+at8,dl ?? Infinity, st.day*1440+stop, st.day*1440+shoot);
    const step = Math.max(0, Math.min(target - nowAbs(st), left));
    st.minute += step;
    left -= step;
    doorFanPost(st,R);
    if (dl !== null && nowAbs(st) >= dl) expireDue(st, R, hooks);
    if(c?.day===st.day&&c.cameraRow!==undefined&&c.cameraPlan!==undefined&&!c.answer&&st.minute>=c.at){
      const answer=c.cameraPlan;
      delete c.cameraPlan;
      if(!answerCheckIn(st,R,answer))break;
    }
    if(st.minute>=shoot&&openShoot(st))break;
    if(st.minute>=at8){
      if(openEight(st)||openEight(st,true))break;
    }
    if (st.minute >= st.running.endsAt) {
      const main=st.running.order;
      const orders=trainingOrders(st,main,[main,...(main.alongside??[]).map((x,i)=>({...x,uid:sideUid(main.uid,i),watch:main.watch,concurrent:true}))]);
      const before=out.length;
      for(const order of orders)out.push(completeOrder(st, order, R, hooks));
      const relevant=out.slice(before).filter(x=>!main.duoSync?.video||x.order.duoSync?.video);
      const take=takeAfter(st,main,relevant.length>0&&relevant.every(x=>['success','great'].includes(x.roll.grade)));
      afterPair(st);
      if(!st.queue.length)fiftieth(st);
      if(take?.code.startsWith('L'))publishEight(st,R,take.key,'live');
      else if(take){
        const card=st.results.at(-1);
        if(card?.day===st.day&&take.pair)card.text+='\n'+pitches[take.pair]!.room;
        if(card?.day===st.day)card.text+='\nPULSE에서 공식 글을 쓰면 오늘 촬영본을 고를 수 있다.';
      }
      if (featureOpen(st, 'incident', R)) withRng(st, (rng) => checkIncidents(st, rng, 1, R,orders));
      startNext(st, R);
    }
  }
  return out;
}

/** 남은 큐를 모두 끝냄(개발용 즉시 진행). 급한 사건이 열리면 거기서 멈춤. */
export function finishAll(st: GameState, R: Rules, hooks: Hooks = {}): TaskResult[] {
  return advance(st, 24 * 60, R, hooks);
}

/** 본업(보컬 · 댄스 · 래핑) 평균. 첫 월말 평가 기준(시험값). */
export function skillAverage(st: GameState): number {
  const all = st.members.flatMap((m) => CORE_SKILLS.map((k) => m.skills[k]));
  return all.reduce((a, b) => a + b, 0) / Math.max(1, all.length);
}

/** 밤 회복(endDay와 주간 일정 예상 week-preview.ts가 같은 규칙을 씀). */
export function nightRecovery(st: GameState, R: Rules, F: Pick<Fixture,'dailyRecovery'>): void {
  // 회복: 체력은 하루 단위로 크게, 멘탈 · 의욕은 기준값 쪽으로 천천히(§8-1 속도 차이). 100에 붙지 않게
  // PR #237: 공백기도 하루 모드로 돌므로 밤 회복은 늘 같음
  for (const m of st.members) {
    m.state.stamina = clamp(m.state.stamina + Math.max(0,F.dailyRecovery.stamina-(st.schedule?.day===st.day?st.schedule.fatigue[m.id]??0:0)));
    m.state.mental = clamp(m.state.mental + F.dailyRecovery.mental);
    for (const k of ['mental', 'motivation'] as const) {
      const d = R.stateDrift[k];
      m.state[k] = clamp(m.state[k] + (d.toward - m.state[k]) * d.rate);
    }
  }
  const dr = dormRecovery(st, R); // DEC-129 ④ 숙소 단계만큼 밤 회복 더(공백기 날도)
  if (dr.stamina || dr.mental) for (const m of st.members) {
    m.state.stamina = clamp(m.state.stamina + dr.stamina);
    m.state.mental = clamp(m.state.mental + dr.mental);
  }
}

/** 밤 정산 + 다음 날. 남은 사건 처리 · 회복 · 자연 변동 · 기억 만료 · 꼬리표 · 평가일 · 아침 사건. */
import showRules from '../../config/rules.json';
import {finishShow,offerShow} from './shows';
export function endDay(st: GameState, R: Rules, F: Fixture, hooks: Hooks = {}): void {
  if (st.phase === 'running') return;
  if (st.opening?.stage === 'select' || st.opening?.stage === 'prologue') return; // 프롤로그 · 데뷔조 셀렉 중엔 날짜가 안 감
  pairNight(st, R);
  practiceNight(st); // 화면이 밤을 거치지 않고 넘어간 날
  eveNight(st, R);
  recordWeekGoal(st, R); // DEC-338 금요일의 주간 목표 결과
  if (firstWeekend(st)) { completeStudy(st,R,'am'); completeStudy(st,R,'pm'); }
  runUrgent(st,R,hooks); // DEC-235 일정을 시작하지 않은 날에도 그날 것은 처리
  deliverStory(st,R);
  expireDue(st, R, hooks, true);
  expireConflicts(st,R);
  finishShow(st,R);
  offerShow(st,R); // DEC-221 대표의 공연 제안(글만)
  activityNight(st, R, F); // 활동기: 주간 순위 · 결산 · 다음 컴백 · 연말 시상식(DEC-085)
  teamNight(st, R); // 서브 「분량」 서운함 톡(DEC-095)
  lifeNight(st, R); // 탈퇴 신호 · 기사 대응 흐름 · 명절 운동대회 · 복면 예능(DEC-093)
  memberWorkNight(st, R, F); // PR #238 공백기 멤버 프로듀싱: 씨앗 만료 · 발매 · 음원 수입 · 새 씨앗
  nightRecovery(st, R, F);
  // 녹음 스튜디오에 하루 쓴 시간만큼 남은 녹음 시간을 줄임
  const rec=st.concert?.plan;
  const studio=rec?.recording?Math.min(showRules.showOperations.value.dailyMinutes,rec.recording):0;
  if(rec?.recording)rec.recording-=studio;
  familiarNight(st, R); // DEC-120 익숙함 회복(날짜가 넘어가기 전)
  closeAudience(st,R);
  operationsNight(st,R);
  chargeDaily(st, R); // 회사 고정비 · 레슨(월말 노트북 회사 장부)
  debtNight(st, R); // DEC-128 돈 압박: 마이너스 밤 수 · 대표 경고 · 둘째 단계
  boredomNight(st, R); // DEC-128 멤버 지루함: 연습만 한 날 수 · 의욕 − · 불만 톡
  signpostNight(st, R); // DEC-131 목표 미리 알기: 인기 기록 · 예보 ↓ 대표 알림 · 모의 평가 · 큰 예산 저금
  settleLevels(st);
  recordGrowth(st);
  posterEvening(st, R); // DEC-377 밤 화면을 거치지 않은 날
  settleChat(st);
  st.day += 1;
  closeMonths(st, R.idol.monthDays); // DEC-239 끝난 달은 고정비까지 들어간 잔고로 닫음
  st.mode = modeFor(st, st.day, F, R); // 하루 ↔ 주 전환은 달력으로(DEC-059). 창업 판은 데뷔 전 늘 하루
  asksNight(st, R, F); // DEC-120 주간 요청: 주 끝 정산 · 월요일 새 요청
  decayOneDay(st, st.day, R);
  expireMemories(st, st.day, R);
  pruneMemories(st, st.day, R); // 창 밖 만료 기억은 저장에서 뺌(저장 크기)
  reclassify(st, R);
  thawGuardWeekly(st, R); // DEC-164 G1
  rollRelSnap(st, R, F); // U7 주 시작 공개 값 보관(관계 지도 ↑↓)
  evaluateTags(st, st.day, R);
  st.queue = [];
  st.running = null;
  st.minute = R.dayStartMinute;
  st.phase = 'morning';
  deliverFollowups(st);
  const cp = st.checkpoint;
  if (st.opening) {
    const lines = openingNight(st, R, F); // 창업 판: 월말 두 번 + 데뷔 평가(DEC-077)
    if (lines.length) hooks.onOpening?.(st, lines);
  } else if (!cp.done && st.day >= cp.day) {
    const avg = skillAverage(st);
    const target = F.checkpoint.skillTarget;
    cp.done = true;
    cp.result = `${avg >= target ? '통과' : '미달'} — 멤버 본업 평균 ${points(avg, R)} / 기준 ${points(target, R)}`;
  }
  // 아이돌 유형 월말 판정(DEC-074). 첫 월말 = 27일째(첫 월말 평가와 같은 날)
  if (st.day % R.idol.monthDays === R.idol.monthDays - 1) {
    const changes = evaluateMonth(st, R);
    if (changes.length) hooks.onIdol?.(st, changes);
    const rep = buildMonthReport(st, R, changes); // 월말 노트북(con-05-opening §4)
    if (rep) hooks.onMonth?.(st, rep);
  }
  dormNotice(st, R); // DEC-129 ④ 숙소 유지비를 못 내 내려갔으면 대표 LINK 한 번
  if (!firstWeekend(st) && featureOpen(st, 'incident', R)) withRng(st, (rng) => checkIncidents(st, rng, 1, R)); // PR #237: 공백기도 같은 하루 사건
  recordMorning(st,R);
  pairMonday(st,R); // 둘이 정한 연습(T2): 같은 주에 겹치면 짝이 먼저
  practiceMonday(st,R); // 멤버가 고른 연습(T1): 월요일에 한 사람
  deliverStory(st,R);
  deliverEvents(st,R);
}

/**
 * 여러 날을 한 번에(공백기 주 = 7). 날마다 그날 사건을 먼저 반영하고 정산.
 * eventsByDay[i]는 i번째 날(시작 day + i)의 사건들.
 */
export function advanceDays(st: GameState, n: number, R: Rules, F: Fixture, eventsByDay: GameEvent[][] = []): void {
  for (let i = 0; i < n; i++) {
    for (const ev of eventsByDay[i] ?? []) applyEvent(st, ev, R);
    if (st.phase === 'running') { finishAll(st, R); expireDue(st, R, {}, true); finishAll(st, R); }
    if (st.phase === 'running') { st.queue = []; st.running = null; st.phase = 'night'; }
    endDay(st, R, F);
  }
}

export type { TaskOrder };
