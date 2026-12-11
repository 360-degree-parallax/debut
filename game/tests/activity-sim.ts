// 활동기 자동 진행(시험 전용). 빠른 시작 판(시험 달력: 컴백 28일째)을 손패 하루로 돌린다.
// 남는 칸: 체력이 낮으면 쉬게 하기, 아니면 손패 카드 하나(있으면) · 연습 맡기기. 급한 사건은 첫 선택지(열린 것)로 답한다.
// 공백기(주 모드)는 빈 계획으로 한 주씩. 엔진 난수(st.rng)만 쓰므로 시드가 같으면 같은 판.
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay, finishAll } from '../src/core/day';
import { ensureHand, placeCard, placeFixed, slotTakenByIncident, startHandDay, SLOTS } from '../src/core/hand';
import { chooseIncident, incidentDef, openIncidents, optionOpen } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { closeNotebook, openReport } from '../src/core/notebook';
import { Rng } from '../src/core/rng';
import { newGame } from '../src/core/setup';
import { continueWeek, ensureWeek, nextWeek, startWeek, chooseOffIncident, offIncidentDef } from '../src/core/week';

function answer(st: GameState, all = false) {
  for (const inc of openIncidents(st).filter((i) => all || i.blocking)) {
    const opt = incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!;
    const rng = new Rng(st.rng);
    chooseIncident(st, inc.uid, opt.id, rng, R);
    st.rng = rng.state;
  }
}

/** 하루(손패 모드). */
export function playDay(st: GameState): void {
  ensureHand(st, R);
  const h = st.hand!;
  for (const slot of SLOTS) {
    if (h.slots[slot]) continue; // 고정 일정
    const tired = st.members.some((m) => m.state.stamina < 40);
    const card = h.cards.find((c) => !Object.values(h.slots).some((p) => p?.type === 'card' && p.card === c.uid));
    if (tired) placeFixed(st, slot, { type: 'rest', approach: 'dorm', member: null });
    else if (card && slot === 'pm') placeCard(st, slot, card.uid, R);
    else placeFixed(st, slot, { type: 'practice' });
  }
  startHandDay(st, R);
  for (let g = 0; g < 20 && st.phase === 'running'; g++) { finishAll(st, R); slotTakenByIncident(st, R); answer(st); }
  answer(st, true);
  endDay(st, R, F);
  if (openReport(st)) closeNotebook(st, R);
}

/** 공백기 한 주(빈 계획). */
function playWeek(st: GameState): void {
  ensureWeek(st, R, F);
  const w = st.week;
  if (!w) return;
  if (w.phase === 'plan') { startWeek(st, R, true); continueWeek(st, R, F); }
  for (let g = 0; g < 5 && st.week?.phase === 'paused'; g++) {
    const inc = st.week.incidents.find((i) => i.uid === st.week!.pending)!;
    chooseOffIncident(st, inc.uid, offIncidentDef(inc.id)!.options[0]!.id, R);
    continueWeek(st, R, F);
  }
  if (openReport(st)) closeNotebook(st, R);
  if (st.week?.phase === 'summary') nextWeek(st, R, F);
  if (st.week && st.week.phase === 'summary') st.week = null;
}

/** until 날까지 진행. 손패 하루 · 공백기 주를 알아서 고름. */
export function playUntil(st: GameState, until: number): void {
  for (let g = 0; g < until * 2 && st.day < until; g++) {
    if (st.mode === 'offseason') { const d = st.day; playWeek(st); if (st.day === d) { st.week = null; endDay(st, R, F); } }
    else { if (st.week) st.week = null; playDay(st); }
  }
}

export function quickGame(seed: number): GameState {
  const st = newGame(seed, F.memberIds, R, F);
  return st;
}
