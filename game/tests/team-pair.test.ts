// TEAM 「두 사람 상세」(DEC-369): 발견한 말 · 그림 좌우 · 아무 일 없는 짝 · 다시 보기 · 들어가는 길
import { describe, expect, it, vi } from 'vitest';
import { act, newStoryGame } from '../src/game';
import { scenes, type DuoEntry } from '../src/core/duo';
import { pairKey } from '../src/core/model';
import { onPairDoor, openPair, pairDoorOpen } from '../src/ui/pair-door';
import { stackFor } from '../src/ui/team-view';
import { pairMoments, pairOrder, pairScreenArt, pairWords } from '../src/ui/team-pair-view';
import DATA from '../data/team-pair.json';

const FILES = Object.keys(import.meta.glob(['../public/activity-cards/*.webp'], { query: '?url' }));
const exists = (file: string) => FILES.includes('../public/' + file);
const SPEAKER: Record<string, string> = { 승: 'T01', 태: 'T02', 도: 'T03', 준: 'T20' };
function game() {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.duo = []; if (s.book) s.book.seen = [];
  return s;
}
const seen = (id: string, day: number, discovered?: string): DuoEntry => ({ id, day, event: 'e' + id, gains: [], ...(discovered ? { discovered } : {}) });

describe('두 사람 상세', () => {
  it('발견한 쪽만 말이 나오고, 보는 쪽은 장면의 pair 첫 사람', () => {
    const s = game();
    s.duo = [seen('태07', 7), seen('태08', 9), seen('태09', 11, '과보호')];
    const words = pairWords(s, 'T02', 'T20');
    expect(Object.keys(words)).toEqual(['T02']);
    expect(words.T02).toMatchObject({ to: 'T20', tag: '과보호', quote: '너 처음에 한다고 해 놨다니까?' });
    s.duo.push(seen('준04', 12, '나홀로 라이벌'));
    expect(pairWords(s, 'T02', 'T20').T20).toMatchObject({ to: 'T02', tag: '나홀로 라이벌' });
  });
  it('발견 표시가 없는 장면만 보면 말이 없음', () => {
    const s = game();
    s.duo = [seen('태07', 7), seen('태08', 9)];
    expect(pairWords(s, 'T02', 'T20')).toEqual({});
    expect(pairMoments(s, 'T02', 'T20').map((m) => m.id)).toEqual(['태08', '태07']);
  });
  it('옮긴 한마디는 모두 그 사람의 실제 대사', () => {
    for (const [key, q] of Object.entries(DATA.quotes)) {
      const [from, to, tag] = key.split('|');
      const scene = scenes.find((x) => x.id === q.scene)!;
      expect([...scene.pair].sort(), key).toEqual([from, to].sort());
      expect(scene.tag, key).toBe(tag);
      expect(scene.lines.some(([k, text]) => SPEAKER[k] === from && text.includes(q.text)), key).toBe(true);
    }
  });
  it('여섯 짝의 그림과 좌우 순서', () => {
    const want = { 'T01|T02': ['T02', 'T01'], 'T01|T03': ['T01', 'T03'], 'T01|T20': ['T01', 'T20'], 'T02|T03': ['T03', 'T02'], 'T02|T20': ['T02', 'T20'], 'T03|T20': ['T03', 'T20'] };
    for (const [key, order] of Object.entries(want)) {
      const [a, b] = key.split('|') as [string, string];
      expect(pairOrder(b, a), key).toEqual(order);
      expect(exists(pairScreenArt(a, b)!.file), key).toBe(true);
    }
    for (const file of Object.values(DATA.moments)) expect(exists(file)).toBe(true);
  });
  it('아직 아무 일도 없는 짝', () => {
    const s = game();
    expect(pairWords(s, 'T01', 'T20')).toEqual({});
    expect(pairMoments(s, 'T01', 'T20')).toEqual([]);
  });
  it('순간을 읽고 다시 보아도 상태가 그대로', () => {
    const s = game();
    s.duo = [seen('준05', 10)];
    const before = JSON.stringify(s);
    const [m] = pairMoments(s, 'T02', 'T20');
    pairWords(s, 'T02', 'T20');
    expect(m).toMatchObject({ kind: 'duo', image: 'activity-cards/C08.webp', lines: { T02: '야, 됐다! 너 이제 안 밀리잖아!', T20: '잠깐만요, 형. 저 이거 저장부터 좀 하고 좋아할게요.' } });
    expect(JSON.stringify(s)).toBe(before);
  });
  it('밖에서 연 길은 그 짝의 상세로 감', () => {
    vi.stubGlobal('window', new EventTarget());
    const got: string[] = [];
    const off = onPairDoor((key) => got.push(key));
    openPair(pairKey('T20', 'T02'));
    off(); openPair('T01|T03');
    expect(got).toEqual(['T02|T20']);
    expect(stackFor({ n: 1, to: 'pair', id: got[0]! })).toEqual([{ page: 'rel', k: 'root' }, { page: 'rel', k: 'pair', id: 'T02|T20' }]);
    vi.unstubAllGlobals();
  });
  it('TEAM 관계가 열리기 전이거나 없는 사람이면 길을 숨김', () => {
    expect(pairDoorOpen(newStoryGame(3), 'T02', 'T20')).toBe(false);
    const s = game();
    s.members = s.members.filter((m) => m.id !== 'T20');
    expect(pairDoorOpen(s, 'T02', 'T20')).toBe(false);
  });
});
