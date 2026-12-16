import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { SAVE_VERSION } from '../src/core/model';
import { serialize, exportSave } from '../src/core/save';
import { decodeSlot, resumePoint, saveMeta, slotCount, slotKey } from '../src/core/save-slots';
import { saveStore, slotNewer, slotStore } from '../src/ui/save-store';
import { newStoryGame } from '../src/game';
import { ensureActivity, markSeen, pendingActivity } from '../src/core/activity';
import { applyEvent } from '../src/core/events';

const fake = () => {
  const map = new Map<string, string>();
  return { map, db: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, removeItem: (k: string) => { map.delete(k); } } };
};
const game = (day = 3) => { const s = newGame(5, F.memberIds, R, F); s.day = day; return s; };

describe('06 슬롯 저장소', () => {
  it('슬롯 수는 규칙값(3), 처음엔 모두 비어 있다', () => {
    const { db } = fake();
    expect(slotCount()).toBe(3);
    expect(slotStore(() => db).list().map((x) => x.status)).toEqual(['empty', 'empty', 'empty']);
  });
  it('쓰기 → 목록(요약만) → 읽기 → 지우기', () => {
    const { db } = fake();
    const st = slotStore(() => db);
    const s = game(9);
    expect(st.write(2, s)).toBe('');
    const [a, b] = st.list();
    expect(a).toEqual({ index: 1, status: 'empty' });
    expect(b).toMatchObject({ index: 2, status: 'ok', edited: false, meta: { day: 9, phase: s.phase, version: SAVE_VERSION, group: s.group.name } });
    expect(Object.keys((b as any).meta).sort()).toEqual(['day', 'group', 'phase', 'version', 'week']);
    const r = st.read(2);
    expect(serialize(r.state!)).toBe(serialize(s));
    expect(st.delete(2)).toBe('');
    expect(st.read(2)).toEqual({ state: null, note: '' });
  });
  it('범위 밖 슬롯은 막는다', () => {
    const { db, map } = fake();
    const st = slotStore(() => db);
    expect(st.write(0, game())).not.toBe('');
    expect(st.write(4, game())).not.toBe('');
    expect(st.read(4).state).toBeNull();
    expect(map.size).toBe(0);
  });
  it('더 새 판이 쓴 슬롯은 덮지도 지우지도 않는다', () => {
    const { db, map } = fake();
    const st = slotStore(() => db);
    const raw = JSON.stringify({ game: 'DEBUT', format: 1, version: SAVE_VERSION + 1, sum: 'x', state: { version: SAVE_VERSION + 1 } });
    map.set(slotKey(1), raw);
    expect(st.list()[0]).toEqual({ index: 1, status: 'newer' });
    expect(st.write(1, game())).toBe(slotNewer);
    expect(st.delete(1)).toBe(slotNewer);
    expect(st.read(1).state).toBeNull();
    expect(map.get(slotKey(1))).toBe(raw);
  });
  it('손상된 슬롯은 broken, 덮어쓸 수는 있다', () => {
    const { db, map } = fake();
    const st = slotStore(() => db);
    map.set(slotKey(3), '{');
    expect(st.list()[2]).toEqual({ index: 3, status: 'broken' });
    expect(st.write(3, game())).toBe('');
    expect(st.list()[2]!.status).toBe('ok');
  });
  it('저장소가 막히면 실패 글을 돌려준다', () => {
    const st = slotStore(() => { throw Error(); });
    expect(st.write(1, game())).not.toBe('');
    expect(st.list().every((x) => x.status === 'broken')).toBe(true);
  });
  it('손으로 고친 글은 edited로 알린다', () => {
    const raw = exportSave(game());
    const j = JSON.parse(raw); j.state.day = 99;
    expect(decodeSlot(JSON.stringify(j))).toMatchObject({ kind: 'ok', edited: true });
  });
  it('자동 저장(메인 + 백업)과 서로 건드리지 않는다', () => {
    const { db, map } = fake();
    const auto = saveStore(() => db), slots = slotStore(() => db);
    auto.write(newStoryGame(1)); auto.write({ ...newStoryGame(1), day: 2 }); auto.write({ ...newStoryGame(1), day: 3 });
    const keys = [...map.keys()].sort();
    slots.write(1, game());
    expect([...map.keys()].filter((k) => !k.startsWith('debut-slot-')).sort()).toEqual(keys);
    expect(auto.read(() => true).state?.day).toBe(3);
  });
});

describe('06 saveMeta · resumePoint', () => {
  it('요약에는 돈 · 숨김 값이 없다', () => {
    expect(JSON.stringify(saveMeta(game()))).not.toMatch(/balance|trust|rapport/);
  });
  it('기본은 그날 단계', () => {
    const s = game();
    expect(resumePoint(s)).toEqual({ kind: 'day', phase: s.phase });
  });
  it('위에서부터 첫 번째로 맞는 칸', () => {
    const s = game(2);
    s.week = { phase: 'plan' } as any;
    expect(resumePoint(s)).toEqual({ kind: 'week', phase: 'plan' });
    (s as any).activity = { ranks: [{ seen: false }], records: [], awards: [] };
    expect(resumePoint(s)).toEqual({ kind: 'pending', what: 'rank' });
    s.team = { roles: {}, set: true, roleOpen: false, setDay: 0, meeting: { step: 'concept' } as any, plans: [], subTold: [] };
    expect(resumePoint(s)).toEqual({ kind: 'meeting', step: 'concept' });
    s.team.meeting!.step = 'done';
    expect(resumePoint(s).kind).toBe('pending');
    s.oneSong = { page: 4, done: false } as any;
    s.team.meeting!.step = 'title';
    expect(resumePoint(s)).toEqual({ kind: 'oneSong', page: 4 });
    s.oneSong = { page: 4, done: true } as any;
    expect(resumePoint(s).kind).toBe('meeting');
    s.opening = { t4: { reading: { scene: 'd1.pro-b', page: 2, furthest: 3 } } } as any;
    expect(resumePoint(s)).toEqual({ kind: 'reading', scene: 'd1.pro-b', page: 2 });
  });
  it('첫 주가 지난 판의 책갈피는 이어 열지 않는다', () => {
    const s = game(30);
    s.opening = { t4: { reading: { scene: 'd1.pro-b', page: 2, furthest: 3 } } } as any;
    expect(resumePoint(s).kind).toBe('day');
  });
  it('슬롯 왕복 뒤에도 같은 열 곳', () => {
    const { db } = fake();
    const s = game(2); s.week = { phase: 'summary' } as any;
    const st = slotStore(() => db); st.write(1, s);
    expect(resumePoint(st.read(1).state!)).toEqual(resumePoint(s));
  });
});

describe('06 불러오기: 있던 장면으로 돌아가고 보상은 다시 안 준다', () => {
  const withRank = () => {
    const s = game(40);
    const a = ensureActivity(s, R)!;
    a.ranks.push({ cycle: 1, week: 1, day: 39, rank: 1, teams: 5, top: [], nominee: true, win: true, easy: false, words: {} as any, seen: false, music: 0 });
    return s;
  };
  it('안 본 결과가 있던 저장은 불러오면 같은 결과 화면으로 돌아간다', () => {
    const { db } = fake();
    const st = slotStore(() => db);
    const s = withRank();
    st.write(1, s);
    const back = st.read(1).state!;
    expect(resumePoint(back)).toEqual({ kind: 'pending', what: 'rank' });
    expect(pendingActivity(back)?.kind).toBe('rank');
  });
  it('이미 본 결과로 저장한 슬롯은 불러와도 다시 뜨지 않는다 · 두 번 불러도 같다', () => {
    const { db } = fake();
    const st = slotStore(() => db);
    const s = withRank();
    markSeen(s, 'rank');
    st.write(1, s);
    const one = st.read(1).state!, two = st.read(1).state!;
    expect(resumePoint(one).kind).toBe('day');
    expect(pendingActivity(one)).toBeNull();
    expect(serialize(one)).toBe(serialize(two));
    markSeen(one, 'rank'); markSeen(one, 'settle'); markSeen(one, 'award');
    expect(serialize(one)).toBe(serialize(two));
  });
  it('이미 처리된 사건은 불러온 뒤 다시 적용해도 돈 · 기록이 늘지 않는다', () => {
    const { db } = fake();
    const st = slotStore(() => db);
    const s = game(5);
    const ev = { id: 'slot:test:reward', day: 5, minute: 0, kind: 'test', deltas: [{ kind: 'company' as const, key: 'balance' as const, by: 1000, cat: '시험' }], contacts: [], memories: [] };
    expect(applyEvent(s, ev, R).applied).toBe(true);
    st.write(2, s);
    const back = st.read(2).state!;
    const bal = back.company.balance, n = back.processed.length;
    expect(applyEvent(back, ev, R).applied).toBe(false);
    const again = st.read(2).state!;
    expect(applyEvent(again, ev, R).applied).toBe(false);
    expect([back.company.balance, back.processed.length]).toEqual([bal, n]);
    expect(again.company.balance).toBe(bal);
  });
  it('불러오기는 슬롯 글을 바꾸지 않는다(읽기만)', () => {
    const { db, map } = fake();
    const st = slotStore(() => db);
    st.write(3, withRank());
    const raw = map.get(slotKey(3));
    st.read(3); st.read(3);
    expect(map.get(slotKey(3))).toBe(raw);
  });
});
