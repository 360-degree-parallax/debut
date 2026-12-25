// DEC-234 의상: 본 이야기로 옷을 받고, 입힌 옷은 상반신 그림을 고르는 한 곳에서 바뀜. 옷이 정해진 장면은 그대로.
import { afterEach, beforeEach, expect, it } from 'vitest';
import wardrobe from '../data/wardrobe.json';
import { act, enterMain, newStoryGame, R } from '../src/game';
import { deserialize, serialize } from '../src/core/save';
import { OUTFITS, forceWardrobe, freshOutfits, gotOutfits, ownsOutfit, putOn, seeOutfits, storyNow, wornOutfit, WARDROBE_MEMBERS } from '../src/core/wardrobe';
import { needsChoice } from '../src/core/week-auto';
import { tutPick, tutDone, takeDohaStory, tutPending } from '../src/core/tutscene';
import { deliverStory } from '../src/core/story-channels';
import { ensureChat, declineCall } from '../src/core/chat';
import { runWeek } from '../src/ui/week-run';
import { dress, outfitArt, wearFrom } from '../src/ui/wear';
import { bustArt, standArt } from '../src/ui/new-art';
import { lineBust } from '../src/ui/vn-expression';
import { vnBust } from '../src/ui/vn-art';
import { hasArt } from '../src/art';
import type { GameState } from '../src/core/model';

// 의상은 보류 중(DEC-297). 규칙 시험은 열어 두고 봄
beforeEach(() => forceWardrobe(true));
afterEach(() => { wearFrom(null); forceWardrobe(null); });

function newGame(skip = false) {
  const s = newStoryGame(3);
  act.nameCompany(s, '시험');
  act.prologue(s, '시험', 'f', 'nerve');
  act.t4.done(s, true);
  act.t4.nameGroup(s, '시험');
  act.t4.done(s, skip);
  enterMain(s);
  return s;
}
/** 날마다 뜨는 장면을 pick 번째 답으로 읽으며 day 27까지(달력은 시험이 넘김). */
function readFirstFourWeeks(pick: (id: string, n: number) => number, skip = false) {
  let s = newGame(skip);
  const got: Record<string, number> = {};
  for (let day = 0; day <= 27; day++) {
    s.day = day;
    for (const phase of ['morning', 'night'] as const) {
      s.phase = phase;
      deliverStory(s, R);
      for (let i = 0; i < 25; i++) {
        const v = tutPick(s, R, phase);
        if (!v) break;
        if (v.id === 'd4.morning' && pick(v.id, 2)) { takeDohaStory(s, R); continue; }
        if (v.choice && !v.choice.picked) expect(act.tut.choose(s, v.id, v.choice.options[pick(v.id, v.choice.options.length)]!.id), v.id).toBe(true);
        if (v.id === 'd1.dm') act.tut.choose(s, v.id, 'heart');
        if (!tutDone(s, R, v.id)) break;
      }
    }
    for (const k of gotOutfits(s)) got[k] ??= day;
  }
  return { s: enterMain(deserialize(serialize(s))), got };
}
const practice = WARDROBE_MEMBERS.map((m) => `${m}:practice`);

it('처음엔 처음 옷만, 연습 옷 넷은 어떤 답을 골라도 첫 4주 안에 받는다', () => {
  expect(gotOutfits(newGame())).toEqual([]);
  const picks: ((id: string, n: number) => number)[] = [
    () => 0, (_, n) => n - 1, (id) => id.length % 2, (id, n) => (id.charCodeAt(id.length - 1) + 1) % n,
  ];
  for (const [i, pick] of picks.entries()) {
    for (const skip of [false, true]) {
      const { s, got } = readFirstFourWeeks(pick, skip);
      expect(Object.keys(got).sort(), `갈래 ${i} 건너뜀 ${skip}`).toEqual(practice);
      for (const k of practice) expect(got[k]).toBeLessThanOrEqual(27);
      for (const m of WARDROBE_MEMBERS) expect(ownsOutfit(s, m, 'home')).toBe(false);
      if (i === 0 && !skip) console.log('연습 옷 받는 날(내부 day)', got);
    }
  }
});

it('실제 평일 진행으로 새 판을 돌려도 day 27까지 네 벌', () => {
  const s = newGame();
  const got: Record<string, number> = {};
  for (let guard = 0; guard < 600 && s.day <= 27; guard++) {
    deliverStory(s, R);
    if (s.chat?.call) declineCall(s, R);
    s.incidents = []; // 사건에 답하는 일은 이 시험 밖
    let read = false;
    for (const slot of ['morning', 'night'] as const) {
      if ((s.phase === 'night') !== (slot === 'night')) continue;
      const v = tutPick(s, R, slot);
      if (!v) continue;
      if (v.id === 'd1.dm') act.tut.choose(s, v.id, 'heart');
      else if (v.choice && !v.choice.picked) act.tut.choose(s, v.id, v.choice.options[0]!.id);
      read = tutDone(s, R, v.id);
    }
    for (const k of gotOutfits(s)) got[k] ??= s.day;
    if (read) continue;
    if (s.day % 7 >= 5) { s.day++; s.phase = 'morning'; continue; } // 주말은 시험이 넘김
    const before = `${s.day}:${s.phase}:${s.minute}`;
    runWeek((f) => f(s));
    if (`${s.day}:${s.phase}:${s.minute}` === before) { // 남은 답할 일(사건 · 장면)은 시험이 지나감
      if (s.phase === 'night') { s.day++; s.phase = 'morning'; } else s.phase = 'night'; // 업무를 못 돌린 날은 시험이 밤으로 넘김
    }
  }
  expect(Object.keys(got).sort()).toEqual(practice);
  console.log('평일 진행 · 받는 날', got);
});

it('숙소 옷은 그 멤버의 첫 개인 이야기를 본 만큼, 옛 저장도 바로', () => {
  const s = newGame();
  for (const [m, ids] of [['T01', ['B01']], ['T02', ['B05']], ['T03', ['B10']], ['T20', ['B13']]] as const) {
    s.bondScenes ??= { seen: {}, pending: null, lastCg: -99, chain: {} };
    expect(ownsOutfit(s, m, 'home')).toBe(false);
    s.bondScenes.seen[ids[0]!] = { day: 9 };
    expect(ownsOutfit(s, m, 'home')).toBe(true);
  }
  // 예전 첫 주 흐름의 장면 기록
  const old = newGame();
  for (const id of ['d2.practice', 'd3.files', 'd4.morning']) old.opening!.t4!.flags = { ...old.opening!.t4!.flags, ['s:' + id]: '1' };
  expect(gotOutfits(old).sort()).toEqual(practice);
  expect(old.wardrobe).toBeUndefined();
});

it('이야기 보기는 지금 볼 수 있을 때만', () => {
  const s = newGame();
  s.day = 7; s.phase = 'morning'; deliverStory(s, R);
  expect(storyNow(s, R, 'T20', 'practice')).toBe(false); // d2.junhee는 그날 밤
  expect(storyNow(s, R, 'T01', 'home')).toBe(false);
  s.bondScenes = { seen: {}, pending: { id: 'B01', member: 'T01', day: s.day }, lastCg: -99, chain: {} };
  expect(storyNow(s, R, 'T01', 'home')).toBe(true);
  s.day = 8; s.phase = 'morning';
  for (let i = 0; i < 6 && tutPick(s, R, 'morning') && tutPick(s, R, 'morning')!.id !== 'w02.lesson'; i++) {
    const v = tutPick(s, R, 'morning')!;
    if (v.choice) act.tut.choose(s, v.id, v.choice.options[0]!.id);
    tutDone(s, R, v.id);
  }
  expect(tutPending(s, R)).toBe(true);
  expect(storyNow(s, R, 'T02', 'practice')).toBe(true);
});

function dressed(): GameState {
  const s = newGame();
  s.bondScenes = { seen: { B01: { day: 1 }, B05: { day: 1 }, B09: { day: 1 }, B13: { day: 1 } }, pending: null, lastCg: -99, chain: {} };
  return s;
}

it('입힌 옷은 저장 왕복 뒤에도 남고, 안 가진 옷 · 떠난 멤버는 못 입힘', () => {
  let s = dressed();
  expect(putOn(s, 'T01', 'practice')).toBe(false);
  expect(putOn(s, 'T01', 'home')).toBe(true);
  expect(freshOutfits(s)).toContain('T01:home');
  seeOutfits(s, 'T02');
  expect(freshOutfits(s)).toContain('T01:home'); // 본 멤버의 표시만 지움
  expect(freshOutfits(s).some((k) => k.startsWith('T02:'))).toBe(false);
  seeOutfits(s);
  s = deserialize(serialize(s));
  expect(wornOutfit(s, 'T01')).toBe('home');
  expect(freshOutfits(s)).toEqual([]);
  expect(wornOutfit(s, 'T02')).toBe('base');
  s.members = s.members.filter((m) => m.id !== 'T01');
  expect(putOn(s, 'T01', 'base')).toBe(false);
});

it('상반신을 고르는 곳에서 표정까지 같은 옷, 없는 표정은 A0, 옷이 정해진 장면은 그대로', () => {
  const s = dressed();
  wearFrom(s);
  const plain = lineBust('T01', 'smile')!.src;
  expect(plain).toBe('roster/pixel/member/T01-base-A0.webp');
  putOn(s, 'T01', 'home');
  expect(lineBust('T01', 'smile')!.src).toBe('roster/pixel/vn-wear/T01-home-A1.webp');
  expect(bustArt('T01')).toBe('roster/pixel/vn-wear/T01-home-A0.webp');
  expect(standArt('T01')).toBe('roster/pixel/vn-wear/T01-home-A0.webp');
  expect(vnBust('T01')!.src).toBe('roster/pixel/vn-wear/T01-home-A0.webp');
  expect(dress('roster/pixel/member/T01-base-C3.webp')).toBe('roster/pixel/vn-wear/T01-home-A0.webp');
  expect(outfitArt('T01', 'home', 'A0', () => false)).toBe('roster/pixel/member/T01-base-A0.webp');
  expect(bustArt('T02')).toBe('roster/pixel/vn-1221/T02.png');
  expect(dress('roster/pixel/npc/ceo-half.webp')).toBe('roster/pixel/npc/ceo-half.webp');
  expect(lineBust('ceo', 'smile')!.src).toBe('roster/pixel/npc/ceo-half.webp');
  for (const scene of wardrobe.fixed) {
    expect(bustArt('T01', scene), scene).toBe('roster/pixel/vn-1221/T01.png');
    expect(lineBust('T01', 'smile', scene)!.src, scene).toBe(plain);
  }
  for (const scene of ['eval', 'stage-day', 'concert', 'award', 'fansign', 'shoot']) expect(wardrobe.fixed).toContain(scene);
});

it('옷 그림: 집 옷은 A0이 있고 그림 47장(옛 연습복 그림은 지움)', () => {
  let n = 0;
  for (const m of WARDROBE_MEMBERS) for (const o of OUTFITS.filter((x) => x === 'home')) for (const row of 'ABC') for (let i = 0; i < 4; i++) {
    const p = `roster/pixel/vn-wear/${m}-${o}-${row}${i}.webp`;
    if (hasArt(p)) n++;
    else expect(`${m} ${row}${i}`).toBe('T01 C3');
  }
  expect(n).toBe(47);
});

it('보류 중: 새 옷 알림이 없고, 예전에 입힌 옷도 처음 옷으로(DEC-297)', () => {
  forceWardrobe(null);
  expect(wardrobe.open).toBe(false);
  const s = newGame();
  ((s.opening!.t4!.flags ??= {}) as Record<string, string>)['s:d4.morning'] = '1';
  s.wardrobe = { T01: 'practice' };
  expect(gotOutfits(s)).toEqual([]);
  expect(freshOutfits(s)).toEqual([]);
  expect(wornOutfit(s, 'T01')).toBe('base');
});
