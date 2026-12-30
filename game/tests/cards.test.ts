import {allowed,periods as slotsOfDay} from '../src/core/schedule';
// 업무 카드 개편(DEC-101): 직접 일정 잡기(시기마다 기본 프로그램 3~5개, 늘 고를 수 있음) · 손패는 조건 카드만 · 카드 종류 6 · 한도 · 옛 저장.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay, finishAll } from '../src/core/day';
import {
  CATS, CAT_NAME, HAND_DATA, cardLeft, cardTitle, catOf, drawCards, ensureHand, originOf, placeCard, placeProgram, programPeriod, programsFor,
  setApproach, slotOrder, slotTakenByIncident, startHandDay,
} from '../src/core/hand';
import { chooseIncident, incidentDef, openIncidents, optionOpen } from '../src/core/incidents';
import type { GameState, HandCard } from '../src/core/model';
import { Rng } from '../src/core/rng';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { ACT_TASKS, FIXED_TASKS, TASKS, taskDef } from '../src/core/tasks';

const ids = F.memberIds;
/** 시험 판은 데뷔한 뒤(활동기)에서 시작 → 데뷔 준비로 되돌려 씀 */
const fresh = (seed = 7) => { const st = newGame(seed, ids, R, F); st.company.debutDay = null; ensureHand(st, R); return st; };
const H = R.hand;

function answerBlocking(st: GameState) {
  for (const inc of openIncidents(st).filter((i) => i.blocking)) {
    const opt = incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!;
    const rng = new Rng(st.rng);
    chooseIncident(st, inc.uid, opt.id, rng, R);
    st.rng = rng.state;
  }
}
function play(st: GameState) {
  startHandDay(st, R);
  for (let g = 0; g < 20 && st.phase === 'running'; g++) { finishAll(st, R); slotTakenByIncident(st, R); answerBlocking(st); }
}
const nextMorning = (st: GameState) => { st.phase = 'night'; endDay(st, R, F); ensureHand(st, R); };

describe('직접 일정 잡기 — 기본 프로그램', () => {
  const periods = {
    debutPrep: (st: GameState) => st,
    activity: (st: GameState) => { st.company.debutDay = 0; return st; },
    offseason: (st: GameState) => { st.company.debutDay = 0; st.mode = 'offseason'; return st; },
  } as const;
  for (const [name, set] of Object.entries(periods)) {
    it(`${name}: 3~5개 · 연습 맡기기 · 쉬게 하기 포함 · 늘 고를 수 있음`, () => {
      const st = set(fresh());
      expect(programPeriod(st)).toBe(name);
      const ps = programsFor(st, R).filter((p) => !R.support.programs.some((x) => x.id === p.id)); // DEC-129 돈으로 사는 줄은 따로(tests/dec129.test.ts)
      expect(ps.length).toBeGreaterThanOrEqual(3);
      expect(ps.length).toBeLessThanOrEqual(5);
      expect(ps.map((p) => p.task)).toEqual(expect.arrayContaining(['practice_group', 'rest_dorm']));
      expect(ps.every((p) => p.ok)).toBe(true);
      // 트레이닝 · 케어 · 교류가 중심
      const cats = new Set(ps.map((p) => p.cat));
      expect(cats.has('training') && cats.has('care') && cats.has('connect')).toBe(true);
      // 손패가 비어도 · 급한 일이 쌓여도 목록은 그대로 고를 수 있음
      st.hand!.cards = [];
      for (const p of ps) {
        const members = p.arity === 0 ? [] : st.members.slice(0, p.arity).map((m) => m.id);
        const slot = slotsOfDay.find(h => allowed(p.task, h))!;
        st.hand!.slots = { am: null, pm: null, eve: null };
        expect(placeProgram(st, slot, p.id, members, R)).toBe(true);
      }
    });
  }
  it('칸 모양: 연습 · 쉬게 하기는 예전 모양, 나머지는 program, 시작하면 업무가 걸림', () => {
    const st = fresh();
    expect(placeProgram(st, 'am', 'practice', [], R)).toBe(true);
    expect(st.hand!.slots.am).toEqual({ type: 'practice' });
    expect(placeProgram(st, 'am', 'rest', [], R)).toBe(true);
    expect(st.hand!.slots.am?.type).toBe('rest');
    const who = st.members[0]!.id;
    expect(placeProgram(st, 'pm', 'solo', [who], R)).toBe(true);
    expect(st.hand!.slots.pm).toMatchObject({ type: 'program', task: 'train_solo', members: [who] });
    expect(slotOrder(st, 'pm', R)).toMatchObject({ task: 'train_solo', members: [who] });
    expect(setApproach(st, 'pm', 'dance', R)).toBe(true);
    play(st);
    expect(st.processed.some((id) => id.includes(':train_solo.'))).toBe(true);
  });
  it('잘못된 요청은 거절: 없는 프로그램 · 대상 수가 틀림 · 없는 멤버 · 같은 멤버 두 번', () => {
    const st = fresh();
    expect(placeProgram(st, 'am', 'nope', [], R)).toBe(false);
    expect(placeProgram(st, 'am', 'solo', [], R)).toBe(false);
    expect(placeProgram(st, 'am', 'solo', ['없음'], R)).toBe(false);
    const [a] = st.members;
    expect(placeProgram(st, 'pm', 'meal', [a!.id, a!.id], R)).toBe(false);
    expect(placeProgram(st, 'am', 'meal', [st.members[0]!.id, st.members[1]!.id], R)).toBe(false); // 식사는 오후 · 저녁
    expect(placeProgram(st, 'pm', 'meal', [st.members[0]!.id, st.members[1]!.id], R)).toBe(true);
    expect(st.hand!.slots.pm).toMatchObject({ type: 'program', task: 'rel_meal' });
  });
  it('멤버가 모자라면 그 프로그램만 못 고름(나머지는 늘 가능)', () => {
    const st = fresh();
    st.members = [];
    const ps = programsFor(st, R);
    expect(ps.find((p) => p.id === 'practice')!.ok).toBe(true);
    expect(ps.find((p) => p.id === 'rest')!.ok).toBe(true);
    expect(ps.find((p) => p.id === 'solo')!.ok).toBe(false);
  });
});

describe('손패 — 조건 카드만', () => {
  it('카드는 급한 일 · 제안 · 후속 셋 중 하나이고 종류 · 마감 · 제목이 있음', () => {
    const st = fresh(11);
    for (let d = 0; d < 20; d++) {
      for (const c of st.hand!.cards) {
        expect(['urgent', 'offer', 'follow']).toContain(originOf(c));
        expect(CATS).toContain(catOf(c.task));
        expect(cardLeft(st, c).length).toBeGreaterThan(0);
        expect(cardTitle(c).length).toBeGreaterThan(0);
        expect(c.expires).toBeGreaterThanOrEqual(c.day);
      }
      play(st);
      nextMorning(st);
    }
  });
  it('조건 없는 약한 축 카드는 없음: 멤버 평균과 비슷하면 안 옴', () => {
    const st = fresh(3);
    for (const m of st.members) for (const k of Object.keys(m.skills) as (keyof typeof m.skills)[]) m.skills[k] = 50;
    st.hand!.cards = [];
    const got = drawCards(st, 10, R, { allowUrgent: false });
    expect(got.every((c) => c.title === undefined || !c.title.includes('팀에서 뒤처진'))).toBe(true);
  });
  it('출연 제안(출연료 협상)은 데뷔 전에는 안 오고 데뷔 뒤에는 올 수 있음', () => {
    const st = fresh(5);
    const seen = (s: GameState) => { const t = new Set<string>(); for (let i = 0; i < 40; i++) { s.hand!.cards = []; for (const c of drawCards(s, 5, R, { allowUrgent: false })) t.add(c.task); } return t; };
    expect(seen(st).has('ext_fee')).toBe(false);
    st.company.debutDay = 0;
    expect(seen(st).has('ext_fee')).toBe(true);
  });
  it('한도: 첫날 firstDay장 이하 · 하루 perDay장 이하(후속 포함) · 손패 max장 이하', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const st = fresh(seed);
      expect(st.hand!.cards.length).toBeLessThanOrEqual(H.draw.firstDay);
      expect(st.hand!.cards.length).toBeGreaterThan(0);
      for (let d = 0; d < 12; d++) {
        play(st);
        const before = new Set(st.hand!.cards.map((c) => c.uid));
        nextMorning(st);
        expect(st.hand!.cards.filter((c) => !before.has(c.uid)).length).toBeLessThanOrEqual(H.draw.perDay);
        expect(st.hand!.cards.length).toBeLessThanOrEqual(H.draw.max);
      }
    }
  });
});

describe('카드 종류 6', () => {
  it('종류는 6개이고 이름이 있음', () => {
    expect(CATS).toEqual(['training', 'producing', 'schedule', 'care', 'connect', 'management']);
    expect(Object.values(CAT_NAME)).toEqual(['트레이닝', '프로듀싱', '스케줄', '케어', '교류', '매니지먼트']);
  });
  it('모든 업무(업무 · 고정 · 활동)가 종류 하나에 묶임, 표에 없는 업무 id는 없음', () => {
    const all = [...TASKS, ...FIXED_TASKS, ...ACT_TASKS].map((t) => t.id);
    for (const id of all) expect(HAND_DATA.kindOf[id], id).toBeDefined();
    for (const [id, k] of Object.entries(HAND_DATA.kindOf)) { expect(taskDef(id), id).toBeDefined(); expect(CATS).toContain(k); }
  });
  it('카드 틀의 업무도 모두 종류가 있음', () => {
    const tasks = [...HAND_DATA.urgent.map((u) => u.task), ...HAND_DATA.chance.map((c) => c.task), ...Object.values(HAND_DATA.grow.taskBySkill).map((x) => x[0]), HAND_DATA.grow.pair.task];
    for (const t of tasks) expect(HAND_DATA.kindOf[t], t).toBeDefined();
  });
});

describe('옛 저장', () => {
  it('제목 · 새 칸 모양이 없는 옛 손패 카드와 칸도 불러와 이어서 놀 수 있음', () => {
    const st = fresh(9);
    const m = st.members[0]!.id;
    const old: HandCard[] = [
      { uid: 'h0.90', kind: 'grow', task: 'train_solo', approach: 'vocal', members: [m], reason: '옛 이유', need: null, day: st.day, expires: st.day + 2 },
      { uid: 'h0.91', kind: 'chance', task: 'field_shoot', approach: 'breaks', members: [], reason: '옛 기회', need: null, day: st.day, expires: st.day + 1 },
    ];
    st.hand!.cards = old;
    st.hand!.slots = { am: { type: 'practice' }, pm: { type: 'rest', approach: 'dorm', member: null } };
    const back = deserialize(serialize(st));
    expect(back.hand!.cards.map((c) => c.uid)).toEqual(['h0.90', 'h0.91']);
    expect(cardTitle(back.hand!.cards[0]!)).toBe(taskDef('train_solo')!.name);
    expect(originOf(back.hand!.cards[0]!)).toBe('offer');
    expect(placeCard(back, 'am', 'h0.90', R)).toBe(true);
    play(back);
    expect(back.phase === 'night' || back.phase === 'running').toBe(true);
    nextMorning(back);
    expect(back.hand!.cards.length).toBeLessThanOrEqual(H.draw.max);
    // 옛 칸 모양으로도 시작
    const b2 = deserialize(serialize(st));
    play(b2);
    expect(b2.processed.some((id) => id.includes(':practice_group.'))).toBe(true);
  });
  it('program 칸도 저장 → 불러오기 뒤 같음', () => {
    const st = fresh(4);
    placeProgram(st, 'pm', 'talk', [st.members[1]!.id], R);
    const back = deserialize(serialize(st));
    expect(back.hand!.slots.pm).toEqual(st.hand!.slots.pm);
    expect(serialize(back)).toBe(serialize(st));
  });
});

describe('직접 일정으로 한 달 시뮬(30 시드)', () => {
  it('직접 일정만으로 60일: 오류 없이 돌고 연습 · 쉬기를 하고 멤버가 바닥나지 않음', () => {
    let practice = 0, rest = 0, slots = 0, floor = 100;
    for (let seed = 1; seed <= 30; seed++) {
      const st = fresh(seed * 3);
      for (let d = 0; d < 60; d++) {
        for (const slot of ['am', 'pm'] as const) {
          if (st.hand!.slots[slot]) continue;
          const tired = st.members.some((m) => m.state.stamina < 85);
          if (tired || (slot === 'pm' && d % 5 === 4)) placeProgram(st, slot, 'rest', [], R);
          else if ((d + (slot === 'am' ? 0 : 1)) % 3 === 0) placeProgram(st, slot, 'solo', [st.members[d % st.members.length]!.id], R);
          else placeProgram(st, slot, 'practice', [], R);
        }
        play(st);
        for (const id of st.processed.slice(-6)) { if (id.startsWith(`d${st.day}:`)) { slots++; if (id.includes(':practice_group.') || id.includes(':train_solo.')) practice++; if (id.includes(':rest_')) rest++; } }
        for (const m of st.members) floor = Math.min(floor, m.state.stamina);
        nextMorning(st);
      }
    }
    expect(slots).toBeGreaterThan(0);
    expect(practice / slots).toBeGreaterThan(0.3);
    expect(rest / slots).toBeGreaterThan(0.05);
    expect(floor).toBeGreaterThan(0);
  });
  // 1년 30 시드는 오래 걸려 cards-year-{a,b,c}.test.ts 세 파일로 나눠 병렬로 돌림(시드 1~30 그대로).
});
