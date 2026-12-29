import { describe, expect, it } from 'vitest';
import seeds from '../data/roster-seeds.json';
import { homeLine, pairScene, typeOf } from '../src/core/common-text';

const people = seeds.members as { id: string; name: string; age: number | null }[], who = (id: string) => people.find((m) => m.id === id)!;
const other = (id: string) => people.find((m) => m.id !== id && typeOf(m.id) === typeOf(id))!;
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
    const types = [typeOf('T02')!, typeOf('T01')!], s = pairScene(who('T01'), who('T02'), '라이벌', 0, [scene(types)])!;
    expect(s).toEqual(pairScene(who('T02'), who('T01'), '라이벌', 0, [scene(types)]));
    expect(s.pair).toEqual(['T02', 'T01']);
    expect(s.title).toBe('진태건과 표승재');
    expect(s.lines).toEqual([{ who: '', text: '진태건이 표승재를 봤다.' }, { who: 'T02', text: '승재야, 봐.' }, { who: 'T01', text: '형, 왜요.' }]);
  });
  it('성격이 같으면 형이 A다', () => {
    const a = { ...who('T04'), age: 20 }, b = { ...other('T04'), age: 23 }, t = typeOf('T04')!;
    expect(pairScene(a, b, '라이벌', 0, [scene([t, t])])!.pair).toEqual([b.id, a.id]);
  });
  it('관계가 다르거나 초안이면 나오지 않는다', () => {
    const types = [typeOf('T02')!, typeOf('T01')!];
    expect(pairScene(who('T01'), who('T02'), '비즈니스', 0, [scene(types)])).toBeUndefined();
    expect(pairScene(who('T01'), who('T02'), '라이벌', 0, [scene(types, { status: '초안' })])).toBeUndefined();
  });
});
