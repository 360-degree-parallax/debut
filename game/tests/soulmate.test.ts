import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { applyEvent } from '../src/core/events';
import { addMemory } from '../src/core/memory';
import { pairKey } from '../src/core/model';
import { pairType, reclassify } from '../src/core/relations';
import { Rng } from '../src/core/rng';
import { newGame } from '../src/core/setup';
import { resolveTask } from '../src/core/tasks';
import { pairCells } from '../src/ui/notebook-view';
import { cellOf } from '../src/text/oneliners';

const a = 'T04';
const b = 'T06';
const make = () => newGame(20261212, [a, b, 'T07'], R, F);
const rel = (st: ReturnType<typeof make>) => st.rel.pairs[pairKey(a,b)]!;
function memory(st: ReturnType<typeof make>, day: number, eventId: string, tag: string, mutual = true) {
  addMemory(st, eventId, day, { owner: a, targets: [b], targetType: 'pair', tag, importance: 1 });
  if (mutual) addMemory(st, eventId, day, { owner: b, targets: [a], targetType: 'pair', tag, importance: 1 });
}

describe('소울메이트 판정', () => {
  it('시작 팀과 기존 저장의 높은 호흡만으로 부여하지 않는다', () => {
    const st = make();
    expect(pairCells(st).every((cell) => cell.label === '비즈니스')).toBe(true);
    rel(st).combi = 80;
    expect(pairType(rel(st), st, R)).toBe('비즈니스');
    expect(cellOf(st, { target: 'pair', a, b }, R).state).toBe('비즈니스');
  });

  it('같은 날 반복과 일방 기록을 제외하고 세 날에 상호 도움과 해결이 쌓이면 부여한다', () => {
    const st = make();
    st.day = 10;
    rel(st).combi = 72;
    memory(st, 2, 'meal-1', '상호_도움');
    memory(st, 2, 'meal-2', '상호_도움');
    memory(st, 4, 'mediate-1', '갈등_해소');
    memory(st, 7, 'one-sided', '상호_도움', false);
    expect(pairType(rel(st), st, R)).toBe('비즈니스');
    memory(st, 7, 'both', '상호_도움');
    expect(pairCells(st).find((cell) => cell.key === pairKey(a,b))?.label).toBe('소울메이트');
    expect(cellOf(st, { target: 'pair', a, b }, R).state).toBe('소울메이트');
    rel(st).crack = R.guardCrackBands.mid;
    expect(pairType(rel(st), st, R)).toBe('소울메이트'); // 마찰 띠는 독립
    st.day = 32;
    expect(pairType(rel(st), st, R)).toBe('비즈니스');
  });

  it('경쟁이 높은 기존 골든 듀오와 라이벌 분류는 유지한다', () => {
    const st = make();
    rel(st).high = { combi: true, battle: true };
    expect(pairType(rel(st), st, R)).toBe('골든 듀오');
    rel(st).high = { combi: false, battle: true };
    expect(pairType(rel(st), st, R)).toBe('라이벌');
  });

  it('32개 시드에서 30일 반복 합동 연습만으로는 소울메이트가 생기지 않는다', () => {
    for (let i = 0; i < 32; i++) {
      const st = make();
      const rng = new Rng(20261212 + i);
      for (let day = 0; day < 30; day += 2) {
        st.day = day;
        st.manager.energy = 70;
        const task = resolveTask(st, { uid: String(day), task: 'train_joint', approach: 'order', members: [a,b] }, 540, rng, R);
        applyEvent(st, task.event, R);
      }
      st.day = 30;
      reclassify(st, R);
      expect(pairType(rel(st), st, R)).not.toBe('소울메이트');
    }
  });
});
