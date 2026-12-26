// DEC-228 그림 속 사람 = 일정의 멤버. 모든 업무 × 방식 × 멤버 조합에서 어긋남이 없어야 함.
import { describe, expect, it } from 'vitest';
import { ACT_TASKS, FIXED_TASKS, TASKS } from '../src/core/tasks';
import home from '../data/home-day.json';
import { peopleOf, pickArt } from '../src/ui/day-arc-art';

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
