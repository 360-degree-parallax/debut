import { expect, it } from 'vitest';
import { R } from '../src/game';
import { gameYearDays } from '../src/core/calendar';
import { points } from '../src/core/points';
import { simulateYear } from './year-balance-sim';

// Opt in with GROWTH_LOG. Use one file per ratio to compare the same (style, seed) pairs.
const env = (globalThis as { process?: { env: Record<string, string> } }).process?.env ?? {};
const styles = ['care', 'balanced', 'focus', 'train', 'field', 'random'] as const;
const axes = ['vocal', 'dance', 'rap'] as const;
const year = gameYearDays(R);
const output = env.GROWTH_LOG;

it.skipIf(!output)('데뷔 후 24개월 성장 경로 비교', async () => {
  const { writeFileSync } = await import(/* @vite-ignore */ ['node', 'fs'].join(':'));
  const ratio = Number(env.GROWTH_RATIO ?? R.growth.firstCareerYear ?? 1);
  const count = Number(env.GROWTH_N || 1);
  expect(Number.isInteger(count) && count > 0 && ratio > 0).toBe(true);
  const recovery = Number(env.GROWTH_RECOVERY ?? R.growth.recoveryPoints ?? 0);
  expect(Number.isInteger(recovery) && recovery >= 0).toBe(true);
  const previousRecovery = R.growth.recoveryPoints;
  R.growth.recoveryPoints = recovery;
  const previous = R.growth.firstCareerYear;
  R.growth.firstCareerYear = ratio;
  try {
    const rows = [];
    for (const style of styles) for (let seed = 1; seed <= count; seed++) {
      let debut: number | null = null, firstA = -1, firstS = -1, firstSSS = -1;
      let flat = 0, maxFlat = 0, last = -1, prior: number[] | undefined;
      const samples: unknown[] = [];
      const snapshots: number[][] = [], rosters: string[][] = [];
      const policy = style === 'focus' || style === 'field' ? style : undefined;
      const run = simulateYear(style === 'focus' || style === 'field' ? 'balanced' : style, seed, year * 3, {
        policy, sameStart: !env.GROWTH_RAW,
        observe(s) {
          const d = s.company.debutDay;
          if (d != null && s.day >= d) debut = d;
          const scores = s.members.flatMap(m => axes.map(k => points(m.skills[k], R)));
          const top = Math.max(...scores);
          if (firstSSS < 0 && top >= R.notebook.skillGrade.SSS) firstSSS = s.day;
          if (firstA < 0 && top >= R.notebook.skillGrade.A) firstA = s.day;
          if (firstS < 0 && top >= R.notebook.skillGrade.S) firstS = s.day;
          if (debut == null) return false;
          const age = s.day - debut;
          if (age >= last + 7 || last < 0) {
            samples.push({
              age, scores, mode: s.mode, preset: s.week?.preset,
              raw: s.members.flatMap(m => axes.map(k => m.skills[k])),
              stamina: s.members.map(m => m.state.stamina),
              roster: s.members.map(m => m.id),
            });
            flat = prior && scores.length === prior.length && scores.every((v, i) => v === prior![i]) ? flat + 1 : 0;
            maxFlat = Math.max(maxFlat, flat);
            prior = scores;
            last = age;
          }
          for (const [i, t] of [0, year, 2 * year].entries()) if (age >= t && !snapshots[i]) {
            snapshots[i] = scores;
            rosters[i] = s.members.map(m => m.id);
          }
          return age >= 2 * year;
        }
      });
      rows.push({ ratio, recovery, samples, style, seed, firstA, firstS, firstSSS, rosters, debut, maxFlat, snapshots, last: run.lastDay, error: run.crash || run.softlock });
      writeFileSync(output!, JSON.stringify(rows));
    }
    expect(rows.filter(r => r.error)).toEqual([]);
    expect(rows.some(r => r.snapshots.length === 3)).toBe(true);
  } finally {
    R.growth.recoveryPoints = previousRecovery;
    R.growth.firstCareerYear = previous;
  }
}, 1800000);
