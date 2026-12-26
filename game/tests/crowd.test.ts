// DEC-411 인기 · 팬덤은 활동 한 번에 15~30점. 저장 값(0~100)과 문 · 기준은 그대로다.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { crowdBand, crowdGain, crowdPoints } from '../src/core/crowd';
import { bandGains, partsOf } from '../src/core/gain-band';
import { popGainMult } from '../src/core/recognition-state';
import { displayChange } from '../src/core/points';
import type { Delta } from '../src/core/events';

const C = R.recognition.crowd!;
describe('인기 · 팬덤 점수', () => {
  it('기준과 눈금이 딱 떨어지는 점수로 보인다', () => {
    expect(crowdPoints(R.opening.debutStage.popularity, 'popularity', R)).toBe(450);
    expect(R.weekBlocks.milestones.map((m) => crowdPoints(m.at, 'popularity', R))).toEqual([150, 300]);
    expect(crowdPoints(0, 'fandom', R)).toBe(0);
  });
  it('낮을 때도 높을 때도 활동 한 번에 15~30점 오르고, 원래 많이 오르던 일이 더 오른다', () => {
    for (const now of [0, 10, 25, 40, 60, 79, 95]) {
      let prev = 0;
      for (const raw of [.2, .48, .72, 1, 1.5, 2.25, 6]) {
        const step = crowdBand(raw, R) * popGainMult(R, now), shown = crowdGain(now, step, 'popularity', R);
        expect(shown, `${now} ${raw}`).toBeGreaterThanOrEqual(C.band[0]);
        expect(shown, `${now} ${raw}`).toBeLessThanOrEqual(C.band[1] + 1);
        expect(shown).toBeGreaterThanOrEqual(prev - 1); prev = shown;
      }
    }
  });
  it('점수는 값이 오르면 늘 오르고, 내리는 변화는 폭을 건드리지 않는다', () => {
    for (const key of ['popularity', 'fandom'] as const) for (let v = 1; v <= 100; v++) expect(crowdPoints(v, key, R)).toBeGreaterThan(crowdPoints(v - 1, key, R));
    expect(crowdBand(-2, R)).toBe(-2);
    const d: Delta[] = [{ kind: 'group', key: 'popularity', by: -1 }, { kind: 'group', key: 'opinion', by: 2 }];
    bandGains(d, 'pr_fan', R);
    expect(d.map((x) => x.by)).toEqual([-1, 2]);
  });
  it('멤버마다 나눠 찍는 숏폼은 넷을 합쳐 한 번의 폭', () => {
    const parts = partsOf({ shortform: true, members: ['a'] }, 4);
    const one = () => { const d: Delta[] = [{ kind: 'group', key: 'popularity', by: .2 }]; bandGains(d, 'train_variety', R, parts); return d[0]!.by; };
    const four = one() * 4 * C.scale;
    expect(parts).toBe(4);
    expect(four).toBeGreaterThanOrEqual(C.band[0]); expect(four).toBeLessThanOrEqual(C.band[1]);
  });
  it('결과 줄은 앞 값에서 잰 점수로 보인다', () => {
    expect(displayChange({ label: '인기', from: 0, by: .8 }, R)).toBe(20);
    expect(displayChange({ label: '팬덤', by: 1 }, R)).toBe(25);
    expect(displayChange({ label: '여론', by: 1 }, R)).toBe(1);
  });
});
