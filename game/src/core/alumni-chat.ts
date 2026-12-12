// 떠난 멤버 근황 톡(DEC-098)의 대화 틀. chat.ts tplOf가 tpl이 'alumni:'로 시작하는 대화에 씀(바깥 인물, DEC-089 모양).
// 글은 data/alumni.json link, 답 효과 크기는 대화를 만들 때(alumni-night.ts) rules alumni.link.effects에서 thread.vars._eff로 넣어 둠.
import type { ChatThread } from './chat-model';
import type { Tpl } from './chat';
import { ALUMNI_TEXT, type AlumPath } from './alumni';

/** tpl = 'alumni:갈 길:순번'. 답: miss(그리움) · spur(자극) · line(읽기만, 효과 없음). */
export function alumniTpl(t: ChatThread): Tpl | undefined {
  const [, path, i] = t.tpl.split(':') as [string, AlumPath, string];
  const def = ALUMNI_TEXT.link[path]?.[Number(i)];
  if (!def) return undefined;
  let eff: Record<string, Record<string, number>> = {};
  try { eff = JSON.parse(t.vars['_eff'] ?? '{}'); } catch { /* 옛 대화: 효과 없음 */ }
  return {
    id: t.tpl, trig: 'outsider', topic: 'alumni', open: def.open, fmt: def.fmt, meta: def.meta,
    turns: [{ replies: def.replies.map((r) => ({ id: r.id, label: r.label, say: r.say, eff: eff[r.id] ?? {}, tone: r.id === 'line' ? 'line' as const : undefined })) }],
  };
}
