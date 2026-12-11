// 사건 · 연락(data/incidents.json). 값이 문턱을 넘으면 열리고(day-loop §3-1), 선택지로 답한다.
// 시한이 지나면 멤버가 기질대로 알아서 처리(§3-3). blocking 사건이 열려 있으면 시계가 멈춘다.
// 사건 문장은 그대로 연락(Message)으로 들어간다. 문장 채우기는 여기서(이름 · 그룹만, 조사 엔진 사용).
import incidentsJson from '../../data/incidents.json';
import type { Rules } from './config';
import { buildEvent, type Effects } from './effects';
import { applyEvent, type GameEvent } from './events';
import { rollCheck } from './judge';
import { meetsNeed } from './manager';
import type { Channel, GameState, Incident, Member, Roll } from './model';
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
  channel: Channel;
  title: string;
  blocking: boolean;
  deadline: number; // 분
  cooldown: number; // 일
  pair?: boolean;
  text: string;
  default: { by: 'talk' | 'grit' | 'swing' | 'stubborn'; high: string; low: string } | { fixed: string };
  options: IncidentOption[];
}

export const INCIDENTS: IncidentDef[] = (incidentsJson as unknown as { incidents: IncidentDef[] }).incidents;
export const incidentDef = (id: string) => INCIDENTS.find((d) => d.id === id);

export const absMin = (day: number, minute: number) => day * 1440 + minute;
export const nowAbs = (st: GameState) => absMin(st.day, st.minute);

/** 문턱을 넘은 멤버 전원, 아니면 조건에 맞는 멤버 하나를 확률 p로(가벼운 사건이 가끔 섞이게). 시험값, 가안. */
const memberTrigger = (hard: (m: Member) => boolean, p: number, soft: (m: Member) => boolean) =>
  (st: GameState, rng: Rng): string[][] => {
    const hit = st.members.filter(hard);
    if (hit.length) return hit.map((m) => [m.id]);
    const c = st.members.filter(soft);
    if (!c.length || rng.next() > p) return [];
    return [[c[rng.int(0, c.length - 1)]!.id]];
  };

const TRIGGERS: Record<string, (st: GameState, rng: Rng) => string[][]> = {
  sick: (st) => st.members.filter((m) => m.state.stamina <= 25).map((m) => [m.id]),
  late_night: memberTrigger((m) => m.state.mental <= 30, 0.05, (m) => m.state.mental < 80),
  skip_practice: memberTrigger((m) => m.state.motivation <= 30, 0.04, (m) => m.state.motivation < 70),
  group_silence: (st) => Object.values(st.rel.pairs).filter((p) => p.crack >= 55).map((p) => [p.a, p.b]),
  guard_check: (st, rng) => memberTrigger((m) => (st.rel.mgr[m.id]?.guard ?? 0) >= 65, 0.04, (m) => (st.rel.mgr[m.id]?.guard ?? 0) >= 35)(st, rng),
  opinion_drop: (st) => (st.group.opinion <= 40 ? [[]] : []),
  settle_q: (st, rng) => (st.day < 3 ? [] : memberTrigger(() => false, 0.05, () => true)(st, rng)),
};

const keyOf = (id: string, members: string[]) => `${id}:${[...members].sort().join('+')}`;

export function fillText(st: GameState, text: string, members: string[]): string {
  const nm = (id?: string) => (id ? st.members.find((m) => m.id === id)?.name ?? '' : '');
  const vars = { 이름: nm(members[0]), 이름A: nm(members[0]), 이름B: nm(members[1]), 그룹: st.group.name };
  return render(text, vars) ?? text.replace(/\{[^}]*\}/g, '');
}

/** 문턱을 넘은 사건을 연다. 한 번에 최대 max개. 열린 것은 돌려준다. */
export function checkIncidents(st: GameState, rng: Rng, max = 1): Incident[] {
  const opened: Incident[] = [];
  for (const def of INCIDENTS) {
    if (opened.length >= max) break;
    const trig = TRIGGERS[def.id];
    if (!trig) continue;
    for (const members of trig(st, rng)) {
      const k = keyOf(def.id, members);
      if ((st.cooldown[k] ?? -1) > st.day) continue;
      if (st.incidents.some((i) => i.status === 'open' && keyOf(i.id, i.members) === k)) continue;
      const inc: Incident = {
        uid: `i${st.day}.${st.minute}:${k}`, id: def.id, members, day: st.day, minute: st.minute,
        deadline: nowAbs(st) + def.deadline, blocking: def.blocking, status: 'open', chosen: null,
      };
      st.incidents.push(inc);
      st.cooldown[k] = st.day + def.cooldown;
      const from = def.channel === 'dm' && members[0] ? members[0] : 'system';
      st.inbox.push({
        id: `${inc.uid}#msg`, day: st.day, minute: st.minute, channel: def.channel, from, to: 'manager',
        text: fillText(st, def.text, members), read: false, incident: inc.uid,
      });
      opened.push(inc);
      break;
    }
  }
  return opened;
}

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
