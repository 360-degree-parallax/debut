// 수첩 관계 지도(U7, DEC-150): 주 시작 보관본 · ↑↓ 판정 · 지도 값(공개 값만) · 글 자리.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay } from '../src/core/day';
import { pairKey, type GameState } from '../src/core/model';
import { confirmTeam, finishPrologue, newOpeningGame, togglePick } from '../src/core/opening';
import { mgrArrow, mgrScore, pairArrow, rollRelSnap, takeRelSnap } from '../src/core/relsnap';
import { weekStartOf, calOf } from '../src/core/calendar';
import { RELMAP_TEXT, relMapView, ringPoints } from '../src/ui/notebook-view';
import relmap from '../data/relmap.json';

function opening(day: number, seed = 5): GameState {
  const st = newOpeningGame(seed, R, F);
  finishPrologue(st, '한결', 'f', 'nerve', R);
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) togglePick(st, c.member.id, R);
  expect(confirmTeam(st, R, F).error).toBeNull();
  while (st.day < day) { st.phase = 'night'; endDay(st, R, F); }
  return st;
}
const HIDDEN_WORDS = ['라포', '가드', '케미', '콤비', '크랙', '충성', '기질', '화법', '포텐', '신임'];
const HIDDEN_KEYS = ['combi', 'battle', 'crack', 'loyal', 'heart', 'temper', 'speech', 'potential', 'ceiling', 'lean', 'conscience', 'ceoStyle', 'sense'];

describe('관계 지도 · 주 시작 보관본', () => {
  it('하루가 넘어가면 보관본이 생기고, 같은 주에는 그대로이며, 주가 바뀌면 새로 담긴다', () => {
    const st = opening(1);
    expect(st.relSnap).toBeTruthy();
    const cal = calOf(st, F);
    const snap = st.relSnap!;
    expect(snap.day).toBe(weekStartOf(st.day, cal));
    // 같은 주 안: 값이 바뀌어도 보관본은 그대로(멱등)
    const id = st.members[0]!.id;
    st.rel.mgr[id]!.chemi += 20;
    rollRelSnap(st, R, F);
    expect(st.relSnap).toBe(snap);
    // 주가 바뀌면 지금 값으로 새로
    const before = st.day;
    while (weekStartOf(st.day, cal) === snap.day) { st.phase = 'night'; endDay(st, R, F); }
    expect(st.day).toBeGreaterThan(before);
    expect(st.relSnap).not.toBe(snap);
    expect(st.relSnap!.day).toBe(weekStartOf(st.day, cal));
  });
  it('보관본에는 공개 값과 단계 이름만 있다', () => {
    const st = opening(2);
    const snap = takeRelSnap(st, R, st.day);
    const j = JSON.stringify(snap);
    for (const k of HIDDEN_KEYS) expect(j).not.toContain(`"${k}"`);
    for (const m of st.members) expect(Object.keys(snap.mgr[m.id]!).sort()).toEqual(['chemi', 'guard', 'rapport', 'stage']);
    expect(Object.keys(snap.pairs)).toHaveLength((st.members.length * (st.members.length - 1)) / 2);
  });
  it('보관본은 저장 · 불러오기로 그대로 이어진다', async () => {
    const { serialize, deserialize } = await import('../src/core/save');
    const st = opening(2);
    expect(deserialize(serialize(st)).relSnap).toEqual(st.relSnap);
  });
  it('보관본이 없는 판(옛 저장)도 지도가 그려진다(화살표만 없음)', () => {
    const st = opening(3);
    delete st.relSnap;
    const v = relMapView(st, R);
    expect(v.edges.every((e) => e.arrow === null)).toBe(true);
  });
});

describe('관계 지도 · 화살표', () => {
  const base = { chemi: 50, rapport: 50, guard: 50 };
  it('매니저 선: 점수 (신뢰도 + 호감도 − 경계심) / 2 가 기준 이상 오르면 ↑ 내리면 ↓', () => {
    const min = relmap.arrow.min;
    expect(mgrScore({ chemi: 60, rapport: 40, guard: 20 })).toBe(40);
    expect(mgrArrow(base, { ...base, chemi: 50 + 2 * min })).toBe('up');
    expect(mgrArrow(base, { ...base, guard: 50 + 2 * min })).toBe('down');
    expect(mgrArrow(base, { ...base, chemi: 50 + 2 * min - 1 })).toBeNull(); // 기준 미만
    expect(mgrArrow(undefined, base)).toBeNull();
    expect(mgrArrow(base, undefined)).toBeNull();
  });
  it('조합 선: 단계 순서가 올랐으면 ↑ 내렸으면 ↓ 같으면 없음, 기준 전이면 없음', () => {
    const snap = { day: 0, mgr: {}, pairs: { 'a|b': '비즈니스', 'a|c': '골든 듀오', 'a|d': null } };
    expect(pairArrow(snap, 'a|b', '라이벌')).toBe('up');
    expect(pairArrow(snap, 'a|c', '소울메이트')).toBe('down');
    expect(pairArrow(snap, 'a|b', '비즈니스')).toBeNull();
    expect(pairArrow(snap, 'a|d', '비즈니스')).toBe('up'); // 이름이 없던 선에 이름이 붙음
    expect(pairArrow(snap, 'x|y', '비즈니스')).toBeNull();
    expect(pairArrow(null, 'a|b', '비즈니스')).toBeNull();
  });
  it('지도 선에 화살표가 실린다', () => {
    const st = opening(2);
    const id = st.members[0]!.id;
    st.relSnap = takeRelSnap(st, R, st.day);
    st.rel.mgr[id]!.chemi = Math.min(100, st.rel.mgr[id]!.chemi + 40);
    st.rel.mgr[id]!.guard = 0;
    expect(relMapView(st, R).edges.find((e) => e.id === `mgr:${id}`)!.arrow).toBe('up');
    st.rel.mgr[id]!.chemi = 0; st.rel.mgr[id]!.rapport = 0; st.rel.mgr[id]!.guard = 100;
    expect(relMapView(st, R).edges.find((e) => e.id === `mgr:${id}`)!.arrow).toBe('down');
  });
});

describe('관계 지도 · 값', () => {
  const st = opening(9);
  const v = relMapView(st, R);
  it('멤버 수만큼 얼굴 · 매니저 선 · 조합 선(n 고르기 2)', () => {
    const n = st.members.length;
    expect(v.nodes).toHaveLength(n);
    expect(v.edges.filter((e) => e.kind === 'mgr')).toHaveLength(n);
    expect(v.edges.filter((e) => e.kind === 'pair')).toHaveLength((n * (n - 1)) / 2);
    expect(new Set(v.edges.map((e) => e.id)).size).toBe(v.edges.length);
  });
  it('3~6명 어느 수든 모든 자리가 0~100 안이고 겹치지 않는다', () => {
    for (let n = 3; n <= 6; n++) {
      const p = ringPoints(n);
      expect(p).toHaveLength(n);
      for (const q of p) { expect(q.x).toBeGreaterThan(5); expect(q.x).toBeLessThan(95); expect(q.y).toBeGreaterThan(5); expect(q.y).toBeLessThan(95); }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) expect(Math.hypot(p[i]!.x - p[j]!.x, p[i]!.y - p[j]!.y)).toBeGreaterThan(14);
    }
  });
  it('4명이면 네 모서리, 멤버 수가 달라도 지도가 그려진다', () => {
    const p = ringPoints(4);
    expect(p.map((q) => [q.x > 50, q.y > 50])).toEqual([[true, false], [true, true], [false, true], [false, false]]);
    for (const k of [3, 5, 6]) {
      const g = opening(2);
      g.members = g.members.slice(0, k);
      expect(() => relMapView(g, R)).not.toThrow();
    }
  });
  it('단계 이름은 있는 것만 · 선 모양은 데이터 표를 따른다', () => {
    for (const e of v.edges) {
      const table = e.kind === 'mgr' ? relmap.stages.mgr : relmap.stages.pair;
      if (e.stage) expect(e.style).toEqual((table as Record<string, unknown>)[e.stage]);
      else { expect(e.style).toEqual(relmap.stages.none); expect(e.chip).toBeNull(); }
      if (e.stage) expect(e.chip).not.toBeNull(); // 단계 이름은 늘 보임
    }
  });
  it('매니저 선 얼굴 옆에는 호감도 · 신뢰도 · 경계심 값이 있다', () => {
    for (const n of v.nodes) {
      expect(n.nums.map((x) => x.label)).toEqual(['호감도', '신뢰도', '경계심']);
      for (const x of n.nums) expect(Number.isInteger(x.value)).toBe(true);
    }
  });
  it('보이는 값에 숨김 값 이름이 없다', () => {
    const j = JSON.stringify(v);
    for (const w of HIDDEN_WORDS) expect(j).not.toContain(w);
    for (const k of HIDDEN_KEYS) expect(j).not.toContain(`"${k}":`);
    expect(JSON.stringify(RELMAP_TEXT)).not.toMatch(/자리글/);
  });
  it('데이터 글은 비어 있지 않고 자리글이 남지 않았고 숨김 값 낱말이 없다', () => {
    const txt = JSON.stringify(relmap.text);
    for (const w of HIDDEN_WORDS) expect(txt).not.toContain(w);
    for (const t of Object.values(relmap.text)) { expect(t.length).toBeGreaterThan(0); expect(t).not.toMatch(/자리글/); expect(t).not.toMatch(/케미|라포|가드|기질|화법|포텐|콤비|크랙|충성/); }
    expect(relmap.status).toBe('가안');
    expect((relmap as Record<string, unknown>)._todo).toBeUndefined();
  });
  it('조합 선 열쇠가 상세와 같다', () => {
    for (const e of v.edges.filter((x) => x.kind === 'pair')) expect(e.sel).toBe(pairKey(e.members[0]!, e.members[1]!));
  });
});

describe('관계 지도 · 숫자 칸 자리', () => {
  it('맨 위 줄은 옆, 위쪽 절반은 위, 아래쪽 절반은 아래 — 지도 밖으로 안 나가게', async () => {
    const { numSideOf } = await import('../src/ui/notebook-view');
    for (let n = 3; n <= 6; n++) for (const p of ringPoints(n)) {
      const side = numSideOf(p);
      if (p.y < 24) expect(side).toBe('left');
      else if (p.y < 49) expect(side).toBe('above');
      else expect(side).toBe('below');
    }
  });
});
