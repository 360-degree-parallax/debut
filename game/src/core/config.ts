// config/rules.json에서 값만 꺼낸다. 엔진은 이 모양의 객체를 주입받는다(테스트에서 바꿔 끼우기 쉽게).
import rulesJson from '../../config/rules.json';
import fixtureJson from '../../fixtures/test-start.json';

type V<T> = { value: T; status: string; source: string };
const v = <T>(x: unknown) => (x as V<T>).value;
const r = rulesJson as Record<string, any>;

export interface DecayRule { graceDays: number; perDay: number; floor: number }

export interface Rules {
  decay: Partial<Record<'rapport' | 'chemi' | 'combi' | 'battle', DecayRule>>;
  hiLo: { first: number; up: number; down: number };
  guardCrackBands: { mid: number; high: number };
  loyalBands: number[];
  stageWidth: number;
  tags: {
    reliance: { on: { chemiMin: number; mentalMax: number }; off: { chemiBelow: number; mentalAtLeast: number } };
    wariness: { on: { guardMin: number; memoryTag: string }; off: { guardBelow: number } };
    soloRival: { windowDays: number; minActs: number };
    nemesis: { on: { battleMin: number; crackMin: number }; off: { battleBelow: number; crackBelow: number } };
  };
  memoryLifetime: Record<string, number | null>;
  bandEdges: { mid: number; high: number };
  potentialSize: Record<string, number>;
  potentialLean: { leanPlus: [number, number]; otherMinus: [number, number] };
  seedSizeRule: { smallMax: number; normalMax: number; bigMax: number };
  growth: { basePerSlot: number; senseRef: number; innateFactor: Partial<Record<string, number>> };
  contractYears: number;
  workdayMinutes: number;
  dayStartMinute: number;
  realMsPerGameHour: number;
  skillLevels: number[];
  judge: { base: number; perLevel: number; aptWeight: number; lowEnergy: [number, number][]; relWeight: number; greatShare: number; botchShare: number; min: number; max: number };
  gradeScale: Record<'great' | 'success' | 'fail' | 'botch', number>;
  offseason: OffseasonRules;
}

/** 공백기 주간 모드(DEC-059, con-05-offseason-rules 가안). */
export interface OffseasonRules {
  calendar: { prepDays: number; activeDays: number };
  routinePresets: Record<'recover' | 'balance' | 'focus', { practice: number; pattern: string }>;
  practiceMix: Record<string, number>;
  practice: { slotsPerDay: number; stamina: number; minStamina: number; staminaRef: number; motivBase: number; motivRef: number };
  rest: { stamina: number; mentalPerDay: number; mentalWeekCap: number };
  managerSlots: { bands: [number, number][]; dutyMinDays: number; dutyPenalty: number };
  managerDailyEnergy: number;
  incidents: { perWeek: { normal: number; major: number }; sameTargetDays: number; rateScale: number };
}

export const RULES: Rules = {
  decay: v(r.relations.decay),
  hiLo: v(r.relations.hiLo),
  guardCrackBands: v(r.relations.guardCrackBands),
  loyalBands: v(r.relations.loyalBands),
  stageWidth: v(r.relations.stageWidth),
  tags: v(r.relations.tags),
  memoryLifetime: v(r.memory.lifetimeDays),
  bandEdges: v(r.member.bandEdges),
  potentialSize: v(r.member.potentialSize),
  potentialLean: v(r.member.potentialLean),
  seedSizeRule: v(r.member.seedSizeRule),
  growth: v(r.member.growth),
  contractYears: v(r.contract.years),
  workdayMinutes: v(r.time.workdayMinutes),
  dayStartMinute: v(r.time.dayStartMinute),
  realMsPerGameHour: v(r.time.realMsPerGameHour),
  skillLevels: v(r.manager.skillLevels),
  judge: v(r.manager.judge),
  gradeScale: v(r.manager.gradeScale),
  offseason: Object.fromEntries(Object.entries(r.offseason).map(([k, x]) => [k, v(x)])) as unknown as OffseasonRules,
};

/** 시험 전용 값(제품 값 아님). */
export type Fixture = typeof fixtureJson;
export const TEST_FIXTURE: Fixture = fixtureJson;
