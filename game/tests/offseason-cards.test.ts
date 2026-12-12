// 공백기 행동 카드 확장(DEC-106): Codex 아이디어 38개 중 현재 카드 틀에 맞는 9장(con-05-offseason-cards-merge.md).
// 새 카드가 읽히는지 · 효과 키가 아는 것뿐인지 · 한 주 안에서 돌아가는지 · 한 장으로 쏠리지 않는지.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F, type Fixture, type Rules } from '../src/core/config';
import { SKILL_NAME, APT_NAME } from '../src/core/manager';
import type { GameState } from '../src/core/model';
import { newGame } from '../src/core/setup';
import {
  ACTIONS, actionDef, actionLock, addSlot, chooseOffIncident, continueWeek, offIncidentDef, openWeek, startWeek, targetCount,
  type ActionDef,
} from '../src/core/week';
import { Rng } from '../src/core/rng';

const NEW_IDS = ['p_edu_route', 'p_edu_mind', 'p_edu_theory', 'p_edu_lang', 'p_culture', 'p_selfstudy', 's_hobby', 's_duel', 'c_pr_meeting'];
const OLD_COUNT = ACTIONS.length - NEW_IDS.length;
const ids = F.memberIds;
const [A, B] = ids as [string, string, string];
const R0: Rules = { ...R, offseason: { ...R.offseason, incidents: { ...R.offseason.incidents, rateScale: 0 } } };
const FOFF: Fixture = { ...F, calendar: { ...F.calendar, comebacks: [], day0Weekday: 0 } };

function offGame(seed: number, Rx: Rules = R0): GameState {
  const st = newGame(seed, ids, Rx, FOFF);
  openWeek(st, Rx, FOFF);
  return st;
}
function answerAll(st: GameState, Rx: Rules) {
  for (let g = 0; g < 6 && st.week?.phase === 'paused'; g++) {
    const w = st.week;
    const inc = w.incidents.find((i) => i.uid === w.pending)!;
    chooseOffIncident(st, inc.uid, offIncidentDef(inc.id)!.options[0]!.id, Rx);
    continueWeek(st, Rx, FOFF);
  }
}
const targetsOf = (def: ActionDef): string[] => (def.target === 'pair' ? [A, B] : def.target === 'member' || def.target === 'heart' ? [A] : []);

const EFFECT_SCOPES = new Set(['m', 'all', 'others', 'opair', 'pair', 'group', 'co', 'me']);
const EFFECT_KEYS = new Set([
  'm.rapport', 'm.chemi', 'm.guard', 'm.stamina', 'm.mental', 'm.motivation', 'm.loyal', 'm.grow',
  'pair.combi', 'pair.battle', 'pair.crack', 'co.balance', 'co.trust', 'me.energy', 'me.conscience',
  'group.popularity', 'group.fandom', 'group.opinion',
]);
const effKeyOk = (k: string) => {
  const head = k.split(':')[0]!;
  if (['mem', 'pmem', 'cmem', 'resolve'].includes(head)) return true;
  return EFFECT_KEYS.has(k) || (k.startsWith('m.grow@') && EFFECT_SCOPES.has('m'));
};
const HIDDEN = ['라포', '가드', '케미', '콤비', '크랙', '충성', '기질', '화법', '포텐', '하트'];

describe('새 공백기 카드 9장: 데이터', () => {
  const news = NEW_IDS.map((id) => actionDef(id));
  it('모두 읽히고 아이디가 겹치지 않는다', () => {
    expect(news.every(Boolean)).toBe(true);
    expect(new Set(ACTIONS.map((a) => a.id)).size).toBe(ACTIONS.length);
    expect(OLD_COUNT).toBe(17);
  });
  it('갈래 · 칸 · 대상 · 기력이 틀 안에 있다', () => {
    for (const d of news as ActionDef[]) {
      expect(['personal', 'social', 'company']).toContain(d.branch);
      expect([1, 2]).toContain(d.slots);
      expect(['none', 'member', 'pair']).toContain(d.target);
      expect(d.energy).toBeGreaterThanOrEqual(0);
      expect(d.energy).toBeLessThanOrEqual(12 * d.slots); // 기존 1칸 6~12 · 2칸 18~20 범위
      expect(targetCount(d)).toBe(d.target === 'pair' ? 2 : d.target === 'none' ? 0 : 1);
    }
  });
  it('효과 키 · 기술 · 자질 · need는 이미 있는 것만(새 체계 없음)', () => {
    for (const d of news as ActionDef[]) {
      for (const e of [d.effects, d.success, d.fail]) for (const k of Object.keys(e ?? {})) expect(effKeyOk(k), `${d.id} ${k}`).toBe(true);
      for (const k of Object.keys(d.xp ?? {})) expect(SKILL_NAME[k], `${d.id} xp ${k}`).toBeTruthy();
      if (d.check) {
        expect(SKILL_NAME[d.check.skill], `${d.id} check`).toBeTruthy();
        expect(APT_NAME[d.check.apt], `${d.id} apt`).toBeTruthy();
      }
      for (const k of Object.keys(d.need ?? {})) expect(SKILL_NAME[k]).toBeTruthy();
      expect(Object.keys(d.xp ?? {}).length + Object.keys(d.effects ?? {}).length + Object.keys(d.success ?? {}).length).toBeGreaterThan(0);
    }
  });
  it('글: 자리글 표시 + Codex 표시, 숨김 값 낱말 · 변수 없음', () => {
    for (const d of news as (ActionDef & { _todo?: string })[]) {
      // Codex가 글을 채우기 전: 「(자리글)」 + _todo: codex. 채운 뒤: 자리글 표시 없음 + _todo 없음
      if (d._todo) {
        expect(d._todo).toBe('codex');
        expect(d.desc.startsWith('(자리글) ')).toBe(true);
      } else expect(d.desc.startsWith('(자리글)')).toBe(false);
      for (const t of [d.name, d.desc, d.text.success, d.text.fail]) {
        expect(t.length).toBeGreaterThan(2);
        expect(t).not.toMatch(/[{}]/);
        for (const h of HIDDEN) expect(t.includes(h), `${d.id} ${h}`).toBe(false);
      }
    }
  });
  it('하트 · 조건이 필요한 카드는 넣지 않았다(연애 · 기록 조건 카드는 보류)', () => {
    for (const d of news as ActionDef[]) expect(d.target).not.toBe('heart');
  });
});

describe('새 카드: 한 주 안에서 돌아감', () => {
  it('카드마다 8개 시드에서 넣기 → 실행 → 결과 · 기력 · 효과가 맞다', () => {
    for (const id of NEW_IDS) {
      const def = actionDef(id)!;
      let good = 0;
      for (let seed = 1; seed <= 8; seed++) {
        const st = offGame(seed);
        expect(actionLock(st, def, R0)).toBeNull();
        expect(addSlot(st, id, targetsOf(def), R0)).toBeNull();
        const energy0 = st.manager.energy;
        const xp0 = { ...st.manager.xp };
        const combi0 = def.target === 'pair' ? Object.values(st.rel.pairs).map((p) => [p.combi, p.battle]) : [];
        expect(startWeek(st, R0, true)).toBeNull();
        continueWeek(st, R0, FOFF);
        answerAll(st, R0);
        const slot = st.week!.slots[0]!;
        expect(slot.status).toBe('done');
        // 기력: 비용 - 회복 (밤 회복은 매니저에게 없음). 회복 카드는 +5.
        const gain = (def.effects?.['me.energy'] ?? 0);
        expect(st.manager.energy).toBeLessThanOrEqual(energy0 - def.energy + gain + 100); // 상한 100
        for (const [k, by] of Object.entries(def.xp ?? {})) expect((st.manager.xp[k] ?? 0) - (xp0[k] ?? 0)).toBeGreaterThanOrEqual(by);
        const ok = !def.check || slot.grade === 'great' || slot.grade === 'success';
        if (ok) good++;
        if (def.target === 'pair' && ok) {
          const now = Object.values(st.rel.pairs).map((p) => [p.combi, p.battle]);
          expect(now.some((v, i) => v[0]! !== combi0[i]![0]! || v[1]! !== combi0[i]![1]!)).toBe(true);
        }
      }
      expect(good, `${id} 8판 중 성공`).toBeGreaterThan(0);
    }
  });
});

describe('새 카드: 선택이 한 장으로 쏠리지 않음', () => {
  /** 칸당 값: 기술 경험치 + 관계 · 신임 상승(+3 ≈ 경험치 2) + 기력 회복(10당 1), 비용 = 칸당 기력(최소 5). */
  const val = (d: ActionDef) => {
    const eff = { ...(d.effects ?? {}), ...(d.success ?? {}) };
    const rel = Object.entries(eff).filter(([k, v]) => v > 0 && /^(m\.|pair\.)/.test(k)).reduce((s, [, v]) => s + v * 0.7, 0);
    const xp = Object.values(d.xp ?? {}).reduce((s, v) => s + v, 0);
    const trust = (eff['co.trust'] ?? 0) * 2;
    const heal = (eff['me.energy'] ?? 0) / 10;
    return (xp + rel + trust + heal) / d.slots;
  };
  const cost = (d: ActionDef) => Math.max(5, d.energy / d.slots - (d.effects?.['me.energy'] ?? 0));
  it('새 카드 어느 것도 같은 갈래 기존 카드의 값 대비 효율이 1.6배를 넘지 않는다', () => {
    const olds = ACTIONS.filter((a) => !NEW_IDS.includes(a.id));
    const maxOld = Math.max(...olds.filter((a) => val(a) > 0).map((a) => val(a) / cost(a)));
    for (const id of NEW_IDS) {
      const d = actionDef(id)!;
      expect(val(d) / cost(d), id).toBeLessThanOrEqual(maxOld * 1.6);
    }
  });
  it('값 · 비용을 같이 보는 고르기 시늉 400주: 고른 카드가 12종 넘게 갈리고, 한 장이 40%를 넘지 않는다', () => {
    const rng = new Rng(1234);
    const count: Record<string, number> = {};
    let picks = 0;
    for (let week = 0; week < 400; week++) {
      const used: Record<string, number> = {};
      for (let slot = 0; slot < 3; slot++) {
        // 한 주 같은 카드 반복은 막혀 있음(같은 대상 한 번) · 쓴 만큼 시들해짐 + 그때그때 기분(잡음)
        const best = ACTIONS.filter((a) => a.target !== 'heart' && !used[a.id]).map((a) => ({
          a, s: (val(a) + 0.4 - cost(a) / 40 - (count[a.id] ?? 0) / (picks + 40) * 3) + rng.next() * 0.9,
        })).sort((x, y) => y.s - x.s)[0]!.a;
        used[best.id] = 1; count[best.id] = (count[best.id] ?? 0) + 1; picks++;
      }
    }
    const vals = Object.values(count);
    expect(vals.length).toBeGreaterThanOrEqual(12);
    expect(Math.max(...vals) / picks).toBeLessThan(0.4);
    expect(NEW_IDS.filter((id) => (count[id] ?? 0) > 0).length).toBeGreaterThanOrEqual(3);
  });
});

describe('공백기 여러 판(시드 12 × 6주): 새 카드를 섞어 넣어도 무사히 돈다', () => {
  it('사건 확률을 켠 채 무작위 계획으로 6주', () => {
    const used = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
      const st = offGame(seed, R);
      const pick = new Rng(seed * 31);
      for (let wk = 0; wk < 6; wk++) {
        if (!st.week || (st.week.phase as string) !== 'plan') break;
        const pool = ACTIONS.filter((a) => a.target !== 'heart');
        for (let t = 0; t < 8 && st.week.slots.length < 3; t++) {
          const d = pool[Math.floor(pick.next() * pool.length)]!;
          if (addSlot(st, d.id, targetsOf(d), R) === null) used.add(d.id);
        }
        startWeek(st, R, true);
        continueWeek(st, R, FOFF);
        answerAll(st, R);
        for (const m of st.members) {
          expect(Number.isFinite(m.state.stamina)).toBe(true);
          expect(m.state.stamina).toBeGreaterThanOrEqual(0);
        }
        expect(Number.isFinite(st.manager.energy)).toBe(true);
        if ((st.week?.phase as string) === 'summary') {
          st.week = null;
          openWeek(st, R, FOFF);
        }
      }
    }
    expect(NEW_IDS.filter((id) => used.has(id)).length).toBeGreaterThanOrEqual(6);
  });
});
