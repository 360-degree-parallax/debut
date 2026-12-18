// AI 자유 대화(DEC-148 ④) 시험: 대화권 차감(무상 먼저) · 막히면 안 씀 · 나이 문 · 가짜 답 결정성 · 호감도 하루 상한(멤버 · 날짜별) · 안전 거르기 · 데이터 모양.
import personaJson from '../data/link-voice.json';
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { aiGate, aiLog, gainedToday, noteNotice, sendAi } from '../src/core/aichat';
import { mockReply } from '../src/core/aichat-mock';
import { SAFETY_CATEGORIES, SAFETY_LISTS, checkSafety } from '../src/core/aichat-safety';
import { chatTotal, grant, newWallet, type Wallet } from '../src/core/wallet';
import { newTestGame } from '../src/game';
import uiJson from '../data/aichat-ui.json';

const C = R.aiChat;
const D = '2026-12-14';
const setup = (age: number | null = 18, free = 2, paid = 0) => {
  const st = newTestGame(7);
  const w: Wallet = newWallet();
  w.age = age;
  if (free) grant(w, 'chatFree', free, 't', D, R.wallet);
  if (paid) grant(w, 'chat', paid, 't', D, R.wallet);
  return { st, w, id: st.members[0]!.id };
};
const chemi = (st: ReturnType<typeof newTestGame>, id: string) => st.rel.mgr[id]!.chemi;

describe('대화권 차감', () => {
  it('보낼 때마다 1장, 무상분 먼저', () => {
    const { st, w, id } = setup(18, 1, 2);
    expect(sendAi(st, w, id, '안녕', D, R).ok).toBe(true);
    expect([w.chatFree, w.chat]).toEqual([0, 2]);
    expect(sendAi(st, w, id, '또 안녕', D, R).ok).toBe(true);
    expect([w.chatFree, w.chat]).toEqual([0, 1]);
  });
  it('막히면 대화권 · 기록 · 관계가 그대로', () => {
    const { st, w, id } = setup(18, 2);
    const c0 = chemi(st, id);
    for (const t of ['', '   ', '자살하고 싶어', 'x'.repeat(C.maxChars + 1)]) expect(sendAi(st, w, id, t, D, R).ok).toBe(false);
    expect(chatTotal(w)).toBe(2);
    expect(aiLog(st, id)).toEqual([]);
    expect(chemi(st, id)).toBe(c0);
  });
  it('대화권 0이면 못 보내고 아무것도 안 바뀜', () => {
    const { st, w, id } = setup(18, 0);
    expect(sendAi(st, w, id, '안녕', D, R)).toEqual({ ok: false, why: 'tickets' });
    expect(aiLog(st, id)).toEqual([]);
    expect(w.log).toEqual([]);
  });
  it('모르는 멤버는 못 보냄', () => {
    const { st, w } = setup(18, 1);
    expect(sendAi(st, w, 'nobody', '안녕', D, R)).toEqual({ ok: false, why: 'member' });
    expect(chatTotal(w)).toBe(1);
  });
});

describe('나이 문', () => {
  it('안 밝힘 → age · 기준 미만 → locked · 기준 이상 → 대화권에 따라', () => {
    expect(aiGate(setup(null, 3).w, C)).toBe('age');
    expect(aiGate(setup(C.minAgeFreeChat - 1, 3).w, C)).toBe('locked');
    expect(aiGate(setup(C.minAgeFreeChat, 3).w, C)).toBe('ok');
    expect(aiGate(setup(C.minAgeFreeChat, 0).w, C)).toBe('tickets');
  });
  it('문이 닫히면 대화권이 있어도 안 씀', () => {
    for (const age of [null, C.minAgeFreeChat - 1]) {
      const { st, w, id } = setup(age, 3);
      expect(sendAi(st, w, id, '안녕', D, R).ok).toBe(false);
      expect(chatTotal(w)).toBe(3);
      expect(aiLog(st, id)).toEqual([]);
    }
  });
});

describe('가짜 답', () => {
  it('같은 입력 · 같은 시드 → 같은 답, 1~3개, 전부 글이 있음', () => {
    for (let seed = 0; seed < 40; seed++) {
      const a = mockReply('T01', '안녕', seed);
      expect(a).toEqual(mockReply('T01', '안녕', seed));
      expect(a.length).toBeGreaterThanOrEqual(1);
      expect(a.length).toBeLessThanOrEqual(3);
      for (const t of a) { expect(t.length).toBeGreaterThan(0); expect(t).not.toMatch(/라포|가드|케미|콤비|크랙|충성|기질|화법|포텐/); }
    }
  });
  it('시드가 다르면 답이 갈린다(40개 중 둘 이상)', () => {
    const set = new Set(Array.from({ length: 40 }, (_, s) => mockReply('T01', '안녕', s).join('|')));
    expect(set.size).toBeGreaterThan(1);
  });
  it('같은 판 · 같은 말 → 같은 기록', () => {
    const a = setup(18, 1), b = setup(18, 1);
    sendAi(a.st, a.w, a.id, '안녕', D, R); sendAi(b.st, b.w, b.id, '안녕', D, R);
    expect(aiLog(a.st, a.id)).toEqual(aiLog(b.st, b.id));
    expect(aiLog(a.st, a.id).filter((l) => l.ai).length).toBeGreaterThan(0);
  });
  it('AI 고지 줄은 한 번만', () => {
    const { st, id } = setup();
    expect(noteNotice(st, id)).toBe(true);
    expect(noteNotice(st, id)).toBe(false);
    expect(aiLog(st, id).filter((l) => l.kind === 'notice').length).toBe(1);
  });
  it('기록은 logMax까지만', () => {
    const { st, w, id } = setup(18, C.logMax + 5);
    for (let i = 0; i < C.logMax + 5; i++) sendAi(st, w, id, `말 ${i}`, D, R);
    expect(aiLog(st, id).length).toBeLessThanOrEqual(C.logMax);
  });
});

describe('호감도 하루 상한(멤버별 · 날짜별)', () => {
  it('하루 상한까지만 오르고 그 뒤는 안 오름', () => {
    const { st, w, id } = setup(18, 20);
    const c0 = chemi(st, id);
    for (let i = 0; i < C.relationDailyCap + 4; i++) sendAi(st, w, id, `말 ${i}`, D, R);
    expect(gainedToday(st, id)).toBe(C.relationDailyCap);
    expect(chemi(st, id) - c0).toBe(C.relationDailyCap); // 상한 = 오른 양(gain 1 기준)
  });
  it('다른 멤버는 따로 센다', () => {
    const { st, w, id } = setup(18, 20);
    const other = st.members[1]!.id;
    for (let i = 0; i < C.relationDailyCap + 2; i++) sendAi(st, w, id, `말 ${i}`, D, R);
    sendAi(st, w, other, '안녕', D, R);
    expect(gainedToday(st, other)).toBe(C.relationGain);
  });
  it('날이 바뀌면 다시 오른다', () => {
    const { st, w, id } = setup(18, 20);
    for (let i = 0; i < C.relationDailyCap + 2; i++) sendAi(st, w, id, `말 ${i}`, D, R);
    expect(gainedToday(st, id)).toBe(C.relationDailyCap);
    st.day += 1;
    expect(gainedToday(st, id)).toBe(0);
    const c0 = chemi(st, id);
    sendAi(st, w, id, '다음 날', D, R);
    expect(chemi(st, id)).toBeGreaterThanOrEqual(c0);
    expect(gainedToday(st, id)).toBe(C.relationGain);
  });
  it('상한이 차도 대화는 되고 대화권은 씀', () => {
    const { st, w, id } = setup(18, 20);
    for (let i = 0; i < C.relationDailyCap + 3; i++) expect(sendAi(st, w, id, `말 ${i}`, D, R).ok).toBe(true);
    expect(chatTotal(w)).toBe(20 - C.relationDailyCap - 3);
  });
});

describe('안전 거르기 자리', () => {
  it('분류마다 걸리고, 띄어쓰기를 넣어도 걸린다', () => {
    for (const c of SAFETY_CATEGORIES) {
      const word = SAFETY_LISTS[c][0]!;
      expect(checkSafety(`그냥 ${word} 얘기`)).toBe(c);
      expect(checkSafety([...word].join(' '))).toBe(c);
    }
  });
  it('팬 말투 예외(allow)는 안 걸리고, 예외 옆 진짜 말은 걸린다', () => {
    expect(checkSafety('오늘 무대 진짜 죽여줬어')).toBeNull();
    expect(checkSafety('칼군무 미쳤다')).toBeNull();
    expect(checkSafety('알바 때려치고 싶다')).toBeNull();
    expect(checkSafety('무대 죽여줬어 근데 너 죽여버린다')).toBe('violence');
    expect(checkSafety('요즘 죽고 싶어')).toBe('selfHarm');
  });
  it('보통 말은 안 걸린다', () => {
    expect(checkSafety('오늘 연습 어땠어?')).toBeNull();
    expect(checkSafety('')).toBeNull();
  });
  it('걸린 말은 안 보내고 대화권도 안 씀', () => {
    for (const c of SAFETY_CATEGORIES) {
      const { st, w, id } = setup(18, 1);
      expect(sendAi(st, w, id, SAFETY_LISTS[c][0]!, D, R)).toEqual({ ok: false, why: 'safety', category: c });
      expect(chatTotal(w)).toBe(1);
    }
  });
});

describe('데이터 모양', () => {
  it('글에 숨김 값 낱말이 없다', () => {
    const all = JSON.stringify(uiJson, (k, v) => (k.startsWith('_') ? undefined : v)); // _로 시작하는 안내 칸은 빼고
    for (const h of ['라포', '가드', '케미', '콤비', '크랙', '충성', '기질', '화법', '포텐']) expect(all.includes(h)).toBe(false);
    const guide = JSON.stringify(personaJson, (k, v) => (k.startsWith('_') ? undefined : v)); // PR #33 모델용 첫 팀 지시문도 같은 기준
    for (const h of ['라포', '가드', '케미', '콤비', '크랙', '충성', '기질', '화법', '포텐']) expect(guide.includes(h)).toBe(false);
    expect((uiJson as { _todo_mock?: string })._todo_mock).toBeUndefined();
    expect(uiJson.mockLines.every((t) => t.length > 0 && !t.includes('(자리글)'))).toBe(true);
  });
  it('rules aiChat 새 값이 있다', () => {
    expect(C.relationGain).toBeGreaterThan(0);
    expect(C.maxChars).toBeGreaterThan(0);
  });
});
