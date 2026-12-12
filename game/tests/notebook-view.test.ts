// 수첩(W05) · 나(W06) 화면 값(ui/notebook-view.ts): 있는 값만 · 숨김 값이 새지 않음 · 기록 없음은 비어 있음(지어내지 않음).
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay } from '../src/core/day';
import { devFollow } from '../src/core/followup';
import { COMPETENCES } from '../src/core/manager';
import { SKILL_GROUPS, pairKey, type GameState } from '../src/core/model';
import { confirmTeam, finishPrologue, newOpeningGame, togglePick } from '../src/core/opening';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import {
  NB_TEXT, areaViews, companyDetail, companyRows, goalViews, managerDetail, managerRows, memberCards, memberDetail, moneyView, nbText,
  nextUnlock, pairCells, pairDetail, recordRows,
} from '../src/ui/notebook-view';

function opening(day: number, seed = 5): GameState {
  const st = newOpeningGame(seed, R, F);
  finishPrologue(st, '한결', 'f', 'nerve', R);
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) togglePick(st, c.member.id, R);
  expect(confirmTeam(st, R, F).error).toBeNull();
  while (st.day < day) { st.phase = 'night'; endDay(st, R, F); }
  return st;
}

/** 모든 새 화면 값을 한 덩어리 글로(숨김 값 검사용). */
function everything(st: GameState): string {
  const a = st.members[0]!.id, b = st.members[1]!.id;
  return JSON.stringify([
    memberCards(st, R), st.members.map((m) => memberDetail(st, m.id, R, SKILL_GROUPS)),
    pairCells(st), pairDetail(st, a, b, R), managerRows(st), managerDetail(st, a, R), companyRows(st, R), companyDetail(st, a, R),
    recordRows(st), areaViews(st, R), goalViews(st, R), moneyView(st),
  ]);
}

describe('수첩 · 멤버', () => {
  const st = opening(9);
  it('다섯 명 카드: 얼굴 id · 이름 · 상태 셋 · 위 공개 실력 두 개', () => {
    const c = memberCards(st, R);
    expect(c).toHaveLength(R.opening.debutTeamSize);
    for (const x of c) {
      expect(x.state.map((y) => y.label)).toEqual(['체력', '멘탈', '의욕']);
      expect(x.topSkills).toHaveLength(2);
      const m = st.members.find((y) => y.id === x.id)!;
      expect(x.topSkills[0]!.value).toBeGreaterThanOrEqual(x.topSkills[1]!.value);
      expect(x.topSkills[0]!.value).toBe(Math.round(m.skills[x.topSkills[0]!.key]));
    }
  });
  it('유형 배지는 이미 판정된 것만 — 판정 전이면 비어 있음', () => {
    const t = deserialize(serialize(st));
    for (const m of t.members) t.idol[m.id]!.profile = { main: null, sub: null, growth: null };
    for (const x of memberCards(t, R)) expect(x.badges).toEqual([]);
    expect(memberCards(t, R).length).toBeGreaterThan(0);
  });
  it('최근 성장: 첫 기준이 있으면 그 기준에서, 옛 저장(기준 없음)은 null — 지어내지 않음', () => {
    const t = deserialize(serialize(st));
    const id = t.members[0]!.id;
    expect(memberDetail(t, id, R, SKILL_GROUPS)!.growth).not.toBeNull();
    delete t.opening!.baseline;
    expect(memberDetail(t, id, R, SKILL_GROUPS)!.growth).toBeNull();
  });
  it('활동 이력: 실제 한 일만(처음엔 비어 있음), 후속 기록이 생기면 한 줄', () => {
    const t = opening(2, 7);
    const id = t.members[0]!.id;
    const d0 = memberDetail(t, id, R, SKILL_GROUPS)!;
    expect(d0.history).toEqual([]);
    expect(d0.recent).toEqual([]);
    devFollow(t, R);
    const d1 = memberDetail(t, t.members[0]!.id, R, SKILL_GROUPS)!;
    expect(d1.recent).toHaveLength(1);
    expect(d1.recent[0]!.grade).toBe('대실패');
  });
});

describe('수첩 · 관계', () => {
  const st = opening(9);
  it('멤버 조합 5명 → 10쌍, 쌍마다 한 번씩', () => {
    const c = pairCells(st);
    expect(c).toHaveLength(10);
    expect(new Set(c.map((x) => x.key)).size).toBe(10);
  });
  it('분류 전(high 없음)이면 이름을 붙이지 않음 — 골든 듀오 등을 만들어 내지 않음', () => {
    const t = deserialize(serialize(st));
    for (const p of Object.values(t.rel.pairs)) p.high = null;
    t.tags = [];
    expect(pairCells(t).every((x) => x.label === null && x.tags.length === 0)).toBe(true);
    for (const m of Object.values(t.rel.mgr)) m.high = null;
    expect(managerRows(t).every((x) => x.label === null)).toBe(true);
  });
  it('이름은 이미 정해진 분류 이름만', () => {
    const ok = new Set(['골든 듀오', '소울메이트', '라이벌', '비즈니스']);
    for (const x of pairCells(st)) if (x.label) expect(ok.has(x.label)).toBe(true);
    for (const r of managerRows(st)) if (r.label) expect(['유대', '존중', '애착', '무관심']).toContain(r.label);
  });
  it('방향 있는 꼬리표(나홀로 라이벌)는 보내는 쪽 → 받는 쪽으로 나옴', () => {
    const t = deserialize(serialize(st));
    const [a, b] = [t.members[0]!, t.members[1]!];
    t.tags = [{ tag: 'soloRival', subject: a.id, target: b.id, since: 1 }];
    const cell = pairCells(t).find((x) => x.key === pairKey(a.id, b.id))!;
    expect(cell.tags).toEqual([{ text: '나홀로 라이벌', from: a.name, to: b.name }]);
    const m = managerRows(deserialize(serialize(t)));
    expect(m).toHaveLength(t.members.length);
  });
  it('칸을 누르면: 한 줄 + 있었던 일(기억) — 미해결 · 해결 표시, 영문 id 태그는 거름', () => {
    const t = deserialize(serialize(st));
    const [a, b] = [t.members[0]!, t.members[1]!];
    t.memories.push(
      { id: 'x1', eventId: 'e1', owner: a.id, targets: [b.id], targetType: 'pair', tag: '일정_누락', importance: 2, eventDay: 3, learnedDay: 3, status: 'unresolved', resolvedDay: null },
      { id: 'x2', eventId: 'e2', owner: b.id, targets: [a.id], targetType: 'pair', tag: '합동_성공', importance: 2, eventDay: 4, learnedDay: 4, status: 'resolved', resolvedDay: 5 },
      { id: 'x3', eventId: 'e3', owner: a.id, targets: [b.id], targetType: 'pair', tag: 'room_conflict', importance: 2, eventDay: 4, learnedDay: 4, status: 'active', resolvedDay: null },
    );
    const d = pairDetail(t, a.id, b.id, R)!;
    expect(d.title).toBe(`${a.name} · ${b.name}`);
    expect(d.oneLiner).toBeTruthy();
    expect(d.causes.map((c) => `${c.text}:${c.status}`).sort()).toEqual(['일정 누락:미해결', '합동 성공:해결']);
    expect(d.causes.find((c) => c.status === '미해결')!.from).toBe(a.name);
  });
  it('회사 → 멤버 단계 이름과 한 줄', () => {
    const r = companyRows(st, R);
    expect(r).toHaveLength(st.members.length);
    expect(companyDetail(st, st.members[0]!.id, R)!.title).toContain('회사');
  });
});

describe('수첩 · 기록', () => {
  it('새 판에는 기록이 없음 — 비어 있음', () => {
    const t = opening(1);
    expect(recordRows(t).filter((r) => r.kind === 'result')).toEqual([]);
  });
  it('후속 기록이 있는 결과는 미해결로, 답을 하면 해결로', () => {
    const t = opening(2, 9);
    const f = devFollow(t, R)!;
    t.results.push({ id: f.sourceEventId, day: t.day, minute: t.minute, title: '시험 결과', approach: null, text: '', roll: null, changes: [], relationNotes: ['한 줄'] });
    const row = () => recordRows(t).find((r) => r.source === f.sourceEventId && r.kind === 'result')!;
    expect(row().state).toBe('open');
    expect(row().notes).toEqual(['한 줄']);
    f.reply = 'ok'; f.card = '-';
    expect(row().state).toBe('done');
  });
});

describe('나', () => {
  const st = opening(9);
  it('분야 이름은 이름 단일 출처(COMPETENCES)에서, 분야마다 기술 셋', () => {
    const a = areaViews(st, R);
    expect(a.map((x) => x.name)).toEqual(COMPETENCES.map((x) => x.name));
    for (const x of a) expect(x.skills).toHaveLength(3);
  });
  it('기술: 단계 · 경험 · 다음 문턱 · 다음에 열리는 방식은 업무 정의에 실제 있는 것', () => {
    const t = deserialize(serialize(st));
    t.manager.xp['coord'] = 5;
    const coord = areaViews(t, R).flatMap((x) => x.skills).find((x) => x.id === 'coord')!;
    expect(coord.level).toBe(1);
    expect(coord.xp).toBe(5);
    expect(coord.next).toBe(R.skillLevels[1]);
    const u = nextUnlock('coord', 1);
    if (u) expect(u.need).toContain('필요');
    expect(nextUnlock('coord', 99)).toBeNull();
  });
  it('목표 장부는 상태를 바꾸지 않고 읽음 · 데뷔 전 데뷔 뒤 목표는 잠김', () => {
    const t = deserialize(serialize(st));
    const before = JSON.stringify(t.goals ?? null);
    const g = goalViews(t, R);
    expect(JSON.stringify(t.goals ?? null)).toBe(before);
    expect(g.length).toBeGreaterThan(0);
    expect(g.filter((x) => x.locked).every((x) => !x.done)).toBe(true);
  });
  it('돈 한눈: 잔고 · 이달 손익(없으면 null) · 정산 흑자 수', () => {
    const m = moneyView(st);
    expect(m.balance).toBe(st.company.balance);
    expect(m.members).toBe(st.members.length);
    expect(m.blackMembers).toBeGreaterThanOrEqual(0);
  });
});

describe('숨김 값이 새지 않음(W05 · W06 새 화면)', () => {
  const games = [opening(9), newGame(3, F.memberIds, R, F)];
  const HIDDEN_WORDS = ['라포', '가드', '케미', '콤비', '크랙', '충성', '기질', '화법', '포텐'];
  const HIDDEN_KEYS = ['rapport', 'chemi', 'guard', 'combi', 'battle', 'crack', 'loyal', 'heart', 'temper', 'speech', 'potential', 'ceiling', 'lean', 'conscience', 'ceoStyle', 'sense'];
  for (const [i, st] of games.entries()) {
    it(`판 ${i}: 글 · 키에 숨김 낱말 없음`, () => {
      const j = everything(st);
      for (const w of HIDDEN_WORDS) expect(j).not.toContain(w);
      for (const k of HIDDEN_KEYS) expect(j).not.toContain(`"${k}":`);
    });
    it(`판 ${i}: 관계 숫자 · 기질 · 화법 · 포텐 값이 그대로 들어가지 않음`, () => {
      const j = everything(st);
      const nums = new Set<string>();
      for (const r of Object.values(st.rel.mgr)) for (const v of [r.rapport, r.chemi, r.guard]) nums.add(String(v));
      for (const r of Object.values(st.rel.pairs)) for (const v of [r.combi, r.battle, r.crack]) nums.add(String(v));
      for (const m of st.members) {
        for (const v of [...Object.values(m.temper), ...Object.values(m.speech), m.sense]) nums.add(String(v));
        nums.add(m.potential.size);
        for (const v of Object.values(m.potential.ceiling)) nums.add(String(v));
      }
      // 소수점이 있는 값(정확히 같은 긴 숫자)만 — 정수는 다른 공개 값과 겹칠 수 있음
      for (const n of nums) if (/\.\d{2,}/.test(n)) expect(j).not.toContain(n);
    });
  }
  it('새 글 자리: 모두 자리글 · 숨김 낱말 · 숫자 없음', () => {
    for (const [g, o] of Object.entries(NB_TEXT)) {
      if (typeof o !== 'object') continue;
      for (const [k, v] of Object.entries(o)) {
        if (k.startsWith('_')) continue;
        expect(String(v).length, `${g}.${k}`).toBeGreaterThan(1); // 자리글이든 Codex가 채운 글이든
        expect(HIDDEN_WORDS.some((w) => v.includes(w)), `${g}.${k}`).toBe(false);
        expect(/[0-9]/.test(v), `${g}.${k}`).toBe(false);
      }
    }
    expect(nbText('records', 'empty')).toBeTruthy();
  });
});
