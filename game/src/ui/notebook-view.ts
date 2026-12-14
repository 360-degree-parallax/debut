import { teamSize } from '../core/opening';
import { displayChange } from '../core/points';
// 수첩 · 나 화면이 읽는 값(W05 · W06, DEC-102). 화면 층이 쓰는 순수 함수만 — 엔진 상태를 읽고 보이는 값만 내보낸다.
// 숨김 값(관계 숫자 · 기질 · 화법 · 포텐 · 로열 · 양심)은 여기서 만들지 않는다. 새 글은 data/notebook-ui.json(자리글, DEC-100).
import uiJson from '../../data/notebook-ui.json';
import { RULES, type Rules } from '../core/config';
import { idolBadge, observationLine } from '../core/idol';
import { followOf, followPending } from '../core/followup';
import { won } from '../core/ledger';
import { GRADE_NAME } from '../core/judge';
import { REL_LABEL, SKILL_LABEL, STATE_LABEL, TAG_LABEL } from '../core/labels';
import { TALK_UI } from '../core/talk';
import { COMPETENCES, competenceLevel, needText, skillLevel } from '../core/manager';
import { SKILLS, pairKey, type GameState, type Grade, type Memory, type SkillId } from '../core/model';
import { GOALS, blackPair, goalMet, isDebuted } from '../core/notebook';
import { weekGrowth } from '../core/opening';
import { band3, loyalStep, mgrType, pairType } from '../core/relations';
import { TASKS, taskDef } from '../core/tasks';
import { ORIGIN_LINE, profileOf } from '../core/profile';
import { pickOneLiner, type Subject } from '../text/oneliners';
import relmapJson from '../../data/relmap.json';
import { mgrArrow, pairArrow, type Arrow } from '../core/relsnap';
import { memberColor } from './vn-logic';

/** 글 자리(Codex가 채움). 키 목록은 docs/text-handoff/w05-w06-notebook-me.md */
export const NB_TEXT = uiJson as unknown as Record<string, Record<string, string>>;
export const nbText = (group: string, key: string): string => NB_TEXT[group]?.[key] ?? '';

const WORD = { 낮음: '지침', 보통: '보통', 높음: '좋음' } as const;
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? id;
const PRETTY = (tag: string) => tag.replace(/_/g, ' ');
/** 한글 기억 태그만 화면에 보임(영문 id는 이름이 정해지기 전이라 거름) */
const showableTag = (tag: string) => /[가-힣]/.test(tag);

// ── 멤버 ─────────────────────────────────────────
export interface MemberCardView {
  id: string; name: string; position: string | null;
  /** 이미 판정된 유형만(없으면 빈 배열). 대표 · 보조 · 성장 */
  badges: { role: '대표' | '보조' | '성장'; name: string; family: string; top: boolean }[];
  state: { label: string; word: string }[];
  /** 체력 · 멘탈 · 의욕 막대용 채움 비율(0~100). 숫자는 화면에 안 냄 */
  bars: { label: string; pct: number }[];
  topSkills: { key: SkillId; label: string; value: number }[];
  /** 컨셉 칩 2개(방송 이미지 · 회사 포지션) */
  concept: string[];
  /** 「오디션 출신 · 특기 표정 따라 하기」. 값이 없으면 빠짐 */
  profileLine: string;
}

export function memberCards(s: GameState, R: Rules): MemberCardView[] {
  return s.members.map((m) => {
    const p = s.idol[m.id]?.profile;
    const list = [['대표', p?.main], ['보조', p?.sub], ['성장', p?.growth]] as const;
    const badges = p?.main
      ? list.flatMap(([role, id]) => {
          const b = id ? idolBadge(id) : undefined;
          return b ? [{ role, name: b.name, family: b.family, top: b.top }] : [];
        })
      : [];
    const state = (Object.keys(STATE_LABEL) as (keyof typeof STATE_LABEL)[]).map((k) => ({ label: STATE_LABEL[k], word: WORD[band3(m.state[k], R.bandEdges)] }));
    const bars = (Object.keys(STATE_LABEL) as (keyof typeof STATE_LABEL)[]).map((k) => ({ label: STATE_LABEL[k], pct: Math.max(0, Math.min(100, m.state[k])) }));
    const topSkills = [...SKILLS].sort((a, b) => m.skills[b] - m.skills[a] || SKILLS.indexOf(a) - SKILLS.indexOf(b)).slice(0, 2)
      .map((key) => ({ key, label: SKILL_LABEL[key], value: Math.round(m.skills[key]*10)/10 }));
    const pf = profileOf(m.id);
    const profileLine = [pf?.origin ? ORIGIN_LINE[pf.origin] : '', pf?.specialty ? `특기 ${pf.specialty}` : ''].filter(Boolean).join(' · ');
    return { id: m.id, name: m.name, position: m.position ?? null, badges, state, bars, topSkills, concept: pf ? [...pf.concept] : [], profileLine };
  });
}

export interface MemberDetailView {
  card: MemberCardView;
  groups: { name: string; skills: { key: SkillId; label: string; value: number }[] }[];
  observation: string | null;
  /** 활동 이력: 있었던 일만. 비면 「기록 없음」 */
  history: { label: string; value: string }[];
  recent: { day: number; task: string; grade: string; id: string }[];
  /** 최근 성장: null = 기준 기록 없음 */
  growth: { sinceDay: number; items: { label: string; before: number; after: number }[] } | null;
}

const GRADE_OF_SCORE: Record<number, Grade> = { 3: 'great', 2: 'success', 1: 'fail', 0: 'botch' };

export function memberDetail(s: GameState, id: string, R: Rules, groups: { name: string; skills: SkillId[] }[]): MemberDetailView | null {
  const m = s.members.find((x) => x.id === id);
  const card = memberCards(s, R).find((c) => c.id === id);
  if (!m || !card) return null;
  const tr = s.idol[id];
  const history: { label: string; value: string }[] = [];
  const train = tr?.trainDays.length ?? 0, self = tr?.selfDays?.length ?? 0;
  if (train) history.push({ label: '연습', value: `${train}일` });
  if (self) history.push({ label: '스스로 연습', value: `${self}일` });
  const acts = tr?.acts ?? [];
  for (const g of [3, 2, 1, 0]) {
    const n = acts.filter((a) => a.g === g).length;
    if (n) history.push({ label: `활동 ${GRADE_NAME[GRADE_OF_SCORE[g]!]}`, value: `${n}번` });
  }
  const recent = (s.followups?.list ?? []).filter((f) => f.members.includes(id)).slice(-4).reverse()
    .map((f) => ({ day: f.day, task: taskDef(f.task)?.name ?? f.task, grade: GRADE_NAME[f.actualGrade], id: f.sourceEventId }));
  const g = weekGrowth(s, 7)?.find((x) => x.member === id);
  const base = s.opening?.baseline;
  const growth = base && g
    ? { sinceDay: base.day, items: g.items.map((x) => ({ label: SKILL_LABEL[x.skill], before: x.before, after: x.after })) }
    : null;
  return {
    card,
    groups: groups.map((x) => ({ name: x.name, skills: x.skills.map((key) => ({ key, label: SKILL_LABEL[key], value: Math.round(m.skills[key]*10)/10 })) })),
    observation: observationLine(s, id, R),
    history, recent, growth,
  };
}

// ── 관계 세 값 공개(DEC-138): 호감도 · 신뢰도 · 경계심 현재값 + 100점 막대 + 최근 행동 한 줄 ──
export interface RelBarView { key: 'chemi' | 'rapport' | 'guard'; label: string; value: number; pct: number; openLower: boolean }
export interface MemberRelView { bars: RelBarView[]; head: string; guardLegend: string; recentHead: string; recent: string }
export function memberRel(s: GameState, id: string): MemberRelView | null {
  const r = s.rel.mgr[id];
  if (!r) return null;
  const U = TALK_UI.notebook;
  const bar = (key: RelBarView['key']): RelBarView => ({ key, label: REL_LABEL[key], value: Math.round(r[key]), pct: Math.max(0, Math.min(100, r[key])), openLower: key === 'guard' });
  const rc = s.talk?.recent[id];
  const recent = !rc ? U.recentNone! : rc.label ? `「${rc.label}」` : U[rc.kind === 'task' ? 'recentTask' : 'recentEvent']!;
  return { bars: [bar('chemi'), bar('rapport'), bar('guard')], head: U.head!, guardLegend: U.guardLegend!, recentHead: U.recentHead!, recent };
}

// ── 관계 ─────────────────────────────────────────
export interface CauseRow { from: string; to: string; text: string; status: '미해결' | '해결' | '남음'; day: number }
const causeStatus = (m: Memory): CauseRow['status'] => (m.status === 'unresolved' ? '미해결' : m.status === 'resolved' ? '해결' : '남음');

function causes(s: GameState, pairs: [string, string][]): CauseRow[] {
  return s.memories
    .filter((m) => (m.status === 'active' || m.status === 'unresolved' || m.status === 'resolved') && showableTag(m.tag) && pairs.some(([o, t]) => m.owner === o && m.targets.includes(t)))
    .sort((a, b) => b.eventDay - a.eventDay).slice(0, 6)
    .map((m) => ({ from: nameOf(s, m.owner), to: m.targets.map((t) => (t === 'manager' ? '매니저' : t === 'company' ? '회사' : nameOf(s, t))).join(' · '), text: PRETTY(m.tag), status: causeStatus(m), day: m.eventDay }));
}

export interface RelCell {
  key: string;
  a: string; b: string; // 이름
  /** 이미 분류된 이름(분류 전이면 null — 만들어 내지 않음) */
  label: string | null;
  /** 꼬리표(방향이 있으면 from → to) */
  tags: { text: string; from: string | null; to: string | null }[];
}
export interface RelDetail { title: string; label: string | null; tags: RelCell['tags']; oneLiner: string | null; causes: CauseRow[] }

const tagView = (s: GameState, tag: { tag: keyof typeof TAG_LABEL; subject: string; target: string }): RelCell['tags'][number] => {
  if (tag.tag === 'soloRival') return { text: TAG_LABEL.soloRival, from: nameOf(s, tag.subject), to: nameOf(s, tag.target) };
  if (tag.tag === 'nemesis') return { text: TAG_LABEL.nemesis, from: null, to: null };
  return { text: TAG_LABEL[tag.tag], from: nameOf(s, tag.subject), to: tag.target === 'manager' ? '매니저' : nameOf(s, tag.target) };
};

/** 멤버 조합 10쌍(5명이면). 위 삼각 순서 = 멤버 순서. */
export function pairCells(s: GameState, R: Rules = RULES): RelCell[] {
  const out: RelCell[] = [];
  for (let i = 0; i < s.members.length; i++) for (let j = i + 1; j < s.members.length; j++) {
    const A = s.members[i]!, B = s.members[j]!, k = pairKey(A.id, B.id);
    const rel = s.rel.pairs[k];
    const tags = s.tags.filter((t) => (t.tag === 'nemesis' && t.subject === k) || (t.tag === 'soloRival' && ((t.subject === A.id && t.target === B.id) || (t.subject === B.id && t.target === A.id)))).map((t) => tagView(s, t));
    out.push({ key: k, a: A.name, b: B.name, label: rel?.high ? pairType(rel, s, R) : null, tags });
  }
  return out;
}

export function pairDetail(s: GameState, a: string, b: string, R: Rules): RelDetail | null {
  const cell = pairCells(s, R).find((c) => c.key === pairKey(a, b));
  if (!cell) return null;
  const subj: Subject = { target: 'pair', a, b };
  return { title: `${cell.a} · ${cell.b}`, label: cell.label, tags: cell.tags, oneLiner: s.rel.pairs[cell.key] ? pickOneLiner(s, subj, R, false)?.text ?? null : null, causes: causes(s, [[a, b], [b, a]]) };
}

/** 매니저와 멤버 한 사람(멤버 → 매니저 방향) */
export function managerRows(s: GameState): { id: string; name: string; label: string | null; tags: RelCell['tags'] }[] {
  return s.members.map((m) => {
    const rel = s.rel.mgr[m.id];
    return {
      id: m.id, name: m.name, label: rel?.high ? mgrType(rel) : null,
      tags: s.tags.filter((t) => (t.tag === 'reliance' || t.tag === 'wariness') && t.subject === m.id && t.target === 'manager').map((t) => tagView(s, t)),
    };
  });
}
export function managerDetail(s: GameState, id: string, R: Rules): RelDetail | null {
  const row = managerRows(s).find((r) => r.id === id);
  if (!row) return null;
  return { title: `${row.name} → 매니저`, label: row.label, tags: row.tags, oneLiner: s.rel.mgr[id] ? pickOneLiner(s, { target: 'manager', member: id }, R, false)?.text ?? null : null, causes: causes(s, [[id, 'manager']]) };
}

/** 회사와 멤버 한 사람(멤버 → 회사 방향): 정해진 단계 이름 */
export function companyRows(s: GameState, R: Rules): { id: string; name: string; label: string | null }[] {
  return s.members.map((m) => ({ id: m.id, name: m.name, label: s.rel.loyal[m.id] === undefined ? null : loyalStep(s.rel.loyal[m.id]!, R.loyalBands) }));
}
export function companyDetail(s: GameState, id: string, R: Rules): RelDetail | null {
  const row = companyRows(s, R).find((r) => r.id === id);
  if (!row) return null;
  return { title: `${row.name} → 회사`, label: row.label, tags: [], oneLiner: row.label ? pickOneLiner(s, { target: 'company', member: id }, R, false)?.text ?? null : null, causes: causes(s, [[id, 'company']]) };
}

// ── 기록 ─────────────────────────────────────────
export type RecState = 'open' | 'done' | 'none';
export interface RecChip { text: string; neg: boolean; mag: number }
export interface RecGroup { who: string | null; chips: RecChip[] }
export interface RecordRow {
  key: string; day: number; minute: number;
  kind: 'result' | 'memory';
  title: string;
  /** 결과의 판정(없으면 null) */
  grade: string | null;
  changes: string[];
  /** 멤버 줄 × 칩(U6): 「보컬 +8」. 내려간 값은 neg · 크기 mag(큰 변화 2개만 먼저 보이는 기준) */
  groups: RecGroup[];
  notes: string[];
  who: string | null;
  state: RecState;
  /** sourceEventId(결과 카드 id) */
  source: string | null;
}

/** 기록 하나의 해결 상태: 후속이 필요한 일만 미해결 · 해결, 나머지는 none */
export function followState(s: GameState, id: string): RecState {
  const f = followOf(s, id);
  if (!f || (f.tier !== 'must' && f.tier !== 'option')) return 'none';
  if (f.resolved || (f.reply !== null && (f.card === null || f.card === '-'))) return 'done';
  if (followPending(s).some((p) => p.id === id)) return 'open';
  return s.day <= f.expiry ? 'open' : 'none';
}

const chipText = (c: { label: string; by: number; unit?: string; from?:number }) => `${c.label} ${c.unit === '원' ? won(c.by, true) : `${c.by > 0 ? '+' : ''}${displayChange(c, RULES)}`}`;

type Chg = { label: string; by: number; unit?: string; from?: number };
const chgValue = (c: Chg): string => (c.unit === '원' ? won(c.by, true) : `${c.by > 0 ? '+' : ''}${displayChange(c, RULES)}`).replace(/^-/, '−');
/** 바뀐 값들을 멤버 줄로 묶음(라벨 앞이 멤버 이름이면 그 줄, 아니면 이름 없는 줄). 칩 글 = 「보컬 +8」. */
export function chgGroups(s: GameState, changes: Chg[]): RecGroup[] {
  const names = s.members.map((m) => m.name).sort((a, b) => b.length - a.length);
  const out: RecGroup[] = [];
  for (const c of changes) {
    const who = names.find((n) => c.label.startsWith(`${n} `)) ?? null;
    const label = who ? c.label.slice(who.length + 1) : c.label;
    let g = out.find((x) => x.who === who);
    if (!g) { g = { who, chips: [] }; out.push(g); }
    const v = c.unit === '원' ? Math.abs(c.by) : Math.abs(displayChange(c, RULES));
    g.chips.push({ text: `${label} ${chgValue(c)}`, neg: c.by < 0, mag: v });
  }
  return out;
}

export function recordRows(s: GameState, limit = 30): RecordRow[] {
  const rows: RecordRow[] = s.results.slice(-limit).map((c) => {
    const f = followOf(s, c.id);
    return {
      key: `r:${c.id}`, day: c.day, minute: c.minute, kind: 'result', title: c.title,
      grade: c.roll ? GRADE_NAME[c.roll.grade] : null,
      changes: c.changes.map(chipText), groups: chgGroups(s, c.changes), notes: c.relationNotes,
      who: f ? f.members.map((id) => nameOf(s, id)).join(' · ') : null,
      state: followState(s, c.id), source: c.id,
    };
  });
  for (const m of s.memories) {
    if (!showableTag(m.tag) || (m.status !== 'unresolved' && m.status !== 'resolved')) continue;
    rows.push({
      key: `m:${m.id}`, day: m.eventDay, minute: 0, kind: 'memory', title: PRETTY(m.tag), grade: null, changes: [], groups: [], notes: [],
      who: `${nameOf(s, m.owner)} → ${m.targets.map((t) => (t === 'manager' ? '매니저' : t === 'company' ? '회사' : nameOf(s, t))).join(' · ')}`,
      state: m.status === 'unresolved' ? 'open' : 'done', source: m.eventId,
    });
  }
  return rows.sort((a, b) => b.day - a.day || b.minute - a.minute).slice(0, limit);
}

// ── 나 ───────────────────────────────────────────
export interface SkillView { id: string; name: string; level: number; xp: number; next: number | null; unlock: { task: string; approach: string; need: string } | null }
export interface AreaView { id: string; name: string; level: number; skills: SkillView[] }

/** 이 기술의 다음 단계에서 열리는 방식(업무 정의에 실제로 있는 것). 없으면 null. */
export function nextUnlock(skill: string, level: number): SkillView['unlock'] {
  let best: { lv: number; task: string; approach: string; need: Record<string, number> } | null = null;
  for (const t of TASKS) for (const a of t.approaches) {
    const lv = a.need?.[skill];
    if (lv !== undefined && lv > level && (!best || lv < best.lv)) best = { lv, task: t.name, approach: a.label, need: a.need! };
  }
  return best ? { task: best.task, approach: best.approach, need: needText(best.need) } : null;
}

export function areaViews(s: GameState, R: Rules): AreaView[] {
  return COMPETENCES.map((c) => ({
    id: c.id, name: c.name, level: competenceLevel(s, c.id, R),
    skills: c.skills.map(([id, name]) => {
      const level = skillLevel(s, id, R);
      return { id, name, level, xp: Math.round((s.manager.xp[id] ?? 0) * 10) / 10, next: R.skillLevels[level] ?? null, unlock: nextUnlock(id, level) };
    }),
  }));
}

export interface GoalView { id: string; label: string; done: boolean; locked: boolean }
/** 목표 장부(지금 상태, 상태를 바꾸지 않음) */
export function goalViews(s: GameState, R: Rules): GoalView[] {
  const debuted = isDebuted(s);
  return GOALS.map((g) => {
    const locked = g.phase === 'post' && !debuted;
    const done = !locked && (s.goals?.[g.id] !== undefined || goalMet(s, g, R));
    const label = g.kind === 'trainees' ? `${g.label.replace('{n}', String(teamSize(s, R)))} (지금 ${s.members.length}명)` : g.label;
    return { id: g.id, label, done, locked };
  });
}

export function moneyView(s: GameState) {
  const b = blackPair(s);
  return { balance: s.company.balance, tier: s.company.tier, monthNet: b.companyNet, blackMembers: b.blackMembers, members: b.members };
}

// ── 관계 지도(U7, DEC-150): 매니저 가운데 · 멤버 둘레 · 선마다 단계 이름(색 · 굵기) · 이번 주 ↑↓ ──
// 좌표는 0~100 정사각 칸(가로 · 세로 %). 보이는 값은 단계 이름 · 호감도 · 신뢰도 · 경계심뿐 — 숨김 값은 읽지 않는다.
export interface MapStyle { color: string; width: number; dash: string }
export interface MapEdge {
  id: string; kind: 'mgr' | 'pair';
  /** 이 선이 이어 주는 멤버 id(매니저 선은 멤버 하나, 조합 선은 둘) */
  members: string[];
  /** 읽어 주는 이름: 「한지율 ↔ 매니저」 · 「신동혁 · 한지율」 */
  name: string;
  stage: string | null;
  style: MapStyle;
  arrow: Arrow;
  /** SVG 경로(0~100 칸) */
  d: string;
  /** 단계 이름 칩 자리(없으면 칩 없음) */
  chip: { x: number; y: number } | null;
  /** 수첩 상세로 가는 열쇠: 묶음 + 고른 값 */
  group: 'mgr' | 'pair'; sel: string;
}
export interface MapNode {
  id: string; name: string; x: number; y: number;
  /** 멤버 컬러(응원봉 색) */
  color: string;
  /** 호감도 · 신뢰도 · 경계심 현재값(공개 값) */
  nums: { key: 'chemi' | 'rapport' | 'guard'; label: string; value: number }[];
  /** 숫자 칸이 얼굴의 어느 쪽인지(지도 가장자리 쪽으로 밀어 넣지 않게 바깥쪽을 고름) */
  numSide: 'above' | 'below' | 'left' | 'right';
}
export interface RelMapView { center: { x: number; y: number }; nodes: MapNode[]; edges: MapEdge[] }

const MAP = { cx: 50, cy: 50, ring: 33 } as const;
const STAGE_STYLE = relmapJson.stages as unknown as { mgr: Record<string, MapStyle>; pair: Record<string, MapStyle>; none: MapStyle };
export const RELMAP_TEXT = relmapJson.text as Record<string, string>;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** 멤버 n명을 원에 놓는 자리. 4명이면 네 모서리(오른쪽 위부터 시계 방향), 그 밖에는 맨 위부터. */
export function ringPoints(n: number): { x: number; y: number }[] {
  const off = n % 2 === 0 ? 180 / n : 0;
  return Array.from({ length: n }, (_, i) => {
    const a = ((-90 + (360 * i) / n + off) * Math.PI) / 180;
    return { x: r1(MAP.cx + MAP.ring * Math.cos(a)), y: r1(MAP.cy + MAP.ring * Math.sin(a)) };
  });
}

type Pt = { x: number; y: number };
const CHIP = { w: 17, h: 6 }; // 단계 칩 어림 크기(칸 %)
const bez = (p0: Pt, c: Pt, p1: Pt, t: number): Pt => ({
  x: (1 - t) ** 2 * p0.x + 2 * t * (1 - t) * c.x + t * t * p1.x,
  y: (1 - t) ** 2 * p0.y + 2 * t * (1 - t) * c.y + t * t * p1.y,
});
const hit = (p: Pt, q: Pt, w: number, h: number) => Math.abs(p.x - q.x) < w && Math.abs(p.y - q.y) < h;

/** 맨 위 줄(얼굴 위에 자리가 모자라는 곳)은 왼쪽 옆으로(오른쪽 위 구석은 회사 칸), 위쪽 절반은 위로, 아래쪽 절반은 아래로 */
export function numSideOf(p: { x: number; y: number }): MapNode['numSide'] {
  if (p.y < 24) return 'left';
  return p.y < MAP.cy - 1 ? 'above' : 'below';
}

export function relMapView(s: GameState, R: Rules = RULES): RelMapView {
  const ms = s.members, pts = ringPoints(ms.length), center = { x: MAP.cx, y: MAP.cy };
  const snap = s.relSnap ?? null;
  const placed: Pt[] = [center, ...pts]; // 칩이 피할 곳: 가운데 · 얼굴
  const blocked = (p: Pt) => placed.some((q, i) => (i === 0 ? hit(p, q, 12, 8) : i <= pts.length ? hit(p, q, 13, 11) : hit(p, q, CHIP.w, CHIP.h)));
  // 비어 있는 자리를 순서대로 찾고, 다 막혔으면 첫 자리에 그냥 둠(단계 이름은 늘 보여야 함)
  const pickChip = (at: (t: number) => Pt, ts: number[]): Pt => {
    for (const t of ts) { const p = at(t); if (!blocked(p)) { placed.push(p); return p; } }
    const p = at(ts[0]!); placed.push(p); return p;
  };
  const edges: MapEdge[] = [];
  const nodes: MapNode[] = ms.map((m, i) => {
    const r = s.rel.mgr[m.id], p = pts[i]!;
    const nums = r ? (['chemi', 'rapport', 'guard'] as const).map((key) => ({ key, label: REL_LABEL[key], value: Math.round(r[key]) })) : [];
    return { id: m.id, name: m.name, x: p.x, y: p.y, color: memberColor(m.id)?.bg ?? '#8A939E', nums, numSide: numSideOf(p) };
  });
  // 매니저 ↔ 멤버(곧은 선). 칩은 가운데에서 먼 쪽부터 찾음(얼굴 바로 앞)
  ms.forEach((m, i) => {
    const rel = s.rel.mgr[m.id], p = pts[i]!;
    const stage = rel?.high ? mgrType(rel) : null;
    const style = (stage && STAGE_STYLE.mgr[stage]) || STAGE_STYLE.none;
    const now = rel ? { chemi: Math.round(rel.chemi), rapport: Math.round(rel.rapport), guard: Math.round(rel.guard) } : undefined;
    edges.push({
      id: `mgr:${m.id}`, kind: 'mgr', members: [m.id], name: `${m.name} ↔ 매니저`, stage, style,
      arrow: mgrArrow(snap?.mgr[m.id], now),
      d: `M ${center.x} ${center.y} L ${p.x} ${p.y}`,
      chip: stage ? pickChip((t) => ({ x: r1(center.x + (p.x - center.x) * t), y: r1(center.y + (p.y - center.y) * t) }), [0.5, 0.44, 0.56, 0.4, 0.6]) : null,
      group: 'mgr', sel: m.id,
    });
  });
  // 멤버 ↔ 멤버(바깥으로 휜 선: 가운데를 지나는 선도 매니저 선과 겹치지 않게 옆으로 휘게 함)
  for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
    const A = ms[i]!, B = ms[j]!, p0 = pts[i]!, p1 = pts[j]!, k = pairKey(A.id, B.id);
    const rel = s.rel.pairs[k];
    const stage = rel?.high ? pairType(rel, s, R) : null;
    const style = (stage && STAGE_STYLE.pair[stage]) || STAGE_STYLE.none;
    const mid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
    const len = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
    let nx = mid.x - MAP.cx, ny = mid.y - MAP.cy; const nl = Math.hypot(nx, ny);
    const thru = nl < 6; // 가운데를 지나는 선: 한쪽(시계 방향) 옆으로
    if (thru) { nx = -(p1.y - p0.y) / len; ny = (p1.x - p0.x) / len; } else { nx /= nl; ny /= nl; }
    const bulge = thru ? 28 : Math.min(14, len * 0.22);
    const c = { x: mid.x + nx * bulge, y: mid.y + ny * bulge };
    edges.push({
      id: `pair:${k}`, kind: 'pair', members: [A.id, B.id], name: `${A.name} · ${B.name}`, stage, style,
      arrow: pairArrow(snap, k, stage),
      d: `M ${p0.x} ${p0.y} Q ${r1(c.x)} ${r1(c.y)} ${p1.x} ${p1.y}`,
      chip: stage ? pickChip((t) => { const q = bez(p0, c, p1, t); return { x: r1(q.x), y: r1(q.y) }; }, [0.5, 0.4, 0.6, 0.3, 0.7, 0.22, 0.78]) : null,
      group: 'pair', sel: k,
    });
  }
  return { center, nodes, edges };
}
