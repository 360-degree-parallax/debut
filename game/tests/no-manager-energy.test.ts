// 매니저 개인 기력(manager.energy) 폐지 확인(2026-12-17 사용자 확정, 09-handoff/weekly-ab.md §1 · P0-1).
// 계정 활력(vigor) · 멤버 체력(state.stamina)은 별개라 여기서 건드리지 않는다.
import { describe, expect, it } from 'vitest';

import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { serialize } from '../src/core/save';
import { balanced, field, practice, simulate } from './sim';

const raw = (g: Record<string, unknown>): Record<string, string> => g as Record<string, string>;
const srcFiles = raw(import.meta.glob('../src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }));
const dataFiles = raw(import.meta.glob('../data/**/*.json', { query: '?raw', import: 'default', eager: true }));
const rulesText = raw(import.meta.glob('../config/rules.json', { query: '?raw', import: 'default', eager: true }));

describe('매니저 개인 기력 폐지', () => {
  it('새 판 상태에는 manager.energy가 없고 저장에도 안 들어간다', () => {
    const st = newGame(7, F.memberIds, R, F);
    expect('energy' in st.manager).toBe(false);
    expect(Object.keys(st.manager).sort()).toEqual(['age', 'apt', 'conscience', 'fame', 'name', 'xp']);
    expect(JSON.parse(serialize(st)).manager.energy).toBeUndefined();
  });

  it('여러 날을 굴려도 매니저 값에 기력이 생기거나 바뀌지 않는다', () => {
    // 매니저 객체를 잠가 두면 기력 변화(delta)가 들어오는 순간 TypeError로 터진다(엄격 모드).
    const lock = (st: { manager: object }) => { Object.preventExtensions(st.manager); };
    for (const [strategy, seed] of [[practice, 1], [balanced, 3], [field, 5]] as const) {
      const r = simulate(strategy, seed, 12, 0.7, lock);
      expect(r.errors).toEqual([]);
      expect('energy' in r.st.manager).toBe(false);
      expect(JSON.stringify(r.st)).not.toMatch(/"energy"/);
      expect(r.st.incidents.some((i) => i.id === 'mgr_burnout')).toBe(false);
    }
  });

  it('규칙 · 데이터에 기력 항목이 남지 않는다(활력 · 멤버 체력은 대상 아님)', () => {
    const text = [
      ...Object.values(rulesText),
      ...Object.values(dataFiles),
    ].join('\n');
    // 키만 검사한다(source · 설명 문장의 「기력」 언급은 폐지 이력).
    expect(text).not.toMatch(/"(me\.energy|energy|energyMax|energyToday|energyTomorrow|freeToday|watchEnergy|restEnergy|specialEnergy|lowEnergy|energyRecovery|managerDailyEnergy|reportEnergy|legalEnergy|energyPerStaff|managerEnergy)"\s*:/);
    expect(R.offseason.managerSlots.slots).toBeGreaterThan(0);
    expect(R.weekPlan.cancelWon.length).toBeGreaterThan(0); // 취소 위약금 · 거래처 손실은 유지
    expect(R.weekPlan.clientLoss.length).toBeGreaterThan(0);
  });

  it('엔진 소스에 manager.energy 읽기 · 쓰기가 없다', () => {
    const hits = Object.entries(srcFiles).flatMap(([f, src]) => src.split('\n')
      .map((line, i) => ({ f, i: i + 1, line })).filter((x) => /manager\.energy|key:\s*'energy'|energyCost|lowEnergy|restEnergy|watchEnergy|mgr_burnout/.test(x.line)));
    expect(hits).toEqual([]);
  });
});
