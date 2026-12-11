// 사건 · 연락(data/incidents.json). 값이 문턱을 넘으면 열리고(day-loop §3-1), 선택지로 답한다.
// 시한이 지나면 멤버가 기질대로 알아서 처리(§3-3). blocking 사건이 열려 있으면 시계가 멈춘다.
// 사건 문장은 그대로 연락(Message)으로 들어간다. 문장 채우기는 여기서(이름 · 그룹만, 조사 엔진 사용).
import incidentsJson from '../../data/incidents.json';
import { RULES, type Rules } from './config';
import { buildEvent, type Effects } from './effects';
import { applyEvent, type GameEvent } from './events';
import { rollCheck } from './judge';
import { meetsNeed } from './manager';
import { CORE_SKILLS, type Channel, type GameState, type Incident, type Member, type PairRel, type Roll } from './model';
import type { Rng } from './rng';
import { render } from '../text/josa';

export interface IncidentOption {
  id: string;
  label: string;
  need?: Record<string, number>;
  effects?: Effects;
  check?: { skill: string; apt: string; mod: number };
  success?: Effects;
  fail?: Effects;
  reply: string | null;
}

export interface IncidentDef {
  id: string;
  side?: string; // 멤버 · 쌍 · 회사 · 팬 · 기사 · 현장(분류만)
  channel: Channel;
  title: string;
  blocking: boolean;
  deadline: number; // 분
  cooldown: number; // 일
  pair?: boolean;
  /** 발생 조건 숫자(가안). hard = 문턱, soft = 가벼운 조건, p = 확률, day = 며칠째부터. 뜻은 TRIGGERS의 같은 id. */
  t?: { hard?: number; soft?: number; p?: number; day?: number; stamina?: number };
  weight?: number;
  text: string;
  default: { by: 'talk' | 'grit' | 'swing' | 'stubborn'; high: string; low: string } | { fixed: string };
  options: IncidentOption[];
}

export const INCIDENTS: IncidentDef[] = (incidentsJson as unknown as { incidents: IncidentDef[] }).incidents;
export const incidentDef = (id: string) => INCIDENTS.find((d) => d.id === id);

export const absMin = (day: number, minute: number) => day * 1440 + minute;
export const nowAbs = (st: GameState) => absMin(st.day, st.minute);

/** 후보: 대상 멤버(0~2명) + 문턱(hard)인지 가벼운 것(soft)인지. */
export interface Candidate { members: string[]; hard: boolean }
type Trigger = (st: GameState, rng: Rng, t: NonNullable<IncidentDef['t']>) => Candidate[];

const pick = <T>(rng: Rng, xs: T[]): T => xs[rng.int(0, xs.length - 1)]!;
const roll = (rng: Rng, p: number | undefined) => p !== undefined && rng.next() < p;

/** 문턱을 넘은 멤버 전원(hard), 없으면 가벼운 조건의 멤버 하나를 확률 p로(soft). */
const byMember = (hard: ((m: Member) => boolean) | null, soft: ((m: Member) => boolean) | null) =>
  (st: GameState, rng: Rng, t: NonNullable<IncidentDef['t']>): Candidate[] => {
    const hit = hard ? st.members.filter(hard) : [];
    if (hit.length) return hit.map((m) => ({ members: [m.id], hard: true }));
    const c = soft ? st.members.filter(soft) : [];
    if (!c.length || !roll(rng, t.p)) return [];
    return [{ members: [pick(rng, c).id], hard: false }];
  };

/** 쌍 버전: 문턱을 넘은 쌍 전원, 없으면 가벼운 조건의 쌍 하나를 확률 p로. */
const byPair = (hard: ((p: PairRel) => boolean) | null, soft: ((p: PairRel) => boolean) | null) =>
  (st: GameState, rng: Rng, t: NonNullable<IncidentDef['t']>): Candidate[] => {
    const pairs = Object.values(st.rel.pairs);
    const hit = hard ? pairs.filter(hard) : [];
    if (hit.length) return hit.map((p) => ({ members: [p.a, p.b], hard: true }));
    const c = soft ? pairs.filter(soft) : [];
    if (!c.length || !roll(rng, t.p)) return [];
    const p = pick(rng, c);
    return [{ members: rng.next() < 0.5 ? [p.a, p.b] : [p.b, p.a], hard: false }];
  };

/** 그룹 전체(대상 멤버 없음). */
const byGroup = (hard: (st: GameState) => boolean, soft: (st: GameState) => boolean) =>
  (st: GameState, rng: Rng, t: NonNullable<IncidentDef['t']>): Candidate[] =>
    hard(st) ? [{ members: [], hard: true }] : soft(st) && roll(rng, t.p) ? [{ members: [], hard: false }] : [];

/** 그룹 조건이 맞으면 멤버 하나를 골라(sel이 있으면 그 멤버). */
const groupToMember = (soft: (st: GameState) => boolean, sel?: (st: GameState) => Member) =>
  (st: GameState, rng: Rng, t: NonNullable<IncidentDef['t']>): Candidate[] =>
    st.members.length && soft(st) && roll(rng, t.p) ? [{ members: [(sel ? sel(st) : pick(rng, st.members)).id], hard: false }] : [];

const coreAvg = (m: Member) => CORE_SKILLS.reduce((a, k) => a + m.skills[k], 0) / CORE_SKILLS.length;
const guardOf = (st: GameState, m: Member) => st.rel.mgr[m.id]?.guard ?? 0;
const H = (t: NonNullable<IncidentDef['t']>) => t.hard ?? Infinity;

/** 방금 끝난 업무가 현장 업무면 그 멤버(그룹 업무면 아무나). processed 끝 = 방금 반영한 업무 사건 id. */
function lastFieldMembers(st: GameState): string[] | null {
  const last = st.processed.at(-1);
  const m = last && /^d(\d+):(field_[a-z_]+)\.[a-z_]+:([^:]*):/.exec(last);
  if (!m || Number(m[1]) !== st.day) return null;
  return m[3] ? m[3].split('+') : [];
}

// 사건 id → 발생 조건. 숫자는 data/incidents.json의 t(가안).
const TRIGGERS: Record<string, Trigger> = {
  sick: (st, rng, t) => byMember((m) => m.state.stamina <= H(t), null)(st, rng, t),
  late_night: (st, rng, t) => byMember((m) => m.state.mental <= H(t), (m) => m.state.mental < (t.soft ?? 0))(st, rng, t),
  skip_practice: (st, rng, t) => byMember((m) => m.state.motivation <= H(t), (m) => m.state.motivation < (t.soft ?? 0))(st, rng, t),
  guard_check: (st, rng, t) => byMember((m) => guardOf(st, m) >= H(t), (m) => guardOf(st, m) >= (t.soft ?? 100))(st, rng, t),
  settle_q: (st, rng, t) => byMember(null, () => true)(st, rng, t),
  // 의욕이 넘치는데 체력은 바닥: 혼자 밤 연습(과로)
  night_practice: (st, rng, t) => byMember(
    (m) => m.state.motivation >= H(t) && m.state.stamina <= (t.stamina ?? 0),
    (m) => m.state.motivation >= (t.soft ?? 100) && m.state.stamina <= (t.stamina ?? 0) + 15,
  )(st, rng, t),
  family_call: (st, rng, t) => byMember(null, (m) => m.state.mental < (t.soft ?? 0))(st, rng, t),
  // 인기가 조금 붙으면 비교 글: 본업 평균이 가장 낮은 멤버
  compare_post: (st, rng, t) => groupToMember((s) => s.group.popularity >= (t.soft ?? 100), (s) => s.members.reduce((a, b) => (coreAvg(b) < coreAvg(a) ? b : a)))(st, rng, t),
  group_silence: (st, rng, t) => byPair((p) => p.crack >= H(t), (p) => p.crack >= (t.soft ?? 100))(st, rng, t),
  part_dispute: (st, rng, t) => byPair(null, (p) => p.battle >= (t.soft ?? 100))(st, rng, t),
  duo_request: (st, rng, t) => byPair(null, (p) => p.combi >= (t.soft ?? 100))(st, rng, t),
  ceo_order: (st, rng, t) => byGroup(() => false, () => true)(st, rng, t),
  budget_cut: (st, rng, t) => byGroup((s) => s.company.balance < H(t), (s) => s.company.trust < (t.soft ?? 0))(st, rng, t),
  mgr_burnout: (st, rng, t) => byGroup((s) => s.manager.energy <= H(t), () => false)(st, rng, t),
  fan_letter: (st, rng, t) => groupToMember((s) => s.group.fandom >= (t.soft ?? 100))(st, rng, t),
  sasaeng: (st, rng, t) => groupToMember((s) => s.group.fandom >= (t.soft ?? 100))(st, rng, t),
  live_slip: (st, rng, t) => byMember(null, (m) => m.skills.comm < (t.soft ?? 0))(st, rng, t),
  opinion_drop: (st, rng, t) => byGroup((s) => s.group.opinion <= H(t), (s) => s.group.popularity >= (t.soft ?? 100))(st, rng, t),
  rumor_article: (st, rng, t) => groupToMember((s) => s.group.popularity >= (t.soft ?? 100))(st, rng, t),
  // 칭찬 반응: 장악 + 매혹이 가장 높은 멤버
  good_review: (st, rng, t) => groupToMember((s) => s.group.popularity >= (t.soft ?? 100), (s) => s.members.reduce((a, b) => (b.skills.stage + b.skills.allure > a.skills.stage + a.skills.allure ? b : a)))(st, rng, t),
  // 현장 업무 직후에만
  stage_mishap: (st, rng, t) => {
    const who = lastFieldMembers(st);
    if (!who || !st.members.length || !roll(rng, t.p)) return [];
    return [{ members: [who.length ? pick(rng, who) : pick(rng, st.members).id], hard: false }];
  },
  variety_offer: (st, rng, t) => groupToMember((s) => s.group.popularity >= (t.soft ?? 100))(st, rng, t),
};
export const TRIGGER_IDS = Object.keys(TRIGGERS);

const keyOf = (id: string, members: string[]) => `${id}:${[...members].sort().join('+')}`;

export function fillText(st: GameState, text: string, members: string[]): string {
  const nm = (id?: string) => (id ? st.members.find((m) => m.id === id)?.name ?? '' : '');
  const vars = { 이름: nm(members[0]), 이름A: nm(members[0]), 이름B: nm(members[1]), 그룹: st.group.name };
  return render(text, vars) ?? text.replace(/\{[^}]*\}/g, '');
}

function openOne(st: GameState, def: IncidentDef, members: string[], hard: boolean): Incident {
  const k = keyOf(def.id, members);
  const inc: Incident = {
    uid: `i${st.day}.${st.minute}${hard ? 'h' : ''}:${k}`, id: def.id, members, day: st.day, minute: st.minute,
    deadline: nowAbs(st) + def.deadline, blocking: def.blocking, status: 'open', chosen: null,
  };
  st.incidents.push(inc);
  st.cooldown[k] = st.day + def.cooldown;
  const from = def.channel === 'dm' && members[0] ? members[0] : 'system';
  st.inbox.push({
    id: `${inc.uid}#msg`, day: st.day, minute: st.minute, channel: def.channel, from, to: 'manager',
    text: fillText(st, def.text, members), read: false, incident: inc.uid,
  });
  return inc;
}

/**
 * 조건이 맞은 사건 중 하나를 연다(한 번에 최대 max개). 문턱(hard) 후보가 가벼운(soft) 후보보다 먼저.
 * 같은 무리 안에서는 가중치로 뽑는다: 최근 며칠 안에 자주 열린 사건일수록 덜 뽑힘(한 사건이 몰리지 않게).
 * 하루 상한(전체 · 가벼운 것 · 같은 사건)은 config incidents(가안).
 */
export function checkIncidents(st: GameState, rng: Rng, max = 1, R: Rules = RULES): Incident[] {
  const L = R.incidents;
  const opened: Incident[] = [];
  const today = st.incidents.filter((i) => i.day === st.day);
  const recent = st.incidents.filter((i) => i.day > st.day - L.recentDays);
  let nToday = today.length;
  let softToday = today.filter((i) => !isHard(i)).length;
  if (nToday >= L.perDay) return opened;
  const cands: { def: IncidentDef; c: Candidate }[] = [];
  for (const def of INCIDENTS) {
    const trig = TRIGGERS[def.id];
    const t = def.t ?? {};
    if (!trig || st.day < (t.day ?? 0)) continue;
    if (today.filter((i) => i.id === def.id).length >= L.sameIdPerDay) continue;
    for (const c of trig(st, rng, t)) {
      const k = keyOf(def.id, c.members);
      if ((st.cooldown[k] ?? -1) > st.day) continue;
      if (st.incidents.some((i) => i.status === 'open' && keyOf(i.id, i.members) === k)) continue;
      cands.push({ def, c });
    }
  }
  while (opened.length < max && nToday < L.perDay) {
    const hard = cands.filter((x) => x.c.hard);
    const pool = hard.length ? hard : softToday < L.softPerDay ? cands : [];
    if (!pool.length) break;
    const w = pool.map(({ def }) => (def.weight ?? 1) / (1 + L.recentPenalty * recent.filter((i) => i.id === def.id).length));
    let r = rng.next() * w.reduce((a, b) => a + b, 0);
    let idx = 0;
    while (idx < pool.length - 1 && (r -= w[idx]!) > 0) idx++;
    const { def, c } = pool[idx]!;
    const inc = openOne(st, def, c.members, c.hard);
    if (!c.hard) softToday++;
    nToday++;
    opened.push(inc);
    recent.push(inc);
    for (let i = cands.length - 1; i >= 0; i--) if (cands[i]!.def.id === def.id) cands.splice(i, 1);
  }
  return opened;
}

/** 문턱으로 열린 사건인지(uid에 표시: i날.분h:…). 하루 가벼운 사건 수를 셀 때 씀. */
const isHard = (i: Incident) => /^i\d+\.\d+h:/.test(i.uid);

export const openIncidents = (st: GameState) => st.incidents.filter((i) => i.status === 'open');
export const hasBlocking = (st: GameState) => st.incidents.some((i) => i.status === 'open' && i.blocking);

export function optionOpen(st: GameState, o: IncidentOption, R: Rules): boolean {
  return meetsNeed(st, o.need, R);
}

export interface IncidentResult { incident: Incident; def: IncidentDef; option: IncidentOption; roll: Roll | null; event: GameEvent; auto: boolean }

function settle(st: GameState, inc: Incident, optId: string, rng: Rng, R: Rules, auto: boolean): IncidentResult | null {
  const def = incidentDef(inc.id);
  const opt = def?.options.find((o) => o.id === optId);
  if (!def || !opt || inc.status !== 'open') return null;
  let roll: Roll | null = null;
  let eff: Effects = opt.effects ?? {};
  let scale = 1;
  if (opt.check) {
    if (auto) eff = opt.fail ?? {}; // 멤버가 혼자 처리하면 판정 없이 실패 쪽
    else {
      roll = rollCheck(st, { ...opt.check, members: inc.members }, rng, R);
      const good = roll.grade === 'great' || roll.grade === 'success';
      eff = (good ? opt.success : opt.fail) ?? {};
      scale = R.gradeScale[roll.grade];
    }
  }
  const ev = buildEvent(st, { id: `${inc.uid}>${opt.id}`, day: st.day, minute: st.minute, kind: inc.id }, eff, { members: inc.members, scale }, R);
  if (roll) ev.deltas.push({ kind: 'xp', skill: opt.check!.skill, by: roll.grade === 'great' ? 2 : 1 });
  applyEvent(st, ev, R);
  inc.status = auto ? 'expired' : 'done';
  inc.chosen = opt.id;
  const who = inc.members[0];
  if (opt.reply && who && !auto) {
    st.inbox.push({ id: `${inc.uid}#reply`, day: st.day, minute: st.minute + 1, channel: def.channel === 'group' ? 'group' : 'dm', from: who, to: 'manager', text: opt.reply, read: false });
  }
  return { incident: inc, def, option: opt, roll, event: ev, auto };
}

/** 플레이어가 선택지를 고름. 잠긴 선택지는 거절(null). */
export function chooseIncident(st: GameState, uid: string, optId: string, rng: Rng, R: Rules): IncidentResult | null {
  const inc = st.incidents.find((i) => i.uid === uid);
  const opt = inc && incidentDef(inc.id)?.options.find((o) => o.id === optId);
  if (!inc || !opt || !optionOpen(st, opt, R)) return null;
  return settle(st, inc, optId, rng, R, false);
}

/** 시한이 지난 사건: 기질 기준 기본값으로 멤버가 처리. force면 시한과 상관없이(밤 정산). */
export function expireIncidents(st: GameState, rng: Rng, R: Rules, force = false): IncidentResult[] {
  const out: IncidentResult[] = [];
  for (const inc of openIncidents(st)) {
    if (!force && inc.deadline > nowAbs(st)) continue;
    const def = incidentDef(inc.id)!;
    let optId: string;
    if ('fixed' in def.default) optId = def.default.fixed;
    else {
      const m = st.members.find((x) => x.id === inc.members[0]);
      optId = m && m.temper[def.default.by] >= 50 ? def.default.high : def.default.low;
    }
    const r = settle(st, inc, optId, rng, R, true);
    if (r) out.push(r);
  }
  return out;
}

export function nextDeadline(st: GameState): number | null {
  const ds = openIncidents(st).map((i) => i.deadline);
  return ds.length ? Math.min(...ds) : null;
}

/**
 * 미룬 급한 일(하루 카드, DEC-078)이 사건으로 커짐. 확률 없이 바로 연다(문턱 사건으로 셈).
 * 이미 열려 있거나 쉬는 기간(cooldown)이면 열지 않음 → null.
 */
export function forceIncident(st: GameState, id: string, members: string[]): Incident | null {
  const def = incidentDef(id);
  if (!def) return null;
  const k = keyOf(def.id, members);
  if ((st.cooldown[k] ?? -1) > st.day) return null;
  if (st.incidents.some((i) => i.status === 'open' && keyOf(i.id, i.members) === k)) return null;
  return openOne(st, def, members, true);
}
