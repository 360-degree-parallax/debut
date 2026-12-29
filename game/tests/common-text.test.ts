import { describe, expect, it } from 'vitest';
import seeds from '../data/roster-seeds.json';
import data from '../data/member-types.json';
import pairs from '../data/pair-common.json';
import { homeLine, pairScene, typeOf } from '../src/core/common-text';

const people = seeds.members as { id: string; name: string; age: number | null }[], who = (id: string) => people.find((m) => m.id === id)!;
const other = (id: string) => people.find((m) => m.id !== id && typeOf(m.id) === typeOf(id))!;
const inOrder = (...ids: string[]) => ids.map((id) => typeOf(id)!).sort((a, b) => data.types.findIndex((t) => t.id === a) - data.types.findIndex((t) => t.id === b));
const scene = (types: string[], more = {}) => ({ id: 'x', types, rel: '라이벌', title: '{A}과(와) {B}', lines: [
  { who: '', text: '{A}이(가) {B}을(를) 봤다.' }, { who: 'A', casual: '{B부름}, 봐.', polite: '{B부름}, 봐요.' }, { who: 'B', casual: '{A부름}, 왜.', polite: '{A부름}, 왜요.' }], ...more });

describe('성격으로 고르는 공통 글', () => {
  it('플레이어블 전원에게 성격이 있다', () => expect(people.filter((m) => !typeOf(m.id)).map((m) => m.name)).toEqual([]));
  it('매니저에게 하는 말은 인물마다 단계로 고르고 빈칸은 없는 것으로 본다', () => {
    const list = { T04: ['', ' ', '왔어요?', '', ''] };
    expect([0, 1, 2].map((n) => homeLine('T04', n, list))).toEqual([undefined, undefined, '왔어요?']);
    expect(homeLine('T05', 2, list)).toBeUndefined();
  });
  it('형에게는 해요체로 부르고 동생에게는 반말로 부른다', () => {
    const types = inOrder('T01', 'T02'), s = pairScene(who('T01'), who('T02'), '라이벌', 0, [scene(types)])!;
    expect(s).toEqual(pairScene(who('T02'), who('T01'), '라이벌', 0, [scene(types)]));
    // 성격 차례는 툴에서 바뀔 수 있어, 누가 A든 맞는지 본다
    const want: Record<string, unknown> = {
      T02: ['진태건과 표승재', [{ who: '', text: '진태건이 표승재를 봤다.' }, { who: 'T02', text: '승재야, 봐.' }, { who: 'T01', text: '형, 왜요.' }]],
      T01: ['표승재와 진태건', [{ who: '', text: '표승재가 진태건을 봤다.' }, { who: 'T01', text: '형, 봐요.' }, { who: 'T02', text: '승재야, 왜.' }]],
    };
    expect(new Set(s.pair)).toEqual(new Set(['T01', 'T02']));
    expect([s.title, s.lines]).toEqual(want[s.pair[0]]);
  });
  it('성격이 같으면 형이 A다', () => {
    const a = { ...who('T04'), age: 20 }, b = { ...other('T04'), age: 23 }, t = typeOf('T04')!;
    expect(pairScene(a, b, '라이벌', 0, [scene([t, t])])!.pair).toEqual([b.id, a.id]);
  });
  it('24명 어느 두 사람이든 네 관계의 글이 있고, 채우지 못한 칸이 남지 않는다', () => {
    const list = pairs.map((p) => ({ ...p, status: '확정' }));
    for (const [i, a] of people.entries()) for (const b of people.slice(i + 1)) for (const rel of ['골든 듀오', '소울메이트', '라이벌', '비즈니스']) {
      const s = pairScene(a, b, rel, 0, list);
      expect(s, `${a.name} ${b.name} ${rel}`).toBeDefined();
      expect([s!.title, ...s!.lines.map((l) => l.text)].join(' '), s!.id).not.toMatch(/[{(]|\)|undefined/);
      expect(s!.lines.every((l) => l.text)).toBe(true);
    }
  });
  it('관계가 다르거나 초안이면 나오지 않는다', () => {
    const types = inOrder('T01', 'T02');
    expect(pairScene(who('T01'), who('T02'), '비즈니스', 0, [scene(types)])).toBeUndefined();
    expect(pairScene(who('T01'), who('T02'), '라이벌', 0, [scene(types, { status: '초안' })])).toBeUndefined();
  });
});
