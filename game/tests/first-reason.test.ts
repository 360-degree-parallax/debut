// 먼저 연락하기 「말 걸 이유」(DEC-244) · 프로필 카드의 다섯 단계(DEC-242).
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { CHAT, ensureChat, firstLeft, firstText, sendFirst } from '../src/core/chat';
import { firstReason, reasonOrder, reasonPick } from '../src/core/first-reason';
import { firstChoices } from '../src/core/hint';
import { savedName, savedNameAt } from '../src/core/link-status';
import type { GameState } from '../src/core/model';
import { newTestGame } from '../src/game';

const open = (seed: number): GameState => {
  const st = newTestGame(seed);
  st.day = 9; // 화요일
  ensureChat(st);
  for (const t of st.chat!.threads) t.status = 'done';
  for (const i of st.incidents) i.status = 'done';
  return st;
};
const studio = (st: GameState, receipts: { day: number; task: string; approach?: string; members?: string[] }[]) => {
  st.studio = { week: Math.floor(st.day / 7), day: st.day, jobs: [], calendar: {}, afternoons: {},
    receipts: receipts.map((r, i) => ({ id: `r${i}`, members: [], title: '', parallel: {}, minutes: 60, grade: 'success', note: '', ...r })) } as unknown as GameState['studio'];
};

describe('말 걸 이유', () => {
  it('기록이 없으면 사실만 말함', () => {
    const st = open(3), id = st.members[0]!.id;
    expect(firstReason(st, id, 'hi', R)).toEqual({ when: '오늘', text: '아직 인사를 안 했어요' });
    expect(firstReason(st, id, 'yesterday', R)).toEqual({ when: '어제', text: '어제 하루가 지났어요' });
    expect(firstReason(st, id, 'praise', R)).toEqual({ when: '요즘', text: '연습을 지켜봤어요' });
    expect(firstReason(st, id, 'plan', R)).toEqual({ when: '다음 주', text: '다음 주를 준비하고 있어요' });
  });
  it('어제 한 활동은 앞의 것 · 조사는 받침에 맞춤', () => {
    const st = open(3), id = st.members[0]!.id;
    studio(st, [{ day: st.day - 1, task: 'practice_group' }, { day: st.day - 1, task: 'rest_dorm' }]);
    expect(firstReason(st, id, 'yesterday', R)!.text).toBe('그룹 연습을 했어요');
    studio(st, [{ day: st.day - 1, task: 'care_talk', members: [id] }]);
    expect(firstReason(st, id, 'yesterday', R)!.text).toBe('개인 면담을 했어요');
    studio(st, [{ day: st.day, task: 'train_solo', members: [id] }]);
    expect(firstReason(st, id, 'praise', R)).toEqual({ when: '이번 주', text: '개인 집중 연습을 했어요' });
    studio(st, [{ day: st.day - 1, task: 'train_solo', approach: 'dance', members: [id] }]);
    expect(firstReason(st, id, 'yesterday', R)!.text).toBe('댄스 연습을 했어요');
  });
  it('이번 주에 등급이 오른 공개 능력 · 지난주 것 · 지금과 다른 것은 안 씀', () => {
    const st = open(3), m = st.members[0]!, floors = R.notebook.skillGrade, scale = R.studio.pointScale;
    m.skills.vocal = floors.D / scale;
    const up = { event: 'e', day: st.day, minute: 0, task: 'train_solo', skill: 'vocal' as const, before: floors.E, after: floors.D };
    st.firstTakes = { [m.id]: { promotions: [up] } };
    expect(firstReason(st, m.id, 'praise', R)).toEqual({ when: '이번 주', text: '보컬이 E에서 D가 됐어요' });
    st.firstTakes = { [m.id]: { promotions: [{ ...up, day: st.day - 7 }] } };
    expect(firstReason(st, m.id, 'praise', R)!.text).toBe('연습을 지켜봤어요');
    st.firstTakes = { [m.id]: { promotions: [up] } };
    m.skills.vocal = floors.C / scale;
    expect(firstReason(st, m.id, 'praise', R)!.text).toBe('연습을 지켜봤어요');
  });
  it('이야기 판의 일정 줄은 보내는 말처럼 이번 주', () => {
    const st = open(3), id = st.members[0]!.id;
    studio(st, []);
    st.studio!.jobs = [{ task: 'care_talk', members: [id] } as never];
    expect(firstReason(st, id, 'plan', R)).toEqual({ when: '이번 주', text: '일정표에 개인 면담이 있어요' });
    expect(firstText(st, id, 'plan')).toContain('이번 주');
  });
  it('때 순으로 놓고 전화는 빼며, 처음 펴는 줄은 가장 최근의 실제 일', () => {
    const kinds = ['call', 'plan', 'hi', 'praise', 'yesterday', 'status_ask'].map((id) => ({ id }));
    expect(reasonOrder(kinds).map((k) => k.id)).toEqual(['hi', 'status_ask', 'yesterday', 'praise', 'plan']);
    expect(reasonPick(['hi', 'status_ask', 'yesterday'])).toBe('status_ask');
    expect(reasonPick(['hi', 'yesterday', 'praise'])).toBe('yesterday');
    expect(reasonPick(['hi', 'praise', 'plan'])).toBe('praise');
    expect(reasonPick(['hi', 'plan'])).toBe('hi');
    expect(reasonPick([])).toBeUndefined();
  });
});

describe('보내기는 전과 같음', () => {
  it('보여 준 말이 그대로 나가고 남은 횟수가 하나 줄어듦', () => {
    for (const kind of ['hi', 'praise', 'yesterday', 'plan']) {
      const st = open(5), id = st.members[0]!.id;
      expect(firstChoices(st, id, R)!.kinds.some((k) => k.id === kind)).toBe(true);
      const shown = firstText(st, id, kind);
      const left = firstLeft(st, R);
      const t = sendFirst(st, id, kind, R)!;
      expect(t.lines.find((l) => l.from === 'manager')!.text).toBe(shown);
      expect(firstLeft(st, R)).toBe(left - 1);
    }
  });
});

describe('프로필 카드의 다섯 단계', () => {
  it('지나온 단계에 저장돼 있던 이름 · 지금 단계는 savedName과 같음', () => {
    const st = open(5), list = CHAT.profiles.relStages.list;
    expect(list.map((d) => d.name)).toEqual(['낯선 사이', '아는 사이', '익숙한 사이', '믿는 사이', '한 팀']);
    for (const m of st.members) {
      const names = list.map((d, i) => savedNameAt(st, m.id, i, d.saved, R));
      expect(names).toHaveLength(5);
      const stage = list.findIndex((_, i) => names[i] === savedName(st, m.id, list[i]!.saved, R));
      expect(stage).toBeGreaterThanOrEqual(0);
      if (m.id !== 'T20') expect(names).toEqual(list.map((d) => d.saved));
    }
  });
});
