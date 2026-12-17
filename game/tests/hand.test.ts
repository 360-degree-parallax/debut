// 하루 업무 카드(DEC-078): 손패 뽑기 · 시한 · 다시 뽑기 · 칸 → 업무 · 쉬게 하기 방향 · 미룬 급한 일 · 저장 · 숨김 값.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay, finishAll } from '../src/core/day';
import {
  HAND_DATA, blockOfferTask, drawCards, ensureHand, handActive, placeCard, placeFixed, reroll, rerollLimit, rerollsLeft, setApproach,
  slotTakenByIncident, startHandDay, urgentNeeds,
} from '../src/core/hand';
import { chooseIncident, incidentDef, openIncidents, optionOpen } from '../src/core/incidents';
import { competenceLevel } from '../src/core/manager';
import { pairKey, type GameState } from '../src/core/model';
import { newOpeningGame, skipTips } from '../src/core/opening';
import { Rng } from '../src/core/rng';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { taskDef } from '../src/core/tasks';

const ids = F.memberIds;
const fresh = (seed = 7) => { const st = newGame(seed, ids, R, F); ensureHand(st, R); return st; };
const H = R.hand;

function answerBlocking(st: GameState) {
  for (const inc of openIncidents(st).filter((i) => i.blocking)) {
    const opt = incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!;
    const rng = new Rng(st.rng);
    chooseIncident(st, inc.uid, opt.id, rng, R);
    st.rng = rng.state;
  }
}
/** 두 칸을 걸고 밤까지(급한 사건은 첫 선택지로 답함). */
function runDay(st: GameState) {
  startHandDay(st, R);
  for (let g = 0; g < 20 && st.phase === 'running'; g++) { finishAll(st, R); slotTakenByIncident(st, R); answerBlocking(st); }
}
function nextMorning(st: GameState) { endDay(st, R, F); ensureHand(st, R); }

describe('손패 뽑기', () => {
  it('첫날은 firstDay장, 다음 날부터 하루 perDay장, 최대 max장', () => {
    const st = fresh();
    expect(st.hand!.cards.length).toBe(H.draw.firstDay);
    for (let d = 0; d < 6; d++) { runDay(st); nextMorning(st); expect(st.hand!.cards.length).toBeLessThanOrEqual(H.draw.max); }
    // 같은 날 다시 불러도 새로 안 받음
    const n = st.hand!.cards.length;
    ensureHand(st, R);
    expect(st.hand!.cards.length).toBe(n);
  });

  it('급한 일 선을 넘은 지표가 있으면 1장은 급한 일', () => {
    const st = fresh(11);
    st.hand!.cards = [];
    st.members[0]!.state.stamina = incidentDef('sick')!.t!.hard! + 3;
    expect(urgentNeeds(st, R)[0]?.tpl.id).toBe('stamina');
    const got = drawCards(st, 2, R);
    expect(got[0]!.kind).toBe('urgent');
    expect(got[0]!.members).toEqual([st.members[0]!.id]);
    expect(got[0]!.expires - got[0]!.day + 1).toBe(HAND_DATA.urgent.find((u) => u.id === 'stamina')!.days);
    expect(got[1]!.kind).not.toBe('urgent');
  });

  it('꽉 차면 가장 오래된 키우기부터 밀려나고 급한 일은 남음', () => {
    const st = fresh(3);
    const h = st.hand!;
    h.cards = [];
    st.members[0]!.state.stamina = 25;
    drawCards(st, 1, R); // 급한 일
    for (let i = 0; i < 8; i++) drawCards(st, 1, R, { allowUrgent: false });
    expect(h.cards.length).toBeLessThanOrEqual(H.draw.max);
    expect(h.cards.some((c) => c.kind === 'urgent')).toBe(true);
    const keys = h.cards.map((c) => `${c.task}:${c.members.join('+')}`);
    expect(new Set(keys).size).toBe(keys.length); // 같은 카드 두 장 없음
  });

  it('시한: 키우기는 조용히 사라지고, 기회는 뉴스 한 줄', () => {
    const st = fresh(5);
    const h = st.hand!;
    h.cards = [];
    drawCards(st, 4, R, { allowUrgent: false });
    const kinds = new Set(h.cards.map((c) => c.kind));
    expect(kinds.has('grow') && kinds.has('chance')).toBe(true); // 적은 쪽을 채움
    const lost = h.cards.filter((c) => c.kind === 'chance' && !blockOfferTask(R, c.task)).length; // DEC-178 블록용 제안은 다음 주 금요일까지 남음
    st.day += Math.max(H.expireDays.grow, H.expireDays.chance);
    st.mode = 'active';
    const note = ensureHand(st, R);
    expect(h.cards.every((c) => c.day === st.day || blockOfferTask(R, c.task))).toBe(true);
    if (lost) {
      expect(note.news.length).toBeGreaterThan(0);
      expect(note.news[0]).toContain('다른 회사');
    }
  });

  it('연습생 0~1명이어도 오류 없이 뽑음(멤버 없는 카드만)', () => {
    const st = newOpeningGame(9, R, F);
    skipTips(st);
    st.opening!.stage = 'play';
    expect(handActive(st, R)).toBe(true);
    expect(() => ensureHand(st, R)).not.toThrow();
    expect(st.hand!.cards.every((c) => c.members.length === 0)).toBe(true);
    expect(() => runDay(st)).not.toThrow();
  });

  it('첫 주: 업무 큐가 열리기 전(DAY 1)엔 손패 없음, 방식이 열리기 전엔 기본 방식만', () => {
    const st = newOpeningGame(9, R, F);
    st.opening!.stage = 'play';
    expect(handActive(st, R)).toBe(false);
    st.day = R.opening.unlocks.queue;
    expect(handActive(st, R)).toBe(true);
    ensureHand(st, R);
    const c = st.hand!.cards.find((x) => taskDef(x.task)!.approaches.length > 1);
    if (c) {
      placeCard(st, 'am', c.uid, R);
      const cur = (st.hand!.slots.am as { approach: string }).approach;
      const other = taskDef(c.task)!.approaches.find((a) => a.id !== cur)!;
      expect(setApproach(st, 'am', other.id, R)).toBe(false);
      expect((st.hand!.slots.am as { approach: string }).approach).toBe(cur);
    }
  });
});

describe('다시 뽑기', () => {
  it('하루 1번, 일정 역량 단계가 문턱이면 2번. 급한 일은 남김', () => {
    const st = fresh(2);
    st.members[0]!.state.stamina = 25;
    drawCards(st, 1, R);
    expect(rerollLimit(st, R)).toBe(H.reroll.base);
    const urgent = st.hand!.cards.filter((c) => c.kind === 'urgent').map((c) => c.uid);
    const n = st.hand!.cards.length;
    expect(reroll(st, R)).toBe(true);
    expect(st.hand!.cards.length).toBeLessThanOrEqual(n);
    expect(st.hand!.cards.filter((c) => c.kind === 'urgent').map((c) => c.uid)).toEqual(urgent);
    expect(reroll(st, R)).toBe(false);
    for (const k of ['route', 'coord', 'speed']) st.manager.xp[k] = 100;
    expect(competenceLevel(st, 'schedule', R)).toBeGreaterThanOrEqual(H.reroll.scheduleLevel);
    expect(rerollLimit(st, R)).toBe(H.reroll.base + H.reroll.bonus);
    expect(rerollsLeft(st, R)).toBe(1);
    expect(reroll(st, R)).toBe(true);
  });
});

describe('칸 → 업무', () => {
  it('빈 칸 = 연습 맡기기, 칸마다 4시간, 카드는 손패에서 빠짐', () => {
    const st = fresh(4);
    const c = st.hand!.cards[0]!;
    placeCard(st, 'pm', c.uid, R);
    const skills = st.members.map((m) => m.skills.vocal + m.skills.dance + m.skills.rap);
    startHandDay(st, R);
    expect(st.running!.order.task).toBe('practice_group');
    expect(st.running!.order.slot).toBe('am');
    expect(st.running!.endsAt - st.running!.startedAt).toBe(H.slotMinutes.am);
    expect(st.queue[0]?.card ?? st.hand!.played.pm?.uid).toBe(c.uid);
    expect(st.hand!.cards.some((x) => x.uid === c.uid)).toBe(false);
    for (let g = 0; g < 20 && st.phase === 'running'; g++) { finishAll(st, R); slotTakenByIncident(st, R); answerBlocking(st); }
    expect(st.processed.some((id) => id.startsWith(`d${st.day}:practice_group.`))).toBe(true);
    expect(st.processed.some((id) => id.startsWith(`d${st.day}:${c.task}.`))).toBe(true);
    st.members.forEach((m, i) => expect(m.skills.vocal + m.skills.dance + m.skills.rap).toBeGreaterThan(skills[i]!));
  });

  it('쉬게 하기 방향: 숙소 = 모두 조금 · 한 명 = 그 멤버 크게 + 다른 쪽 크랙 · 외출 = 멘탈 + 잔고 − · 매니저 개인 기력 변화 없음', () => {
    const base = fresh(8);
    for (const m of base.members) { m.state.stamina = 40; m.state.mental = 40; }
    const play = (pick: Parameters<typeof placeFixed>[2]) => {
      const st = deserialize(serialize(base));
      placeFixed(st, 'am', pick);
      if (pick.type === 'rest' && pick.approach === 'one') setApproach(st, 'am', 'one', R, st.members[0]!.id);
      placeFixed(st, 'pm', { type: 'rest', approach: 'dorm', member: null });
      startHandDay(st, R);
      finishAll(st, R); // 판정 없는 칸이라 끝까지
      return st;
    };
    const dorm = play({ type: 'rest', approach: 'dorm', member: null });
    const one = play({ type: 'rest', approach: 'one', member: null });
    const out = play({ type: 'rest', approach: 'out', member: null });
    const [a, b] = [base.members[0]!.id, base.members[1]!.id];
    const stam = (st: GameState, i: number) => st.members[i]!.state.stamina;
    expect(stam(dorm, 1)).toBeGreaterThan(40);
    expect(stam(one, 0)).toBeGreaterThan(stam(dorm, 0));
    expect(stam(one, 1)).toBeLessThan(stam(dorm, 1));
    expect(one.rel.pairs[pairKey(a, b)]!.crack).toBeGreaterThan(base.rel.pairs[pairKey(a, b)]!.crack);
    expect(one.rel.mgr[a]!.rapport).toBeGreaterThan(base.rel.mgr[a]!.rapport);
    expect(out.members[1]!.state.mental).toBeGreaterThan(dorm.members[1]!.state.mental);
    expect(out.company.balance).toBeLessThan(dorm.company.balance);
    expect(dorm.company.balance).toBe(base.company.balance);
    for (const st of [dorm, one, out]) expect(st.manager).toEqual(base.manager); // 쉬게 하기는 매니저 값을 건드리지 않음(기력 회복 폐지)
  });

  it('데뷔 뒤 외출은 가끔 목격담(여론 −)', () => {
    let hits = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const st = fresh(seed);
      st.company.debutDay = 0;
      placeFixed(st, 'am', { type: 'rest', approach: 'out', member: null });
      const op = st.group.opinion;
      startHandDay(st, R);
      finishAll(st, R);
      if (st.group.opinion < op) hits++;
    }
    expect(hits).toBeGreaterThan(0);
    expect(hits).toBeLessThan(40);
  });
});

describe('미룬 급한 일', () => {
  it('시한이 지나도 아직 선 너머면 그 사건이 열림', () => {
    const st = fresh(6);
    st.hand!.cards = [];
    const m = st.members[1]!;
    m.state.stamina = 26;
    const c = drawCards(st, 1, R)[0]!;
    expect(c.kind).toBe('urgent');
    st.day = c.expires + 1;
    m.state.stamina = 26;
    st.cooldown = {};
    const note = ensureHand(st, R);
    expect(note.lines.some((l) => l.includes('미뤘다'))).toBe(true);
    expect(st.incidents.some((i) => i.id === 'sick' && i.members[0] === m.id && i.status === 'open')).toBe(true);
  });

  it('그사이 회복했으면 사건은 안 열림', () => {
    const st = fresh(6);
    st.hand!.cards = [];
    const m = st.members[1]!;
    m.state.stamina = 26;
    const c = drawCards(st, 1, R)[0]!;
    st.day = c.expires + 1;
    m.state.stamina = 90;
    ensureHand(st, R);
    expect(st.incidents.some((i) => i.id === 'sick' && i.members[0] === m.id)).toBe(false);
  });
});

describe('저장 · 결정성 · 숨김', () => {
  it('저장 → 불러오기 뒤 같은 고르기 → 같은 결과', () => {
    const a = fresh(21);
    for (let d = 0; d < 3; d++) { runDay(a); nextMorning(a); }
    const b = deserialize(serialize(a));
    for (const st of [a, b]) {
      const c = st.hand!.cards[0];
      if (c) placeCard(st, 'am', c.uid, R);
      placeFixed(st, 'pm', { type: 'rest', approach: 'out', member: null });
      runDay(st); nextMorning(st); runDay(st); nextMorning(st);
    }
    expect(serialize(b)).toBe(serialize(a));
  });

  it('옛 4판 저장(손패 칸 없음)도 읽고 이어서 손패를 받음', () => {
    const st = newGame(3, ids, R, F);
    const old = JSON.parse(serialize(st));
    delete old.hand;
    const back = deserialize(JSON.stringify(old));
    expect(() => ensureHand(back, R)).not.toThrow();
    expect(back.hand!.cards.length).toBe(H.draw.firstDay);
  });

  it('카드 이유 글에 숫자 · 숨김 값 이름이 없음', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const st = fresh(seed);
      st.members[0]!.state.stamina = 25;
      st.members[1]!.state.mental = 35;
      for (let d = 0; d < 4; d++) { drawCards(st, 3, R); runDay(st); nextMorning(st); }
      for (const c of st.hand!.cards) {
        expect(c.reason).not.toMatch(/[0-9]/);
        expect(c.reason).not.toMatch(/포텐|기질|화법|라포|가드|크랙|콤비|배틀|로열|케미|성향/);
        expect(c.reason).not.toMatch(/\{|\}/);
      }
    }
  });
});
