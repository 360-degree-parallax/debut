// 주간표 「들어온 일」 픽셀 제안 카드의 글 · 값(순수 함수, 화면 · 브라우저 API 없음).
// 새 숫자를 만들지 않는다: 돈은 미리 보기(previewOrder)와 jobCost, 매니저 경험은 tasks.xpRange, 멤버 성장은 축 이름만(양은 숨김 값).
import text from '../../data/offer-card.json';
import { SKILL_LABEL } from './labels';
import { SKILL_NAME } from './manager';
import { previewOrder } from './hand';
import { approachOf, taskDef, xpRange, type TaskPreview } from './tasks';
import { jobCost, participants, type Job } from './studio';
import { makeSettle, settleLine, settleDetail, type Settle } from './settle-fmt';
import { render } from '../text/josa';
import type { GameState } from './model';
import type { Rules } from './config';

export const OC = text;
const fill = (tpl: string, vars: Record<string, string>) => render(tpl, vars) ?? tpl;

/** 이 일의 회사 정산 값. 미리 보기 잔고 폭(방식 고정 비용 · 결과별 돈 · 보수 배율이 이미 들어 있음)을 그대로 쓰고,
 *  jobCost가 더 크면(팬 행사처럼 효과 밖 비용) 그 차이만 더 뺀다. 결과와 상관없이 나가는 돈 = 지출, 나머지 = 수입 폭. 같은 돈을 두 번 세지 않음. */
export function settleOf(s: GameState, job: Job, R: Rules): Settle {
  const p = previewOrder(s, job, R);
  if (!p) return makeSettle(false, 0, 0, 0);
  const t = taskDef(job.task), a = t && approachOf(t, job.approach);
  const embedded = Math.max(0, -(a?.always?.['co.balance'] ?? 0)); // 미리 보기 잔고에 이미 들어 있는 고정 비용
  const fixed = Math.max(embedded, jobCost(s, job, R));
  const outside = fixed - embedded; // 효과 밖에서 나가는 비용(팬 행사 등)
  const fx = p.effects.find((e) => e.key === 'balance' && e.who === 'company');
  const netLo = (fx?.lo ?? 0) - outside, netHi = (fx?.hi ?? 0) - outside;
  const certain = Math.max(0, -(netHi + fixed)); // 어느 결과든 나가는 돈(결과 효과에 든 지출)
  const cost = fixed + certain;
  return makeSettle(true, cost, netLo + cost, netHi + cost);
}
export const settleView = (s: GameState, job: Job, R: Rules) => {
  const st = settleOf(s, job, R), item = (OC.items as Record<string, { expense?: string; income?: string }>)[job.task];
  return { st, line: settleLine(st, item), detail: settleDetail(st, item) };
};

/** 소요 시간 글 조각: 90분 → ['1시간','30분'] · 60 → ['1시간'] · 45 → ['45분']. */
export function durationParts(min: number): string[] {
  const m = Math.max(0, Math.round(min)), h = Math.floor(m / 60), r = m % 60;
  return [h ? h + OC.ui.hour : '', r || !h ? r + OC.ui.minute : ''].filter(Boolean);
}
export const durationText = (min: number) => durationParts(min).join(' ');

/** 카드 배경 그림 경로: 업무 → 영역 → 기본. 그림이 있는 첫 후보(has 로 확인). */
export function backdropOf(task: string, has: (p: string) => boolean): string {
  const B = OC.backdrop as { byTask: Record<string, string>; byArea: Record<string, string>; default: string };
  const area = taskDef(task)?.area ?? '';
  return [B.byTask[task], B.byArea[area], B.default].find((p): p is string => !!p && has(p)) ?? B.default;
}

export interface FxLine { text: string; tone: 'up' | 'down' | 'flat'; prio: number }
const nm = (e: TaskPreview['effects'][number]) => OC.fx.name[e.key] ?? e.key;
const n1 = (v: number) => (Math.abs(v) >= 10000 ? `${Math.round(v / 10000)}만` : `${Math.abs(v) >= 1 ? Math.round(v) : Math.round(v * 10) / 10}`);
const sg = (v: number) => (v > 0 ? `+${n1(v)}` : v < 0 ? `−${n1(-v)}` : '0');
const memberWho = (s: GameState, job: Job, who: string): string => {
  if (who === 'all') return OC.fx.who.all;
  if (who === 'others') return OC.fx.who.others;
  if (who === 'group') return OC.fx.who.group;
  if (who === 'me') return OC.fx.who.me;
  const names = job.members.map((id) => s.members.find((m) => m.id === id)?.name).filter((x): x is string => !!x);
  if (!names.length) return OC.fx.who.member;
  return names.length <= 2 ? names.join(' · ') : fill(OC.fx.more, { 이름: names[0]!, n: String(names.length - 1) });
};
/** 효과 줄: 팀 · 멤버 변화(체력 손실 · 비용은 늘 앞) → 성장 축 → 기타. 숫자는 엔진이 계산한 폭(exact)만, 아니면 방향 화살표. */
export function effectLines(s: GameState, job: Job, R: Rules): { top: FxLine[]; rest: FxLine[]; xp: string; all: FxLine[] } {
  const p = previewOrder(s, job, R);
  if (!p) return { top: [], rest: [], xp: '', all: [] };
  const lines: FxLine[] = [];
  for (const e of p.effects) {
    if (e.key === 'balance') continue; // 돈은 정산 줄에서만(두 번 쓰지 않음)
    if (e.key === 'energy' && e.lo === -p.energy && e.hi === -p.energy) continue;
    const who = e.who === 'company' ? OC.fx.who.company : memberWho(s, job, e.who);
    const body = !e.exact ? (e.hi <= 0 ? '↓' : e.lo >= 0 ? '↑' : '↕') : e.lo === e.hi ? sg(e.lo) : `${sg(e.lo)}~${sg(e.hi)}`;
    const tone = e.hi <= 0 ? 'down' : e.lo >= 0 ? 'up' : 'flat';
    const memberKey = e.key === 'stamina' || e.key === 'mental' || e.key === 'motivation';
    const prio = e.key === 'stamina' && e.lo < 0 ? 0 : tone === 'down' && memberKey ? 1 : tone === 'down' ? 2 : memberKey ? 4 : e.key === 'energy' ? 6 : 5;
    lines.push({ text: `${who} ${nm(e)} ${body}`, tone, prio });
  }
  if (p.energy) lines.push({ text: `${OC.fx.who.me} ${OC.fx.name.energy} −${p.energy}`, tone: 'down', prio: 6 });
  if (p.grows.length) lines.push({ text: `${memberWho(s, job, participants(s, job).length > 1 && participants(s, job).length === s.members.length ? 'all' : 'member')} ${p.grows.map((g) => SKILL_LABEL[g]).join(' · ')} ↑`, tone: 'up', prio: 3 });
  lines.sort((a, b) => a.prio - b.prio);
  const t = taskDef(job.task), a = t && approachOf(t, job.approach), x = t && a ? xpRange(t, a) : null;
  const xp = x ? `${fill(OC.fx.manager, { 축: SKILL_NAME[x.skill] ?? x.skill })} ${x.lo === x.hi ? '+' + x.lo : `+${x.lo}~+${x.hi}`}` : '';
  return { top: lines.slice(0, 2), rest: lines.slice(2), xp, all: lines };
}
