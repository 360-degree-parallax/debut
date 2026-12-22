import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { diff, snapshot } from '../src/core/report';
import { previewTask, taskDef } from '../src/core/tasks';
import tasks from '../data/tasks.json';
import { act, newStoryGame } from '../src/game';

const game = () => { const s = newStoryGame(3); act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); return s; };

describe('대표 신임 숫자는 어떤 결과 화면에도 안 나감', () => {
  it('결과 카드의 변화(결과 창 · 카드 판 · 정산 · 수첩이 함께 씀)에 신임이 없다', () => {
    const s = game(), before = snapshot(s, R);
    s.company.trust += 5; s.group.popularity += 3;
    const labels = diff(before, snapshot(s, R), R).map((c) => c.label);
    expect(labels).toContain('인기');
    expect(labels).not.toContain('신임');
  });
  it('업무 미리 보기에도 신임이 없다', () => {
    const s = game();
    for (const t of tasks.tasks) for (const a of taskDef(t.id)!.approaches) {
      const p = previewTask(s, { task: t.id, approach: a.id, members: s.members.map((m) => m.id) }, R);
      expect(p?.effects.map((e) => e.key) ?? []).not.toContain('trust');
    }
  });
});
