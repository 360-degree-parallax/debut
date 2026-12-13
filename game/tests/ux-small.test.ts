// UX 점검 작은 개선(2026-12-13): 기록 칩 묶기(U6) · 접은 첨부 요약 돈 글(U15).
import { describe, expect, it } from 'vitest';
import { newTestGame } from '../src/game';
import { signed } from '../src/core/settle-fmt';
import { chgGroups } from '../src/ui/notebook-view';

describe('U6 기록 칩', () => {
  const s = newTestGame(7);
  const [a, b] = s.members;
  const sk = (n: string, label: string, by: number) => ({ label: `${n} ${label}`, by, from: 0 });
  it('멤버마다 한 줄로 묶고 칩 글은 「보컬 +8」', () => {
    const g = chgGroups(s, [sk(a!.name, '보컬', 0.8), sk(b!.name, '댄스', 0.9), sk(a!.name, '댄스', 0.5)]);
    expect(g.map((x) => x.who)).toEqual([a!.name, b!.name]);
    expect(g[0]!.chips).toHaveLength(2);
    expect(g[0]!.chips[0]!.text).toMatch(/^보컬 \+\d+$/);
  });
  it('내려간 값은 neg · 부호는 −(U+2212)', () => {
    const g = chgGroups(s, [sk(a!.name, '보컬', -0.8)]);
    expect(g[0]!.chips[0]!.neg).toBe(true);
    expect(g[0]!.chips[0]!.text).toMatch(/^보컬 −\d+$/);
  });
  it('멤버 이름이 없는 값(인기 등)은 이름 없는 줄', () => {
    expect(chgGroups(s, [{ label: '인기', by: 2 }])[0]!.who).toBeNull();
  });
});

describe('U15 요약 돈 글', () => {
  it('음수 −, 양수 +', () => {
    expect(signed(-2410000)).toBe('−241만원');
    expect(signed(50000)).toBe('+5만원');
  });
});
