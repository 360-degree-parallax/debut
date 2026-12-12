// 떠난 멤버 근황(DEC-098, 08-spec/systems/con-05-next-gen.md §3)의 상태 · 값 · 갈 길 정하기.
// 떠난 사람(탈퇴 · 셀렉에서 안 뽑음 · 보낸 후보 · 놓친 후보 · 데뷔조에서 빠짐)은 사라지지 않고 숨은 「갈 길」을 받는다:
// 솔로 · 배우(예능) · 은퇴 · 라이벌 회사. 갈 길은 떠날 때의 숨김 값(실력 · 기질 · 상태 · 라포)으로 무게를 정해 뽑음.
// 이 파일은 기록만 한다(밤 · 소식 · 톡은 alumni-night.ts). opening.ts · exit.ts가 떠나는 순간에 noteAlumni를 부름.
// 화면 · 브라우저 API를 쓰지 않는다. 숨김 값(갈 길 · warm · met)은 글로도 내보내지 않는다 — 화면은 alumni-night.ts alumniView만.
// 난수: 이 판 alumni.seed + id로 만든 따로 난수 — 게임 난수(st.rng)를 건드리지 않음.
import alumniJson from '../../data/alumni.json';
import type { Rules } from './config';
import { CORE_SKILLS, type GameState, type Member } from './model';
import { Rng, hashStr } from './rng';

export type AlumPath = 'solo' | 'actor' | 'retire' | 'rival';
export const ALUM_PATHS: AlumPath[] = ['solo', 'actor', 'retire', 'rival'];
/** 어떻게 떠났나(보이는 사실). exit = 탈퇴(DEC-093) · select = 셀렉에서 안 뽑음 · pass = 보낸 후보 · miss = 놓친 후보 · cut = 데뷔조에서 빠짐 */
export type AlumWhy = 'exit' | 'select' | 'pass' | 'miss' | 'cut';

// ── 값(config/rules.json alumni, 모두 가안) ─────────────────
export interface AlumniRules {
  timing: { firstNews: [number, number]; every: [number, number]; perDayMax: number };
  track: { others: number };
  paths: {
    mid: number; min: number;
    base: Record<AlumPath, number>;
    solo: { core: number; allure: number };
    actor: { variety: number; allure: number; talk: number };
    retire: { mental: number; motivation: number };
    rival: { stubborn: number; rapport: number; guard: number; trainee: number };
  };
  warm: { rapport: number };
  link: {
    chance: number; warmBonus: number; retireBonus: number; minGap: number; globalGap: number; arriveMinute: number;
    effects: { miss: { mental: number; motivation: number }; spur: { motivation: number; mental: number } };
  };
  pulse: { likes: number };
}
export const AR = (R: Rules): AlumniRules => R.alumni;

// ── 상태(GameState.alumni, 저장 6판 선택 칸) ───────────────
export interface Alum {
  id: string;
  name: string;
  why: AlumWhy;
  left: number; // 떠난 날
  path: AlumPath; // 숨김(첫 소식 전엔 화면에 없음)
  warm: boolean; // 숨김: 떠날 때 매니저와 사이가 좋았나(톡이 더 자주)
  met: string[]; // 숨김: 함께 지낸 멤버 id(톡 답 효과 대상)
  next: number; // 다음 소식 날
  news: number; // 지금까지 소식 수
  seen: boolean; // 첫 소식이 나옴 = 지금 길이 보임
  last: number | null;
  group: string | null; // 라이벌 길: 데뷔한 그룹 이름(보이는 사실, 소식이 난 뒤에만 채움)
  linkLast: number | null;
  links: number;
}
export interface AlumniState {
  seed: number;
  people: Alum[];
  lastLink: number | null;
  today: { day: number; n: number };
}

export function freshAlumni(st: GameState): AlumniState {
  return { seed: hashStr(`alumni:${st.rng}:${st.day}`), people: [], lastLink: null, today: { day: -1, n: 0 } };
}
export function ensureAlumni(st: GameState): AlumniState {
  if (!st.alumni) st.alumni = freshAlumni(st);
  return st.alumni;
}
export const alumRng = (st: GameState, ...salt: (string | number)[]) => new Rng(hashStr(`${ensureAlumni(st).seed}:${salt.join(':')}`));

// ── 글 ─────────────────────────────────────────────
export interface AlumNews { press: string; pulse: string | null; photo: string | null; buzz: { tag: '응원' | '분석' | '밈' | '비판' | '정보'; title: string } | null }
export interface AlumLinkDef { open: string; fmt?: 'photo'; meta?: string; replies: { id: 'miss' | 'spur' | 'line'; label: string; say: string }[] }
export const ALUMNI_TEXT = alumniJson as unknown as {
  why: Record<AlumWhy, string>;
  origin: Record<AlumWhy, string>;
  path: Record<AlumPath, string>;
  rivalTrainee: string; rivalGroup: string; none: string; room: string;
  ledger: { title: string; empty: string; left: string; hint: string };
  news: { solo: AlumNews[][]; actor: AlumNews[][]; retire: AlumNews[][]; rival: AlumNews[][]; rivalGroup: AlumNews[][]; rivalRank: AlumNews[] };
  comments: Record<AlumPath, string[][]>;
  link: Record<AlumPath, AlumLinkDef[]>;
  brief: string;
  dev: string[];
};

// ── 갈 길 무게(숨김 값 → 무게). 값이 없으면(옛 저장) 기본 무게만 ────────
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
export function pathWeights(st: GameState, m: Member | null, why: AlumWhy, R: Rules, rel?: { rapport: number; guard: number } | null): Record<AlumPath, number> {
  const P = AR(R).paths;
  const up = (v: number) => Math.max(0, v - P.mid);
  const down = (v: number) => Math.max(0, P.mid - v);
  const w: Record<AlumPath, number> = { ...P.base };
  if (m) {
    w.solo += P.solo.core * up(avg(CORE_SKILLS.map((k) => m.skills[k]))) + P.solo.allure * up(m.skills.allure);
    w.actor += P.actor.variety * up(m.skills.variety) + P.actor.allure * up(m.skills.allure) + P.actor.talk * up(m.temper.talk);
    w.retire += P.retire.mental * down(m.state.mental) + P.retire.motivation * down(m.state.motivation);
    w.rival += P.rival.stubborn * up(m.temper.stubborn);
  }
  if (rel) w.rival += P.rival.rapport * down(rel.rapport) + P.rival.guard * up(rel.guard);
  if (why !== 'exit') w.rival += P.rival.trainee; // 다른 회사로 간 연습생은 라이벌 회사 쪽이 조금 더 쉬움(DEC-089)
  for (const k of Object.keys(w) as AlumPath[]) w[k] = Math.max(P.min, w[k]);
  return w;
}
function pickPath(rng: Rng, w: Record<AlumPath, number>): AlumPath {
  const tot = ALUM_PATHS.reduce((a, k) => a + w[k], 0);
  let r = rng.next() * tot;
  for (const k of ALUM_PATHS) { r -= w[k]; if (r <= 0) return k; }
  return 'retire';
}
export const between = (rng: Rng, [lo, hi]: [number, number]) => rng.int(lo, hi);

/**
 * 떠나는 순간에 기록(opening.ts · exit.ts가 부름). member는 숨김 값까지 다 있는 원본 — 여기서 갈 길만 정하고 값은 버림.
 * pass · miss(잠깐 본 후보)는 track.others명까지만 따라감. 같은 id는 한 번만.
 */
export function noteAlumni(st: GameState, R: Rules, members: (Member | { id: string; name: string })[], why: AlumWhy, met: string[]): void {
  if (!R.alumni) return;
  const a = ensureAlumni(st);
  for (const m of members) {
    if (a.people.some((p) => p.id === m.id)) continue;
    if ((why === 'pass' || why === 'miss') && a.people.filter((p) => p.why === 'pass' || p.why === 'miss').length >= AR(R).track.others) continue;
    const full = 'skills' in m ? m : null;
    const rel = why === 'exit' ? st.rel.mgr[m.id] ?? null : null;
    const rng = alumRng(st, 'path', m.id);
    const path = pickPath(rng, pathWeights(st, full, why, R, rel));
    a.people.push({
      id: m.id, name: m.name, why, left: st.day, path,
      warm: !!rel && rel.rapport >= AR(R).warm.rapport,
      met: met.filter((x) => x !== m.id),
      next: st.day + between(rng, AR(R).timing.firstNews),
      news: 0, seen: false, last: null, group: null, linkLast: null, links: 0,
    });
  }
}
