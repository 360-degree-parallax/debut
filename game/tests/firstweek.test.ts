// 첫 7일 대화형 튜토리얼(DEC-100 · Codex 대본, core/firstweek.ts): 일차 순서 · 분기 조건 · 저장 · 건너뛰기 · 빨리 감기 · 난수 없음.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { FW, fwConds, fwMark, fwPick, fwResolve, fwSeen, waitingRoom } from '../src/core/firstweek';
import { ensureChat } from '../src/core/chat';
import type { ChatThread } from '../src/core/chat-model';
import type { GameState, HandCard } from '../src/core/model';
import { SAVE_VERSION } from '../src/core/model';
import { OPENING_TEXT, openWeekReport, openingScene } from '../src/core/opening';
import { deserialize, serialize } from '../src/core/save';
import { removeMember } from '../src/core/setup';
import { act, guideToday, newStoryGame, newTestGame } from '../src/game';
import { feedBadge } from '../src/core/feed';

/** 셀렉 전(프롤로그 마침). */
function atSelect(seed = 5): GameState {
  const st = newStoryGame(seed, 'select');
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  return st;
}
/** 셀렉 확정까지(0일 아침, 팀 소개 카드). */
function confirmed(seed = 5): GameState {
  const st = atSelect(seed);
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) act.togglePick(st, c.member.id);
  expect(act.confirmTeam(st)).toBeNull();
  return st;
}
/** 급한 사건 · 전화 · 열린 창을 치우고 한 날을 넘김(대화 시험이 사건 우선순위에 안 걸리게). */
function clear(st: GameState) {
  for (const i of st.incidents) if (i.status === 'open') i.status = 'done';
  if (st.chat) st.chat.call = null;
}
function toDay(st: GameState, d: number): GameState {
  while (st.day < d) { clear(st); st.phase = 'night'; act.endDay(st); }
  clear(st);
  return st;
}
/** 아침 d일: 손패까지 받은 상태. */
const morning = (d: number, seed = 5) => toDay(confirmed(seed), d);
const hash = (st: GameState) => JSON.stringify(st);
const card = (st: GameState, task: string, kind: HandCard['kind'] = 'chance', expires = st.day + 1): HandCard => {
  const c: HandCard = { uid: `t.${task}.${st.hand!.cards.length}`, kind, task, approach: null, members: [st.members[0]!.id], reason: '시험', need: null, day: st.day, expires };
  st.hand!.cards.push(c);
  return c;
};
const only = (st: GameState, keep: (c: HandCard) => boolean) => { st.hand!.cards = st.hand!.cards.filter(keep); };
const view = (st: GameState) => fwPick(st, R)!;
const thread = (st: GameState, p: Partial<ChatThread>): ChatThread => {
  const ch = ensureChat(st);
  const t: ChatThread = { id: `t.${ch.threads.length}`, kind: 'member', room: st.members[0]!.id, tpl: 'x', members: [], at: 0, lines: [], turn: 0, status: 'wait', read: false, chosen: [], vars: {}, ...p };
  ch.threads.push(t);
  return t;
};

describe('글 데이터', () => {
  it('장면 일곱 개 · day 0~6 · 이름은 역할만', () => {
    expect(FW.scenes.map((s) => s.id)).toEqual(['day1-intake', 'day2-schedule', 'day3-approach', 'day4-link', 'day5-social', 'day6-casting', 'day7-report']);
    expect(FW.scenes.map((s) => s.day)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    for (const sc of FW.scenes) for (const v of sc.variants) {
      expect(v.lines.length).toBeGreaterThan(0);
      expect(v.actions.length).toBeGreaterThan(0);
      for (const l of v.lines) expect(Object.keys(FW.roles)).toContain(l.who);
    }
    expect(Object.values(FW.roles)).toEqual(['대표', '트레이너', '선배 매니저', '매니저', '멤버']);
  });
  it('대표 성향 이름 · 숨김 값은 대화에 안 나온다', () => {
    const all = JSON.stringify(FW.scenes);
    for (const w of ['실리', '인정', '명분', '신임', '기질', '화법', '포텐', '라포']) expect(all).not.toContain(w);
  });
});

describe('일차 순서', () => {
  it('셀렉 → 확정 → DAY 2~7 장면이 날에 맞게 뜬다', () => {
    const st = atSelect();
    expect(view(st).key).toBe('day1-intake.intake');
    expect(view(st).modal).toBe(false);
    for (const c of st.opening!.select!.cands.slice(0, 5)) act.togglePick(st, c.member.id);
    act.confirmTeam(st);
    expect(view(st).key).toBe('day1-intake.confirmed');
    fwMark(st, 'day1-intake.confirmed');
    const want = ['day2-schedule', 'day3-approach', 'day4-link', 'day5-social', 'day6-casting'];
    for (let d = 1; d <= 5; d++) {
      toDay(st, d);
      const v = fwPick(st, R);
      expect(v?.scene, `day ${d}`).toBe(want[d - 1]);
      fwMark(st, v!.key);
      expect(fwPick(st, R)).toBeNull(); // 하루에 한 장면
    }
    toDay(st, 6);
    expect(openWeekReport(st)).not.toBeNull();
    expect(view(st).key).toBe('day7-report.open');
  });
  it('프롤로그 · 연습생기가 끝난 판 · 일반 시험 판에서는 안 뜬다', () => {
    expect(fwPick(newStoryGame(3, 'select'), R)).toBeNull(); // 프롤로그
    expect(fwPick(newTestGame(3), R)).toBeNull(); // opening 없음
    const st = morning(1);
    st.opening!.stage = 'done';
    expect(fwPick(st, R)).toBeNull();
  });
});

describe('분기 조건 — 기존 상태만 읽는다', () => {
  it('DAY 2: 오늘 칸에 안 놓은 촬영 제안이 있으면 촬영 분기, 없거나 칸에 놓았으면 기본', () => {
    const st = morning(1);
    only(st, (c) => c.kind !== 'chance'); // 다른 기회 카드도 치움(마감 임박 제안과 섞이지 않게)
    expect(view(st).variant).toBe('default');
    expect(view(st).actions.map((a) => a.go)).toEqual(['today']);
    const c = card(st, 'field_shoot', 'chance', st.day + 5);
    const v = view(st);
    expect(v.variant).toBe('shoot');
    expect(v.lines).toHaveLength(3);
    expect(v.actions.map((a) => [a.label, a.go])).toEqual([['제안 확인하기', 'offer']]);
    expect(fwResolve(st, R, 'offer')).toEqual({ tab: 'today', room: null, focus: 'offer' });
    st.hand!.slots.am = { type: 'card', card: c.uid, approach: null }; // 이미 칸에 놓음 → 제안 아님
    expect(view(st).variant).toBe('default');
    expect(fwResolve(st, R, 'offer').focus).toBeNull(); // 눌러도 오늘 일정 기본
    card(st, 'field_shoot', 'chance', st.day - 1); // 기한이 지난 제안은 세지 않음
    expect(view(st).variant).toBe('default');
  });
  it('DAY 3: 합동 연습 카드가 있으면 방식 분기, 없으면 일반 예시 + 오늘 일정', () => {
    const st = morning(2);
    only(st, (c) => c.task !== 'train_joint');
    const g = view(st);
    expect(g.variant).toBe('general');
    expect(g.actions.map((a) => a.go)).toEqual(['today']);
    card(st, 'train_joint', 'grow');
    const j = view(st);
    expect(j.variant).toBe('joint');
    expect(j.lines.map((l) => l.role)).toEqual(['트레이너', '매니저', '트레이너']);
    expect(j.actions[0]).toMatchObject({ label: '업무 방식 보기', go: 'approach' });
    expect(fwResolve(st, R, 'approach').focus).toBe('approach');
    only(st, (c) => c.task !== 'train_joint');
    expect(fwResolve(st, R, 'approach').focus).toBeNull(); // 누를 때 다시 확인 → 오늘 일정
  });
  it('DAY 4: 답할 연락이 있으면 그 방으로, 없으면 채팅 목록으로 · 다시 뽑기 줄은 뽑을 수 있을 때만', () => {
    const st = morning(3);
    for (const t of st.chat?.threads ?? []) t.status = 'done';
    expect(waitingRoom(st)).toBeNull();
    expect(fwResolve(st, R, 'chat')).toEqual({ tab: 'chat', room: null, focus: null });
    const t = thread(st, { at: 0, status: 'wait' });
    expect(waitingRoom(st)).toBe(t.room);
    expect(fwResolve(st, R, 'chat').room).toBe(t.room);
    const v = view(st);
    expect(v.actions[0]).toMatchObject({ label: 'LINK 열기', go: 'chat', n: 1 });
    // 다시 뽑기
    if (!st.hand!.cards.some((c) => c.kind !== 'urgent')) card(st, 'field_shoot');
    st.hand!.rerolls = 0;
    expect(fwConds(st, R).has('reroll')).toBe(true);
    expect(view(st).lines.map((l) => l.text)).toContain('급한 건 그대로 둬. 나머지는 다른 제안으로 바꿔 봐도 돼.');
    only(st, (c) => c.kind === 'urgent'); // 급한 일만
    expect(view(st).lines).toHaveLength(2);
    card(st, 'field_shoot');
    st.hand!.rerolls = 99; // 한도 소진
    expect(view(st).lines).toHaveLength(2);
  });
  it('DAY 5: 소식이 비어 있어도 뜨고 숫자 없이, 단톡 · 소식 버튼', () => {
    const st = morning(4);
    const v = view(st);
    expect(v.lines).toHaveLength(3);
    expect(v.actions.map((a) => [a.label, a.go, a.n])).toEqual([['단톡 열기', 'group', 0], ['소식 열기', 'news', feedBadge(st)]]);
    expect(feedBadge(st)).toBe(0);
    expect(fwResolve(st, R, 'news').tab).toBe('news');
    expect(fwResolve(st, R, 'group').tab).toBe('chat');
    expect(fwResolve(st, R, 'group').room).toBeNull(); // 단톡 글이 없으면 방 목록
    thread(st, { kind: 'group', room: 'group', status: 'read', at: 0 });
    expect(fwResolve(st, R, 'group').room).toBe('group');
  });
  it('DAY 6: 빈자리 · 정원 + 마감 임박 제안 · 정원 + 제안 없음', () => {
    const st = morning(5);
    expect(st.members.length).toBe(R.opening.debutTeamSize);
    only(st, (c) => c.kind !== 'chance');
    expect(view(st).variant).toBe('quiet');
    expect(view(st).actions.map((a) => a.go)).toEqual(['today']);
    card(st, 'ext_meeting', 'chance', st.day + 1); // 내일까지
    const d = view(st);
    expect(d.variant).toBe('deadline');
    expect(d.actions[0]).toMatchObject({ label: '제안 확인하기', go: 'offer' });
    only(st, (c) => c.kind !== 'chance');
    card(st, 'ext_meeting', 'chance', st.day + 5); // 마감이 멀다 → 임박 아님
    expect(view(st).variant).toBe('quiet');
    removeMember(st, st.members[0]!.id); // 빈자리
    const v = view(st);
    expect(v.variant).toBe('vacancy');
    expect(v.actions[0]).toMatchObject({ label: '보충 후보 알아보기', go: 'casting' });
    expect(fwResolve(st, R, 'casting').focus).toBe('casting');
    expect(v.lines[0]!.role).toBe('선배 매니저');
  });
  it('DAY 7: 보고서 앞 대화는 창으로, 보고를 닫은 뒤 마무리 한 번, 그 뒤 다시 안 뜸', () => {
    const st = morning(6);
    const o = view(st);
    expect(o).toMatchObject({ key: 'day7-report.open', modal: true });
    expect(o.lines.map((l) => l.text)).toEqual(['앉아 봐. 이번 주에 제일 달라진 게 뭐야?']);
    expect(o.actions[0]).toMatchObject({ label: '보고서 열기', go: 'report' });
    act.fw.seen(st, o.key);
    expect(fwPick(st, R)).toBeNull(); // 보고서가 열려 있는 동안은 없음
    expect(openWeekReport(st)).not.toBeNull();
    act.closeWeekReport(st);
    const c = view(st);
    expect(c).toMatchObject({ key: 'day7-report.close', modal: false });
    expect(c.lines[0]!.text).toBe('다음은 월말 평가야. 그때까지 뭘 먼저 할지는 네가 정해.');
    act.fw.seen(st, c.key);
    expect(fwPick(st, R)).toBeNull();
    expect(fwSeen(st, 'day7-report.open') && fwSeen(st, 'day7-report.close')).toBe(true);
  });
  it('DAY 7 보고 반응: 기존 실리 · 인정 · 명분 × 긍정 · 보통 · 부정 아홉 칸을 그대로 두고 글만 바꿈', () => {
    const ceo = OPENING_TEXT.weekReport.ceo as Record<string, Record<string, string[]>>;
    expect(Object.keys(ceo).sort()).toEqual(['명분', '실리', '인정']);
    for (const k of Object.keys(ceo)) expect(Object.keys(ceo[k]!).sort()).toEqual(['down', 'flat', 'up']);
    expect(ceo['실리']!.up![0]).toContain('이 정도 쓰고 이만큼 했으면 괜찮네.');
    expect(ceo['인정']!.down![0]).toContain('지친 애부터 봐. 다음 일정은 그 뒤야.');
    expect(ceo['명분']!.flat![0]).toContain('다음 주엔 보여줄 결과 하나는 만들자.');
    const st = morning(6);
    const rep = openWeekReport(st)!;
    expect(Object.values(ceo).flatMap((m) => Object.values(m).flat())).toContain(rep.ceo);
  });
});

describe('우선순위 · 손패 · 안내 건너뛰기', () => {
  it('급한 사건 · 울리는 전화 중에는 안 띄우고, 끝나면 뜬다', () => {
    const st = morning(2);
    expect(fwPick(st, R)).not.toBeNull();
    const call = { id: 'c', member: st.members[0]!.id, script: 'x', at: st.day * 1440, status: 'ring', urgent: false, thread: null } as never;
    ensureChat(st).call = call;
    expect(fwPick(st, R)).toBeNull();
    st.chat!.call = null;
    st.incidents.push({ uid: 'i1', id: 'x', members: [], status: 'open', blocking: true, deadline: 0 } as never);
    expect(fwPick(st, R)).toBeNull();
    st.incidents.pop();
    expect(fwPick(st, R)).not.toBeNull();
  });
  it('오늘 손패를 받기 전에는 분기를 못 고르므로 안 띄운다', () => {
    const st = morning(1);
    st.hand!.day = st.day - 1;
    expect(fwPick(st, R)).toBeNull();
  });
  it('「안내 건너뛰기」가 대화도 건너뛴다(저장값은 건드리지 않음)', () => {
    const st = atSelect();
    expect(fwPick(st, R)).not.toBeNull();
    act.skipTips(st);
    expect(fwPick(st, R)).toBeNull();
    expect(st.opening!.fw ?? null).toBeNull();
    const w = morning(6, 7);
    act.skipTips(w);
    expect(fwPick(w, R)).toBeNull();
    expect(openWeekReport(w)).not.toBeNull(); // 보고서는 그대로
  });
  it('「대화 건너뛰기」 = 봤음으로만 저장하고 기능 해금은 그대로', () => {
    const st = morning(2);
    const v = view(st);
    const approach = R.opening.unlocks.approach;
    act.fw.seen(st, v.key);
    expect(st.opening!.skipTips).toBe(false);
    expect(fwPick(st, R)).toBeNull();
    act.fw.seen(st, v.key);
    expect(st.opening!.fw!.seen.filter((k) => k === v.key)).toHaveLength(1);
    expect(R.opening.unlocks.approach).toBe(approach);
  });
});

describe('저장 · 불러오기 · 빨리 감기', () => {
  it('저장 판 번호 7(DEC-138) · 대화 도중 저장해 불러오면 같은 장면을 처음부터', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(25);
    const st = morning(3);
    const before = view(st);
    const back = deserialize(serialize(st));
    expect(fwPick(back, R)).toEqual(before);
  });
  it('봤음은 저장에 남고, 옛 저장(fw 없음)은 기본 분기로 처음부터', () => {
    const st = morning(2);
    act.fw.seen(st, view(st).key);
    const back = deserialize(serialize(st));
    expect(fwPick(back, R)).toBeNull();
    expect(back.opening!.fw!.seen).toEqual(['day3-approach']);
    const old = deserialize(serialize(morning(2)));
    delete old.opening!.fw;
    expect(fwPick(old, R)?.scene).toBe('day3-approach');
  });
  it('빨리 감기 · 이어하기: 지난 날 장면이 연달아 뜨지 않고 오늘 장면만', () => {
    const st = confirmed(); // 1~3일 장면을 안 보고
    toDay(st, 3);
    expect(fwPick(st, R)?.scene).toBe('day4-link');
    act.fw.seen(st, fwPick(st, R)!.key);
    expect(fwPick(st, R)).toBeNull(); // 안 본 DAY 2 · 3이 뒤따라 뜨지 않음
    for (const k of ['day2-schedule', 'day3-approach']) expect(fwSeen(st, k)).toBe(false);
    toDay(st, 6);
    expect(fwPick(st, R)?.scene).toBe('day7-report'); // 그 사이 DAY 5 · 6도 없음
    // 보고 날이 지난 뒤 이어하면 마무리 · 보고 장면은 그 날에만
    act.fw.seen(st, fwPick(st, R)!.key);
    act.closeWeekReport(st);
    act.fw.seen(st, fwPick(st, R)!.key);
    st.phase = 'night'; clear(st); act.endDay(st);
    expect(fwPick(st, R)).toBeNull();
  });
});

describe('읽기 전용 — 난수 · 효과 없음', () => {
  it('장면 고르기 · 목적지 확인을 몇 번 해도 상태(난수 포함)가 그대로', () => {
    for (const d of [0, 1, 2, 3, 4, 5, 6]) {
      const st = d === 0 ? atSelect() : morning(d);
      const h0 = hash(st), r0 = st.rng;
      for (let i = 0; i < 3; i++) {
        fwPick(st, R); fwConds(st, R);
        for (const g of ['close', 'today', 'offer', 'approach', 'chat', 'group', 'news', 'casting', 'report'] as const) fwResolve(st, R, g);
      }
      expect(st.rng).toBe(r0);
      expect(hash(st)).toBe(h0);
    }
  });
});

describe('옛 안내 글과 겹침', () => {
  it('단톡 열림 안내와 「내일 보고」 줄은 대화가 켜진 판에서 뺀다', () => {
    const st = morning(4);
    const L = OPENING_TEXT.unlockLines as Record<string, string>;
    expect(guideToday(st)).not.toContain(L.social);
    expect(openingScene(st, R, true)).not.toContain(OPENING_TEXT.scenes.unlock.social);
    const eve = morning(5);
    expect(openingScene(eve, R, true)).not.toContain(OPENING_TEXT.scenes.reportEve);
    expect(openingScene(eve, R, false)).toContain(OPENING_TEXT.scenes.reportEve); // 건너뛰기 · 시험 판의 옛 동작은 그대로
    expect(eve.briefing.join('\n')).not.toContain(OPENING_TEXT.scenes.reportEve);
    act.skipTips(eve);
  });
});
