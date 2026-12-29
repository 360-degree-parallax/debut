import { expect, it } from 'vitest';
import { RULES, TEST_FIXTURE } from '../src/core/config';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';

const start = () => newGame(123, ['T02', 'T01', 'T03', 'T20', 'T04'], RULES, TEST_FIXTURE);

it('첫 팀과 추가 멤버, 매니저의 확정 나이를 저장 후에도 유지한다', () => {
  const st = start();
  expect(st.manager.age).toBe(28);
  expect(st.members.map(m => m.age)).toEqual([25, 22, 21, 20, 23]);
  expect(deserialize(serialize(st))).toEqual(st);
});

it('예전 저장에서 비어 있는 나이만 ID로 복원한다', () => {
  const old = JSON.parse(serialize(start()));
  delete old.manager.age;
  for (const m of old.members) m.age = null;
  old.members[0].age = 26;
  old.opening = { offers: [{ member: { id: 'T20' } }], select: { cands: [{ member: { id: 'T01' } }] } };
  const st = deserialize(JSON.stringify(old));
  expect(st.manager.age).toBe(28);
  expect(st.members.map(m => m.age)).toEqual([26, 22, 21, 20, 23]);
  expect(st.opening?.offers[0]?.member.age).toBe(20);
  expect(st.opening?.select?.cands[0]?.member.age).toBe(22);
});
