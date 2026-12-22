import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { ensureHand } from '../src/core/hand';
import { devPressure } from '../src/core/pressure';
import { jobCost, offerList, proposals, type Job } from '../src/core/studio';
import { makeSettle, settleDetail, settleLine, signed, signedRange } from '../src/core/settle-fmt';
import { backdropOf, durationParts, durationText, effectLines, settleOf } from '../src/core/offer-card';
import { approachOf, taskDef, xpRange } from '../src/core/tasks';

function setup(day = 14, seed = 3) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
  return s;
}
const group = (task: string, approach: string): Job => ({ task, approach, members: [] });

describe('회사 통장 표시(한 함수)', () => {
  it('금액 부호: 음수 −, 양수 +, 0은 0원', () => {
    expect(signed(-30000)).toBe('−3만원');
    expect(signed(50000)).toBe('+5만원');
    expect(signed(0)).toBe('0원');
    expect(signed(-3000)).toBe('−3,000원');
    expect(signedRange(-30000, 50000)).toBe('−3만~+5만원');
    expect(signedRange(0, 300000)).toBe('0원~+30만원');
  });
  it('표의 여섯 경우', () => {
    expect(settleLine(makeSettle(true, 30000, 0, 0))).toMatchObject({ text: '지출 · −3만원', tone: 'neg' });
    expect(settleLine(makeSettle(true, 0, 50000, 50000))).toMatchObject({ text: '수입 · +5만원', tone: 'pos' });
    expect(settleLine(makeSettle(true, 0, 0, 0))).toMatchObject({ text: '비용 없음 · 0원', tone: 'zero' });
    const net = makeSettle(true, 80000, 200000, 200000);
    expect(settleLine(net)).toMatchObject({ text: '순수입 +12만원', tone: 'pos' });
    expect(settleDetail(net).map((l) => l.text)).toEqual(['지출 −8만원', '수입 +20만원', '순수입 +12만원']);
    expect(settleLine(makeSettle(true, 30000, 0, 80000))).toMatchObject({ text: '예상 −3만~+5만원', tone: 'mixed' });
    expect(settleLine(makeSettle(false, 0, 0, 0))).toMatchObject({ text: '정산 미정', tone: 'unknown' });
  });
  it('미정은 0원 · 무료로 쓰지 않는다', () => {
    const t = settleLine(makeSettle(false, 99, 99, 99)).text;
    expect(t).not.toMatch(/0원|무료/);
  });
  it('항목 이름이 있으면 줄에 붙는다', () => {
    expect(settleLine(makeSettle(true, 30000, 0, 0), { expense: '대관비' }).text).toBe('지출 · 대관비 −3만원');
    expect(settleLine(makeSettle(true, 0, 50000, 50000), { income: '출연료' }).text).toBe('수입 · 출연료 +5만원');
  });
  it('실제 소요 시간', () => {
    expect(durationText(90)).toBe('1시간 30분');
    expect(durationParts(60)).toEqual(['1시간']);
    expect(durationText(45)).toBe('45분');
    expect(durationText(240)).toBe('4시간');
  });
});

describe('업무별 정산 도출(엔진 값만)', () => {
  it('돈이 드는 업무는 지출만, 이중으로 세지 않는다', () => {
    const s = setup();
    for (const j of [group('rest_out', 'out'), { task: 'lesson_ext', approach: taskDef('lesson_ext')!.approaches[0]!.id, members: ['T01'] }, { task: 'care_dinner', approach: taskDef('care_dinner')!.approaches[0]!.id, members: [] }] as Job[]) {
      const st = settleOf(s, j, R);
      expect(st.kind).toBe('expense');
      expect(st.cost).toBeGreaterThanOrEqual(jobCost(s, j, R));
      expect(st.inHi).toBe(0);
    }
    expect(settleOf(s, group('rest_out', 'out'), R).cost).toBe(300000); // 지출이 결과 효과에 들어 있어도 지출로 읽음(jobCost는 0)
    expect(jobCost(s, group('rest_out', 'out'), R)).toBe(0);
    expect(settleOf(s, { task: 'lesson_ext', approach: taskDef('lesson_ext')!.approaches[0]!.id, members: ['T01'] }, R).cost).toBe(150000); // always에 든 비용은 한 번만
  });
  it('유료 외부 의뢰(field_shoot)는 수입이 있다 — jobCost만으로 수입을 판단하지 않는다', () => {
    const s = setup();
    const j = group('field_shoot', taskDef('field_shoot')!.approaches[0]!.id);
    const st = settleOf(s, j, R);
    expect(st.inHi).toBeGreaterThan(0);
    expect(st.netHi).toBe(st.inHi - st.cost);
    expect(st.cost).toBeGreaterThanOrEqual(jobCost(s, j, R));
  });
  it('결과에 따라 달라지는 수입은 범위, 업무 없으면 비용 없음', () => {
    const s = setup();
    const ad = settleOf(s, group('ad_small', taskDef('ad_small')!.approaches[0]!.id), R);
    expect(ad.kind).toBe('range');
    expect(ad.inLo).toBeLessThan(ad.inHi);
    expect(settleOf(s, group('practice_group', 'routine'), R).kind).toBe('none');
  });
  it('효과 밖 비용(팬 행사)은 jobCost만큼 한 번 지출', () => {
    const s = setup();
    const j = { task: 'fan_host', approach: 'host_small', members: [] } as Job;
    const st = settleOf(s, j, R);
    expect(st.cost).toBe(jobCost(s, j, R));
    expect(st.kind).toBe(st.cost > 0 ? 'expense' : 'none');
  });
  it('미리 보기가 없는 일은 정산 미정', () => {
    expect(settleOf(setup(), group('nope', 'x'), R).kind).toBe('unknown');
  });
  it('들어온 일 전부에 대해 정산 · 효과 줄이 만들어진다(숨김 값 없음)', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const s = setup(14, seed); devPressure(s, R, 'limit');
      const list = offerList(s, R);
      expect(list.map((o) => o.job.card).sort()).toEqual(proposals(s, R).map((o) => o.job.card).sort());
      for (const o of list) {
        const st = settleOf(s, o.job, R);
        expect(st.netHi - st.netLo).toBe(st.inHi - st.inLo);
        const f = effectLines(s, o.job, R);
        expect(f.top.length).toBeLessThanOrEqual(2);
        for (const l of f.all) expect(l.text).not.toMatch(/케미|라포|가드|chemi|rapport|guard/);
      }
    }
  });
});

describe('효과 줄', () => {
  it('체력 손실은 앞 두 줄에 남고 성장은 축 이름만', () => {
    const s = setup();
    const j = group('practice_group', 'routine');
    const f = effectLines(s, j, R);
    expect(f.top.some((l) => l.text.includes('체력'))).toBe(true);
    const grow = f.all.find((l) => l.text.includes('↑') && /보컬|댄스|안무|랩/.test(l.text));
    expect(grow?.text).not.toMatch(/\+\d/);
  });
  it('매니저 경험은 엔진 규칙(대성공 2 · 그 밖 1)과 같다', () => {
    const t = taskDef('ad_small')!, a = approachOf(t, t.approaches[0]!.id)!;
    expect(xpRange(t, a)).toEqual({ skill: t.skill, lo: 1 + (a.xp ?? 0), hi: 2 + (a.xp ?? 0) });
    expect(xpRange(taskDef('practice_group')!, { })).toBeNull();
    expect(effectLines(setup(), group('ad_small', t.approaches[0]!.id), R).xp).toMatch(/경험 \+1~\+2/);
  });
});

describe('배경 고르기', () => {
  it('업무 → 영역 → 기본, 없는 그림은 건너뛴다', () => {
    expect(backdropOf('field_shoot', () => true)).toBe('scene/portrait/backstage.webp');
    expect(backdropOf('co_ceo', () => true)).toBe('scene/portrait/ceo-office.webp');
    expect(backdropOf('field_shoot', (p) => p === 'scene/portrait/practice-room.webp')).toBe('scene/portrait/practice-room.webp');
    expect(backdropOf('nope', () => true)).toBe('scene/portrait/practice-room.webp');
  });
});
