// LINK 첫 화면(친구 · 대화 · 새 연락) · 프로필 기록 · 관계 단계 · 프사 id · 방 안 「1」 — 순수 함수 시험.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { CHAT, ensureChat, photoIds, photoLabel, photoPool, profileOf, refreshProfiles, relScore, relStageOf, stageDef, stageOfMember } from '../src/core/chat';
import { linkLists, linkTabBadge, unreadMine, isFresh } from '../src/ui/link-rooms';
import { pfpPath } from '../src/ui/Pfp';
import { act, newStoryGame, newTestGame } from '../src/game';
import { deserialize, serialize } from '../src/core/save';
import { reclassify, stage } from '../src/core/relations';

const rel = (chemi: number, rapport: number, guard: number) => ({ chemi, rapport, guard });

describe('관계 단계(가안 경계)', () => {
  it('경계 값은 오름차순 · 단계 글 개수 = 경계 수 + 1 · 아이콘 모양은 단계마다 다름', () => {
    const cuts = R.chat.relStage.cuts;
    expect([...cuts].sort((a, b) => a - b)).toEqual(cuts);
    const list = CHAT.profiles.relStages.list;
    expect(list.length).toBe(cuts.length + 1);
    expect(new Set(list.map((x) => x.icon)).size).toBe(list.length);
    for (const d of list) expect(d.id).toMatch(/^[a-z]+$/);
  });
  it('점수 = (호감도 + 신뢰도 + (100 − 경계심)) / 3 · 높을수록 단계가 오르고 내려가지 않음', () => {
    expect(relScore(rel(60, 60, 40))).toBe(60);
    let last = -1;
    for (let v = 0; v <= 100; v += 5) {
      const s = relStageOf(rel(v, v, 100 - v), R);
      expect(s).toBeGreaterThanOrEqual(last);
      last = s;
    }
    expect(relStageOf(rel(0, 0, 100), R)).toBe(0);
    expect(relStageOf(rel(100, 100, 0), R)).toBe(R.chat.relStage.cuts.length);
    expect(relStageOf(undefined, R)).toBe(0);
  });
  it('경계 값 그대로면 한 단계 위 · 경계 아래면 아래', () => {
    const c = R.chat.relStage.cuts[0]!;
    expect(relStageOf(rel(c, c, 100 - c), R)).toBe(1);
    expect(relStageOf(rel(c - 1, c - 1, 100 - c + 1), R)).toBe(0);
  });
  it('게임 전체가 쓰는 단계(relations.stage)와 프로필 단계가 같은 값(DEC-176)', () => {
    for (const [c, r, g] of [[28, 32, 50], [60, 70, 30], [40, 40, 10], [90, 90, 5], [10, 10, 95]] as const) {
      expect(stage(rel(c, r, g), R)).toBe(relStageOf(rel(c, r, g), R));
    }
    expect(stage(rel(60, 70, 30), R)).toBe(3); // 옛 말투 식이면 2단계였던 값
  });
  it('내려갈 때는 경계보다 여유(downMargin) 넘게 떨어져야 — 경계에서 오락가락하지 않음', () => {
    const { cuts, downMargin } = R.chat.relStage;
    const c = cuts[1]!; // 2단계 경계
    const at = (score: number, prev?: number) => stage({ chemi: score, rapport: score, guard: 100 - score, stage: prev }, R);
    expect(at(c)).toBe(2); // 오를 때는 경계에서 바로
    expect(at(c - 1)).toBe(1); // 이전 단계를 모르면 점수만
    expect(at(c - 1, 2)).toBe(2); // 2단계였으면 경계 바로 아래에선 유지
    expect(at(c - downMargin, 2)).toBe(2);
    expect(at(c - downMargin - 0.5, 2)).toBe(1); // 여유보다 더 떨어지면 한 단계 내려감
    expect(at(c - 1, 1)).toBe(1);
    expect(at(c, 1)).toBe(2); // 다시 오르는 건 경계에서 바로
    expect(at(10, 4)).toBe(0); // 크게 떨어지면 여러 단계 한꺼번에
  });
  it('reclassify가 단계를 기록해 다음 판정의 기준으로 씀', () => {
    const st = newTestGame(11);
    const id = st.members[0]!.id;
    const r = st.rel.mgr[id]!;
    const c = R.chat.relStage.cuts[1]!;
    Object.assign(r, { chemi: c, rapport: c, guard: 100 - c });
    reclassify(st, R);
    expect(r.stage).toBe(2);
    Object.assign(r, { chemi: c - 2, rapport: c - 2, guard: 100 - c + 2 });
    expect(stageOfMember(st, id, R)).toBe(2);
    reclassify(st, R);
    expect(r.stage).toBe(2);
    Object.assign(r, { chemi: c - 5, rapport: c - 5, guard: 100 - c + 5 });
    reclassify(st, R);
    expect(r.stage).toBe(1);
  });
  it('고정 4인 시작값(DEC-154): 준희만 1단계, 나머지는 첫 단계', () => {
    const st = newStoryGame(7);
    act.nameCompany(st, '온결엔터');
    expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
    for (const m of st.members) expect(stageOfMember(st, m.id, R)).toBe(m.id === 'T20' ? 1 : 0);
    expect(stageDef(99)).toBe(stageDef(R.chat.relStage.cuts.length));
  });
});

describe('프로필 기록 · 바뀜 고리', () => {
  it('처음엔 기록 한 줄(지금 것) · 안 본 고리 없음', () => {
    const st = newTestGame(11);
    refreshProfiles(st, R);
    for (const m of st.members) {
      const p = profileOf(st, m.id)!;
      expect(p.history).toHaveLength(1);
      expect(p.history[0]).toMatchObject({ day: st.day, status: p.status, photo: p.photo });
      expect(p.seen).toBe(true);
    }
  });
  it('상태가 바뀌면 기록 맨 앞에 쌓임(최근 위) · 길이는 상한 · 고리 켜짐', () => {
    const st = newTestGame(11);
    refreshProfiles(st, R);
    const id = st.members[0]!.id;
    const max = R.chat.profileHistoryMax;
    for (let i = 1; i <= max + 5; i++) {
      st.members[0]!.state.stamina = i % 2 ? 5 : 90; // 낮음 ↔ 높음 번갈아 → 풀 · 사진이 바뀜
      st.day += 4; // 상태 메시지는 4일 묶음
      refreshProfiles(st, R);
    }
    const p = profileOf(st, id)!;
    expect(p.history.length).toBeLessThanOrEqual(max);
    expect(p.history[0]).toMatchObject({ day: st.day, status: p.status });
    const days = p.history.map((h) => h.day);
    expect([...days].sort((a, b) => b - a)).toEqual(days);
    expect(p.seen).toBe(false);
  });
  it('관계 단계가 오르면 상태가 그대로여도 고리가 켜짐 · 내려갈 땐 안 켜짐', () => {
    const st = newTestGame(11);
    refreshProfiles(st, R);
    const id = st.members[0]!.id;
    const p = profileOf(st, id)!;
    p.seen = true;
    Object.assign(st.rel.mgr[id]!, { chemi: 95, rapport: 95, guard: 5 });
    refreshProfiles(st, R);
    expect(p.stage).toBe(R.chat.relStage.cuts.length);
    expect(p.seen).toBe(false);
    p.seen = true;
    Object.assign(st.rel.mgr[id]!, { chemi: 10, rapport: 10, guard: 90 });
    refreshProfiles(st, R);
    expect(p.stage).toBe(0);
    expect(p.seen).toBe(true);
  });
  it('저장 → 불러오기에도 기록이 그대로', () => {
    const st = newTestGame(11);
    refreshProfiles(st, R);
    const back = deserialize(serialize(st));
    expect(profileOf(back, st.members[0]!.id)!.history).toEqual(profileOf(st, st.members[0]!.id)!.history);
  });
});

describe('프로필 사진 id', () => {
  it('모두 영문 id · 풀 · 장면 이름이 있고, 풀마다 사진이 하나 이상(arc 포함)', () => {
    const ids = photoIds();
    expect(ids.length).toBeGreaterThanOrEqual(18);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z]+(-[a-z]+)+$/);
      expect(photoLabel(id)).not.toBe('');
    }
    for (const pool of ['plain', 'tired', 'down', 'fired', 'mem', 'arc']) expect(photoPool(pool).length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('엔진이 고르는 사진은 늘 정의된 id(또는 비움)', () => {
    const st = newTestGame(21);
    const known = new Set(photoIds());
    for (let d = 0; d < 30; d++) {
      st.day = d;
      st.members.forEach((m, i) => { m.state.stamina = i === 0 ? 5 : 50; });
      refreshProfiles(st, R);
      for (const m of st.members) { const ph = profileOf(st, m.id)!.photo; expect(ph === '' || known.has(ph)).toBe(true); }
    }
  });
  it('그림 파일이 없으면 null(멤버 색 면) · 있으면 art/link-pfp/<id>.webp', () => {
    expect(pfpPath('plain-sky', () => false)).toBeNull();
    expect(pfpPath('plain-sky', (p) => p === 'art/link-pfp/plain-sky.webp')).toBe('art/link-pfp/plain-sky.webp');
    expect(pfpPath('', () => true)).toBeNull();
  });
});

describe('LINK 목록(친구 · 대화 · 새 연락)', () => {
  it('친구 = 멤버 고정 순서 · 대화 = 말이 오간 방만 최근 순 · 숫자는 알림 있는 방 수', () => {
    const st = newTestGame(31);
    ensureChat(st);
    refreshProfiles(st, R);
    const L = linkLists(st);
    expect(L.friends.filter((r) => r.kind === 'member').map((r) => r.id)).toEqual(st.members.map((m) => m.id));
    expect(L.chats.every((r) => r.last >= 0)).toBe(true);
    const lasts = L.chats.map((r) => r.last);
    expect([...lasts].sort((a, b) => b - a)).toEqual(lasts);
    expect(L.fresh.every(isFresh)).toBe(true);
    expect(L.counts.chats).toBe(L.chats.filter((r) => r.badge).length);
  });
  it('새 연락에 잡연락 · 안 읽은 바깥 인물, 읽으면 친구로', () => {
    const st = newTestGame(31);
    const ch = ensureChat(st);
    const mk = (room: string, kind: 'outsider' | 'junk', read: boolean) => ({
      id: `t-${room}`, kind: kind as 'outsider' | 'junk', room, tpl: 'x', members: [], at: 0, lines: [{ at: 0, from: room, text: '안녕' }], turn: -1, status: 'read' as const, read, chosen: [], vars: {},
    });
    const ceo = mk('ceo', 'outsider', false);
    ch.threads.push(ceo, mk('junk', 'junk', false));
    let L = linkLists(st);
    expect(L.fresh.map((r) => r.id).sort()).toContain('ceo');
    expect(L.fresh.map((r) => r.id)).toContain('junk');
    expect(L.friends.some((r) => r.id === 'ceo')).toBe(false);
    expect(linkTabBadge(st)).toMatchObject({ kind: 'action' });
    ceo.read = true;
    L = linkLists(st);
    expect(L.friends.some((r) => r.id === 'ceo')).toBe(true);
    expect(L.fresh.map((r) => r.id)).not.toContain('ceo');
  });
});

describe('방 안 「1」(내 말풍선 안 읽음)', () => {
  const b = (key: string, at: number, from: string, kind?: string) => ({ key, at, from, kind });
  it('상대가 그 뒤에 말하면 사라지고, 마지막 내 말은 남음', () => {
    const xs = [b('a', 1, 'T01'), b('b', 2, 'manager'), b('c', 3, 'T01'), b('d', 4, 'manager')];
    expect([...unreadMine(xs)]).toEqual(['d']);
  });
  it('알림 줄 · 결과 줄은 답으로 세지 않고, 내 알림 줄에는 1이 안 붙음', () => {
    const xs = [b('a', 1, 'manager'), b('n', 2, 'system', 'note'), b('r', 3, 'manager', 'result'), b('m', 4, 'manager', 'note')];
    expect([...unreadMine(xs)]).toEqual(['a']);
  });
  it('LINK가 닫힌 뒤 보낸 말은 답이 와도 1이 남음', () => {
    const xs = [b('a', 100, 'manager'), b('b', 200, 'T01'), b('c', 1500, 'manager'), b('d', 1600, 'T01')];
    expect([...unreadMine(xs, 1440)]).toEqual(['c']);
  });
  it('직접 만난 장면이 이어지면 내 말은 읽은 것이다', () => {
    const met = { life: 'spot:cafe' }, talk = { life: 'free-1' };
    const row = (thread: { life: string }) => [{ key: 'a', at: 1, from: 'manager', thread }, { key: 'b', at: 1, from: 'system', kind: 'note', thread }];
    expect([...unreadMine(row(met))]).toEqual([]); expect([...unreadMine(row(talk))]).toEqual(['a']);
  });
});
