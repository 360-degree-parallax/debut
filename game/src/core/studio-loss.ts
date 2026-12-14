import {dayJobs,replaceJob,timetable} from './week-grid';
// 주간표 일정을 바꾸거나 뺄 때 잃는 것 미리 보기(아이디어: 07-ideation/ux-2026-12-14/DEBUT-week-handoff.md 「변경 계산」).
// 값은 모두 실제 상태에서: 잡혀 있던 비용(jobCost) · 예정된 성장(previewOrder) · 이번 주 목표 달성 계획(weeklyProgress) · 홍보 가능일 · 팬 행사 재개최 · 제안 기한.
// 이 엔진에서는 예약한 일정에 돈 · 기력이 먼저 나가지 않으므로(실행하는 날 정산) 「이미 낸 비용」은 0이고 줄에서 그렇게 말한다.
// 화면 · DOM 없음. 글 틀은 화면이 data/studio-week-ui.json으로 붙인다(여기서는 id + 값만). 숨김 값은 읽지 않는다.
import text from '../../data/studio.json';
import type { Rules } from './config';
import { FAN_TASK, fanBlock, type FanId } from './dorm';
import { SKILL_LABEL } from './labels';
import type { GameState } from './model';
import { jobCost, energyCost, participants, proposals, weeklyProgress, type Job, type StudioState } from './studio';
import { previewOrder } from './hand';
import { taskDef } from './tasks';

export type LossId = 'gone' | 'grow' | 'paid' | 'cost' | 'costNew' | 'energyNew' | 'same' | 'goal' | 'promo' | 'fan' | 'offer';
export interface LossLine { id: LossId; tone: 'lose' | 'keep' | 'info'; vars: Record<string, string | number> }
export interface LossView { lines: LossLine[]; /** 잃는 게 하나라도 있나(tone이 lose인 줄) */ any: boolean }

/** 이번 주 달력 + 이미 마친 기록으로 만든 가짜 기록 줄(날짜순). 목표 달성 계획 비교용. */
function planned(w:StudioState):StudioState{
  const extra:StudioState['receipts']=[];
  for(let d=w.day-w.week*7;d<7;d++){
    for(const j of dayJobs(w,d))extra.push({parallel:{},minutes:0,id:'plan'+extra.length,day:w.week*7+d,title:'',approach:j.approach,grade:'success',task:j.task,members:j.members,note:''});
  }
  return {...w,receipts:[...w.receipts,...extra]};
}

/**
 * from을 to로 바꾸거나(to = Job) 뺄 때(to = null) 잃는 것.
 * day = 주간표 칸(0~6)이면 달력 일정, 없으면 오늘 일정(draft jobs) 한 줄.
 */
export function changeLoss(s: GameState, w: StudioState, R: Rules, from: Job, to: Job | null, day?: number, candidate?: StudioState): LossView {
  const lines: LossLine[] = [];
  const names = participants(s, from).map((id) => s.members.find((m) => m.id === id)?.name ?? '').filter(Boolean);
  const who = names.length >= s.members.length && s.members.length > 1 ? '전원' : names.join(' · ');
  lines.push({ id: 'gone', tone: 'lose', vars: { 일정: taskDef(from.task)?.name ?? from.task, 대상: who } });

  const pv = taskDef(from.task) ? previewOrder(s, from, R) : null;
  if (pv?.grows.length) lines.push({ id: 'grow', tone: 'lose', vars: { 축: pv.grows.map((g) => SKILL_LABEL[g]).join(' · ') } });

  // 돈 · 기력: 예약은 실행하는 날 정산 → 아직 나간 것 없음. 새 일정이 비용을 새로 잡으면 알림.
  lines.push({ id: 'paid', tone: 'keep', vars: {} });
  const oldCost = jobCost(s, from, R);
  if (oldCost > 0) lines.push({ id: 'cost', tone: 'keep', vars: { n: oldCost } });
  if (to) {
    const nc = jobCost(s, to, R);
    if (nc > 0) lines.push({ id: 'costNew', tone: 'info', vars: { n: nc } });
    const ne = energyCost(s, [to], R);
    if (ne > 0) lines.push({ id: 'energyNew', tone: 'info', vars: { n: ne } });
  }

  if (day !== undefined) {
    // 달력만 비교하는 호출에서는 저장하지 않은 오늘의 자동 추천을 제외한다.
    if(!candidate && day!==s.day%7 && !s.studio && !w.plan)w={...w,jobs:[]};
    // 이번 주 같은 일정(달력 + 이미 마친 것)이 몇 번에서 몇 번으로
    const row=timetable(dayJobs(w,day),R).find(x=>x.job===from || (x.job.half===from.half && x.job.task===from.task));
    const next=candidate??replaceJob(w,day,row?.half??from.half??'am',row?.index??0,to,R);
    const count=(plan:StudioState)=>planned(plan).receipts.filter(r=>r.task===from.task&&r.approach===from.approach).length;
    const had=count(w),now=count(next);
    if (had !== now) lines.push({ id: 'same', tone: 'lose', vars: { A: had, B: now } });
    // 이번 주 목표: 계획대로면 채우는데 바꾸면 못 채우게 되나(weeklyProgress를 계획 기록으로 두 번 계산)
    if (w.goal >= 0 && weeklyProgress(planned(w)).reached && !weeklyProgress(planned(next)).reached) {
      lines.push({ id: 'goal', tone: 'lose', vars: { 이름: goalName(w.goal) } });
    }
    // 첫 주 홍보 일: 다시 넣을 수 있는 날
    const P = R.signpost.tutPromo;
    if (w.week === 0 && from.task === P.task && from.approach === P.approach) {
      const abs = w.week * 7 + day;
      const n = P.days.filter((x) => x !== abs && x > s.day && !w.calendar[x]).length;
      lines.push({ id: 'promo', tone: n ? 'info' : 'lose', vars: { n } });
    }
    if (from.task === FAN_TASK) {
      lines.push({ id: 'fan', tone: 'info', vars: { 결과: fanBlock(s, from.approach as FanId, R) } });
    }
  } else if (from.card) {
    const o = proposals(s, R).find((x) => x.job.card === from.card);
    if (o) lines.push({ id: 'offer', tone: 'lose', vars: { n: o.days } });
  }
  return { lines, any: lines.some((l) => l.tone === 'lose') };
}

const goalName = (g: number): string => (text.goals as string[])[g] ?? '';
