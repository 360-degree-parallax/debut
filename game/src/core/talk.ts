// 톡 보상 · 관계 세 값 공개(DEC-138). 화면 · 브라우저 API를 쓰지 않는다.
// 한 규칙으로 모든 톡: ① 관계 선택 한 묶음 = 호감(chemi) · 신뢰(rapport) 합 2점(짧은 일상 답 1점, 경계심은 데이터가 말할 때만) — 기존 효과의 r · c를 교체(덧붙이지 않음)
// ② 답한 대화 1건당 그 답에서 쓴 매니저 세부 기술 경험 +1, 하루 최대 talksPerDay건(관계가 100이어도 지급) ③ 멤버 실력은 대화 안에서 직접 해 볼 때(try)만.
// 선택지마다 기술 · 관계 · try는 ① 답 데이터의 skill · rel · try 칸 ② data/talk-rewards.json overrides ③ 아래 규칙(톤 · 효과 · 키워드)에서 정해짐(앞이 이김).
// 대표 신임 · 숨김 값은 건드리지 않음. 값은 rules.json talk(가안), 글은 data/talk-ui.json.
import talkRewards from '../../data/talk-rewards.json';
import talkUi from '../../data/talk-ui.json';
import type { Rules } from './config';
import type { GameEvent } from './events';
import { applyEvent } from './events';
import { REL_LABEL, SKILL_LABEL } from './labels';
import { SKILL_NAME } from './manager';
import { clamp, type GameState, type MgrAxis, type SkillId } from './model';

export interface TalkRules {
  pointsPerChoice: number;
  shortReply: number;
  shortTrig: string[];
  expPerTalk: number;
  talksPerDay: number;
  memberSkillPerTry: number;
  recentLabelMax: number;
  paidKeep: number;
  start: Record<string, { chemi: number; rapport: number; guard: number }>;
  startExp: Record<string, number>;
}

export interface TalkState {
  /** 경험을 준 마지막 날 · 그날 준 대화 수(하루 한도) */
  expDay: number;
  expN: number;
  /** 이미 지급한 키(다시 읽기 · 불러오기 · 다시 재생에 두 번 주지 않음) */
  paid: string[];
  /** 멤버 → 가장 최근에 관계가 바뀐 행동(수첩 한 줄). label = 그때 고른 답 글, 없으면 kind = 업무 · 사건 종류 */
  recent: Record<string, { key: string; label?: string; kind?: string; day: number }>;
}
export const freshTalk = (): TalkState => ({ expDay: -1, expN: 0, paid: [], recent: {} });
export function ensureTalk(st: GameState): TalkState {
  if (!st.talk) st.talk = freshTalk();
  return st.talk;
}

// ── 데이터 ─────────────────────────────────────────
export interface RelBy { c?: number; r?: number; g?: number }
/** free = 하루 경험 한도와 별개로 이 답의 경험을 줌(한도 칸도 안 올림) — 첫 주 대본의 정해진 장면(DAY 2 15:10 · 21:47)이 같은 날 두 번 줘야 함. noExp = 경험 없음(관계만). */
export interface TalkOverride { skill?: string; rel?: RelBy; try?: string; reason?: string; free?: boolean; noExp?: boolean }
interface RewardData { status: string; overrides: Record<string, TalkOverride>; eventSkill: Record<string, [string, string, boolean]>; topicSkill: Record<string, [string, boolean]> }
export const REWARDS = talkRewards as unknown as RewardData;
export const TALK_UI = talkUi as unknown as {
  result: { me: string; exp: string; joint: string; group: string; progress: string; progressMax: string };
  notebook: Record<string, string>;
  chat: { skillHint: string };
};

/** 답 하나의 보상 정보. skill = 매니저 세부 기술 id. check = 규칙이 확신하지 못해 Codex가 확인할 것. */
export interface RewardMeta { skill: string; rel: RelBy; try?: SkillId; reason: string; check: boolean; free?: boolean; noExp?: boolean }

/** 보상을 정하는 데 읽는 답의 모습(기존 데이터에서 그대로 뽑음). */
export interface ChoiceCtx {
  key: string;
  label: string;
  kind: string; // member | group | outsider | arc | call | first | link ...
  trig?: string;
  topic?: string;
  role?: string; // 바깥 인물 역할
  arcId?: string;
  tone?: string;
  eff?: Record<string, number | string>;
  /** 선 긋기 답(기본 답 포함) */
  line?: boolean;
  /** 데이터가 관계 효과 없음을 말함(LINK fx n 등) */
  noRel?: boolean;
  /** 답 데이터에 직접 적은 보상 칸 */
  inline?: TalkOverride;
}

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const has = (re: RegExp, s: string) => re.test(s);

/** 기술 규칙(위에서부터 처음 맞는 것). certain=false면 「확인 필요」. */
function skillRule(c: ChoiceCtx): { skill: string; reason: string; certain: boolean } {
  const e = c.eff ?? {};
  const label = c.label;
  if (c.kind === 'group') return c.topic?.includes('crack') ? { skill: 'mediate', reason: '단톡 날 선 분위기에 끼어듦(중재)', certain: true } : { skill: 'mind', reason: '단톡 잡담에 끼어들어 분위기를 살림(마음)', certain: false };
  if (c.kind === 'first') {
    const m: Record<string, [string, string, boolean]> = {
      hi: ['mind', '안부 묻기(마음)', true], praise: ['coach', '칭찬하기 · 성장을 짚어 줌(지도)', false], yesterday: ['observe', '어제 일 묻기 · 지난 일을 살핌(관찰)', true],
      plan: ['coord', '일정 미리 알리기(조율)', true], call: ['mind', '전화 걸기(마음)', false],
    };
    const x = m[c.topic ?? ''];
    if (x) return { skill: x[0], reason: x[1], certain: x[2] };
  }
  if (c.line || c.tone === 'line') return { skill: 'coord', reason: '선 긋기 · 일과 일정을 갈라 말함(조율)', certain: false };
  if (c.kind === 'outsider' && c.role) {
    const m: Record<string, [string, string]> = {
      ceo: ['office', '대표 지시 · 보고 응대(사내)'], senior: ['network', '선배 · 업계 소문 응대(인맥)'], producer: ['network', '제작 쪽 연락 응대(인맥)'],
      trainer: ['coach', '트레이너와 실력 이야기(지도)'], writer: ['press', '방송 작가 응대(언론)'], reporter: ['press', '기자 응대(언론)'],
      family: ['mind', '멤버 가족 응대(마음)'], friend: ['mind', '멤버 친구 응대(마음)'], planner: ['negotiate', '행사 담당자 조율(협상)'],
    };
    const x = m[c.role];
    if (x) return { skill: x[0], reason: x[1], certain: true };
  }
  if (c.arcId) {
    const m: Record<string, [string, string]> = {
      arc_body: ['health', '몸 사연(건강)'], arc_quit: ['mind', '그만두려는 마음 사연(마음)'], arc_friend: ['mind', '친구 사연(마음)'],
      arc_money: ['negotiate', '돈 사연(협상)'], arc_misread: ['mediate', '오해 사연(중재)'],
    };
    const x = m[c.arcId];
    if (x) return { skill: x[0], reason: x[1], certain: c.arcId !== 'arc_money' };
  }
  if (c.trig === 'pair' || e.crack !== undefined || e.combi !== undefined) return { skill: 'mediate', reason: '멤버 사이 일(중재)', certain: true };
  if (e.st !== undefined || c.topic === 'body' || c.topic === 'rest') return { skill: 'health', reason: '몸 · 쉼 이야기(건강)', certain: true };
  const synth = /^(sj|lk|fu|tut|alumni):/.test(c.key); // 어댑터가 톤을 붙인 틀(원본 데이터에 톤 없음)은 톤으로 확신하지 않음
  if (e.me !== undefined || (c.tone === 'warm' && !synth)) return { skill: 'mind', reason: '마음 챙기는 답(마음)', certain: true };
  if (e.mo !== undefined) return { skill: 'coach', reason: '의욕을 북돋는 답(지도)', certain: ['practice', 'dance', 'sing', 'write', 'result'].includes(c.topic ?? '') };
  if (c.kind === 'link') {
    const x = REWARDS.eventSkill[c.topic ?? ''];
    if (x) return { skill: x[0], reason: x[1], certain: x[2] };
  }
  const tp = REWARDS.topicSkill[c.topic ?? ''];
  if (tp && c.kind !== 'link') return { skill: tp[0], reason: `톡 주제 「${c.topic}」의 기본 기술`, certain: tp[1] };
  if (has(/영상|연습|피드백|무대|동작|파트|노래|안무|녹음/, label)) return { skill: 'coach', reason: '글에 연습 · 피드백 말이 있음(지도)', certain: false };
  if (has(/일정|시간|몇 시|오전|오후|스케줄|도착|출발|데리러|차로/, label)) return { skill: 'route', reason: '글에 일정 · 이동 말이 있음(동선)', certain: false };
  if (has(/대표|사장|회사/, label)) return { skill: 'office', reason: '글에 대표 · 회사 말이 있음(사내)', certain: false };
  if (has(/기사|댓글|방송|인터뷰|기자/, label)) return { skill: 'press', reason: '글에 기사 · 방송 말이 있음(언론)', certain: false };
  if (has(/계약|돈|비용|정산|조건/, label)) return { skill: 'negotiate', reason: '글에 돈 · 조건 말이 있음(협상)', certain: false };
  if (has(/같이|서로|화해|사과|둘이/, label)) return { skill: 'mediate', reason: '글에 함께 · 화해 말이 있음(중재)', certain: false };
  if (has(/괜찮|쉬|푹|잠|밥|먹|아프|병원|약/, label)) return { skill: 'health', reason: '글에 몸 · 쉼 말이 있음(건강)', certain: false };
  if (has(/미안|고마|힘내|잘했|고생|수고|들어 줄|얘기해/, label)) return { skill: 'mind', reason: '글에 위로 · 고마움 말이 있음(마음)', certain: false };
  return { skill: 'observe', reason: '뚜렷한 신호 없음 → 상대를 살펴 보는 답으로 둠(관찰)', certain: false };
}

/** 관계 점수: 기존 효과의 r · c 모양을 따르되 합을 total로 맞춘다(교체). 음수(상처 주는 답)는 기존 값 그대로. */
function relRule(c: ChoiceCtx, skill: string, total: number): RelBy {
  const e = c.eff ?? {};
  const er = num(e.r), ec = num(e.c), eg = num(e.g);
  const out: RelBy = {};
  if (eg) out.g = eg;
  if (c.line || c.tone === 'line' || c.noRel) return out;
  if (er < 0 || ec < 0) {
    if (ec < 0) out.c = ec;
    if (er < 0) out.r = er;
    return out;
  }
  if (er > 0 && ec > 0) { out.c = Math.ceil(total / 2); if (total - out.c > 0) out.r = total - out.c; else out.c = total; if (total === 1) { delete out.c; out.r = 1; } return out; }
  if (er > 0) { out.r = total; return out; }
  if (ec > 0) { out.c = total; return out; }
  if (skill === 'mind' || skill === 'health') out.c = total;
  else if (skill === 'observe') { out.c = Math.ceil(total / 2); if (total - out.c > 0) out.r = total - out.c; }
  else out.r = total;
  return out;
}

/** 이 답의 보상(관계 점수 · 기술). 우선순위: 답 데이터 칸 > overrides 표 > 규칙. */
export function rewardOf(c: ChoiceCtx, R: Rules): RewardMeta {
  const T = R.talk;
  const total = c.trig && T.shortTrig.includes(c.trig) ? T.shortReply : T.pointsPerChoice;
  const rule = skillRule(c);
  const ov = { ...REWARDS.overrides[c.key], ...c.inline };
  const skill = ov.skill ?? rule.skill;
  const rel = ov.rel ?? relRule(c, skill, total);
  const meta: RewardMeta = { skill, rel, reason: ov.skill ? (ov.reason ?? '데이터에 적은 기술') : rule.reason, check: ov.skill ? false : !rule.certain };
  if (ov.try) meta.try = ov.try as SkillId;
  if (ov.free) meta.free = true;
  if (ov.noExp) meta.noExp = true;
  return meta;
}

// ── 지급 ───────────────────────────────────────────
export interface TalkPart { member: string; c?: number; r?: number; g?: number; skill?: { id: SkillId; by: number } }
export interface TalkResult {
  parts: TalkPart[];
  exp: { skill: string; by: number; now: number; next: number; max: boolean } | null;
  text: string;
}

export const given = (name: string): string => (/^[가-힣]{3}$/.test(name) ? name.slice(1) : name);
const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const round1 = (n: number) => Math.round(n * 10) / 10;

/** 오늘 경험을 더 줄 수 있나(예고 · 지급 모두 이 판단 하나). */
export function expOpen(st: GameState, R: Rules): boolean {
  const t = st.talk;
  return !t || t.expDay !== st.day || t.expN < R.talk.talksPerDay;
}

/** 경험이 어디까지 찼나: 지금 값 · 다음 단계까지(최고면 마지막 값). */
export function expProgress(st: GameState, skill: string, R: Rules): { now: number; next: number; max: boolean } {
  const now = st.manager.xp[skill] ?? 0;
  const next = R.skillLevels.find((x) => x > now);
  return next === undefined ? { now, next: R.skillLevels.at(-1) ?? now, max: true } : { now, next, max: false };
}

export const skillName = (id: string): string => SKILL_NAME[id] ?? id;

/** 답 앞에 작게 보일 기술 이름. 오늘 한도를 다 쓴 뒤(또는 이미 지급한 대화)에는 빈 글. */
export function skillHint(st: GameState, R: Rules, meta: RewardMeta | null, talkId: string): string {
  if (!meta || meta.noExp || (!meta.free && !expOpen(st, R)) || st.talk?.paid.includes(`exp:${talkId}`)) return '';
  return TALK_UI.chat.skillHint.replace('{skill}', skillName(meta.skill));
}

function mgrEvent(st: GameState, id: string, member: string, by: BySet, skill?: { id: SkillId; by: number }): GameEvent {
  const deltas: GameEvent['deltas'] = [];
  const contacts: GameEvent['contacts'] = [];
  for (const axis of ['chemi', 'rapport', 'guard'] as MgrAxis[]) {
    const v = by[axis];
    if (!v) continue;
    deltas.push({ kind: 'mgr', member, axis, by: v });
    if (axis !== 'guard') contacts.push({ kind: 'mgr', member, axis });
  }
  if (skill) deltas.push({ kind: 'skill', member, skill: skill.id, by: skill.by });
  return { id, day: st.day, minute: st.minute, kind: 'chat', deltas, contacts, memories: [] };
}
type BySet = Partial<Record<MgrAxis, number>>;

export interface PayIn {
  /** 지급 한 번의 고유 키(대화 id + 턴 + 답). 같은 키는 다시 지급 안 함 */
  key: string;
  /** 대화 하나의 키(경험은 이 단위로 한 번) */
  talkId: string;
  label: string;
  meta: RewardMeta;
  /** 관계를 받을 멤버. 여러 명이면 split로 점수를 나눠 줌(단톡 · 여럿 장면에서 반응한 사람만) */
  targets: string[];
  split?: boolean;
  /** 관계 점수 배율(나쁜 결과 0 등). 기본 1 */
  relScale?: number;
  /** 경험을 줄 수 없는 답(그냥 보기 · 공지 확인 · 반복 전송) */
  noExp?: boolean;
  noRel?: boolean;
}

/** 관계 · 멤버 실력 · 기술 경험을 한 번 지급하고 결과 줄을 돌려줌. 지급할 것이 없으면 null. */
export function payTalk(st: GameState, R: Rules, p: PayIn): TalkResult | null {
  const T = ensureTalk(st);
  if (T.paid.includes(`rel:${p.key}`)) return null;
  T.paid.push(`rel:${p.key}`);
  const parts = new Map<string, TalkPart>();
  const part = (m: string) => { let x = parts.get(m); if (!x) { x = { member: m }; parts.set(m, x); } return x; };
  const live = p.targets.filter((id) => st.rel.mgr[id]);
  const scale = p.relScale ?? 1;
  if (!p.noRel && live.length) {
    const alloc = new Map<string, BySet>();
    const add = (m: string, axis: MgrAxis, v: number) => { const b = alloc.get(m) ?? {}; b[axis] = (b[axis] ?? 0) + v; alloc.set(m, b); };
    const AX: [keyof RelBy, MgrAxis][] = [['c', 'chemi'], ['r', 'rapport'], ['g', 'guard']];
    for (const [k, axis] of AX) {
      const v = (p.meta.rel[k] ?? 0) * (k === 'g' ? 1 : scale);
      if (!v) continue;
      if (p.split && live.length > 1 && k !== 'g') {
        // 점수를 한 점씩 반응한 사람에게 돌려 가며 나눔(총량은 그대로)
        const step = v > 0 ? 1 : -1;
        for (let i = 0; i < Math.abs(v); i++) add(live[i % live.length]!, axis, step);
      } else for (const m of p.split && live.length > 1 ? [live[0]!] : live) add(m, axis, v);
    }
    for (const [m, by] of alloc) {
      const rel = st.rel.mgr[m]!;
      const before = { chemi: rel.chemi, rapport: rel.rapport, guard: rel.guard };
      applyEvent(st, mgrEvent(st, `talk:${p.key}:${m}`, m, by), R);
      const x = part(m);
      for (const [k, axis] of AX) { const d = round1(rel[axis] - before[axis]); if (d) x[k] = d; }
    }
  }
  // 멤버 실력: 대화 안에서 직접 해 볼 때만(포텐 천장 · 기존 상한 그대로)
  if (p.meta.try && live[0]) {
    const mem = st.members.find((m) => m.id === live[0]);
    if (mem) {
      const was = mem.skills[p.meta.try];
      applyEvent(st, mgrEvent(st, `talk:${p.key}:try`, mem.id, {}, { id: p.meta.try, by: R.talk.memberSkillPerTry }), R);
      const d = round1(mem.skills[p.meta.try] - was);
      if (d > 0) part(mem.id).skill = { id: p.meta.try, by: d };
    }
  }
  // 기술 경험: 대화 1건당 한 번 · 하루 한도
  let exp: TalkResult['exp'] = null;
  if (!p.noExp && !p.meta.noExp && !T.paid.includes(`exp:${p.talkId}`)) {
    T.paid.push(`exp:${p.talkId}`);
    if (p.meta.free || expOpen(st, R)) {
      if (!p.meta.free) {
        if (T.expDay !== st.day) { T.expDay = st.day; T.expN = 0; }
        T.expN += 1;
      }
      const by = R.talk.expPerTalk;
      st.manager.xp[p.meta.skill] = (st.manager.xp[p.meta.skill] ?? 0) + by;
      exp = { skill: p.meta.skill, by, ...expProgress(st, p.meta.skill, R) };
    }
  }
  if (T.paid.length > R.talk.paidKeep) T.paid.splice(0, T.paid.length - R.talk.paidKeep);
  // 최근 행동(수첩 한 줄)
  const max = R.talk.recentLabelMax;
  const short = p.label.length > max ? `${p.label.slice(0, max)}…` : p.label;
  for (const x of parts.values()) if (x.c || x.r || x.g) T.recent[x.member] = { key: p.key, label: short, day: st.day };
  const all = [...parts.values()];
  if (!all.length && !exp) return null;
  return { parts: all, exp, text: resultText(st, all, exp) };
}

function resultText(st: GameState, parts: TalkPart[], exp: TalkResult['exp']): string {
  const U = TALK_UI.result;
  const segs: string[] = [];
  for (const x of parts) {
    const name = given(st.members.find((m) => m.id === x.member)?.name ?? '');
    const bits: string[] = [];
    if (x.c) bits.push(`${REL_LABEL.chemi} ${sign(x.c)}`);
    if (x.r) bits.push(`${REL_LABEL.rapport} ${sign(x.r)}`);
    if (x.g) bits.push(`${REL_LABEL.guard} ${sign(x.g)}`);
    if (x.skill) bits.push(`${SKILL_LABEL[x.skill.id]} ${sign(x.skill.by)}`);
    if (bits.length) segs.push([name, ...bits].join(U.joint));
  }
  if (exp) {
    const prog = (exp.max ? U.progressMax : U.progress).replace('$1', String(exp.now)).replace('$2', String(exp.next));
    segs.push(`${U.me}${U.joint}${skillName(exp.skill)} ${U.exp} ${sign(exp.by)} ${prog}`);
  }
  return segs.join(U.group);
}

// ── 새 저장 시작값 ─────────────────────────────────
/** 고정 4인 배정 직후 · 첫 선택 전에 한 번(DEC-138 ②). 값은 rules talk.start · startExp. */
export function applyStartValues(st: GameState, R: Rules): void {
  for (const [id, v] of Object.entries(R.talk.start)) {
    const rel = st.rel.mgr[id];
    if (!rel) continue;
    rel.chemi = clamp(v.chemi); rel.rapport = clamp(v.rapport); rel.guard = clamp(v.guard);
  }
  const keys = Object.keys(st.manager.xp);
  st.manager.xp = Object.fromEntries([...new Set([...keys, ...Object.keys(R.talk.startExp)])].map((k) => [k, R.talk.startExp[k] ?? 0]));
}
