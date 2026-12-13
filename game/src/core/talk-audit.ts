// 톡 선택지 전수 목록(DEC-138): 모든 데이터의 답마다 기술 · 관계 점수를 한 규칙(talk.ts)으로 정해 표로 냄.
// 시험(tests/talk.test.ts)이 「모든 답에 기술이 붙음」을 확인하고, 같은 목록이 Codex 검토표(docs/text-handoff/chat-skill-tags-2026-12-13.md)가 됨.
// 키 모양은 실제 지급 때(chat.ts replyCtx · link-events.ts optCtx)와 같아야 함.
import { CHAT } from './chat';
import type { Rules } from './config';
import { ALUMNI_TEXT } from './alumni';
import { FOLLOW_TEXT } from './followup';
import { LINK, optCtx } from './link-events';
import { SJ } from './seungjae';
import { TUT } from './fixed4';
import { tutLinkRewards } from './tutscene';
import { groupCtx } from './chat';
import { rewardOf, type ChoiceCtx, type RewardMeta } from './talk';

export interface AuditRow { group: string; key: string; label: string; meta: RewardMeta }

export function auditChoices(R: Rules): AuditRow[] {
  const rows: AuditRow[] = [];
  const add = (group: string, c: ChoiceCtx) => rows.push({ group, key: c.key, label: c.label, meta: rewardOf(c, R) });
  const rid = (r: { id?: string }, j: number) => r.id ?? `r${j}`;
  for (const t of CHAT.templates) t.turns?.forEach((turn, i) => turn.replies.forEach((r, j) => add('일반 톡', { key: `${t.id}:${i}:${rid(r, j)}`, label: r.label, kind: 'member', trig: t.trig, topic: t.topic, role: t.role, tone: r.tone, eff: r.eff, line: r.tone === 'line', inline: r.skill || r.rel || r.try ? { skill: r.skill, rel: r.rel, try: r.try } : undefined })));
  for (const t of CHAT.outsiders) t.turns?.forEach((turn, i) => turn.replies.forEach((r, j) => add('바깥 인물', { key: `${t.id}:${i}:${rid(r, j)}`, label: r.label, kind: 'outsider', trig: t.trig, topic: t.topic, role: t.role, tone: r.tone, eff: r.eff, line: r.tone === 'line' })));
  for (const a of CHAT.arcs) a.parts.forEach((p, pi) => p.turns?.forEach((turn, i) => turn.replies.forEach((r, j) => add('사연', { key: `arc:${a.id}.${pi}:${i}:${rid(r, j)}`, label: r.label, kind: 'arc', trig: p.trig, topic: p.topic, arcId: a.id, tone: r.tone, eff: r.eff, line: r.tone === 'line' }))));
  for (const c of CHAT.calls) c.choices.forEach((r, j) => add('전화', { key: `call:${c.id}:${rid(r, j)}`, label: r.label, kind: 'call', topic: c.id, tone: r.tone, eff: r.eff }));
  for (const g of CHAT.group) add('단톡', groupCtx(g));
  for (const k of CHAT.first.kinds) add('먼저 보내기', { key: `first:${k.id}`, label: k.label, kind: 'first', topic: k.id, eff: k.eff });
  CHAT.lineDefault.forEach((r, j) => add('선 긋기 기본 답', { key: `*:line${j}`, label: r.label, kind: 'member', tone: r.tone, eff: r.eff, line: true }));
  for (const e of LINK.events) for (const b of e.beats) for (const o of b.opts ?? []) add('LINK 사건', optCtx(e, b, o, R));
  for (const [path, list] of Object.entries(ALUMNI_TEXT.link)) list.forEach((d, i) => d.replies.forEach((r) => add('떠난 멤버 근황', { key: `alumni:${path}:${i}:0:${r.id}`, label: r.label, kind: 'outsider', trig: 'outsider', topic: 'alumni', tone: r.id === 'line' ? 'line' : 'warm', eff: (R.alumni as unknown as { link: { effects: Record<string, Record<string, number>> } }).link.effects[r.id], line: r.id === 'line' })));
  for (const [kind, d] of Object.entries(FOLLOW_TEXT.dm)) for (const [rid2, x] of Object.entries(d.replies)) add('결과 후속 톡', { key: `fu:${kind}:0:${rid2}`, label: x.label, kind: 'member', trig: 'slot', topic: 'followup', tone: rid2 === 'line' ? 'line' : 'warm', eff: ((R.followup as unknown as { replies: Record<string, Record<string, Record<string, number | string>>> }).replies[kind] ?? {})[rid2], line: rid2 === 'line' });
  for (const ev of SJ.events) ev.options.forEach((o) => add('표승재 이벤트', { key: `sj:${ev.id}:0:${o.id}`, label: o.label, kind: 'member', trig: 'slot', topic: 'seungjae', tone: 'warm' }));
  TUT.link.replies.forEach((r) => add('첫 주 LINK', { key: `tut:link2:0:${r.id}`, label: r.label, kind: 'member', trig: 'slot', topic: 'tutorial', tone: 'warm', eff: r.eff, inline: { skill: tutLinkRewards('d2')[r.id]?.skill, rel: tutLinkRewards('d2')[r.id]?.rel, free: true } }));
  return rows;
}
