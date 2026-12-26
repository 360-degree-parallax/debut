import { gain, points } from './points';
import { crowdLabel } from './crowd';
// 결과 카드에 보일 변화(보이는 값만). 관계 숫자 · 로열 · 양심 · 기질은 넣지 않는다(숨김).
import type { Rules } from './config';
import { SKILL_LABEL, STATE_LABEL } from './labels';
import { SKILL_NAME, skillLevel } from './manager';
import { SKILLS, type Change, type GameState } from './model';

export type Snapshot = Map<string, { v: number; unit?: string; skill?: true }>;

export function snapshot(st: GameState, R: Rules): Snapshot {
  const s: Snapshot = new Map();
  for (const m of st.members) {
    for (const k of SKILLS) s.set(`${m.name} ${SKILL_LABEL[k]}`, { v: m.skills[k], skill: true });
    for (const k of ['stamina', 'mental', 'motivation'] as const) s.set(`${m.name} ${STATE_LABEL[k]}`, { v: m.state[k] });
  }
  s.set('인기', { v: st.group.popularity });
  s.set('팬덤', { v: st.group.fandom });
  s.set('여론', { v: st.group.opinion });
  s.set('잔고', { v: st.company.balance, unit: '원' });
  // 대표 신임 숫자는 숨김 값 → 결과 변화에 넣지 않음
  for (const id of Object.keys(st.manager.xp)) s.set(`${SKILL_NAME[id] ?? id} 경험`, { v: st.manager.xp[id] ?? 0 });
  for (const id of Object.keys(st.manager.xp)) s.set(`${SKILL_NAME[id] ?? id} 단계`, { v: skillLevel(st, id, R) });
  return s;
}

export function diff(before: Snapshot, after: Snapshot, R: Rules): Change[] {
  const out: Change[] = [];
  for (const [label, a] of after) {
    const b = before.get(label);
    if (!b) continue;
    const by = b.skill ? gain(b.v,a.v, R) / points(1, R) : crowdLabel(label) ? Math.round((a.v - b.v) * 1000) / 1000 : Math.round((a.v - b.v) * 10) / 10;
    if (Math.abs(by) < (b.skill ? 1 / points(1,R) : crowdLabel(label) ? 0.01 : 0.1)) continue;
    const crowd = crowdLabel(label); // 인기 · 팬덤은 보이는 점수로 잴 수 있게 앞 값도(DEC-411)
    const c: Change = a.unit ? { label, by, unit: a.unit } : { label, by };
    if (b.skill) c.from = points(b.v,R) / points(1,R); // 실력은 이전 값도(보이는 값)
    if (crowd) c.from = b.v;
    out.push(c);
  }
  return out;
}
