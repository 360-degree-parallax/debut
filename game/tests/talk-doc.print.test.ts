// Codex 검토표 만들기(WRITE_TALK_DOC=1 npx vitest run tests/talk-doc.print.test.ts). 평소에는 건너뜀.
import { describe, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { SKILL_NAME } from '../src/core/manager';
import { auditChoices } from '../src/core/talk-audit';

const ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const on = !!ENV['WRITE_TALK_DOC'];
describe.skipIf(!on)('톡 기술 검토표', () => {
  it('docs/text-handoff/chat-skill-tags-2026-12-13.md', async () => {
    const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as { writeFileSync: (f: URL, d: string) => void };
    const rows = auditChoices(R);
    const check = rows.filter((r) => r.meta.check);
    const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
    const rel = (r: { c?: number; r?: number; g?: number }) => [r.c ? `호감 ${r.c > 0 ? '+' : ''}${r.c}` : '', r.r ? `신뢰 ${r.r > 0 ? '+' : ''}${r.r}` : '', r.g ? `경계 ${r.g > 0 ? '+' : ''}${r.g}` : ''].filter(Boolean).join(' · ') || '—';
    const groups = [...new Set(rows.map((r) => r.group))];
    const out: string[] = [];
    out.push('# 톡 선택지 기술 태그 검토표 (DEC-138)');
    out.push('');
    out.push('엔진 규칙(`game/src/core/talk.ts`)이 기존 답의 톤 · 효과 · 주제 · 글 키워드로 자동으로 붙인 매니저 기술과 관계 점수입니다. **검토 대상은 「확인 필요」 표시 줄**입니다. 고칠 때는 `game/data/talk-rewards.json`의 `overrides`에 키로 한 줄 적습니다(답 데이터에 `skill` · `rel` · `try` 칸을 직접 써도 됨, 그쪽이 먼저 읽힘). 이 표는 `WRITE_TALK_DOC=1 npx vitest run tests/talk-doc.print.test.ts`로 다시 만듭니다.');
    out.push('');
    out.push(`- 전체 ${rows.length}개 · 확인 필요 ${check.length}개 · 확인 불필요 ${rows.length - check.length}개`);
    out.push('- 관계 점수: 선택 한 묶음 호감 + 신뢰 합 2점(생활 조각 짧은 답 1점), 선 긋기는 없음, 상처 주는 답은 기존 음수 그대로, 경계심은 기존 데이터가 말한 것만. 단톡 · LINK 여럿 장면은 반응한 멤버에게 나눔.');
    out.push('- 기술 경험: 대화 1건당 +1(하루 1건). 멤버 실력(`try`)은 이 표에서 아직 아무 답에도 안 붙임(대화 안에서 멤버가 직접 해 보는 줄이 생길 때 Codex가 붙임).');
    out.push('');
    out.push('| 기술 | 건수 | 확인 필요 |');
    out.push('|---|---:|---:|');
    for (const [id, name] of Object.entries(SKILL_NAME)) {
      const a = rows.filter((r) => r.meta.skill === id);
      out.push(`| ${name}(${id}) | ${a.length} | ${a.filter((r) => r.meta.check).length} |`);
    }
    for (const g of groups) {
      const list = rows.filter((r) => r.group === g);
      out.push('');
      out.push(`## ${g} (${list.length}개 · 확인 필요 ${list.filter((r) => r.meta.check).length}개)`);
      out.push('');
      out.push('| 선택지 id | 답 글 | 기술 | 관계 | 이유 | 확인 |');
      out.push('|---|---|---|---|---|---|');
      for (const r of list) out.push(`| \`${esc(r.key)}\` | ${esc(r.label).slice(0, 40)} | ${SKILL_NAME[r.meta.skill]} | ${rel(r.meta.rel)} | ${esc(r.meta.reason)} | ${r.meta.check ? '확인 필요' : ''} |`);
    }
    out.push('');
    fs.writeFileSync(new URL('../docs/text-handoff/chat-skill-tags-2026-12-13.md', import.meta.url), out.join('\n'));
  });
});
