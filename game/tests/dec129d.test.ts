// DEC-129 ④ 숙소 개선 · 팬 이벤트 · 대표 품의(공용 판정). 값은 rules.json dorm · fanEvent(가안).
import { describe, expect, it } from 'vitest';
import rulesJson from '../config/rules.json';
import dormJson from '../data/dorm.json';
import { ensureActivity } from '../src/core/activity';
import { budgetVerdict, ceoApprove, productionCostAt } from '../src/core/budget';
import { runCompanyMonth, ensureOps, fixedPerMonth } from '../src/core/company';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { boredomNight } from '../src/core/pressure';
import {
  DORM_TEXT, dormBoredomBonus, dormFee, dormMax, dormMonth, dormOn, dormRecovery, dormUpkeep, dormView, fanCost, fanGateOpen, fanView,
  openFanEvent, upgradeDorm,
} from '../src/core/dorm';
import { dormNotice } from '../src/core/dorm-night';
import { SAVE_VERSION, type CeoStyle, type GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { act, newStoryGame } from '../src/game';

const HIDDEN = /라포|가드|크랙|콤비|배틀|로열|케미|충성|기질|화법|포텐|말수|근성|기복|고집|성향|실리|명분|인정|신임|점수|확률/;
const D = R.dorm, FE = R.fanEvent;

/** 데뷔한 새 저장(fixed4) + 돈 넉넉 · 신임 높음. */
function rich(seed = 7, style: CeoStyle = '인정'): GameState {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  expect(st.opening?.flow).toBe('fixed4');
  st.company.debutDay = 0;
  st.company.ceoStyle = style;
  st.company.balance = 30_000_000;
  st.company.trust = 80;
  st.group.popularity = 45; // 인지도 중간 문
  for (const m of st.members) { m.state.stamina = 80; m.state.motivation = 80; m.state.mental = 70; }
  ensureActivity(st, R);
  return st;
}
const resetLedger = (...xs: GameState[]) => { for (const x of xs) delete (x as { ledger?: unknown }).ledger; };
const month = (st: GameState) => runCompanyMonth(st, R, 1, new Set());

describe('값 · 글', () => {
  it('rules.json dorm · fanEvent: 값마다 가안 · 출처 DEC-129 ④', () => {
    for (const key of ['dorm', 'fanEvent'] as const) {
      const raw = (rulesJson as unknown as Record<string, Record<string, unknown>>)[key]!;
      for (const [k, v] of Object.entries(raw)) if (!k.startsWith('_')) expect(v, `${key}.${k}`).toMatchObject({ status: '가안', source: expect.stringContaining('DEC-129 ④') });
    }
  });
  it('숙소 단계는 올라갈수록 효과도 유지비도 구입비도 커짐(0단계는 공짜 · 효과 없음)', () => {
    const L = D.levels;
    expect(L[0]).toMatchObject({ fee: 0, upkeep: 0, stamina: 0, mental: 0, boredomDays: 0, motivation: 0, chemi: 0 });
    for (let i = 1; i < L.length; i++) for (const k of Object.keys(L[0]!) as (keyof (typeof L)[0])[]) expect(L[i]![k], `${i}.${k}`).toBeGreaterThan(L[i - 1]![k]);
    expect(dormMax(R)).toBe(3);
    expect(D.result.trustGood).toHaveLength(L.length);
    expect(D.result.trustBad).toHaveLength(L.length);
  });
  it('글: _todo codex 표시, 숨김 낱말 · 숫자 없음, 대표 말은 성향 셋', () => {
    expect((dormJson as { _todo?: string })._todo).toBe('codex');
    const texts: string[] = [];
    const walk = (o: unknown, k = '') => { if (typeof o === 'string') { if (!k.startsWith('_') && k !== 'status') texts.push(o); } else if (o && typeof o === 'object') for (const [kk, v] of Object.entries(o)) walk(v, kk); };
    walk(dormJson);
    expect(texts.length).toBeGreaterThan(40);
    for (const t of texts) { expect(t.length).toBeGreaterThan(0); expect(t).not.toMatch(/[0-9]/); expect(t).not.toMatch(/라포|가드|케미|콤비|크랙|충성|기질|화법|포텐/); }
    for (const k of ['dorm', 'fan'] as const) for (const v of ['approve', 'hold', 'reject'] as const) expect(Object.keys(DORM_TEXT[k].ceo[v]).sort()).toEqual(['명분', '실리', '인정']);
    expect(DORM_TEXT.dorm.levels).toHaveLength(D.levels.length);
  });
});

describe('열림 · 옛 저장', () => {
  it('데뷔 전 · 옛 흐름 저장은 안 열림(숙소 · 팬 이벤트 모두), 저장 칸 없는 채로 읽음', () => {
    const st = rich();
    st.company.debutDay = 999;
    expect(dormOn(st)).toBe(false);
    expect(upgradeDorm(st, R)).toMatchObject({ ok: false, verdict: 'blocked' });
    expect(openFanEvent(st, 'host_small', R)).toMatchObject({ ok: false, verdict: 'blocked' });
    expect(dormView(st, R).closed).toBeTruthy();
    expect(fanView(st, R).closed).toBeTruthy();
    const old = rich();
    old.opening!.flow = 'legacy' as never;
    expect(dormOn(old)).toBe(false);
    expect(upgradeDorm(old, R).ok).toBe(false);
    expect(old.dorm).toBeUndefined();
    expect(old.fanEv).toBeUndefined();
  });
  it('옛 저장(숙소 칸 없음): 유지비 0 · 월말 변화 없음 · 제작 예산 판정 그대로', () => {
    const st = rich();
    expect(st.dorm).toBeUndefined();
    expect(dormUpkeep(st, R)).toBe(0);
    expect(dormRecovery(st, R)).toEqual({ stamina: 0, mental: 0 });
    expect(dormMonth(st, R)).toEqual([]);
    expect(st.dorm).toBeUndefined();
    const back = deserialize(serialize(st));
    expect(back.version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(25);
    expect(back.dorm).toBeUndefined();
    expect(dormView(back, R).now.upkeep).toBeNull();
  });
});

describe('숙소 올리기 · 대표 품의', () => {
  it('숙소 개선 버튼은 대표 결재 여부에 맞는 행동을 보여 준다', () => {
    const st = rich();
    expect(dormView(st, R).next).toMatchObject({ approval: true, sendLabel: '대표 결재 요청' });
    const direct = { ...R, dorm: { ...R.dorm, approvalFrom: Number.MAX_SAFE_INTEGER } };
    expect(dormView(st, direct).next).toMatchObject({ approval: false, sendLabel: '숙소 개선' });
  });
  it('결재: 구입비가 나가고 한 단계 오름 + 대표 말 한 줄, 유지비가 생김', () => {
    const st = rich();
    const fee = dormFee(st, 1, R);
    const before = st.company.balance;
    const r = upgradeDorm(st, R);
    expect(r).toMatchObject({ ok: true, verdict: 'approve' });
    expect(r.lines[0]).toMatch(/^대표/);
    expect(st.company.balance).toBe(before - fee);
    expect(st.dorm!.level).toBe(1);
    expect(dormUpkeep(st, R)).toBe(Math.round(D.levels[1]!.upkeep * (D.tierMult[st.company.tier] ?? 1)));
    expect(st.ledger!.out['숙소 개선']).toBe(fee);
  });
  it('반려: 잔고가 구입비에 못 미치면 돈도 단계도 그대로, 이유는 잔고', () => {
    const st = rich();
    st.company.balance = dormFee(st, 1, R) - 1;
    const r = upgradeDorm(st, R);
    expect(r).toMatchObject({ ok: false, verdict: 'reject' });
    expect(r.lines[1]).toBe(DORM_TEXT.reason.money);
    expect(st.company.balance).toBe(dormFee(st, 1, R) - 1);
    expect(dormLevelOf(st)).toBe(0);
  });
  it('보류: 잠기고 holdDays가 지나야 다시 올림', () => {
    const st = rich(7, '실리');
    // 결재 점수가 보류 구간에 드는 잔고를 찾음(공용 판정으로)
    const fee = dormFee(st, 1, R);
    const extra = Math.round(D.levels[1]!.upkeep);
    let found = -1;
    for (let b = fee; b < 20_000_000; b += 50_000) {
      st.company.balance = b;
      if (ceoApprove(st, { cost: fee, bias: D.bias['실리'] + D.size[1]!, extraFixed: extra }, R).verdict === 'hold') { found = b; break; }
    }
    expect(found).toBeGreaterThan(0);
    st.company.balance = found;
    const r = upgradeDorm(st, R);
    expect(r).toMatchObject({ ok: false, verdict: 'hold' });
    expect(st.company.balance).toBe(found);
    expect(upgradeDorm(st, R)).toMatchObject({ ok: false, verdict: 'blocked', lines: [DORM_TEXT.dorm.held] });
    st.day += D.holdDays;
    st.company.balance = 30_000_000;
    expect(upgradeDorm(st, R).ok).toBe(true);
  });
  it('끝 단계에서는 더 못 올림 · 단계마다 구입비가 커짐', () => {
    const st = rich();
    st.company.balance = 200_000_000;
    st.company.trust = 100;
    const fees: number[] = [];
    for (let i = 1; i <= dormMax(R); i++) { fees.push(dormFee(st, i, R)); expect(upgradeDorm(st, R).ok, `단계 ${i}`).toBe(true); }
    expect(fees).toEqual([...fees].sort((a, b) => a - b));
    expect(upgradeDorm(st, R)).toMatchObject({ ok: false, verdict: 'blocked', lines: [DORM_TEXT.dorm.max] });
    expect(st.dorm!.ups).toBe(dormMax(R));
  });
  it('대표 말은 성향마다 달라도 같은 점수 틀(공용 판정)을 씀 — 숙소 판정 = ceoApprove 직접 호출', () => {
    for (const style of ['실리', '인정', '명분'] as const) {
      const st = rich(7, style);
      const fee = dormFee(st, 1, R);
      const v = ceoApprove(st, { cost: fee, bias: D.bias[style] + D.size[1]!, extraFixed: D.levels[1]!.upkeep }, R);
      const r = upgradeDorm(st, R);
      expect(r.verdict).toBe(v.verdict === 'approve' ? 'approve' : v.verdict);
      expect(r.lines[0]).toBe(DORM_TEXT.dorm.ceo[v.verdict][style]);
    }
  });
});

const dormLevelOf = (st: GameState) => st.dorm?.level ?? 0;

describe('월말 유지비 · 못 내면 한 단계 내려감', () => {
  it('유지비가 월말 정산에서 나가고(장부 「숙소 유지비」) 의욕이 조금 오름', () => {
    const a = rich(), b = structuredClone(a);
    expect(upgradeDorm(a, R).ok).toBe(true);
    a.company.balance = b.company.balance; // 구입비를 되돌려 월말 차이만 보기
    resetLedger(a, b);
    const m0 = a.members.map((m) => m.state.motivation);
    month(a); month(b);
    expect(b.company.balance - a.company.balance).toBe(dormUpkeep(a, R));
    expect(a.ledger!.out['숙소 유지비']).toBe(dormUpkeep(a, R));
    expect(b.ledger!.out['숙소 유지비']).toBeUndefined();
    expect(a.dorm!.paid).toBe(1);
    a.members.forEach((m, i) => expect(m.state.motivation).toBeGreaterThan(m0[i]!));
  });
  it('유지비는 이달 손익에 들어감(고정비에 더해진 것처럼)', () => {
    const a = rich(), b = structuredClone(a);
    upgradeDorm(a, R);
    a.company.balance = b.company.balance;
    resetLedger(a, b); // 구입비는 이달 장부에서 뺌
    month(a); month(b);
    const ha = ensureOps(a).history.at(-1)!, hb = ensureOps(b).history.at(-1)!;
    expect(hb.net - ha.net).toBe(dormUpkeep(a, R));
    expect(ha.spend['숙소 유지비']).toBe(dormUpkeep(a, R));
  });
  it('못 내면: 이번 달 유지비 없이 한 단계 내려가고 신임 −, 밤에 대표 LINK 한 번', () => {
    const st = rich();
    st.company.balance = 200_000_000; st.company.trust = 100;
    upgradeDorm(st, R); upgradeDorm(st, R); // 2단계
    expect(st.dorm!.level).toBe(2);
    st.company.balance = -50_000_000; // 월말 수입으로도 못 메움
    const t0 = st.company.trust;
    const notes = month(st);
    expect(st.dorm!.level).toBe(1);
    expect(st.dorm!.drops).toBe(1);
    expect(st.company.trust).toBeCloseTo(t0 + D.result.trustBad[2]!, 5);
    expect(notes).toContain(DORM_TEXT.dorm.drop.note);
    expect(st.ledger?.out['숙소 유지비'] ?? 0).toBe(0);
    expect(st.dorm!.notice).toBe('drop');
    const n0 = st.chat?.threads.length ?? 0;
    dormNotice(st, R);
    const th = st.chat!.threads.slice(n0);
    expect(th).toHaveLength(1);
    expect(th[0]!.room).toBe('ceo');
    expect(DORM_TEXT.dorm.drop.ceo).toContain(th[0]!.lines[0]!.text);
    dormNotice(st, R);
    expect(st.chat!.threads.length).toBe(n0 + 1); // 한 번만
  });
  it('0단계까지 내려가면 그 뒤로는 유지비 없음 · 더 안 내려감', () => {
    const st = rich();
    upgradeDorm(st, R);
    st.company.balance = -50_000_000;
    month(st);
    expect(st.dorm!.level).toBe(0);
    st.day += 28; // 같은 날 두 번 정산 막기를 피함
    ensureOps(st).history = [];
    month(st);
    expect(st.dorm!.level).toBe(0);
    expect(dormUpkeep(st, R)).toBe(0);
  });
  it('결과: 올린 뒤 처음 유지비를 낸 월말에 무너진 멤버가 없으면 신임 +, 있으면 변화 없음 · 한 번만', () => {
    const good = rich(), bad = rich();
    for (const st of [good, bad]) { st.company.trust = 60; upgradeDorm(st, R); }
    ensureOps(bad).lastBreak = bad.day + 1; // 올린 뒤 무너진 날이 있음
    const tg = good.company.trust, tb = bad.company.trust;
    const noteG = month(good); month(bad);
    expect(good.company.trust).toBeGreaterThan(tg);
    expect(good.company.trust - tg).toBeGreaterThanOrEqual(D.result.trustGood[1]! - 1e-9);
    expect(noteG).toContain(DORM_TEXT.dorm.result.good);
    expect(bad.company.trust).toBeLessThanOrEqual(tb + 1e-9);
    const t1 = good.company.trust;
    good.day += 28; ensureOps(good).history = [];
    dormMonth(good, R);
    expect(good.company.trust).toBe(t1);
  });
});

describe('숙소 효과', () => {
  it('밤 회복: 단계가 높을수록 체력 · 멘탈이 더 오름(숙소 0 대비)', () => {
    const run = (level: number) => {
      const st = rich();
      st.dorm = { level, since: 0, judged: true, paid: 0, drops: 0, ups: 0, held: {}, notice: null, say: null };
      for (const m of st.members) { m.state.stamina = 40; m.state.mental = 40; }
      st.phase = 'night';
      act.endDay(st);
      return st.members.map((m) => [m.state.stamina, m.state.mental] as const);
    };
    const l0 = run(0), l3 = run(3);
    l3.forEach(([s, me], i) => {
      expect(s - l0[i]![0]).toBeCloseTo(D.levels[3]!.stamina, 5);
      expect(me).toBeGreaterThan(l0[i]![1]);
    });
    expect(run(1)[0]![0]).toBeLessThan(l3[0]![0]);
  });
  it('지루함이 늦게 옴: 숙소 단계만큼 boredomDays가 늘어남', () => {
    const days = (level: number): number => {
      const st = rich();
      st.dorm = { level, since: 0, judged: true, paid: 0, drops: 0, ups: 0, held: {}, notice: null, say: null };
      st.mode = 'active';
      const m = st.members[0]!;
      const mot0 = m.state.motivation;
      for (let i = 1; i <= 40; i++) {
        st.processed.push(`d${st.day}:train_solo.vocal:${m.id}:q`);
        boredomNight(st, R);
        if (m.state.motivation < mot0) return i;
        st.day++;
      }
      return 99;
    };
    expect(days(0)).toBe(R.pressure.boredomDays);
    expect(days(3)).toBe(Math.ceil(R.pressure.boredomDays + D.levels[3]!.boredomDays)); // 기준 5 + 10.5 = 15.5일 미만이면 안 지루함 → 16번째 날
    expect(dormBoredomBonus({ ...rich(), dorm: { level: 2, since: 0, judged: true, paid: 0, drops: 0, ups: 0, held: {}, notice: null, say: null } }, R)).toBe(D.levels[2]!.boredomDays);
  });
});

describe('팬 이벤트', () => {
  it('인지도 문이 큰 이벤트를 잠금(작은 것은 데뷔 뒤 늘 열림)', () => {
    const st = rich();
    st.group.popularity = 10;
    expect(fanGateOpen(st, 'host_small', R)).toBe(true);
    expect(fanGateOpen(st, 'host_event', R)).toBe(false);
    expect(openFanEvent(st, 'host_event', R)).toMatchObject({ ok: false, verdict: 'blocked', lines: [DORM_TEXT.fan.gateLocked] });
    st.group.popularity = R.recognition.gates.find((g) => g.id === 'mid')!.at;
    expect(fanGateOpen(st, 'host_event', R)).toBe(true);
    expect(fanGateOpen(st, 'host_big', R)).toBe(true); // DEC-165 A1: 대형도 mid(인기 40)부터
    st.group.popularity = R.recognition.gates.find((g) => g.id === 'mid')!.at - 1;
    expect(fanGateOpen(st, 'host_big', R)).toBe(false);
  });
  it('작은 이벤트는 매니저 재량(대표 결재 없음): 돈이 나가고 팬 · 의욕이 오르고 체력이 닳음, 한동안 다시 못 엶', () => {
    const st = rich();
    const bal = st.company.balance, fan0 = st.group.fandom;
    const core0 = st.members.map((m) => st.activity!.core[m.id]!);
    const mot0 = st.members.map((m) => m.state.motivation), sta0 = st.members.map((m) => m.state.stamina);
    const r = openFanEvent(st, 'host_small', R);
    expect(r).toMatchObject({ ok: true, verdict: 'direct' });
    expect(r.lines[0]).toBe(DORM_TEXT.fan.direct);
    expect(st.company.balance).toBe(bal - fanCost(st, 'host_small', R));
    expect(st.group.fandom).toBeGreaterThan(fan0);
    st.members.forEach((m, i) => { expect(st.activity!.core[m.id]!).toBeGreaterThan(core0[i]!); expect(m.state.motivation).toBeGreaterThan(mot0[i]!); expect(m.state.stamina).toBeLessThan(sta0[i]!); });
    expect(openFanEvent(st, 'host_small', R)).toMatchObject({ ok: false, verdict: 'blocked', lines: [DORM_TEXT.fan.cooling] });
    st.day += FE.events.find((e) => e.id === 'host_small')!.cooldown;
    expect(openFanEvent(st, 'host_small', R).ok).toBe(true);
    expect(st.fanEv!.count.host_small).toBe(2);
  });
  it('팬미팅은 대표 결재: 결재되면 열리고, 잔고가 모자라면 반려(돈 그대로)', () => {
    const st = rich();
    const bal = st.company.balance;
    const r = openFanEvent(st, 'host_event', R);
    expect(r).toMatchObject({ ok: true, verdict: 'approve' });
    expect(st.company.balance).toBe(bal - fanCost(st, 'host_event', R));
    expect(r.lines.at(-1)).toBe(DORM_TEXT.fan.done.good);
    const poor = rich();
    poor.company.balance = fanCost(poor, 'host_event', R) - 1;
    const p = openFanEvent(poor, 'host_event', R);
    expect(p).toMatchObject({ ok: false, verdict: 'reject' });
    expect(p.lines[1]).toBe(DORM_TEXT.reason.money);
    expect(poor.company.balance).toBe(fanCost(poor, 'host_event', R) - 1);
    expect(poor.fanEv?.count.host_event).toBeUndefined();
  });
  it('결과가 신임으로: 컨디션 좋으면 잘됨(+), 지친 채면 망함(−, 효과 절반)', () => {
    const good = rich(), bad = structuredClone(good);
    for (const m of bad.members) { m.state.stamina = 20; m.state.motivation = 20; }
    const tg = good.company.trust, tb = bad.company.trust;
    const fg = good.group.fandom, fb = bad.group.fandom;
    openFanEvent(good, 'host_event', R); openFanEvent(bad, 'host_event', R);
    expect(good.company.trust - tg).toBeCloseTo(FE.result.trustGood.host_event, 5);
    expect(bad.company.trust - tb).toBeCloseTo(FE.result.trustBad.host_event, 5);
    expect(good.fanEv!.good).toBe(1);
    expect(bad.fanEv!.bad).toBe(1);
    expect((bad.group.fandom - fb) / (good.group.fandom - fg)).toBeCloseTo(FE.mood.mult.bad / FE.mood.mult.good, 5);
  });
  it('작은 이벤트는 결과가 신임에 안 닿음(결재받은 큰 지출만 대표가 지켜봄)', () => {
    const st = rich();
    for (const m of st.members) { m.state.stamina = 20; m.state.motivation = 20; }
    const t = st.company.trust;
    openFanEvent(st, 'host_small', R);
    expect(st.company.trust).toBe(t);
  });
  it('팬미팅 결재는 같은 공용 판정: ceoApprove 직접 호출과 같은 답 · 말', () => {
    for (const style of ['실리', '인정', '명분'] as const) {
      for (const bal of [3_000_000, 4_500_000, 6_000_000, 30_000_000]) {
        const st = rich(7, style);
        st.company.balance = bal;
        const v = ceoApprove(st, { cost: fanCost(st, 'host_event', R), bias: FE.bias[style] + FE.size.host_event }, R);
        const r = openFanEvent(st, 'host_event', R);
        expect(r.ok === (v.verdict === 'approve'), `${style} ${bal}`).toBe(true);
        expect(r.lines[0], `${style} ${bal}`).toBe(DORM_TEXT.fan.ceo[v.verdict][style]);
      }
    }
  });
});

describe('품의 공용 판정 · 제작 예산은 그대로', () => {
  it('budgetVerdict = ceoApprove(제작비, 성향의 normal · big 취향), 숙소가 없으면 예전 값과 같음', () => {
    for (const style of ['실리', '인정', '명분'] as const) for (const level of ['normal', 'big'] as const) for (const bal of [2_000_000, 8_000_000, 14_000_000, 40_000_000]) {
      const st = rich(7, style);
      st.company.balance = bal;
      const W = R.budget.style[style];
      const direct = ceoApprove(st, { cost: productionCostAt(st, level, R), bias: level === 'normal' ? W.normal : W.big }, R);
      expect(budgetVerdict(st, level, R)).toEqual(direct);
      // 예전 식(숙소 · extraFixed 없음)을 손으로 다시 계산해도 같음
      const left = bal - productionCostAt(st, level, R);
      const fixed = Math.max(1, fixedPerMonth(st.company.tier, R, ensureOps(st).cuts));
      const A = R.budget.approve;
      const mT = Math.max(-1, Math.min(1, (left / fixed - A.monthsMid) / A.monthsSpan));
      const tT = Math.max(-1, Math.min(1, (st.company.trust - A.trustMid) / A.trustSpan));
      const score = W.months * mT + W.trust * tT + (level === 'normal' ? W.normal : W.big);
      expect(direct.score).toBeCloseTo(score, 9);
    }
    expect(budgetVerdict(rich(), 'basic', R)).toMatchObject({ verdict: 'approve' });
  });
  it('이미 숙소 유지비가 있으면 같은 돈이어도 결재 점수가 낮아짐(유지비도 고정비)', () => {
    const a = rich(7, '실리'), b = structuredClone(a);
    b.dorm = { level: 3, since: 0, judged: true, paid: 0, drops: 0, ups: 0, held: {}, notice: null, say: null };
    a.company.balance = b.company.balance = 8_000_000;
    expect(budgetVerdict(b, 'normal', R).score).toBeLessThan(budgetVerdict(a, 'normal', R).score);
  });
});

describe('화면 값 · 저장', () => {
  it('화면 값(JSON)에는 숨김 값 낱말 · 신임 · 점수 · 숫자(돈 말고) 없음, 대표 말은 한 줄 + 이유 한 줄', () => {
    const st = rich(7, '실리');
    st.company.balance = 1_000_000;
    upgradeDorm(st, R);
    openFanEvent(st, 'host_event', R);
    const view = JSON.stringify([dormView(st, R), fanView(st, R)]);
    expect(view).not.toMatch(HIDDEN);
    expect(view).not.toMatch(/trust|score|style|core|chemi|rapport/i);
    expect(st.dorm!.say!.lines).toHaveLength(2);
    expect(st.fanEv!.say!.lines).toHaveLength(2);
    for (const l of [...st.dorm!.say!.lines, ...st.fanEv!.say!.lines]) expect(l).not.toMatch(/[0-9]/);
    for (const e of fanView(st, R).events) expect(e.cost).toMatch(/원$/);
  });
  it('저장 → 불러오기: 숙소 · 팬 이벤트 칸이 그대로, 판 번호 6', () => {
    const st = rich();
    upgradeDorm(st, R);
    openFanEvent(st, 'host_small', R);
    month(st);
    const back = deserialize(serialize(st));
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.dorm).toEqual(st.dorm);
    expect(back.fanEv).toEqual(st.fanEv);
    expect(dormView(back, R)).toEqual(dormView(st, R));
    expect(fanView(back, R)).toEqual(fanView(st, R));
  });
});
