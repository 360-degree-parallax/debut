import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { addMemory, resolveMemories } from '../src/core/memory';
import { pairKey, type GameState } from '../src/core/model';
import { reclassify } from '../src/core/relations';
import { newGame } from '../src/core/setup';
import { incidentDef } from '../src/core/incidents';
import { act, newTestGame } from '../src/game';
import { josa, render } from '../src/text/josa';
import { ONELINERS, cellOf, pickOneLiner, type Subject } from '../src/text/oneliners';
import { voiceCard } from '../src/text/voice';

const ids = F.memberIds as [string, string, string];

describe('조사', () => {
  it('받침 · ㄹ 예외 · 숫자', () => {
    expect(josa('신동혁', '은/는')).toBe('은');
    expect(josa('한지율', '으로/로')).toBe('로'); // ㄹ 받침
    expect(josa('남도하', '으로/로')).toBe('로');
    expect(josa('표승재', '이/가')).toBe('가');
    expect(josa('3', '을/를')).toBe('을');
    expect(josa('2', '을/를')).toBe('를');
    expect(render('{이름:은/는} 왔다', { 이름: '신동혁' })).toBe('신동혁은 왔다');
    expect(render('{이름:의} 일정', { 이름: '남도하' })).toBe('남도하의 일정');
    expect(render('{없음}', {})).toBeNull();
  });
});

describe('한줄평 (29셀, 셀마다 3개 이상)', () => {
  it('29셀 · 셀마다 3개 이상 · 기억형 1개 이상 · 기본형 1개 이상', () => {
    // 개수를 못 박지 않음: 후보를 더 넣어도 깨지지 않게 구조만 봄(2026-12-14)
    expect(ONELINERS.length).toBeGreaterThanOrEqual(87);
    expect(new Set(ONELINERS.map((l) => l.id)).size).toBe(ONELINERS.length);
    const cells = new Set(ONELINERS.map((l) => `${l.target}|${l.state}|${l.band}`));
    expect(cells.size).toBe(29);
    for (const c of cells) {
      const all = ONELINERS.filter((l) => `${l.target}|${l.state}|${l.band}` === c);
      expect(all.length, c).toBeGreaterThanOrEqual(3);
      expect(all.some((l) => l.memory_any.length > 0), c).toBe(true);
      const basic = ONELINERS.filter((l) => `${l.target}|${l.state}|${l.band}` === c && l.memory_any.length === 0);
      expect(basic.length, c).toBeGreaterThanOrEqual(1);
    }
  });

  it('판정 요건을 갖추면 모든 셀에 도달하고, 기억이 없으면 기본형(fallback)', () => {
    const st = newTestGame();
    const seen = new Set<string>();
    const mgrVals: [number, number, number][] = [];
    for (const r of [80, 20]) for (const c of [80, 20]) for (const g of [10, 50, 90]) mgrVals.push([r, c, g]);
    for (const [r, c, g] of mgrVals) {
      const rel = st.rel.mgr[ids[0]]!;
      Object.assign(rel, { rapport: r, chemi: c, guard: g, high: null });
      reclassify(st, R);
      const p = pickOneLiner(st, { target: 'manager', member: ids[0] }, R, false)!;
      seen.add(`manager|${p.cell}`);
      expect(ONELINERS.find((l) => l.id === p.id)!.memory_any).toEqual([]);
    }
    st.day = R.soulmate.mutualDays;
    for (let day = 0; day < R.soulmate.mutualDays; day++) {
      const eventId = `pair-help-${day}`;
      addMemory(st, eventId, day, { owner: ids[0], targets: [ids[1]], targetType: 'pair', tag: '상호_도움', importance: 1 });
      addMemory(st, eventId, day, { owner: ids[1], targets: [ids[0]], targetType: 'pair', tag: '상호_도움', importance: 1 });
    }
    for (const cb of [80, 20]) for (const bt of [80, 20]) for (const cr of [10, 50, 90]) {
      const rel = st.rel.pairs[pairKey(ids[0], ids[1])]!;
      Object.assign(rel, { combi: cb, battle: bt, crack: cr, high: null });
      reclassify(st, R);
      const p = pickOneLiner(st, { target: 'pair', a: ids[0], b: ids[1] }, R, false)!;
      seen.add(`pair|${p.cell}`);
    }
    for (const l of [5, 25, 45, 65, 95]) {
      st.rel.loyal[ids[0]] = l;
      const p = pickOneLiner(st, { target: 'company', member: ids[0] }, R, false)!;
      seen.add(`company|${p.cell}`);
    }
    expect(seen.size).toBe(29);
  });

  it('기억형은 그 주체의 활성 기억이 있을 때만, 해결되면 기본형으로 바뀜', () => {
    const st = newTestGame();
    const s: Subject = { target: 'pair', a: ids[0], b: ids[1] };
    const cell = cellOf(st, s, R);
    const memLine = ONELINERS.find((l) => l.target === 'pair' && l.state === cell.state && l.band === cell.band && l.memory_any.length)!;
    const tag = memLine.memory_any[0]!;
    // 제3자(ids[2])의 기억은 쓰지 않음
    addMemory(st, 'z', 0, { owner: ids[2], targets: [ids[1]], targetType: 'pair', tag, importance: 2, unresolved: true });
    expect(pickOneLiner(st, s, R, false)!.id).not.toBe(memLine.id);
    addMemory(st, 'm', 0, { owner: ids[0], targets: [ids[1]], targetType: 'pair', tag, importance: 2, unresolved: true });
    // 이미 저장된 한줄평이 있으면 기억만 새로 생겨도 다시 뽑지 않음(oneliner-policy 갱신 규칙)
    const saved = st.textPicks[`pair:${pairKey(ids[0], ids[1])}`];
    expect(pickOneLiner(st, s, R)!.id).toBe(saved?.id);
    // 처음 뽑을 때는 기억형이 우선
    st.textPicks = {};
    expect(pickOneLiner(st, s, R)!.id).toBe(memLine.id);
    resolveMemories(st, 1, () => true);
    st.memories.forEach((m) => (m.status = 'expired'));
    expect(pickOneLiner(st, s, R)!.id).not.toBe(memLine.id);
  });

  it('같은 셀이면 다시 뽑지 않는다(저장)', () => {
    const st = newTestGame();
    const s: Subject = { target: 'manager', member: ids[1] };
    const a = pickOneLiner(st, s, R)!;
    st.day += 9;
    const b = pickOneLiner(st, s, R)!;
    expect(b.id).toBe(a.id);
  });

  it('플레이어 글에 숫자 · 꼬리표 이름 · 끼움 칸이 남지 않는다', () => {
    const st = newTestGame();
    for (let d = 0; d < 10; d++) {
      act.enqueue(st, 'sched_coord', 'consult', [ids[0]]);
      act.enqueue(st, 'train_joint', 'order', [ids[1], ids[2]]);
      act.enqueue(st, 'rel_mediate', 'apart', [ids[0], ids[2]]);
      act.enqueue(st, 'field_shoot', 'tight', []);
      act.start(st);
      for (let g = 0; g < 20 && st.phase === 'running'; g++) {
        act.finishAll(st);
        for (const i of st.incidents.filter((x) => x.status === 'open')) act.choose(st, i.uid, incidentDef(i.id)!.options[0]!.id);
      }
      act.endDay(st);
    }
    const texts = [
      ...st.log.map((l) => l.text), ...st.inbox.map((m) => m.text), ...st.results.map((c) => c.text),
      ...st.results.flatMap((c) => c.relationNotes),
      ...ONELINERS.map((l) => pickOneLiner(st, l.target === 'pair' ? { target: 'pair', a: ids[0], b: ids[1] } : { target: l.target, member: ids[0] } as Subject, R, false)!.text),
    ];
    for (const t of texts) {
      expect(t).not.toMatch(/[0-9]/);
      expect(t).not.toMatch(/[{}]|undefined|정서적 의지|경계심|나홀로 라이벌|앙숙/);
    }
  });
});

describe('목소리 카드 — 화법과 관계는 따로 움직인다', () => {
  const base = (): GameState => newGame(11, ids, R, F);
  it('같은 관계 · 다른 화법 → 말높이만 바뀜', () => {
    const st = base();
    const m = st.members[0]!;
    Object.assign(st.rel.mgr[m.id]!, { rapport: 70, chemi: 70, guard: 10 });
    reclassify(st, R);
    m.speech.formal = 10;
    const lo = voiceCard(st, m, { channel: 'dm', serious: false, private: true }, R);
    m.speech.formal = 90;
    const hi = voiceCard(st, m, { channel: 'dm', serious: false, private: true }, R);
    expect(lo.register).toBe('해요');
    expect(hi.register).toBe('합쇼');
    expect(lo.relType).toBe(hi.relType);
  });
  it('같은 화법 · 가드 상승이나 관계 0단계여도 말높이는 그대로(DEC-176), 웃음만 빠짐', () => {
    const st = base();
    const m = st.members[0]!;
    m.speech.formal = 10;
    Object.assign(st.rel.mgr[m.id]!, { rapport: 70, chemi: 70, guard: 10 });
    reclassify(st, R);
    expect(voiceCard(st, m, { channel: 'dm', serious: false, private: true }, R).register).toBe('해요');
    st.rel.mgr[m.id]!.guard = 85;
    const c = voiceCard(st, m, { channel: 'dm', serious: false, private: true }, R);
    expect(c.register).toBe('해요');
    expect(c.laugh).toBe(false);
    expect(c.period).toBe(false); // 경계심으로 마침표도 바뀌지 않음(DEC-176)
    Object.assign(st.rel.mgr[m.id]!, { rapport: 0, chemi: 0, guard: 100 });
    reclassify(st, R);
    const far = voiceCard(st, m, { channel: 'dm', serious: false, private: true }, R);
    expect(far.stage).toBe(0);
    expect(far.register).toBe('해요');
  });
  it('첫 팀은 격식이 높게 뽑혀도 매니저에게 해요체(DEC-176, 화법편 §05)', () => {
    const st = base();
    const m = st.members.find((x) => x.id === 'T03')!;
    m.speech.formal = 95;
    for (const [rapport, chemi, guard] of [[0, 0, 100], [100, 100, 0]] as const) {
      Object.assign(st.rel.mgr[m.id]!, { rapport, chemi, guard });
      reclassify(st, R);
      expect(voiceCard(st, m, { channel: 'dm', serious: false, private: true }, R).register).toBe('해요');
    }
  });
  it('진지한 상황엔 웃음 없음, 호칭은 별도 합의 전까지 매니저님', () => {
    const st = base();
    const m = st.members[0]!;
    Object.assign(st.rel.mgr[m.id]!, { rapport: 80, chemi: 90, guard: 5 });
    m.speech.play = 90; m.state.mental = 80;
    reclassify(st, R);
    expect(voiceCard(st, m, { channel: 'dm', serious: false, private: true }, R).laugh).toBe(true);
    const c = voiceCard(st, m, { channel: 'dm', serious: true, private: true }, R);
    expect(c.laugh).toBe(false);
    expect(c.address).toBe('매니저님');
  });
});
