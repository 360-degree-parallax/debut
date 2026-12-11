// 새 게임 만들기. 포텐은 씨앗(DEC-065)에서, 센스 · 기질 · 화법 · 시작 실력은 뽑기.
// 관계 시작값은 주입(공통값, 미정 → 시험값). 인물별 손으로 쓴 값 없음(DEC-060).
import rosterJson from '../../data/roster-seeds.json';
import type { Fixture, Rules } from './config';
import {
  SAVE_VERSION, SKILLS, SPEECHES, TEMPERS, pairKey,
  type GameState, type Member, type PotentialSize, type SeedKey, type SkillId,
} from './model';
import { initIdol } from './idol';
import { modeOn } from './calendar';
import { reclassify } from './relations';
import { Rng } from './rng';
import { seedCeoStyle } from './notebook';
import { freshLedger } from './ledger';

export interface RosterSeed { id: string; name: string; seed: Record<SeedKey, number>; age: number | null; position: string | null }
export const ROSTER: RosterSeed[] = (rosterJson as { members: RosterSeed[] }).members;

const SEED_KEYS: SeedKey[] = ['vocal', 'dance', 'rap', 'charm'];
/** 씨앗 칸 → 7축(DEC-074 가안): 매력 씨앗은 매혹으로, 장악 · 예능 · 소통은 기울기 없음. */
const SEED_TO_SKILL: Record<SeedKey, SkillId> = { vocal: 'vocal', dance: 'dance', rap: 'rap', charm: 'allure' };

/** DEC-065 계산 규칙(가안 경계). */
export function seedToPotential(seed: Record<SeedKey, number>, R: Rules): { size: PotentialSize; lean: SkillId[] } {
  const sum = SEED_KEYS.reduce((a, k) => a + seed[k], 0);
  const r = R.seedSizeRule;
  const size: PotentialSize = sum <= r.smallMax ? '작음' : sum <= r.normalMax ? '보통' : sum <= r.bigMax ? '큼' : '아주 큼';
  const vals = SEED_KEYS.map((k) => seed[k]);
  const max = Math.max(...vals);
  const lean = max >= 4 ? SEED_KEYS.filter((k) => seed[k] === max).slice(0, 2).map((k) => SEED_TO_SKILL[k]) : [];
  return { size, lean };
}

/** DEC-064 · 074: 크기 + 기울기 → 실력마다 천장 7개. */
export function expandPotential(size: PotentialSize, lean: SkillId[], rng: Rng, R: Rules): Record<SkillId, number> {
  const base = R.potentialSize[size] ?? 70;
  const out = {} as Record<SkillId, number>;
  for (const k of SKILLS) {
    if (lean.length === 0) out[k] = base;
    else if (lean.includes(k)) out[k] = Math.min(100, base + rng.range(...R.potentialLean.leanPlus));
    else out[k] = Math.max(10, base - rng.range(...R.potentialLean.otherMinus));
    out[k] = Math.round(out[k]);
  }
  return out;
}

export function castMember(seed: RosterSeed, rng: Rng, R: Rules, F: Fixture): Member {
  const { size, lean } = seedToPotential(seed.seed, R);
  const ceiling = expandPotential(size, lean, rng, R);
  const skills = {} as Record<SkillId, number>;
  const [lo, hi] = F.memberStart.skillBelowCeiling as [number, number];
  for (const k of SKILLS) skills[k] = Math.max(5, Math.round(ceiling[k] - rng.range(lo, hi)));
  const draw = (range: number[]) => Math.round(rng.range(range[0] as number, range[1] as number));
  const temper = Object.fromEntries(TEMPERS.map((t) => [t, draw(F.memberStart.temper)])) as Member['temper'];
  const speech = Object.fromEntries(SPEECHES.map((t) => [t, draw(F.memberStart.speech)])) as Member['speech'];
  return {
    id: seed.id, name: seed.name, age: seed.age, position: seed.position,
    skills, potential: { size, lean, ceiling }, sense: draw(F.memberStart.sense),
    temper, speech, state: { ...F.memberStart.state },
    heartEligible: null, // 하트 대상 미정 → 비활성
  };
}

export function newGame(seed: number, memberIds: string[], R: Rules, F: Fixture): GameState {
  const rng = new Rng(seed);
  const members = memberIds.map((id) => {
    const s = ROSTER.find((x) => x.id === id);
    if (!s) throw new Error(`없는 멤버 id: ${id}`);
    return castMember(s, rng, R, F);
  });
  const st: GameState = {
    version: SAVE_VERSION, rng: rng.state, day: 0, minute: R.dayStartMinute, mode: modeOn(0, F.calendar, R), phase: 'morning',
    manager: {
      name: '매니저', energy: F.manager.energy, fame: F.manager.fame,
      xp: { ...F.manager.xp }, apt: { ...F.manager.apt }, conscience: F.manager.conscience,
    },
    group: { ...F.group }, company: { ...F.company, ceoStyle: seedCeoStyle(seed), debutDay: null }, // 대표 성향은 시드로(숨김)
    members, rel: { mgr: {}, pairs: {}, loyal: {} },
    memories: [], tags: [], rivalry: [], processed: [], queue: [], running: null,
    incidents: [], week: null, cooldown: {}, results: [], idol: {},
    checkpoint: { day: F.checkpoint.day, name: F.checkpoint.name, done: false, result: null },
    inbox: [], log: [], textPicks: {}, briefing: [], lastReal: null,
    reports: [], settle: {}, goals: {},
  };
  const S = F.relationStart;
  for (const m of members) {
    st.rel.mgr[m.id] = {
      ...S.manager, heart: m.heartEligible ? 0 : null, high: null, lastContact: { rapport: 0, chemi: 0 },
    };
    st.rel.loyal[m.id] = S.company.loyal;
  }
  for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) {
    const a = members[i]!.id, b = members[j]!.id;
    st.rel.pairs[pairKey(a, b)] = { a, b, ...S.pair, high: null, lastContact: { combi: 0, battle: 0 } };
  }
  reclassify(st, R);
  initIdol(st, R); // 처음 공개 프로필은 지금 값으로 바로 1회(DEC-074)
  st.ledger = freshLedger(st); // 월말 노트북 회사 장부
  return st;
}
