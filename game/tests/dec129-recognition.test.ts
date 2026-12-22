// DEC-129 ③ 인지도가 여는 문 · 단골 등급 · 홈 「다음 문」 막대. 옛 저장은 지금 인기에서 단계를 읽음.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { drawCards, handOf } from '../src/core/hand';
import type { GameState } from '../src/core/model';
import { Rng } from '../src/core/rng';
import { clientLevel, clientWeight, doorBar, nextDoor, noteClient, noteTier, payMult, tierId, tierNow } from '../src/core/recognition-state';
import { deserialize, serialize } from '../src/core/save';
import { SAVE_VERSION } from '../src/core/model';
import { approachLock, approachOf, approachOpen, previewEffects, resolveTask, taskDef } from '../src/core/tasks';
import { act, newStoryGame } from '../src/game';

const G = R.recognition.gates;
const at = (id: string) => G.find((g) => g.id === id)!.at;
const newSave = (seed = 7): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  st.company.debutDay = 0; // 데뷔한 팀(돈 · 카드 배수는 데뷔 뒤부터)
  return st;
};
const balanceHi = (st: GameState, task: string, appr: string): number => {
  const def = taskDef(task)!;
  return previewEffects(st, def, approachOf(def, appr)!, R).effects.find((e) => e.key === 'balance')!.hi;
};
const seen = (st: GameState, days = 60): Set<string> => {
  const out = new Set<string>();
  for (let i = 0; i < days; i++) { handOf(st).cards = []; for (const c of drawCards(st, 5, R, { allowUrgent: false })) out.add(c.task); }
  return out;
};

describe('1. 단계표(규칙)', () => {
  it('값은 가안 + 출처 DEC-129 ③, 단계는 낮음 → 아주 높음 4개로 점점 오름', () => {
    const raw = JSON.parse(JSON.stringify(R.recognition.gates)) as { id: string; at: number; pay: number }[];
    expect(raw.map((g) => g.id)).toEqual(['low', 'mid', 'high', 'top']);
    for (let i = 1; i < raw.length; i++) { expect(raw[i]!.at).toBeGreaterThan(raw[i - 1]!.at); expect(raw[i]!.pay).toBeGreaterThanOrEqual(raw[i - 1]!.pay); }
    expect(raw[0]!.pay).toBe(1);
  });
  it('인기로 단계를 읽음', () => {
    const st = newSave();
    for (const g of G) { st.group.popularity = g.at; expect(tierId(st, R)).toBe(g.id); }
    st.group.popularity = at('mid') - 0.1;
    expect(tierId(st, R)).toBe('low');
  });
});

describe('2. 문이 카드 · 방식을 잠금', () => {
  it('섭외 미팅 「방송 출연을 노린다」는 중간 문부터(작은 행사는 늘 열림)', () => {
    const st = newSave();
    const def = taskDef('ext_meeting')!;
    st.group.popularity = 0;
    expect(approachOpen(st, approachOf(def, 'small')!, R)).toBe(true);
    expect(approachOpen(st, approachOf(def, 'tv')!, R)).toBe(false);
    expect(approachLock(st, approachOf(def, 'tv')!, R)).not.toBe('');
    st.group.popularity = at('mid');
    expect(approachOpen(st, approachOf(def, 'tv')!, R)).toBe(true);
  });
  it('데뷔 준비 중에는 방식이 안 잠김(데뷔 평가 인기 기준을 채우는 길)', () => {
    const st = newSave(); st.company.debutDay = 999; st.day = 1; st.group.popularity = 0;
    expect(approachOpen(st, approachOf(taskDef('ext_meeting')!, 'tv')!, R)).toBe(true);
  });
  it('콘서트 카드: 소극장 방식은 높음, 체육관 · 투어는 아주 높음에서 열림', () => {
    const st = newSave();
    const def = taskDef('concert_door')!;
    st.group.popularity = at('mid');
    expect(approachOpen(st, approachOf(def, 'hall')!, R)).toBe(false);
    st.group.popularity = at('high');
    expect(approachOpen(st, approachOf(def, 'hall')!, R)).toBe(true);
    expect(approachOpen(st, approachOf(def, 'arena')!, R)).toBe(false);
    st.group.popularity = at('top');
    expect(approachOpen(st, approachOf(def, 'arena')!, R)).toBe(true);
  });
  it('손패에 큰 일은 문이 열린 뒤에만 옴(낮음 → 작은 광고 · 큰 광고 · 콘서트 · 해외 없음)', () => {
    const low = newSave(); low.group.popularity = 0;
    const s0 = seen(low);
    for (const t of ['ad_small', 'fan_meeting', 'variety_solo', 'ad_big', 'concert_door', 'overseas_offer']) expect(s0.has(t), t).toBe(false);
    const mid = newSave(); mid.group.popularity = at('mid');
    const s1 = seen(mid);
    expect(s1.has('ad_small')).toBe(true);
    expect(s1.has('ad_big')).toBe(false);
    expect(s1.has('overseas_offer')).toBe(false);
    const top = newSave(); top.group.popularity = 100;
    const s2 = seen(top);
    for (const t of ['ad_big', 'variety_solo', 'concert_door', 'overseas_offer']) expect(s2.has(t), t).toBe(true);
  });
  it('한 번 연 문은 인기가 내려가도 닫히지 않음(저장 칸 best)', () => {
    const st = newSave();
    st.group.popularity = at('high');
    expect(noteTier(st, R)).toEqual(['mid', 'high']);
    st.group.popularity = 0;
    expect(tierId(st, R)).toBe('high');
    expect(noteTier(st, R)).toEqual([]);
  });
});

describe('3. 보수가 문 단계를 따름', () => {
  it('큰 광고 보수: 높음 · 아주 높음 문이 낮음보다 큼(데뷔 뒤)', () => {
    const st = newSave();
    st.group.popularity = 0;
    const lo = balanceHi(st, 'ad_big', 'fit');
    st.group.popularity = at('high');
    const hi = balanceHi(st, 'ad_big', 'fit');
    st.group.popularity = 100;
    const top = balanceHi(st, 'ad_big', 'fit');
    expect(hi).toBeGreaterThan(lo);
    expect(top).toBeGreaterThan(hi);
    expect(hi / lo).toBeCloseTo(G.find((g) => g.id === 'high')!.pay, 1);
  });
  it('데뷔 전에는 단계 배수가 없음 · 돈 버는 일이 아니면 배수 없음', () => {
    const st = newSave(); st.company.debutDay = 999; st.day = 1; st.group.popularity = 100;
    expect(payMult(st, R, 'ext_meeting')).toBe(1);
    st.company.debutDay = 0;
    expect(payMult(st, R, 'ext_meeting')).toBeGreaterThan(1);
    expect(payMult(st, R, 'practice_group')).toBe(1);
  });
  it('실제로 마친 결과의 잔고 변화도 같은 배수(비용은 그대로)', () => {
    const st = newSave();
    const order = { uid: 'x', task: 'ad_big', approach: 'fit', members: [] as string[] };
    const sum = (s: GameState, seed: number) => {
      const r = resolveTask(s, order, 600, new Rng(seed), R);
      return { grade: r.roll.grade, by: r.event.deltas.filter((d) => d.kind === 'company' && d.key === 'balance').reduce((a, d) => a + (d as { by: number }).by, 0) };
    };
    st.group.popularity = 0;
    const a = sum(st, 11);
    const st2 = newSave(); st2.group.popularity = 100;
    const b = sum(st2, 11);
    expect(a.grade).toBe(b.grade);
    expect(b.by).toBeGreaterThan(a.by);
  });
});

describe('4. 단골 등급', () => {
  it('같은 일을 성공으로 여러 번 하면 등급이 오르고 보수가 조금 오르며 섭외가 먼저 옴', () => {
    const st = newSave(); st.group.popularity = 0;
    const lv = R.recognition.clients.levels;
    expect(clientLevel(st, R, 'ext_meeting')).toBe(0);
    const base = payMult(st, R, 'ext_meeting'), w0 = clientWeight(st, R, 'ext_meeting');
    for (let i = 0; i < lv[0]!; i++) noteClient(st, R, 'ext_meeting');
    expect(clientLevel(st, R, 'ext_meeting')).toBe(1);
    expect(payMult(st, R, 'ext_meeting')).toBeGreaterThan(base);
    expect(payMult(st, R, 'ext_meeting')).toBeLessThan(base * 1.2); // 조금만
    expect(clientWeight(st, R, 'ext_meeting')).toBeGreaterThan(w0);
    for (let i = lv[0]!; i < lv[2]!; i++) noteClient(st, R, 'ext_meeting');
    expect(clientLevel(st, R, 'ext_meeting')).toBe(3);
    expect(clientLevel(st, R, 'ad_big')).toBe(0); // 다른 업체는 그대로
  });
  it('돈 버는 일이 아니면 셈하지 않음 · 마친 업무가 성공일 때만 셈', () => {
    const st = newSave();
    noteClient(st, R, 'practice_group');
    expect(st.recog?.clients['practice_group']).toBeUndefined();
    let done = 0;
    for (let seed = 1; seed < 80 && done < 2; seed++) {
      const before = st.recog?.clients['ext_meeting'] ?? 0;
      const r = resolveTask(st, { uid: `u${seed}`, task: 'ext_meeting', approach: 'small', members: [] }, 600, new Rng(seed), R);
      const good = r.roll.grade === 'great' || r.roll.grade === 'success';
      expect(st.recog?.clients['ext_meeting'] ?? 0).toBe(before + (good ? 1 : 0));
      done += good ? 1 : 0;
    }
    expect(done).toBe(2);
  });
});

describe('5. 홈 「다음 문」 막대', () => {
  it('인기가 오를수록 칸이 차고, 다음 문 이름이 바뀌며, 모든 문이 열리면 없음', () => {
    const st = newSave();
    st.group.popularity = 0;
    const a = nextDoor(st, R)!;
    expect(a.key).toBe('variety');
    expect(a.filled).toBe(0);
    expect(doorBar(a)).toHaveLength(a.total);
    st.group.popularity = at('mid') - 1;
    const b = nextDoor(st, R)!;
    expect(b.key).toBe('variety');
    expect(b.filled).toBeGreaterThan(a.filled);
    expect(b.filled).toBeLessThan(b.total);
    st.group.popularity = at('mid');
    expect(nextDoor(st, R)!.key).toBe('bigad');
    st.group.popularity = at('high');
    expect(nextDoor(st, R)!.key).toBe('concert');
    st.group.popularity = at('top');
    expect(nextDoor(st, R)).toBeNull();
  });
  it('막대는 칸 글자만(숫자 · 숨김 값 없음)', () => {
    const st = newSave(); st.group.popularity = 37;
    expect(doorBar(nextDoor(st, R)!)).toMatch(/^[▮▯]+$/);
  });
});

describe('6. 저장', () => {
  it('저장 번호는 6 그대로 · 칸이 없는 옛 저장은 지금 인기에서 단계를 읽음', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(25);
    const st = newSave();
    st.group.popularity = at('high') + 3;
    delete (st as { recog?: unknown }).recog;
    const back = deserialize(serialize(st));
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.recog).toBeUndefined();
    expect(tierId(back, R)).toBe('high');
    expect(tierNow(back, R)).toBe(2);
    expect(clientLevel(back, R, 'ext_meeting')).toBe(0);
    expect(nextDoor(back, R)!.key).toBe('concert');
  });
  it('저장 칸(단골 · 연 문)은 저장 → 불러오기 뒤에도 그대로', () => {
    const st = newSave(); st.group.popularity = at('mid');
    noteTier(st, R);
    for (let i = 0; i < R.recognition.clients.levels[1]!; i++) noteClient(st, R, 'ad_small');
    const back = deserialize(serialize(st));
    expect(back.recog).toEqual(st.recog);
    expect(clientLevel(back, R, 'ad_small')).toBe(2);
  });
});
