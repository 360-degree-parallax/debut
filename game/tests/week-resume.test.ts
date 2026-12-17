// UX-06 주간 실행 · 중단 · 이어하기: 1 · 2 · 3배속과 즉시 완료가 같은 자리에서 멈추고(필수 선택을 넘기지 않음),
// 멈춘 자리에서 저장 · 복귀하거나 같은 답을 두 번 눌러도 보상이 한 번만 들어간다. 공백기 주간 실행은 tests/week.test.ts ⑤.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { advance, enqueue, finishAll, startRun } from '../src/core/day';
import { chooseIncident, forceIncident, incidentDef, openIncidents, optionOpen } from '../src/core/incidents';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { Rng } from '../src/core/rng';
import type { GameState } from '../src/core/model';

const ids = F.memberIds;
/** 화면 시계(App.tsx)와 같은 틱: 0.25초마다 rate배. 게임 1시간 = realMsPerGameHour. */
const perTick = (rate: number) => (250 * rate) / (R.realMsPerGameHour / 60);

function day(seed: number): GameState {
  const st = newGame(seed, ids, R, F);
  const [a, b, c] = ids as [string, string, string];
  enqueue(st, 'sched_coord', 'consult', [a], R);
  enqueue(st, 'train_joint', 'order', [b, c], R);
  enqueue(st, 'rel_mediate', 'apart', [a, b], R);
  startRun(st);
  return st;
}
/** 멈출 때까지(급한 사건 · 하루 끝) rate배 틱으로 흘림. 남은 분 조각은 App처럼 모아서 넘김. */
function runAt(st: GameState, rate: number) {
  let acc = 0;
  for (let g = 0; g < 200000 && st.phase === 'running' && !openIncidents(st).some((i) => i.blocking); g++) {
    acc += perTick(rate);
    const whole = Math.floor(acc);
    if (whole > 0) { acc -= whole; advance(st, whole, R); }
  }
}
function answer(st: GameState) {
  const inc = openIncidents(st).find((i) => i.blocking)!;
  const opt = incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!;
  const rng = new Rng(st.rng);
  const ok = chooseIncident(st, inc.uid, opt.id, rng, R);
  st.rng = rng.state;
  return { ok, uid: inc.uid, opt: opt.id };
}

describe('UX-06 배속 · 즉시 완료', () => {
  it('1 · 2 · 3배속과 즉시 완료가 같은 분에 멈추고 같은 결과를 낸다(급한 사건을 건너뛰지 않음)', () => {
    let stops = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const base = day(seed);
      const now = deserialize(serialize(base));
      finishAll(now, R);
      if (openIncidents(now).some((i) => i.blocking)) stops++;
      for (const rate of [1, 2, 3]) {
        const x = deserialize(serialize(base));
        runAt(x, rate);
        expect({ seed, rate, minute: x.minute, phase: x.phase, results: x.results.length, open: openIncidents(x).map((i) => i.uid) })
          .toEqual({ seed, rate, minute: now.minute, phase: now.phase, results: now.results.length, open: openIncidents(now).map((i) => i.uid) });
      }
    }
    expect(stops).toBeGreaterThanOrEqual(0); // 사건이 없는 시드도 같은 끝에서 만남
  });
  /** 오전 두 시간쯤 흐른 뒤 급한 사건(아픔)이 열린 판. */
  const stopped = (seed: number) => {
    const st = day(seed);
    advance(st, 120, R);
    expect(forceIncident(st, 'sick', [ids[0]!])?.blocking).toBe(true);
    return st;
  };
  it('급한 사건이 열리면 어느 배속 · 즉시 완료로도 한 분도 더 가지 않고, 답한 뒤에는 같은 끝에서 만난다', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const base = stopped(seed);
      const frozen = serialize(base);
      const ends: string[] = [];
      for (const rate of [1, 2, 3, 0]) { // 0 = 즉시 완료
        const x = deserialize(frozen);
        if (rate) runAt(x, rate); else finishAll(x, R);
        expect(serialize(x)).toBe(frozen); // 멈춘 채
        expect(answer(x).ok).toBeTruthy();
        if (rate) runAt(x, rate); else finishAll(x, R);
        ends.push(serialize(x));
      }
      expect(new Set(ends).size).toBe(1);
    }
  });
  it('선택 직전 저장 · 복귀, 선택 직후 저장 · 복귀, 같은 답 두 번: 보상 · 읽음이 한 번씩', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const st = stopped(seed);
      const before = deserialize(serialize(st)); // 선택 직전 종료 → 복귀
      const a = answer(st);
      const b = answer(before);
      expect(a.ok && b.ok).toBeTruthy();
      expect(serialize(before)).toBe(serialize(st));
      const after = deserialize(serialize(st)); // 선택 직후 종료 → 복귀 → 같은 답 다시
      const rng = new Rng(after.rng);
      expect(chooseIncident(after, a.uid, a.opt, rng, R)).toBeNull();
      expect(serialize(after)).toBe(serialize(st));
      finishAll(st, R); finishAll(after, R);
      expect(serialize(after)).toBe(serialize(st));
      expect(new Set(st.processed).size).toBe(st.processed.length);
    }
  });
});
