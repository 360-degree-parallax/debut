// DEC-237 1주차 검사 공통: 첫날을 마친 새 판 → 월요일 편성 → 하루씩 → 금요일 퇴근길 → 2주차 월요일.
import { expect } from 'vitest';
import { act, enterMain, F, newStoryGame, R } from '../src/game';
import { beginTutorialB } from '../src/core/tutorial-b';
import { draft } from '../src/core/studio';
import { assignBlock } from '../src/core/week-blocks';
import { recommendWeek } from '../src/core/week-recommend';
import { confirmWeek } from '../src/core/week-plan';
import { chooseMission, needsSlate, prepareMissions, recommendMission } from '../src/core/mission-flow';
import { needsChoice } from '../src/core/week-auto';
import { seedFirstDuo, syncLights, markLitSeen, lightsView } from '../src/core/first-week-lights';
import { tutPick } from '../src/core/tutscene';
import { incidentDef } from '../src/core/incidents';
import { declineCall } from '../src/core/chat';
import { answerWeekend, weekendInvite } from '../src/core/weekend';
import { advanceBye, answerStay, byeScenes, finishBye, startBye } from '../src/core/friday-bye';
import type { GameState } from '../src/core/model';

/** 첫날 소개를 마치고 월요일 편성 앞에 선 새 판 */
export function monday(seed = 12345): GameState {
  const s = newStoryGame(seed);
  act.tut.nameManager(s, '한결'); act.tut.gender(s, 'm'); act.tut.choose(s, 'd1.pro-b', 'nerve'); act.tut.finishPrologue(s);
  beginTutorialB(s, F); act.t4.next(s);
  for (const id of ['d1.door', 'd1.call', 'd1.call-b', 'd1.meet']) act.tut.done(s, id);
  act.t4.nameGroup(s, '여름');
  act.tut.done(s, 'd1.name'); act.tut.done(s, 'd1.named');
  act.tut.choose(s, 'd1.first-practice', 'yes'); act.tut.done(s, 'd1.first-practice'); act.tut.done(s, 'd1.night');
  return enterMain(s);
}

/** 월요일 화면이 하는 일(HomeStudio): 추천 목표 · 불 · 수요일 둘이 추천 */
export function openMonday(s: GameState) {
  if (needsSlate(s, draft(s, R))) {
    prepareMissions(s, R);
    const w = s.studio!, pick = recommendMission(s, w, R);
    if (pick && !w.mission?.selected) chooseMission(s, pick, R);
  }
  syncLights(s, R);
  seedFirstDuo(s, R);
}

export function confirm(s: GameState, picks?: string[]) {
  let w = draft(s, R);
  if (picks) picks.forEach((id, b) => { const r = assignBlock(s, w, R, b, id); expect(r.error, id).toBe(''); w = r.next; });
  const filled = recommendWeek(s, w, R, F);
  expect(filled.error).toBe('');
  s.studio = filled.next;
  expect(confirmWeek(s, draft(s, R), R, { daily: true })).toBe(true);
}

/** 멈춘 곳의 장면 · 전화 · 급한 일을 넘김. 화면에서 반드시 거치는 것만 */
export function answerStops(s: GameState) {
  for (let k = 0; k < 12; k++) {
    if (s.chat?.call) declineCall(s, R);
    if (weekendInvite(s, R)) { answerWeekend(s, R, s.day, false); continue; }
    const v = tutPick(s, R, s.phase === 'night' ? 'night' : 'morning');
    if (v) {
      if (v.choice && !v.choice.picked) act.tut.choose(s, v.id, v.choice.options[0]!.id);
      act.tut.done(s, v.id);
      continue;
    }
    const inc = s.incidents.find((x) => x.status === 'open' && (x.blocking || s.phase === 'running' || needsChoice(s, R) === 'incident'));
    if (inc) { for (const o of incidentDef(inc.id)!.options) if (act.choose(s, inc.uid, o.id)) break; continue; }

    if (s.chat?.threads.some((t) => t.id === 'fw.junhee' && t.status === 'wait')) { act.chat.decline(s); continue; }
    return;
  }
}

/** 확정 뒤 day의 밤까지. each는 하루의 밤마다 한 번(그날 할 일) */
export function toNight(s: GameState, day: number, each: (s: GameState) => void = () => {}) {
  for (let i = 0; i < 40; i++) {
    syncLights(s, R);
    if (lightsView(s, R)?.kind === 'lit') markLitSeen(s);
    if (s.phase === 'night' && !needsChoice(s, R)) {
      each(s); syncLights(s, R);
      if (lightsView(s, R)?.kind === 'lit') markLitSeen(s);
      if (s.day >= day) return;
      act.week.next(s, s.day);
      continue;
    }
    if (needsChoice(s, R) || s.phase === 'running') { answerStops(s); if (s.phase === 'night') continue; }
    act.week.run(s);
  }
  throw new Error(`${day}일 밤에 못 감: day ${s.day} ${s.phase} ${needsChoice(s, R)} ${JSON.stringify(s.incidents.filter(x=>x.status==='open').map(x=>[x.id,x.blocking]))} check ${JSON.stringify(s.studio?.checkIn)} call ${s.chat?.call?.status}`);
}

export function walkBye(s: GameState) {
  if (!s.fridayBye || s.fridayBye.week !== Math.floor(s.day / 7)) expect(startBye(s, R)).toBe(true);
  for (;;) {
    const b = s.fridayBye!, k = byeScenes(b)[b.at]!.kind;
    if (b.at === byeScenes(b).length - 1) break;
    if (k === 'stay') answerStay(s, R, 0);
    advanceBye(s, b.at);
  }
  finishBye(s);
}

/** 금요일 밤 → 주말 → 2주차 월요일 아침 */
export function weekend(s: GameState) {
  for (let i = 0; i < 40 && !(s.day >= 7 && s.phase === 'morning'); i++) {
    if (needsChoice(s, R)) answerStops(s);
    if (s.day === 4 && s.phase === 'night') { act.week.next(s, 4); if (s.day === 4) act.endDay(s); continue; }
    const before = `${s.day}:${s.phase}`;
    act.endDay(s);
    if (before === `${s.day}:${s.phase}`) { answerStops(s); s.phase = 'night'; act.endDay(s); }
  }
}
export { act, enterMain, R };
