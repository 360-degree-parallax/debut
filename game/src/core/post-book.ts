// POST 답장(DEC-200): 제안 한 건을 「이번 주 금요일 여유 칸」이나 「다음 주 칸」에 잡는다.
// 방식 두 가지(안전하게 · 욕심내기)는 data/tasks.json approaches에서 고름 — 새 수치 없음. 돈 · 인기는 「잘되면」 받을 값(정산 · 미리 보기).
// 성공 가능성 · 숨김 값은 읽지 않음. 화면 · 브라우저 API 없음.
import { crowdBand, crowdGain } from './crowd';
import { adjustPopularity } from './recognition-state';
import { cardOf, cardTitle, previewOrder } from './hand';
import type { GameState } from './model';
import { settleOf } from './offer-card';
import { bookedUids, offerCards, PT } from './post';
import { ensurePost, noteCard, reservedDays } from './post-state';
import type { Rules } from './config';
import { draft, initialCalendar, jobCost, proposals, type Job } from './studio';
import { approachOpen, taskDef } from './tasks';
import { finishTodo } from './todo';
import { render } from '../text/josa';

export type SlotId = 'fr' | 'n0' | 'n1' | 'n2' | 'n3' | 'n4';
export interface BookSlot { id: SlotId; day: number }
const fill = (tpl: string, vars: Record<string, string>) => render(tpl, vars) ?? tpl;

function baseJob(s: GameState, R: Rules, uid: string): Job | null {
  const card = cardOf(s, uid);
  if (!card || !offerCards(s).some((c) => c.uid === uid)) return null;
  const status = s.post?.cases[uid]?.status;
  if (status === 'booked' || status === 'declined' || bookedUids(s).has(uid)) return null;
  return proposals(s, R).find((p) => p.job.card === uid)?.job ?? null;
}

/** 고를 수 있는 날. 이번 주 금요일(아직 금요일 전이고 칸이 비었을 때) · 다음 주 월~금의 빈 날(하루씩). */
export function bookSlots(s: GameState, R: Rules, uid: string): BookSlot[] {
  const job = baseJob(s, R, uid);
  if (!job) return [];
  if (s.company.balance - jobCost(s, job, R) < R.support.minBalance && jobCost(s, job, R) > 0) return [];
  const week = Math.floor(s.day / 7), taken = new Set(reservedDays(s).values());
  const out: BookSlot[] = [];
  const w = s.studio;
  if (w?.week === week && s.day % 7 < 4 && !w.calendar[4] && !w.afternoons?.[4] && !taken.has(week * 7 + 4)) out.push({ id: 'fr', day: week * 7 + 4 });
  const fixed = initialCalendar(s, R, week + 1);
  for (let d = 0; d < 5; d++)
    if (!fixed[d] && !taken.has((week + 1) * 7 + d)) out.push({ id: `n${d}` as SlotId, day: (week + 1) * 7 + d });
  return out;
}

export interface ReplyDraft {
  approach: string;
  tone: 'safe' | 'bold';
  /** 답장에 쓰는 말 = 방식 이름 */
  label: string;
  /** 잘되면 회사에 남는 돈(원). 정산이 미정이면 null */
  money: number | null;
  /** 잘되면 오르는 그룹 인기. 크기를 알 수 없거나 없으면 null */
  popularity: number | null;
}
function values(s: GameState, R: Rules, job: Job): Pick<ReplyDraft, 'money' | 'popularity'> {
  const st = settleOf(s, job, R);
  const pop = previewOrder(s, job, R)?.effects.find((e) => e.key === 'popularity' && e.who === 'group');
  return {
    money: st.kind === 'unknown' || st.kind === 'none' ? null : st.netHi,
    popularity: pop && pop.exact && pop.hi > 0 ? crowdGain(s.group.popularity, adjustPopularity(s, R, crowdBand(pop.hi, R)), 'popularity', R) : null,
  };
}

/** 답장 초안 1~2장. 첫 장 = 지금 엔진이 고르는 방식, 둘째 장 = 열려 있는 방식 중 잘되면 더 받는 것(있을 때만). */
export function replyDrafts(s: GameState, R: Rules, uid: string): ReplyDraft[] {
  const job = baseJob(s, R, uid);
  const def = job && taskDef(job.task);
  if (!job || !def) return [];
  const make = (approach: string, tone: ReplyDraft['tone']): ReplyDraft =>
    ({ approach, tone, label: def.approaches.find((a) => a.id === approach)?.label ?? '', ...values(s, R, { ...job, approach }) });
  const safe = make(job.approach, 'safe');
  const gain = (d: ReplyDraft) => [d.money ?? 0, d.popularity ?? 0] as const;
  const [m0, p0] = gain(safe);
  const bold = def.approaches
    .filter((a) => a.id !== job.approach && approachOpen(s, a, R))
    .map((a) => make(a.id, 'bold'))
    .filter((d) => { const [m, p] = gain(d); return m >= m0 && p >= p0 && (m > m0 || p > p0); })
    .sort((a, b) => (b.money ?? 0) - (a.money ?? 0) || (b.popularity ?? 0) - (a.popularity ?? 0))[0];
  return bold ? [safe, bold] : [safe];
}

/** 이미 잡아 둔 제안의 날 · 잘되면 받을 값(다시 열었을 때도 같은 확정 메일을 보여 줌). */
export function bookedView(s: GameState, R: Rules, uid: string): { slot: SlotId; money: number | null; popularity: number | null } | null {
  const slot = s.post?.cases[uid]?.slot, card = cardOf(s, uid);
  if (!slot || !card) return null;
  const week = Math.floor(slot.day / 7), d = slot.day % 7;
  const id: SlotId = week === Math.floor(s.day / 7) ? 'fr' : `n${d}` as SlotId;
  return { slot: id, ...values(s, R, { task: card.task, approach: slot.approach, members: [...card.members], card: uid }) };
}

export type Booked = { ok: true; day: number } | { ok: false; error: string };
/** 답장 확정: 검사를 모두 통과했을 때만 기록 · 일정표를 한 번에 바꿈. 같은 제안을 두 번 확정할 수 없음. */
export function bookOffer(s: GameState, R: Rules, uid: string, slot: SlotId, approach: string, when: string): Booked {
  const target = bookSlots(s, R, uid).find((x) => x.id === slot);
  if (!target) return { ok: false, error: PT.detail.gone };
  if (!replyDrafts(s, R, uid).some((d) => d.approach === approach)) return { ok: false, error: PT.detail.gone };
  const card = cardOf(s, uid)!, job = baseJob(s, R, uid)!;
  noteCard(s, card, cardTitle(card));
  const rec = ensurePost(s).cases[uid]!;
  card.expires = Math.max(card.expires, target.day);
  rec.expires = card.expires;
  rec.status = 'booked';
  rec.read = true;
  rec.slot = { day: target.day, approach };
  const at = { day: s.day, minute: s.minute };
  rec.replies.push(
    { kind: 'accept', ...at, text: fill(PT.reply.accept, { 제목: rec.title, 일정: when }) },
    { kind: 'confirm', ...at, text: fill(PT.reply.confirm, { 제목: rec.title }) },
  );
  finishTodo(s, `post:${uid}`);
  if (Math.floor(target.day / 7) === Math.floor(s.day / 7)) {
    const w = s.studio ?? draft(s, R);
    const entry = { ...job, approach, half: 'am' as const };
    w.calendar[target.day % 7] = entry;
    if (w.plan) w.plan.edits.push({ slot: `${target.day % 7}-am`, before: [], after: [entry], day: s.day });
    s.studio = w;
  }
  return { ok: true, day: target.day };
}
