// 기획 #371 M2: 메일로 잡은 화보 촬영이 끝나기 20분 전의 한 사건 · 실제로 보낸 사진 기록 · 같은 제작팀의 다음 의뢰에서 쓰는 준비 하나.
// 새 상태 칸을 따로 만들지 않는다: 사건은 incidents.ts(급한 현장 사건)에, 기록은 그 제안의 POST 기록(PostCase, 건 ID = 카드 uid)에 남는다.
// 제작팀 표(partner)는 카드가 처음 만들어질 때만 붙는다. 옛 메일 · 보낸 이 이름으로 추정하지 않는다.
// 보수 · 단골 등급 · 판정은 읽지도 바꾸지도 않는다(recognition-state.ts · tasks.ts 그대로). 화면 · 브라우저 API 없음.
import { RULES } from './config';
import { note } from './story-mark';
import data from '../../data/shoot-partner.json';
import type { Rules } from './config';
import { applyEvent } from './events';
import { buildEvent } from './effects';
import { featureOpen } from './opening';
import { forceIncident, incidentDef, openIncidents, type IncidentOption } from './incidents';
import type { GameState, Incident, PostCase, TaskOrder } from './model';
import { endOfDay } from './week-grid';
import { render } from '../text/josa';

export const SP = data;
export type ShootFormat = 'pair' | 'solo' | 'group';
export const SHOOT_ID = data.incident;
const TEAM = ['T01', 'T02', 'T03', 'T20'];
const COST = () => -(incidentDef(SHOOT_ID)?.options.find((o) => o.id === 'solo')?.effects?.['co.balance'] ?? 0);

const caseOf = (s: GameState, uid: string | undefined): PostCase | undefined => uid ? s.post?.cases[uid] : undefined;
const teamHere = (s: GameState) => s.members.length === TEAM.length && TEAM.every((id) => s.members.some((m) => m.id === id));

/** 새 제안 카드에 붙일 제작팀 표. 다섯째 주부터, 첫 팀 네 명, 정해 둔 화보 정의 한 줄에만. */
export const partnerFor = (s: GameState, R: Rules, task: string, reason: string): string | undefined =>
  s.day >= R.post.partner.firstDay && teamHere(s) && task === data.task && reason === data.reason ? data.partner : undefined;

// ── 연장이 되나 ───────────────────────────────────────────
export interface ExtendBlock { hide: boolean; why: string }
/** 지금 촬영을 늘릴 수 없는 이유(없으면 null). 뒤 일정이 바로 붙었거나 스튜디오 · 하루가 끝나면 선택 자체를 숨긴다. */
export function extendBlock(s: GameState, R: Rules): ExtendBlock | null {
  const P = R.post.partner, run = s.running;
  if (!run) return { hide: true, why: '' };
  const next = s.queue[0];
  const gap = next ? (s.studio?.started === s.day ? s.studio.starts?.[next.uid] ?? run.endsAt : run.endsAt) - run.endsAt : Infinity;
  if (gap <= 0 || run.endsAt + P.extendMinutes > P.closes || endOfDay(s, R) + (gap === Infinity ? P.extendMinutes : 0) > R.dayStartMinute + R.workdayMinutes) return { hide: true, why: '' };
  if (gap < P.extendMinutes) return { hide: false, why: render(data.block.next, { n: String(gap) }) ?? '' };
  if (s.company.balance - COST() < R.support.minBalance) return { hide: false, why: data.block.money };
  return null;
}
/** 사건 선택지가 막혔나. 이 사건이 아닌 선택지는 늘 null(기존 규칙대로). */
export const optionBlock = (s: GameState, o: IncidentOption, R: Rules): ExtendBlock | null => o.extend ? extendBlock(s, R) : null;

// ── 사건 ─────────────────────────────────────────────────
/** 지금 진행 중인 촬영을 멈출 시각(분). 조건이 안 맞으면 Infinity. */
export function shootStop(s: GameState, R: Rules): number {
  const run = s.running, P = R.post.partner;
  if (!run || run.order.task !== data.task || run.order.concurrent || run.order.alongside?.length) return Infinity;
  const rec = caseOf(s, run.order.card);
  if (!rec || rec.partner !== data.partner || rec.shoot || s.day < P.firstDay || !teamHere(s) || !featureOpen(s, 'incident', R)) return Infinity;
  if (run.order.members.length && run.order.members.length !== TEAM.length) return Infinity;
  // 다음 의뢰 준비를 이미 쓴 촬영은 그 준비대로 찍는다
  if (rec.prep?.used) return Infinity;
  // 그날의 다른 급한 일 · 연습 연락이 먼저. 같은 문제는 한 시즌(def.cooldown)에 한 번
  if (s.studio?.checkIn?.day === s.day || openIncidents(s).length || (s.cooldown[SHOOT_ID + ':'] ?? -1) > s.day) return Infinity;
  const at = run.endsAt - P.before;
  return at > run.startedAt && s.minute <= at ? at : Infinity;
}
export function openShoot(s: GameState): Incident | null {
  const uid = s.running?.order.card;
  const inc = uid ? forceIncident(s, SHOOT_ID, []) : null;
  if (inc && uid) inc.offer = uid;
  return inc;
}
/** 고른 순간 한 번(incidents.settle). 시간은 여기서, 돈은 선택지 효과(사건 uid + 선택지 id로 한 번만)로 나간다. */
export function shootChosen(s: GameState, inc: Incident, opt: string, auto: boolean, R: Rules): void {
  const rec = caseOf(s, inc.offer);
  if (inc.id !== SHOOT_ID || !rec || rec.shoot) return;
  rec.shoot = { format: opt as ShootFormat, by: auto ? 'auto' : 'manager', ...(opt === 'solo' ? { fee: COST() } : {}) };
  const run = s.running;
  if (opt === 'solo' && run?.order.card === rec.uid) run.endsAt += R.post.partner.extendMinutes;
}

// ── 다음 의뢰의 준비 ──────────────────────────────────────
const cases = (s: GameState) => Object.values(s.post?.cases ?? {});
/** 이 제작팀에 실제로 보낸 가장 최근 사진 가운데, 매니저가 고른 형식이 있고 아직 다음 의뢰에 쓰지 않은 것. */
function lastDelivery(s: GameState, partner: string, before: number): PostCase | undefined {
  const last = cases(s).filter((c) => c.partner === partner && c.shoot?.done !== undefined && c.shoot.done < before).sort((a, b) => b.shoot!.done! - a.shoot!.done!)[0];
  return last?.shoot!.by === 'manager' && !last.shoot!.usedBy ? last : undefined;
}
/** 이 제안이 쓸 수 있는 지난 납품. 같은 기록을 두 제안이 노리면 먼저 온 제안 것. */
export function followOf(s: GameState, uid: string): PostCase | undefined {
  const rec = caseOf(s, uid);
  if (rec?.prep?.used) return caseOf(s, rec.prep.from);
  if (!rec?.partner || rec.shoot?.done !== undefined) return;
  if (rec.status === 'declined' || rec.status === 'expired') return;
  const from = lastDelivery(s, rec.partner, rec.day);
  if (!from) return;
  const rival = cases(s).filter((c) => c.partner === rec.partner && c.day > from.shoot!.done! && c.status !== 'declined' && c.status !== 'expired' && !c.shoot)
    .sort((a, b) => a.day - b.day || (a.uid < b.uid ? -1 : 1))[0];
  return rival?.uid === uid ? from : undefined;
}
/** 답을 기다리는 제안의 메일이 무엇을 말했는지 적어 둠(syncPost). 거절 · 만료 · 완료 뒤에도 같은 글로 보이게. */
export function markAsk(s: GameState): void {
  for (const c of cases(s)) { const f = c.partner && !c.shoot ? followOf(s, c.uid)?.shoot?.format : undefined; if (f) c.ask = f; }
}
/** 고를 수 있는 준비 값. 두 조는 먼저 찍을 두 사람, 나머지는 켜기 하나. */
export function prepPicks(format: ShootFormat): string[] {
  return format === 'pair' ? TEAM.flatMap((a, i) => TEAM.slice(i + 1).map((b) => a + '+' + b)) : ['on'];
}
/** 준비를 고름(다시 누르면 뺌). 촬영이 시작될 때까지 바꿀 수 있고, 고른 것만으로는 지난 기록을 쓰지 않는다. */
export function setPrep(s: GameState, uid: string, pick: string | null): boolean {
  const rec = caseOf(s, uid), from = followOf(s, uid);
  if (!rec || !from || rec.prep?.used || s.running?.order.card === uid) return false;
  if (pick === null || rec.prep?.pick === pick) { delete rec.prep; note(s, RULES, 'SHOOT/next', 'plain', from.shoot!.format); note(s, RULES, 'SHOOT/next'); return true; }
  if (!prepPicks(from.shoot!.format).includes(pick)) return false;
  rec.prep = { from: from.uid, pick };
  note(s, RULES, 'SHOOT/next', 'prep', from.shoot!.format); note(s, RULES, 'SHOOT/next');
  return true;
}
/** 촬영이 실제로 시작된 순간(day.startNext). 여기서만 지난 기록을 쓴 것으로 한다. 개인 지면은 시간과 돈이 될 때만. */
export function startShoot(s: GameState, R: Rules): void {
  const run = s.running, rec = caseOf(s, run?.order.card);
  if (!run || !rec?.prep || rec.prep.used || rec.shoot) return;
  const from = followOf(s, rec.uid);
  if (!from || from.uid !== rec.prep.from) { delete rec.prep; return; }
  const format = from.shoot!.format;
  if (format === 'solo') {
    if (extendBlock(s, R)) return;
    applyEvent(s, buildEvent(s, { id: 'shoot-prep:' + rec.uid, day: s.day, minute: s.minute, kind: SHOOT_ID }, { 'co.balance': -COST() }, { members: [], scale: 1 }, R), R);
    run.endsAt += R.post.partner.extendMinutes;
  }
  rec.prep.used = true;
  from.shoot!.usedBy = rec.uid;
  rec.shoot = { format, by: 'manager', ...(format === 'solo' ? { fee: COST() } : {}) };
}

/** 개인 지면을 예약한 제안이 촬영 날 더 쓰는 돈(주간 잔고 검사 · 비교 화면이 같이 봄). */
export const prepCost = (s: GameState, uid: string): number => caseOf(s, uid)?.prep && !caseOf(s, uid)!.prep!.used && followOf(s, uid)?.shoot?.format === 'solo' ? COST() : 0;

/** 촬영이 끝난 순간(day.completeOrder): 실제로 보낸 사진과 날. 고른 것이 없으면 계약에 있는 단체 한 장. */
export function finishShoot(s: GameState, order: TaskOrder): void {
  const rec = order.concurrent ? undefined : caseOf(s, order.card);
  if (!rec?.partner || order.task !== data.task || rec.shoot?.done !== undefined) return;
  rec.shoot = { ...(rec.shoot ?? { format: 'group', by: 'auto' }), done: s.day };
}

// ── 화면에 내는 글 ────────────────────────────────────────
export interface ShootView { mail: string | null; follow: ShootFormat | null; pick: string | null; locked: boolean; done: string | null; /** 두 조 준비로 찍었을 때 먼저 찍은 두 사람 id */ first: string[]; cost: number; minutes: number }
export function shootView(s: GameState, R: Rules, uid: string): ShootView | null {
  const card = s.hand?.cards.find((c) => c.uid === uid), rec = caseOf(s, uid);
  if (!(rec?.partner ?? card?.partner)) return null;
  const follow = followOf(s, uid)?.shoot?.format ?? null, sh = rec?.shoot;
  const ask = follow ?? rec?.ask;
  return {
    mail: ask ? data.mail[ask] : null, follow, pick: rec?.prep?.pick ?? null, locked: !!rec?.prep?.used || s.running?.order.card === uid || !!sh,
    done: sh?.done === undefined ? null : sh.by === 'auto' ? data.done.auto : sh.format === 'pair' && rec?.prep?.used ? data.done.pairPrep : data.done[sh.format],
    first: sh?.format === 'pair' && rec?.prep?.used ? rec.prep.pick.split('+') : [], cost: COST(), minutes: R.post.partner.extendMinutes,
  };
}
