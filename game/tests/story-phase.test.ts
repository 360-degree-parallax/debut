// 시기 꼬리표(story-phase.ts): PULSE 멤버 글 초안 · 단톡 · 실시간 선톡이 지금 이야기 단계에 맞는 글만 고르는지.
// 핵심: DAY 5~14(내부 day 4~13)에는 쇼케이스 · 녹음 · 티저 · 뮤비 · 신곡 글이 하나도 안 나온다.
import { describe, expect, it } from 'vitest';
import { RULES as R, type Rules } from '../src/core/config';
import { CHAT, drawChat, freshChat } from '../src/core/chat';
import { ensureFeed, feedNight } from '../src/core/feed';
import { deliverDm, dmChoices } from '../src/core/realtime-dm';
import { phaseFits, storyPhase } from '../src/core/story-phase';
import type { GameState } from '../src/core/model';
import { act, newStoryGame } from '../src/game';
import rlJson from '../data/return-loop.json';
import feedJson from '../data/feed.json';

/** 아직 일어나지 않은 일(데뷔 곡 녹음 · 티저 · 뮤비 · 쇼케이스 · 신곡)을 말하는 낱말 */
const LATE = /쇼케이스|녹음|티저|뮤비|뮤직비디오|신곡/;
const TAGS = new Set(['p1', 'p2', 'p3', 'any']);
const IDS = ['T01', 'T02', 'T03', 'T20'];

type Dm = { id: string; phase?: string; open: { text: string } };
const DM = (rlJson as unknown as { dm: { pools: Record<string, Dm[]> } }).dm.pools;
type Draft = { phase?: string; text: string; fixed: string };
const DRAFTS = feedJson.drafts as unknown as Draft[];
const GROUPS = CHAT.group;
const groupText = (g: (typeof GROUPS)[number]) => JSON.stringify([g.lines, g.join, g.heard ?? null]);

/** 새 저장(고정 4인)을 첫 주 뒤로 옮김. day = 내부 날 번호(0 = DAY 1) */
const at = (day: number, seed = 7): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  act.t4.next(st); act.t4.done(st, false);
  act.t4.nameGroup(st, '온새미'); act.t4.done(st, false);
  st.day = day; st.minute = 9 * 60; st.phase = 'morning';
  return st;
};
/** DAY 5~14 = 내부 day 4~13 */
const EARLY = Array.from({ length: 10 }, (_, i) => i + 4);

describe('이야기 단계', () => {
  it('첫 주(DAY 1~7)는 시기 없음, DAY 8부터 p1 — LINK 사건 첫날과 같음', () => {
    expect(R.link.firstDay).toBe(7);
    for (const d of [0, 4, 6]) expect(storyPhase(at(d), R)).toBeNull();
    for (const d of [7, 13, 26]) expect(storyPhase(at(d), R)).toBe('p1');
  });
  it('평가가 끝날 때마다 다음 단계: 첫 월말 평가 뒤 p2 · 둘째 뒤 p3 · 데뷔 뒤 시기 없음', () => {
    const st = at(30);
    expect(st.opening!.step).toBe(0);
    expect(storyPhase(st, R)).toBe('p1'); // 날짜가 지나도 평가 전이면 첫 달 글
    st.opening!.step = 1;
    expect(storyPhase(st, R)).toBe('p2');
    st.opening!.step = 2;
    expect(storyPhase(st, R)).toBe('p3');
    st.day = 100; // 데뷔 평가 연장 중에도 데뷔 전 = p3
    expect(storyPhase(st, R)).toBe('p3');
    st.company.debutDay = 100;
    expect(storyPhase(st, R)).toBeNull();
  });
  it('평가 기록이 없는 옛 저장은 평가 날짜로 셈', () => {
    const st = at(13);
    delete (st as Partial<GameState>).opening;
    const cps = R.opening.checkpoints;
    expect(storyPhase(st, R)).toBe('p1');
    st.day = cps[0]!.day; expect(storyPhase(st, R)).toBe('p2');
    st.day = cps[1]!.day; expect(storyPhase(st, R)).toBe('p3');
  });
  it('꼬리표 없음 · any는 언제나, 나머지는 그 단계만', () => {
    const st = at(10);
    expect([undefined, 'any', 'p1', 'p2', 'p3'].map((t) => phaseFits(t, st, R))).toEqual([true, true, true, false, false]);
    const early = at(4);
    expect([undefined, 'any', 'p1'].map((t) => phaseFits(t, early, R))).toEqual([true, true, false]);
  });
});

describe('데이터: 늦은 소식은 꼬리표가 있어야 함', () => {
  it('세 곳의 꼬리표는 p1 · p2 · p3 · any 중 하나', () => {
    for (const list of Object.values(DM)) for (const x of list) expect(TAGS.has(x.phase ?? 'any'), x.id).toBe(true);
    for (const g of GROUPS) expect(TAGS.has((g as { phase?: string }).phase ?? 'any'), g.id).toBe(true);
    DRAFTS.forEach((d, i) => expect(TAGS.has(d.phase ?? 'any'), `drafts[${i}]`).toBe(true));
  });
  it('쇼케이스 · 녹음 · 티저 · 뮤비 · 신곡을 말하는 글은 언제나(any · 꼬리표 없음) 나오지 않음', () => {
    const always = (t?: string) => !t || t === 'any';
    for (const list of Object.values(DM)) for (const x of list) if (always(x.phase)) expect(x.open.text, x.id).not.toMatch(LATE);
    for (const g of GROUPS) if (always((g as { phase?: string }).phase)) expect(groupText(g), g.id).not.toMatch(LATE);
    DRAFTS.forEach((d, i) => { if (always(d.phase)) expect(d.text + d.fixed, `drafts[${i}]`).not.toMatch(LATE); });
  });
});

describe('DAY 5~14에 실제로 나오는 글', () => {
  it('실시간 선톡: p2 · p3 글이 안 오고, 쇼케이스 · 녹음 이야기가 없음', () => {
    const seen = new Set<string>();
    for (const day of EARLY) {
      for (let k = 0; k < 40; k++) {
        const st = at(day);
        const leftAt = 1_700_000_000_000 + k * 7_919_000 + day;
        const t = deliverDm(st, { leftAt, dueAt: leftAt + 3_600_000 }, R);
        if (!t) continue;
        const [, who, idx] = t.tpl.split(':');
        const item = DM[who!]![Number(idx)]!;
        seen.add(item.id);
        expect(item.phase === 'any' || (item.phase === 'p1' && day >= R.link.firstDay), `${item.id}@${day}`).toBe(true);
        expect(t.lines.map((l) => l.text).join(' '), item.id).not.toMatch(LATE);
      }
    }
    expect(seen.size).toBeGreaterThan(8); // 실제로 여러 글을 뽑아 봄
    expect([...seen].some((id) => DM[id.slice(0, 3)]!.find((x) => x.id === id)!.phase === 'p1')).toBe(true);
  });
  it('단톡: p2 · p3 장면이 안 뽑히고, 쇼케이스 · 녹음 이야기가 없음', () => {
    // 단톡만 뽑히게(멤버 · 바깥 무게 0) · 하루 단톡 상한을 넓혀 여러 장면을 본다
    const R2 = structuredClone(R) as Rules;
    const X = R2.chat as unknown as { kindWeight: Record<string, number>; groupPerDay: number; quota: [number, number]; drawShare: Record<string, number>; replyable: [number, number] };
    X.replyable = [0, 0]; // 답할 톡 먼저 뽑기를 끔(단톡은 답이 없음)
    X.kindWeight.member = 0; X.kindWeight.outsider = 0; X.groupPerDay = 30; X.quota = [30, 30]; X.drawShare.morning = 30;
    const seen = new Set<string>();
    for (const day of EARLY) {
      for (let seed = 1; seed <= 6; seed++) {
        const st = at(day, seed);
        st.chat = freshChat(st);
        st.rng = (st.rng ^ (seed * 2654435761) ^ day) >>> 0;
        for (const t of drawChat(st, 'morning', R2).filter((x) => x.kind === 'group')) {
          const g = GROUPS.find((x) => x.id === t.tpl)!;
          const tag = (g as { phase?: string }).phase;
          seen.add(g.id);
          expect(!tag || tag === 'any' || (tag === 'p1' && day >= R.link.firstDay), `${g.id}@${day}`).toBe(true);
          expect(t.lines.map((l) => l.text).join(' '), g.id).not.toMatch(LATE);
        }
      }
    }
    expect(seen.size).toBeGreaterThan(5);
    expect([...seen].some((id) => id.startsWith('g_p1_'))).toBe(true);
  });
  it('PULSE 멤버 글 초안: p2 · p3 글이 안 오고, 쇼케이스 · 녹음 이야기가 없음', () => {
    const items = new Set<number>();
    for (const day of EARLY) {
      for (let seed = 1; seed <= 12; seed++) {
        const st = at(day, seed);
        const fs = ensureFeed(st, R);
        fs.lastDraft = null; fs.lastNight = null;
        fs.salt = (fs.salt ^ (seed * 40503) ^ day) >>> 0;
        feedNight(st, R);
        for (const t of fs.tasks) {
          if (t.kind !== 'draft' || t.cutId) continue;
          const d = DRAFTS[t.item]!;
          items.add(t.item);
          expect(!d.phase || d.phase === 'any' || (d.phase === 'p1' && day >= R.link.firstDay), `drafts[${t.item}]@${day}`).toBe(true);
          expect(d.text, `drafts[${t.item}]`).not.toMatch(LATE);
        }
      }
    }
    expect(items.size).toBeGreaterThan(5);
  });
});

describe('단계가 오면 그 시기 글이 나옴', () => {
  it('실시간 선톡: 둘째 단계엔 p2 · any만, 데뷔 뒤엔 any만', () => {
    const st = at(40);
    st.opening!.step = 1;
    for (const id of IDS) expect(dmChoices(st, id, R).map((i) => DM[id]![i]!.phase).sort()).toEqual(['any', 'any', 'any', 'p2', 'p2', 'p2']);
    st.opening!.step = 2;
    for (const id of IDS) expect(dmChoices(st, id, R).some((i) => DM[id]![i]!.phase === 'p3')).toBe(true);
    st.company.debutDay = 40;
    for (const id of IDS) expect(dmChoices(st, id, R).every((i) => DM[id]![i]!.phase === 'any')).toBe(true);
  });
  it('답 틀은 풀의 원래 순번 그대로 찾음(골라 낸 순번이 아님)', () => {
    const st = at(60);
    st.opening!.step = 2;
    for (let k = 0; k < 20; k++) {
      const leftAt = 1_700_000_000_000 + k * 3_600_000;
      const t = deliverDm(st, { leftAt, dueAt: leftAt + 1 }, R);
      if (!t) continue;
      const [, who, idx] = t.tpl.split(':');
      const item = DM[who!]![Number(idx)]!;
      expect(['p3', 'any']).toContain(item.phase);
    }
  });
});
