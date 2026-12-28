import { initialProgress } from './member-level';
// 새 게임은 Lv.1. 종목 추천과 기존 공개 모집·빠른 시작의 초기 실력만 이전 추첨을 사용한다.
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

export const POTENTIAL_SIZES: PotentialSize[] = ['작음', '보통', '큼', '아주 큼'];

/** 캐스팅 길마다 다른 점(창업 판, rules opening): 시작 실력이 천장에서 얼마나 아래인지 · 포텐 크기를 몇 칸 옮길지. */
export interface CastOpts { legacyStart?: boolean; skillBelowCeiling?: [number, number]; sizeShift?: number }

export function castMember(seed: RosterSeed, rng: Rng, R: Rules, F: Fixture, opts: CastOpts = {}): Member {
  const base = seedToPotential(seed.seed, R);
  const lean = base.lean;
  const si = Math.max(0, Math.min(POTENTIAL_SIZES.length - 1, POTENTIAL_SIZES.indexOf(base.size) + (opts.sizeShift ?? 0)));
  const size = POTENTIAL_SIZES[si]!;
  const ceiling = expandPotential(size, lean, rng, R);
  const skills = {} as Record<SkillId, number>;
  const [lo, hi] = opts.skillBelowCeiling ?? (F.memberStart.skillBelowCeiling as [number, number]);
  for (const k of SKILLS) skills[k] = Math.max(5, Math.round(ceiling[k] - rng.range(lo, hi)));
  const draw = (range: number[]) => Math.round(rng.range(range[0] as number, range[1] as number));
  const temper = Object.fromEntries(TEMPERS.map((t) => [t, draw(F.memberStart.temper)])) as Member['temper'];
  const speech = Object.fromEntries(SPEECHES.map((t) => [t, draw(F.memberStart.speech)])) as Member['speech'];
  // 과거 난수 순서를 유지한다. 성장 상한은 전원 공통, 첫 팀의 실력표를 우선한다.
  const practiceTargets={...ceiling};
  const fixed=R.opening.fixed4Start[seed.id];
  for (const k of SKILLS) {
    ceiling[k]=100;
    if (!opts.legacyStart) skills[k]=fixed?.[k] ?? 15;
  }
  if (!fixed && !opts.legacyStart) {
    const primary=lean.length ? lean : ['stage' as SkillId];
    for (const k of primary) skills[k]+=22/primary.length;
  }
  const member:Member = {
    id: seed.id, name: seed.name, age: seed.age, position: seed.position,
    skills, practiceTargets, potential: { size, lean, ceiling }, sense: draw(F.memberStart.sense),
    temper, speech, state: { ...F.memberStart.state },
    heartEligible: null, // 하트 대상 미정 → 비활성
  };
  member.progress=initialProgress(member);
  return member;
}

export function newGame(seed: number, memberIds: string[], R: Rules, F: Fixture): GameState {
  const rng = new Rng(seed);
  const members = memberIds.map((id) => {
    const s = ROSTER.find((x) => x.id === id);
    if (!s) throw new Error(`없는 멤버 id: ${id}`);
    return castMember(s, rng, R, F, {legacyStart:true});
  });
  const st: GameState = {
    version: SAVE_VERSION, rng: rng.state, day: 0, minute: R.dayStartMinute, mode: modeOn(0, F.calendar, R), phase: 'morning',
    manager: {
      name: '매니저', age: R.managerAge, fame: F.manager.fame,
      xp: { ...F.manager.xp }, apt: { ...F.manager.apt }, conscience: F.manager.conscience,
    },
    group: { ...F.group }, company: { ...F.company, ceoStyle: seedCeoStyle(seed), debutDay: 0 }, // 대표 성향은 시드로(숨김) · 빠른 시작 = 기존 공개 모집·빠른 시작
    members, rel: { mgr: {}, pairs: {}, loyal: {} },
    memories: [], tags: [], rivalry: [], processed: [], queue: [], running: null,
    incidents: [], cooldown: {}, results: [], idol: {},
    checkpoint: { day: F.checkpoint.day, name: F.checkpoint.name, done: false, result: null },
    inbox: [], log: [], textPicks: {}, briefing: [], lastReal: null,
    reports: [], settle: {}, goals: {},
    opening: null, otherCompany: [], calendar: null,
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

/** 판 중간에 멤버 하나를 들임(창업 판 캐스팅): 매니저 · 회사 · 기존 멤버와의 관계를 시작값(주입)으로. */
export function joinMember(st: GameState, m: Member, R: Rules, F: Fixture): void {
  const S = F.relationStart;
  st.rel.mgr[m.id] = { ...S.manager, heart: m.heartEligible ? 0 : null, high: null, lastContact: { rapport: st.day, chemi: st.day } };
  st.rel.loyal[m.id] = S.company.loyal;
  for (const o of st.members) {
    st.rel.pairs[pairKey(o.id, m.id)] = { a: o.id < m.id ? o.id : m.id, b: o.id < m.id ? m.id : o.id, ...S.pair, high: null, lastContact: { combi: st.day, battle: st.day } };
  }
  const former=st.formerLevels?.[m.id];
  if (former) {
    m.skills={...former.skills};
    m.progress={...former.progress};
    delete st.formerLevels![m.id];
  }
  st.members.push(m);
  reclassify(st, R);
}

/** 멤버를 판에서 뺌(데뷔조 탈락): 관계 · 유형 추적도 지움. 기억 기록은 남김. */
export function removeMember(st: GameState, id: string): void {
  const m=st.members.find(x=>x.id===id);
  if (m?.progress) (st.formerLevels??={})[id]={skills:{...m.skills},progress:{...m.progress}};
  st.members = st.members.filter((m) => m.id !== id);
  delete st.rel.mgr[id];
  delete st.rel.loyal[id];
  for (const k of Object.keys(st.rel.pairs)) if (k.split('|').includes(id)) delete st.rel.pairs[k];
  delete st.idol[id];
}
