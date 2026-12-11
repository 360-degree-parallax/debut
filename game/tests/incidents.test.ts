// 사건 데이터 · 발생 조건(시기 · 대표 성향 · 묶음 간격) 시험. 대표 지시(manager-company §15-1) · 무대 아래(DEC-083).
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import {
  ceoScale, checkIncidents, chooseIncident, FAMILY_GAP, familyResting, fillText, forceIncident, gateTrigger, incidentDef, INCIDENTS, periodOf,
} from '../src/core/incidents';
import { APT_NAME, COMPETENCES } from '../src/core/manager';
import { SKILLS, type GameState } from '../src/core/model';
import { CEO_STYLES } from '../src/core/notebook';
import { Rng } from '../src/core/rng';
import { newGame } from '../src/core/setup';

const MGR_SKILLS = new Set<string>(COMPETENCES.flatMap((c) => c.skills.map(([id]) => id)));
const MEMBER_KEYS = new Set(['stamina', 'mental', 'motivation', 'rapport', 'chemi', 'guard', 'loyal', 'grow', ...SKILLS.map((k) => `grow@${k}`)]);
const SCOPE_KEYS: Record<string, Set<string>> = {
  m: MEMBER_KEYS, all: MEMBER_KEYS, others: MEMBER_KEYS,
  opair: new Set(['combi', 'battle', 'crack']), pair: new Set(['combi', 'battle', 'crack']),
  group: new Set(['popularity', 'fandom', 'opinion']), co: new Set(['balance', 'trust']), me: new Set(['energy', 'conscience']),
};
/** effects.ts가 읽는 키인가. 틀린 키는 조용히 무시되므로 데이터에서 막는다. */
function validKey(k: string): boolean {
  if (/^(mem|pmem|cmem):[가-힣A-Za-z_]+:[1-4](:u)?$/.test(k)) return true;
  if (/^resolve:[가-힣A-Za-z_]+$/.test(k)) return true;
  if (k === 'rival' || k === 'forecast') return true;
  const [scope, key, ...rest] = k.split('.');
  return rest.length === 0 && !!scope && !!key && !!SCOPE_KEYS[scope]?.has(key);
}

const pre = (seed = 2): GameState => {
  const st = newGame(seed, F.memberIds, R, F);
  st.company.debutDay = null; // 데뷔 전
  return st;
};

describe('사건 데이터: 선택지 효과 키', () => {
  it('모든 선택지의 effects · success · fail 키가 엔진이 읽는 키 · 필요 기술 · 판정 기술 · 자질이 있는 값', () => {
    for (const d of INCIDENTS) for (const o of d.options) {
      for (const eff of [o.effects, o.success, o.fail]) for (const k of Object.keys(eff ?? {})) expect(validKey(k), `${d.id}/${o.id}: ${k}`).toBe(true);
      for (const k of Object.keys(o.need ?? {})) expect(MGR_SKILLS.has(k), `${d.id}/${o.id} need ${k}`).toBe(true);
      if (o.check) {
        expect(MGR_SKILLS.has(o.check.skill), `${d.id}/${o.id} check`).toBe(true);
        expect(Object.keys(APT_NAME), `${d.id}/${o.id} apt`).toContain(o.check.apt);
      }
      expect(o.effects || o.check, `${d.id}/${o.id}`).toBeTruthy();
    }
  });
  it('발생 조건 값: 시기는 pre · post, 대표 성향 배율은 세 성향 이름만, 묶음 간격이 있는 묶음만', () => {
    for (const d of INCIDENTS) {
      if (d.t?.period) expect(['pre', 'post'], d.id).toContain(d.t.period);
      for (const k of Object.keys(d.t?.ceo ?? {})) expect(CEO_STYLES as string[], d.id).toContain(k);
      if (d.t?.ceo) expect(d.t.p, `${d.id}: 성향 배율은 확률 사건에만`).toBeGreaterThan(0);
    }
    for (const f of Object.keys(FAMILY_GAP)) expect(INCIDENTS.some((d) => d.family === f), f).toBe(true);
  });
  it('플레이어 글에 숨은 대표 성향 이름이 나오지 않음', () => {
    const st = newGame(2, F.memberIds, R, F);
    const [a, b] = F.memberIds as [string, string];
    for (const d of INCIDENTS) {
      const texts = [fillText(st, d.text, d.pair ? [a, b] : [a]), d.title, ...d.options.map((o) => `${o.label} ${o.reply ?? ''}`)];
      for (const t of texts) expect(t, d.id).not.toMatch(/실리|명분|성향/);
    }
  });
});

describe('대표 지시', () => {
  const CEO = INCIDENTS.filter((d) => d.family === '대표 지시');
  it('8종 이상 · 회사 쪽 · 성향 배율이 있음 · 따르면 신임 +, 거절하면 신임 − · 따르기는 멤버 쪽 값을 깎거나 기억을 남김', () => {
    expect(CEO.length).toBeGreaterThanOrEqual(8);
    for (const d of CEO) {
      expect(d.side, d.id).toBe('회사');
      expect(d.t?.ceo, d.id).toBeTruthy();
      const follow = d.options.find((o) => o.id === 'follow' || o.id === 'accept')!;
      const refuse = d.options.find((o) => o.id === 'refuse')!;
      expect(follow?.effects?.['co.trust'], d.id).toBeGreaterThan(0);
      expect(refuse?.effects?.['co.trust'], d.id).toBeLessThan(0);
    }
    // 무엇을 맞바꾸는지: 따르기가 멤버 쪽 값을 깎거나 회사 · 매니저 기억을 남기는 지시가 대부분
    const costly = CEO.filter((d) => {
      const e = d.options.find((o) => o.id === 'follow' || o.id === 'accept')!.effects ?? {};
      return Object.entries(e).some(([k, v]) => (/^(m|all|others|opair)\./.test(k) && v < 0) || /^(c?mem):/.test(k) || (k === 'group.opinion' && v < 0));
    });
    expect(costly.length).toBeGreaterThanOrEqual(CEO.length - 1);
    // 선택지 갈래: 조율(판정 · 기술 필요)과 몰래 다르게가 섞여 있음
    expect(CEO.filter((d) => d.options.some((o) => o.id === 'adjust')).length).toBeGreaterThanOrEqual(6);
    expect(CEO.filter((d) => d.options.some((o) => o.id === 'secret')).length).toBeGreaterThanOrEqual(5);
  });
  it('대표 성향마다 자주 나오는 지시가 다름(배율이 가장 큰 성향이 셋 모두 나옴)', () => {
    const tops = new Set(CEO.map((d) => {
      const c = d.t!.ceo!;
      return Object.entries(c).sort((x, y) => y[1]! - x[1]!)[0]![0];
    }));
    expect([...tops].sort()).toEqual([...CEO_STYLES].sort());
  });
  it('성향 배율은 p에만 곱하고, 0이면 안 열림 · 성향이 비면 실리로 봄', () => {
    const st = newGame(2, F.memberIds, R, F);
    const t = { p: 0.01, ceo: { 실리: 2, 인정: 0.5, 명분: 0 } };
    st.company.ceoStyle = '실리';
    expect(ceoScale(st, t)).toBe(2);
    expect(gateTrigger(st, t)!.p).toBeCloseTo(0.02);
    st.company.ceoStyle = '인정';
    expect(gateTrigger(st, t)!.p).toBeCloseTo(0.005);
    st.company.ceoStyle = '명분';
    expect(gateTrigger(st, t)).toBeNull();
    st.company.ceoStyle = '';
    expect(ceoScale(st, t)).toBe(2);
    expect(gateTrigger(st, { p: 0.01 })!.p).toBe(0.01); // 배율 없는 사건은 그대로
  });
  it('같은 묶음은 간격 안에 다시 열리지 않음', () => {
    const st = newGame(2, F.memberIds, R, F);
    const gap = FAMILY_GAP['대표 지시']!;
    expect(gap).toBeGreaterThan(0);
    const other = incidentDef('ceo_sponsor')!;
    expect(familyResting(st, other)).toBe(false);
    expect(forceIncident(st, 'ceo_order', [])).toBeTruthy();
    expect(familyResting(st, other)).toBe(true);
    st.day += gap;
    expect(familyResting(st, other)).toBe(false);
    expect(familyResting(st, incidentDef('sick')!)).toBe(false); // 묶음 없는 사건은 상관없음
  });
  it('따르기 · 거절의 신임 방향이 실제 상태에 반영됨', () => {
    for (const [opt, sign] of [['follow', 1], ['refuse', -1]] as const) {
      const st = newGame(2, F.memberIds, R, F);
      st.company.trust = 50;
      const inc = forceIncident(st, 'ceo_extra_gig', [])!;
      const r = chooseIncident(st, inc.uid, opt, new Rng(1), R);
      expect(r).toBeTruthy();
      expect(Math.sign(st.company.trust - 50)).toBe(sign);
    }
  });
});

describe('시기 조건', () => {
  it('periodOf: 데뷔일 전 · 없음 = pre, 데뷔일부터 post', () => {
    const st = newGame(2, F.memberIds, R, F);
    expect(periodOf(st)).toBe('post'); // 빠른 시작 = 데뷔한 팀
    st.company.debutDay = null;
    expect(periodOf(st)).toBe('pre');
    st.company.debutDay = st.day + 3;
    expect(periodOf(st)).toBe('pre');
    st.day += 3;
    expect(periodOf(st)).toBe('post');
  });
  it('gateTrigger: 시기가 안 맞으면 null', () => {
    const st = pre();
    expect(gateTrigger(st, { period: 'post', p: 1 })).toBeNull();
    expect(gateTrigger(st, { period: 'pre', p: 1 })).not.toBeNull();
    expect(gateTrigger(st, { p: 1 })).not.toBeNull();
  });
  it('데뷔 전에는 데뷔 뒤 사건이, 데뷔 뒤에는 데뷔 전 사건이 열리지 않음', () => {
    const period = (id: string) => incidentDef(id)!.t?.period;
    for (const [make, wrong] of [[pre, 'post'], [(s: number) => newGame(s, F.memberIds, R, F), 'pre']] as const) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 6; seed++) {
        const st = make(seed);
        st.group.popularity = 30;
        st.group.fandom = 20;
        const rng = new Rng(seed * 7);
        for (let i = 0; i < 400; i++) {
          st.day = 5 + Math.floor(i / 4);
          st.minute = 600 + (i % 4) * 60;
          for (const m of st.members) { m.state.stamina = 40 + (i % 30); m.state.mental = 35 + (i % 40); m.state.motivation = 40 + (i % 50); }
          for (const inc of checkIncidents(st, rng, 1, R)) seen.add(inc.id);
          for (const inc of st.incidents) inc.status = 'done';
        }
      }
      for (const id of seen) expect(period(id), id).not.toBe(wrong);
      expect(seen.size).toBeGreaterThanOrEqual(10);
    }
  });
  it('시기마다 사건 종류가 넉넉함(데뷔 전 · 뒤 각각 열릴 수 있는 사건 15종 이상, 대표 지시 3종 이상)', () => {
    for (const p of ['pre', 'post'] as const) {
      const ok = INCIDENTS.filter((d) => !d.t?.period || d.t.period === p);
      expect(ok.length, p).toBeGreaterThanOrEqual(15);
      expect(ok.filter((d) => d.family === '대표 지시').length, p).toBeGreaterThanOrEqual(3);
      expect(INCIDENTS.some((d) => d.t?.period === p), p).toBe(true);
    }
  });
});

describe('무대 아래', () => {
  it('평가 전날 밤은 월말 며칠 전에만', () => {
    const st = pre();
    const def = incidentDef('eval_eve')!;
    let opened = 0;
    const rng = new Rng(3);
    for (let day = 1; day < 56; day++) {
      st.day = day;
      for (let k = 0; k < 40; k++) {
        const got = checkIncidents(st, rng, 1, R).filter((i) => i.id === 'eval_eve');
        for (const i of got) { expect(day % R.idol.monthDays).toBeGreaterThanOrEqual(def.t!.soft!); opened++; }
        for (const i of st.incidents) i.status = 'done';
        st.incidents = st.incidents.filter((i) => i.day !== day); // 하루 상한 풀기
      }
    }
    expect(opened).toBeGreaterThan(0);
  });
});
