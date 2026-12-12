// 회사명 · 그룹명 짓기(DEC-091, world-baseline 「본편(매니저판) 이름 · 방송 세계」, con-05-debut-album §1-1).
// 회사 이름: 프롤로그에서 대표가 「아직 못 정했어」 → 보기 3 + 직접 쓰기. 그룹 이름: 데뷔 평가를 통과한 뒤 단톡 투표
// (대표 1 + 멤버 2가 후보를 냄 → 멤버 표 → 매니저가 고르거나 직접 씀). 팬덤명은 나중(BUZZ).
// 이름은 st.company.name · st.group.name에 넣는다 — 글 칸 {회사} · {그룹}이 이 값을 씀(chat · feed · incidents · activity).
// 화면 · 브라우저 API를 쓰지 않는다. 값은 config/rules.json naming(가안), 글은 data/naming.json(가안).
import namingJson from '../../data/naming.json';
import { ensureChat } from './chat';
import type { ChatThread } from './chat-model';
import type { Rules } from './config';
import { buildEvent, type Effects } from './effects';
import { applyEvent } from './events';
import type { GameState } from './model';
import { hashStr } from './rng';
import { render } from '../text/josa';

export interface NamingRules {
  maxLen: number;
  placeholder: { company: string; group: string };
  vote: { proposerRapport: number; ceoTrust: number; majorityMotivation: number; members: number };
}

/** 그룹명 투표 한 판. by = 'ceo' | 멤버 id. votes = 멤버 id → 후보 순번. */
export interface GroupVote {
  day: number;
  cands: { name: string; by: string }[];
  votes: Record<string, number>;
  thread: string | null; // 단톡에 남긴 대화 id
}
/** 저장 칸(선택 — 저장 판 번호를 올리지 않음). */
export interface NamingState {
  company: boolean; // 회사 이름을 지었나
  group: boolean; // 그룹 이름을 지었나
  vote: GroupVote | null; // 답을 기다리는 그룹명 투표
  /** 팬덤 이름(DEC-117, 새 저장만 — 플레이어가 DAY 5에 지음). 없음 = 아직 안 지음(선택 칸) */
  fandomName?: string | null;
}

type NT = {
  company: { ceo: string[]; suggestions: string[]; after: string };
  group: {
    pool: string[]; ceoOpen: string; ceoPropose: string; memberPropose: string[]; vote: string[]; ceoAsk: string;
    picked: string; cheer: string[]; brief: string;
  };
  errors: { empty: string; long: string; mark: string };
};
export const NAMING_TEXT = namingJson as unknown as NT;
const T = NAMING_TEXT;
const N = (R: Rules): NamingRules => R.naming;
const fill = (s: string, v: Record<string, string>) => render(s, v) ?? s.replace(/\{[^}]*\}/g, '');
const pickBy = <X>(xs: X[], key: string): X => xs[hashStr(key) % xs.length]!;

export function ensureNaming(st: GameState): NamingState {
  return (st.naming ??= { company: false, group: false, vote: null });
}

// ── 이름 검사 ───────────────────────────────────────
/** 막는 글자: 꺾쇠 · 중괄호 · 대괄호 · 세로줄(채팅 말풍선 나눔) · 역슬래시 · 백틱 · 제어 문자. */
const MARK = /[<>{}[\]|\\`]|[\u0000-\u001f\u007f]/;

/** 이름 다듬기 + 검사: 앞뒤 공백 빼고, 가운데 공백은 하나로. 1~maxLen글자. 기호는 막음. */
export function cleanName(raw: string, R: Rules): { ok: true; name: string } | { ok: false; error: string } {
  const name = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!name) return { ok: false, error: T.errors.empty };
  if (MARK.test(name) || /https?:|www\./i.test(name)) return { ok: false, error: T.errors.mark };
  if ([...name].length > N(R).maxLen) return { ok: false, error: T.errors.long.replace('{n}', String(N(R).maxLen)) };
  return { ok: true, name };
}

// ── 회사 이름(프롤로그) ─────────────────────────────
/** 창업 판 시작: 이름 칸에 '짓기 전' 말을 넣음(시험 회사 · 시험조가 글에 나오지 않게). */
export function startNaming(st: GameState, R: Rules): void {
  st.company.name = N(R).placeholder.company;
  st.group.name = N(R).placeholder.group;
  st.naming = { company: false, group: false, vote: null };
}

/** 회사 이름 정하기. 잘못된 이름이면 오류 글, 되면 null. */
export function nameCompany(st: GameState, raw: string, R: Rules): string | null {
  const c = cleanName(raw, R);
  if (!c.ok) return c.error;
  st.company.name = c.name;
  ensureNaming(st).company = true;
  return null;
}
export const companyAfterLine = (st: GameState) => fill(T.company.after, { 회사: st.company.name });

// ── 그룹 이름(데뷔 단톡 투표) ───────────────────────
/** 투표를 열어야 하나: 창업 판 · 데뷔함 · 아직 그룹 이름 없음 · 열린 투표 없음. */
export function groupVoteDue(st: GameState): boolean {
  return !!st.opening && typeof st.company.debutDay === 'number' && !st.naming?.group && !st.naming?.vote && st.members.length > 0;
}
export const groupVoteOpen = (st: GameState): GroupVote | null => (st.naming?.group ? null : st.naming?.vote ?? null);

/**
 * 그룹명 투표를 엶(결정적: 같은 판 = 같은 후보 · 같은 표). 대표 1 + 멤버 2가 후보를 내고, 멤버마다 한 표.
 * 단톡(채팅 대화)에 말풍선으로 남김. 이미 열려 있으면 그대로 돌려줌.
 */
export function openGroupVote(st: GameState, R: Rules): GroupVote {
  const ns = ensureNaming(st);
  if (ns.vote) return ns.vote;
  const V = N(R).vote;
  const seed = `${st.company.name}|${st.members.map((m) => m.id).join(',')}`;
  const pool = [...T.group.pool].sort((a, b) => hashStr(`${seed}|${a}`) - hashStr(`${seed}|${b}`));
  const proposers = [...st.members].sort((a, b) => hashStr(`${seed}|p|${a.id}`) - hashStr(`${seed}|p|${b.id}`)).slice(0, Math.max(0, V.members - 1));
  const cands = [{ name: pool[0]!, by: 'ceo' }, ...proposers.map((m, i) => ({ name: pool[i + 1]!, by: m.id }))];
  const votes: Record<string, number> = {};
  for (const m of st.members) {
    const own = cands.findIndex((c) => c.by === m.id);
    // 낸 사람은 자기 후보, 나머지는 시드로(표가 갈림)
    votes[m.id] = own >= 0 ? own : hashStr(`${seed}|v|${m.id}`) % cands.length;
  }
  const vote: GroupVote = { day: st.day, cands, votes, thread: null };
  ns.vote = vote;
  // 단톡에 남김
  {
    const ch = ensureChat(st);
    const at = st.day * 1440 + st.minute;
    const lines: ChatThread['lines'] = [];
    let k = 0;
    lines.push({ at: at + k++, from: 'ceo', text: T.group.ceoOpen });
    lines.push({ at: at + k++, from: 'ceo', text: fill(T.group.ceoPropose, { 후보: cands[0]!.name }) });
    for (const c of cands.slice(1)) lines.push({ at: at + k++, from: c.by, text: fill(pickBy(T.group.memberPropose, `${seed}|${c.by}`), { 후보: c.name }) });
    for (const m of st.members) {
      if (cands.some((c) => c.by === m.id)) continue;
      lines.push({ at: at + k++, from: m.id, text: fill(pickBy(T.group.vote, `${seed}|${m.id}`), { 후보: cands[votes[m.id]!]!.name }) });
    }
    lines.push({ at: at + k++, from: 'ceo', text: T.group.ceoAsk });
    const t: ChatThread = {
      id: `c${st.day}.${ch.seq++}:naming-group:group`, kind: 'group', room: 'group', tpl: 'naming-group',
      members: st.members.map((m) => m.id), at, lines, turn: -1, status: 'read', read: false, chosen: [], vars: {},
    };
    ch.threads.push(t);
    vote.thread = t.id;
  }
  return vote;
}

/** 후보마다 받은 표 수(화면용 — 사람 표 수만, 숨김 값 아님). */
export function voteCounts(v: GroupVote): number[] {
  const n = v.cands.map(() => 0);
  for (const i of Object.values(v.votes)) n[i] = (n[i] ?? 0) + 1;
  return n;
}

/**
 * 그룹 이름 정하기: pick = 후보 순번, 또는 직접 쓴 이름(글). 고른 후보를 낸 쪽에 작은 효과(가안).
 * 잘못된 이름이면 오류 글, 되면 null. 단톡에 매니저 말 · 멤버 반응을 붙이고 투표를 닫음.
 */
export function nameGroup(st: GameState, pick: number | string, R: Rules): string | null {
  const ns = ensureNaming(st);
  const v = ns.vote;
  const V = N(R).vote;
  let name: string, cand = -1;
  if (typeof pick === 'number') {
    const c = v?.cands[pick];
    if (!c) return T.errors.empty;
    name = c.name; cand = pick;
  } else {
    const c = cleanName(pick, R);
    if (!c.ok) return c.error;
    name = c.name;
    cand = v ? v.cands.findIndex((x) => x.name === name) : -1;
  }
  st.group.name = name;
  ns.group = true;
  ns.vote = null;
  if (v && cand >= 0) {
    const { eff, members } = groupNameEffects(v, cand, R);
    if (Object.keys(eff).length) applyEvent(st, buildEvent(st, { id: `naming:group:${st.day}`, day: st.day, minute: st.minute, kind: 'naming' }, eff, { members, scale: 1 }, R), R);
  }
  const t = v?.thread ? st.chat?.threads.find((x) => x.id === v.thread) : undefined;
  if (t) {
    const at = Math.max(st.day * 1440 + st.minute, (t.lines.at(-1)?.at ?? 0) + 1);
    t.lines.push({ at, from: 'manager', text: fill(T.group.picked, { 그룹: name }) });
    st.members.slice(0, 3).forEach((m, i) => t.lines.push({ at: at + 1 + i, from: m.id, text: fill(T.group.cheer[i % T.group.cheer.length]!, { 그룹: name }) }));
    t.read = false;
  }
  st.briefing.push(fill(T.group.brief, { 그룹: name }));
  st.log.push({ day: st.day, minute: st.minute, eventId: `naming:group:${st.day}`, text: fill(T.group.brief, { 그룹: name }) });
  return null;
}

/** 후보 cand를 골랐을 때 효과(표가 가장 많으면 전원 의욕 · 대표 후보면 신임 · 멤버 후보면 그 멤버 라포). 화면 효과 한 줄(hint.ts)도 씀. */
export function groupNameEffects(v: GroupVote, cand: number, R: Rules): { eff: Effects; members: string[] } {
  const V = N(R).vote;
  const by = v.cands[cand]?.by;
  const eff: Effects = {};
  if (!by) return { eff, members: [] };
  const counts = voteCounts(v);
  const top = Math.max(...counts);
  if (counts[cand] === top && counts.filter((x) => x === top).length === 1) eff['all.motivation'] = V.majorityMotivation;
  if (by === 'ceo') eff['co.trust'] = V.ceoTrust;
  else eff['m.rapport'] = V.proposerRapport;
  return { eff, members: by === 'ceo' ? [] : [by] };
}
