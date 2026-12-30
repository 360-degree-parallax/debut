import { expect, it } from 'vitest';
import { R } from '../src/game';
import { DB, read } from '../src/core/stat';
import { has, note } from '../src/core/story-mark';
import { monday } from './week1';

it('답 지표가 설정된 각 대목을 중립 상태에서 실행한다', () => {
  const s = monday();
  for (const [key, mark] of Object.entries(DB.marks)) {
    const [ev, beat] = key.split('#');
    for (const [ans, sets] of Object.entries(mark.fx ?? {})) {
      if (!ans || !sets.length || !sets.every(x => typeof x.a === 'number' && x.a && ['+', '-'].includes(x.op))) continue;
      for (const m of s.members) {
        Object.assign(s.rel.mgr[m.id]!, { chemi: 50, rapport: 50, guard: 50 });
        Object.assign(m.state, { stamina: 50, motivation: 50, mental: 50 });
      }
      const gauges = note(s, R, ev!, ans, beat, false, ['T01']);
      for (const x of sets) {
        const who = x.who === 'actor' ? 'T01' : x.who;
        expect(gauges.find(g => g.who === who && g.key === x.stat)?.by, key + '=' + ans)
          .toBeCloseTo(Number(x.a) * (x.op === '-' ? -1 : 1));
      }
    }
  }
});

it('개별 사건은 공통 답도 기억하고 개별 수치만 준다. 상한에서는 관찰로 대체한다', () => {
  const s = monday(), ev = 'INC/test-choice';
  DB.marks[ev + '#main'] = { fx: { go: [{ who: 'manager', stat: 'plan', op: '+', a: 1 }] } };
  DB.marks[ev + '#T01'] = { fx: { go: [{ who: 'T01', stat: 'rapport', op: '+', a: 0.5 }] } };
  try {
    s.rel.mgr.T01!.rapport = 100;
    const before = read(s, 'manager', 'plan');
    expect(note(s, R, ev, 'go', 'T01').map(x => x.key)).toEqual(['observe']);
    expect(read(s, 'manager', 'plan')).toBe(before);
    expect(has(s, { ev, beat: 'main', ans: 'go' })).toBe(true);
    expect(note(s, R, ev, 'go', 'T02').map(x => x.key)).toEqual(['plan']);
    expect(note(s, R, ev, 'go', 'main', true)).toEqual([]);
  } finally {
    delete DB.marks[ev + '#main'];
    delete DB.marks[ev + '#T01'];
  }
});
