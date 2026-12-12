// DEC-135 P2 결과 카드 요약: 큰 도장 + 멤버 그림 위 +N + 접힌 나머지. 보이는 값만 · 숨김 값 이름 · 숫자가 없음 · 변화는 하나도 안 빠짐.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { incidentDef, openIncidents, optionOpen } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { resultView } from '../src/ui/resultView';
import { act, newTestGame } from '../src/game';

const HIDDEN = /라포|가드|케미|콤비|크랙|충성|기질|화법|포텐|성공 ?확률|rapport|guard|chemi|combi|crack|loyal|temper|speech|potential|chance|roll/;

function playDay(seed: number): GameState {
  const st = newTestGame(seed);
  const card = st.hand!.cards.find((c) => c.task !== 'practice_group')!;
  act.hand.place(st, 'am', card.uid);
  act.hand.fixed(st, 'pm', { type: 'practice' });
  act.hand.start(st);
  for (let g = 0; g < 20 && st.phase === 'running'; g++) {
    act.finishAll(st);
    for (const inc of openIncidents(st).filter((i) => i.blocking)) act.choose(st, inc.uid, incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!.id);
  }
  return st;
}

describe('결과 카드 요약(resultView)', () => {
  it('요약 · 접힌 나머지에 숨김 값 이름이 없고, 위 칸 + 나머지 = 카드 변화 전부', () => {
    for (const seed of [31, 51, 77]) {
      const st = playDay(seed);
      expect(st.results.length).toBeGreaterThan(0);
      for (const c of st.results) {
        const v = resultView(st, c, R.hand.view?.topChanges ?? 3);
        const shown = v.members.reduce((n, m) => n + m.items.length, 0) + v.others.length;
        expect(shown + v.rest.length, c.id).toBe(c.changes.length);
        expect(shown).toBeLessThanOrEqual(R.hand.view?.topChanges ?? 3);
        expect(v.members.length).toBeLessThanOrEqual(2);
        expect(JSON.stringify(v), c.id).not.toMatch(HIDDEN);
        expect(v.grade).toBe(c.roll?.grade ?? null);
        for (const m of v.members) for (const i of m.items) expect(i.label.startsWith(m.name)).toBe(false); // 이름은 그림 밑에 한 번만
      }
    }
  });
});
