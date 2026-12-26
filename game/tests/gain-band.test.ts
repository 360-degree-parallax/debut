// DEC-408 활동 한 번(반나절)에 오르는 폭: 주 능력치 30~100, 함께 오르는 능력치 15~30.
import { describe, expect, it } from 'vitest';
import { R } from '../src/game';
import { bandGains, bandPoints, mainSkill } from '../src/core/gain-band';
import type { Delta } from '../src/core/events';
import { growRange } from '../src/core/homeview';
import { TASKS } from '../src/core/tasks';

const up = (member: string, skill: string, points: number): Delta => ({ kind: 'skill', member, skill: skill as 'vocal', by: points / 100 });
const pts = (list: Delta[]) => list.map((d) => Math.round((d.kind === 'skill' ? d.by : 0) * 100));

describe('한 번에 오르는 폭', () => {
  it('아무리 작거나 커도 주 능력치 30~100 · 다른 능력치 15~30이고, 많이 오를 일이 더 많이 오른다', () => {
    const raws = [1, 40, 120, 300, 900, 3000];
    for (const [kind, lo, hi] of [['main', 30, 100], ['side', 15, 30]] as const) {
      const out = raws.map((x) => bandPoints(x, kind, R));
      for (const x of out) { expect(x).toBeGreaterThanOrEqual(lo); expect(x).toBeLessThanOrEqual(hi); }
      expect([...out].sort((a, b) => a - b)).toEqual(out);
      expect(out[1]!).toBeLessThan(out[2]!);
    }
    expect(bandPoints(0, 'main', R)).toBe(0); // 오르지 않는 일은 그대로 0
  });
  it('팬 소통은 소통이 주, 매혹이 함께 · 여섯 가지가 고루 오르는 라이브 연습은 모두 15~30', () => {
    const talk = [up('T01', 'comm', 250), up('T01', 'allure', 700)];
    bandGains(talk, 'pr_fan', R);
    expect(pts(talk)[0]).toBeGreaterThanOrEqual(30); expect(pts(talk)[1]).toBeLessThanOrEqual(30); expect(pts(talk)[1]).toBeGreaterThanOrEqual(15);
    const six = ['vocal', 'dance', 'rap', 'stage', 'variety', 'comm'].map((k) => up('T02', k, 18));
    bandGains(six, 'live_practice', R);
    for (const x of pts(six)) { expect(x).toBeGreaterThanOrEqual(15); expect(x).toBeLessThanOrEqual(30); }
  });
  it('같은 능력치가 두 줄로 나뉘어도(조합 보너스) 합쳐서 한 번의 폭이고, 깎이는 값과 다른 멤버는 건드리지 않는다', () => {
    const list = [up('T01', 'vocal', 400), up('T01', 'vocal', 200), { kind: 'skill', member: 'T01', skill: 'dance', by: -0.5 } as Delta, up('T02', 'rap', 50)];
    bandGains(list, 'train_solo', R);
    expect(pts(list)[0]! + pts(list)[1]!).toBeLessThanOrEqual(100);
    expect(pts(list)[2]).toBe(-50);
    expect(pts(list)[3]).toBeGreaterThanOrEqual(30);
    expect(mainSkill(new Map([['vocal', 1], ['dance', 2]]), 'x', R)).toBe('dance');
  });
  it('카드에 미리 보이는 폭도 같은 범위', () => {
    const solo = growRange('train_solo', TASKS.find((t) => t.id === 'train_solo')!.approaches[0]!.id, R)!;
    expect(solo[0]).toBeGreaterThanOrEqual(30); expect(solo[1]).toBeLessThanOrEqual(100);
  });
});
