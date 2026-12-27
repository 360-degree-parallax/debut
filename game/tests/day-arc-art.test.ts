// DEC-228 그림 속 사람 = 일정의 멤버. 모든 업무 × 방식 × 멤버 조합에서 어긋남이 없어야 함.
import { describe, expect, it } from 'vitest';
import { ACT_TASKS, FIXED_TASKS, TASKS } from '../src/core/tasks';
import home from '../data/home-day.json';
import { cardCode, peopleOf, pickArt } from '../src/ui/day-arc-art';

const TEAM = ['T01', 'T02', 'T03', 'T20'];
const cast = home.cards.cast as Record<string, string>;
const files = new Set(Object.keys(import.meta.glob(['../public/activity-cards/*.webp', '../public/scene/**/*.webp', '../public/roster/pixel/member/*-base-A0.webp'])).map((f) => f.replace('../public/', '')));
const has = (p: string) => files.has(p);
const list = [...TASKS, ...FIXED_TASKS, ...ACT_TASKS];
const subsets = Array.from({ length: 16 }, (_, n) => TEAM.filter((_, i) => n & (1 << i)));

describe('회사 일정 HOME 그림', () => {
  it('그림 표는 모든 활동 카드 그림을 다룸', () => {
    for (const code of Object.keys(home.cards.people)) expect(has(`activity-cards/${code}.webp`), code).toBe(true);
    expect(Object.keys(home.cards.people).length).toBe([...files].filter((f) => /^activity-cards\/[A-Z]\d+\.webp$/.test(f)).length);
    for (const code of [...Object.values(home.cards.alt).flat(), ...Object.values(home.cards.group), ...Object.values(home.cards.stage)]) expect(peopleOf(code).length, code).toBeGreaterThan(0);
  });
  it('모든 업무 × 방식 × 멤버 조합: 사람이 어긋나는 그림 0', () => {
    expect(list.length).toBeGreaterThan(50);
    const wrong: string[] = [];
    let n = 0;
    for (const t of list) for (const a of [null, ...t.approaches.map((x) => x.id)]) for (const ids of subsets) {
      n++;
      const r = pickArt(t.id, a, ids, TEAM.length, has);
      const want = ids.map((id) => cast[id]!).sort().join();
      const stage = !!(home.cards.stage as Record<string, string>)[t.id]; // 음악방송은 늘 네 명 무대
      const got = r.code ? peopleOf(r.code).filter((p) => ids.length || p !== 'ceo').sort().join() : r.busts.map((b) => cast[b.split('/').at(-1)!.split('-')[0]!]!).sort().join();
      if (stage ? r.code !== 'A09' : got !== want) wrong.push(`${t.id}:${a} [${ids}] → ${r.code ?? r.busts}`);
      expect(has(r.bg), r.bg).toBe(true);
      for (const b of r.busts) expect(has(b), b).toBe(true);
    }
    expect(wrong).toEqual([]);
    expect(n).toBeGreaterThan(1000);
  });
  it('보기: 승재 랩은 그림이 없어 상반신, 태건 보컬은 활동 그림, 넷은 단체 그림', () => {
    expect(pickArt('train_solo', 'rap', ['T01'], 4, has)).toMatchObject({ busts: ['roster/pixel/member/T01-base-A0.webp'] });
    expect(pickArt('train_solo', 'vocal', ['T02'], 4, has).code).toBe('T01');
    expect(pickArt('field_escort', 'x', ['T01'], 4, has).code).toBeUndefined();
    expect(pickArt('rest_dorm', null, TEAM, 4, has).code).toBe('H10');
    expect(pickArt('act_prerec', 'greet', TEAM, 4, has).code).toBe('A09');
  });
});

describe('일정 고르기 카드 그림(DEC-425)', () => {
  const T = home.pickArt as { old: string[]; four: string[]; tasks: Record<string, string[]> };
  it('표의 업무 · 방식 · 파일이 모두 있고 옛 얼굴 그림은 없음', () => {
    for (const [k, codes] of Object.entries(T.tasks)) {
      const [task, way] = k.split(':'), t = list.find((x) => x.id === task);
      if (!task!.startsWith('rest_')) expect(t, k).toBeTruthy();
      if (way) expect(t!.approaches.some((a) => a.id === way), k).toBe(true);
      for (const c of codes) { expect(has(`activity-cards/${c}.webp`), c).toBe(true); expect(T.old, k).not.toContain(c); }
    }
  });
  it('어떤 업무 · 방식 · 사람이어도 옛 얼굴 그림이 나오지 않음', () => {
    for (const t of TASKS) for (const a of t.approaches) for (const ids of subsets) expect(T.old).not.toContain(cardCode(t.id, a.id, ids, [], has));
  });
  it('사람이 달라도 하는 일이 맞는 그림, 맞는 사람 그림이 있으면 그것 먼저, 옆 카드와는 다른 그림', () => {
    expect(cardCode('care_clinic', 'together', ['T01'], [], has)).toBe('H06');
    expect(cardCode('train_solo', 'vocal', ['T01'], [], has)).toBe('A06');
    expect(cardCode('train_solo', 'vocal', ['T20'], ['T01'], has)).toBe('A06');
    expect(cardCode('practice_group', null, TEAM, [], has)).toBeNull();
  });
});
