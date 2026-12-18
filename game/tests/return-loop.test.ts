// DEC-152 다시 들어오게 하는 고리: ② 내일 예고 · ⑥ 오늘의 멤버 · ① 실시간 선톡(하루 1통 · 튜토리얼 없음 · 빠른 답 호감도 +1).
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { ensureChat, threadOptions } from '../src/core/chat';
import { ATTEND_MEMBERS, attendLine, attendMember, attendThanks, dayNumber } from '../src/core/attend-member';
import { tomorrowPreview } from '../src/core/preview';
import { backCheck, deliverDm, dmMember, dueAtOf, markDelivered, newRt, parseRt, planLeave, rtAfterReply, rtTpl } from '../src/core/realtime-dm';
import type { GameState } from '../src/core/model';
import { act, newStoryGame, newTestGame } from '../src/game';
import rlJson from '../data/return-loop.json';
import tomorrowSrc from '../src/ui/TomorrowPreview.tsx?raw';
import rtStoreSrc from '../src/ui/rt-store.ts?raw';
import previewSrc from '../src/core/preview.ts?raw';

const L = R.returnLoop;
const H = 3600000;
const T0 = 1_700_000_000_000;
const IDS = ['T01', 'T02', 'T03', 'T20'];
/** 새 저장을 튜토리얼 뒤(DAY 9)로 옮기고 LINK를 엶 */
const late = (): GameState => {
  const st = newStoryGame(7);
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  act.t4.next(st); act.t4.done(st, false);
  act.t4.nameGroup(st, '온새미'); act.t4.done(st, false);
  st.day = 8; st.minute = 9 * 60; st.phase = 'morning';
  return st;
};

describe('returnLoop 값', () => {
  it('DEC-152: 하루 1통 · 1~6시간 · 빠른 답 2시간 · +1', () => {
    expect([L.dmPerDay, L.dmMinHours, L.dmMaxHours, L.fastReplyHours, L.fastBonusChemi]).toEqual([1, 1, 6, 2, 1]);
  });
});

describe('② 내일 예고', () => {
  it('데이터 우선순위 목록이 있고 틀에 숨김 낱말 없음 · 첫 14일에 보이는 틀은 검수 끝(_todo 없음), 평가 틀만 남음', () => {
    const pv = (rlJson as any).preview;
    expect(pv.priority.length).toBeGreaterThan(3);
    for (const k of [...pv.priority, 'fallback']) { expect(pv.templates[k].text).not.toMatch(/라포|가드|케미|콤비|크랙|충성|기질|화법|포텐/); expect(pv.templates[k]._todo).toBe(k === 'checkpoint' ? 'codex' : undefined); }
  });
  it('내일이 평가일이면 평가가 먼저(우선순위 1)', () => {
    const st = late();
    st.checkpoint = { day: st.day + 1, name: '월말 평가', done: false, result: null };
    const p = tomorrowPreview(st, R)!;
    expect(p.kind).toBe('checkpoint');
    expect(p.text).toContain(`${String(Math.floor(R.dayStartMinute / 60)).padStart(2, '0')}:${String(R.dayStartMinute % 60).padStart(2, '0')}`); // 시각 칸은 엔진이 채움(하루 시작 시각)
    expect(p.text).not.toMatch(/[{}]/);
  });
  it('평가가 없으면 지친 멤버 → 그것도 없으면 아무 멤버(fallback), 이름이 들어감', () => {
    const st = late();
    st.checkpoint = { day: st.day + 30, name: '먼 평가', done: false, result: null };
    for (const m of st.members) m.state.stamina = 90;
    st.hand!.cards = []; st.incidents = [];
    const a = tomorrowPreview(st, R)!;
    expect(a.kind).toBe('fallback');
    expect(st.members.map((m) => m.name).some((n) => a.text.includes(n))).toBe(true);
    st.members[1]!.state.stamina = 5;
    const b = tomorrowPreview(st, R)!;
    expect(b.kind).toBe('tired');
    expect(b.text).toContain(st.members[1]!.name);
    expect(b.member).toBe(st.members[1]!.id);
  });
  it('같은 판 = 같은 줄(난수 없음) · 숨김 값 이름이 글에 없음', () => {
    const st = late();
    expect(tomorrowPreview(st, R)).toEqual(tomorrowPreview(st, R));
    expect(JSON.stringify(rlJson)).not.toMatch(/케미|라포|가드|chemi|rapport|guard/);
  });
});

describe('⑥ 오늘의 멤버', () => {
  it('날짜로 4명이 돌아가고 같은 날은 같은 멤버', () => {
    const days = ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17'];
    const w = days.map((d) => attendMember(d));
    expect(new Set(w.slice(0, 4)).size).toBe(4);
    expect(w[4]).toBe(w[0]);
    expect(attendMember('2026-12-13')).toBe(attendMember('2026-12-13'));
    expect(dayNumber('2026-12-14') - dayNumber('2026-12-13')).toBe(1);
    expect(dayNumber('2027-01-01') - dayNumber('2026-12-31')).toBe(1); // 달 · 해가 넘어가도 하루씩
  });
  it('멤버마다 말 · 받은 뒤 한마디가 검수 끝(_todo 없음) + 숨김 낱말 없음', () => {
    for (const id of ATTEND_MEMBERS) { expect(attendLine(id).length).toBeGreaterThan(0); expect(attendThanks(id).length).toBeGreaterThan(0); expect(attendLine(id) + attendThanks(id)).not.toMatch(/라포|가드|케미|콤비|크랙|충성|기질|화법|포텐/); }
    for (const id of ATTEND_MEMBERS) { expect((rlJson as any).attend.lines[id]._todo).toBeUndefined(); }
  });
});

describe('① 실시간 선톡: 도착 시각', () => {
  it('나간 시각이 같으면 도착도 같고, 1~6시간 안', () => {
    for (let i = 0; i < 200; i++) {
      const left = T0 + i * 977 * 1000;
      const due = dueAtOf(left, L);
      expect(due).toBe(dueAtOf(left, L));
      expect(due - left).toBeGreaterThanOrEqual(1 * H);
      expect(due - left).toBeLessThanOrEqual(6 * H);
    }
  });
  it('여러 번 나가면 시각이 흩어짐(전부 같은 값이 아님)', () => {
    const set = new Set(Array.from({ length: 50 }, (_, i) => dueAtOf(T0 + i * 31 * 60000, L) - (T0 + i * 31 * 60000)));
    expect(set.size).toBeGreaterThan(10);
  });
  it('나갈 때마다 계획을 새로 정함', () => {
    const r = newRt();
    planLeave(r, T0, L); const a = r.plan!.dueAt;
    planLeave(r, T0 + 10 * H, L);
    expect(r.plan!.leftAt).toBe(T0 + 10 * H);
    expect(r.plan!.dueAt).not.toBe(a);
  });
  it('기록 읽기: 깨진 글 · 다른 판은 빈 기록', () => {
    expect(parseRt(null)).toEqual(newRt());
    expect(parseRt('{깨짐')).toEqual(newRt());
    expect(parseRt('{"version":9}')).toEqual(newRt());
    const r = newRt(); planLeave(r, T0, L); markDelivered(r, '2026-12-13');
    expect(parseRt(JSON.stringify(r))).toEqual(r);
  });
});

describe('① 실시간 선톡: 건네기 판단', () => {
  const day = 8; // DAY 9 = 튜토리얼 뒤
  it('도착 시각 전에는 건네지 않고(돌아옴 = 기다린 게 아님) 대기를 버림', () => {
    const r = newRt(); planLeave(r, T0, L);
    expect(backCheck(r, r.plan!.dueAt - 1, '2026-12-13', day, R)).toBe('drop');
  });
  it('도착 시각이 지나면 건넴', () => {
    const r = newRt(); planLeave(r, T0, L);
    expect(backCheck(r, r.plan!.dueAt, '2026-12-13', day, R)).toBe('deliver');
    expect(backCheck(r, r.plan!.dueAt + 30 * H, '2026-12-14', day, R)).toBe('deliver');
  });
  it('하루 최대 1통: 오늘 건넸으면 다시 안 건넴, 다음 날은 건넴', () => {
    const r = newRt(); planLeave(r, T0, L);
    markDelivered(r, '2026-12-13');
    expect(r.plan).toBeNull();
    expect(backCheck(r, T0 + 99 * H, '2026-12-13', day, R)).toBe('none');
    planLeave(r, T0 + 7 * H, L); // 같은 날 다시 나갔다 와도
    expect(backCheck(r, r.plan!.dueAt, '2026-12-13', day, R)).toBe('wait');
    expect(backCheck(r, r.plan!.dueAt, '2026-12-14', day, R)).toBe('deliver');
  });
  it('튜토리얼 첫 7일(DAY 1~7)에는 안 옴, DAY 8부터 옴', () => {
    const r = newRt(); planLeave(r, T0, L);
    const due = r.plan!.dueAt;
    for (let d = 0; d < R.vigor.tutorialDays; d++) { r.plan = { leftAt: T0, dueAt: due }; expect(backCheck(r, due, '2026-12-13', d, R)).toBe('drop'); }
    expect(backCheck(r, due, '2026-12-13', R.vigor.tutorialDays, R)).toBe('deliver');
  });
  it('대기가 없으면 none', () => { expect(backCheck(newRt(), T0, '2026-12-13', day, R)).toBe('none'); });
});

describe('① 실시간 선톡: LINK에 넣기', () => {
  it('멤버 한 명이 안 읽음 · 답 기다림으로 들어오고, 같은 계획이면 같은 멤버 · 같은 글', () => {
    const plan = { leftAt: T0, dueAt: T0 + 3 * H };
    const a = late(), b = late();
    const ta = deliverDm(a, plan, R)!, tb = deliverDm(b, plan, R)!;
    expect(ta).toBeTruthy();
    expect(ta.read).toBe(false);
    expect(ta.status).toBe('wait');
    expect(IDS).toContain(ta.room);
    expect(ta.room).toBe(dmMember(a, plan.leftAt));
    expect(ta.tpl).toBe(tb.tpl);
    expect(ta.rt).toEqual({ arrivedMs: plan.dueAt, bonus: false });
    expect(ta.lines.length).toBeGreaterThan(0);
    expect(ta.lines[0]!.at).toBeLessThanOrEqual(a.day * 1440 + a.minute + ta.lines.length); // 게임 시계로는 「지금」
    const opts = threadOptions(a, ta);
    expect(opts.length).toBeGreaterThanOrEqual(2);
    expect(opts.length).toBeLessThanOrEqual(3);
    expect(opts.some((o) => o.line)).toBe(false); // 선 긋기를 따로 안 붙임
    expect(ensureChat(a).threads).toContain(ta);
  });
  it('방이 닫힌 멤버면 안 보냄 · LINK가 안 열렸으면 안 보냄', () => {
    const plan = { leftAt: T0, dueAt: T0 + 3 * H };
    const st = late();
    ensureChat(st).closed[dmMember(st, plan.leftAt)!] = 1;
    expect(deliverDm(st, plan, R)).toBeNull();
    const t = newTestGame(3);
    t.members = []; // 멤버 없음
    expect(deliverDm(t, plan, R)).toBeNull();
  });
  it('모든 선톡 글이 검수 끝(_todo 없음) + 숨김 낱말 없음, 답 2~3개', () => {
    const pools = (rlJson as any).dm.pools as Record<string, any[]>;
    for (const id of IDS) {
      expect(pools[id]!.length).toBeGreaterThanOrEqual(2);
      for (const it of pools[id]!) {
        expect(it.open.text).not.toMatch(/라포|가드|케미|콤비|크랙|충성|기질|화법|포텐/); expect(it.open._todo).toBeUndefined();
        expect(it.replies.length).toBeGreaterThanOrEqual(2); expect(it.replies.length).toBeLessThanOrEqual(3);
        for (const r of it.replies) { expect(r.label.text).not.toMatch(/라포|가드|케미|콤비|크랙|충성|기질|화법|포텐/); expect(r.label._todo).toBeUndefined(); }
      }
    }
  });
  it('답 틀(rtTpl)이 데이터 답을 그대로 줌', () => {
    const st = late(); const t = deliverDm(st, { leftAt: T0, dueAt: T0 + 2 * H }, R)!;
    expect(rtTpl(t)!.turns![0]!.replies.length).toBe(threadOptions(st, t).length);
  });
});

describe('① 빠른 답 호감도 +1', () => {
  const setup = () => {
    const st = late();
    const plan = { leftAt: T0, dueAt: T0 + 3 * H };
    const t = deliverDm(st, plan, R)!;
    const who = t.room;
    const reply = () => act.chat.reply(st, t.id, threadOptions(st, t)[0]!.id);
    return { st, t, who, plan, reply };
  };
  it('도착 2시간 안에 답하면 +1 (결과 줄에 「호감도」만 보임)', () => {
    const { st, t, who, plan, reply } = setup();
    expect(reply()).toBe(true);
    const before = st.rel.mgr[who]!.chemi;
    expect(rtAfterReply(st, t.id, plan.dueAt + 1.5 * H, R)).toBe(true);
    expect(st.rel.mgr[who]!.chemi).toBeCloseTo(before + 1, 5);
    const last = t.lines.at(-1)!;
    expect(last.kind).toBe('result');
    expect(last.text).toContain('호감도');
    expect(last.text).not.toMatch(/케미|라포|가드|chemi|rapport|guard/);
  });
  it('경계 2시간 정각은 빠른 답, 그 뒤는 덤도 벌도 없음', () => {
    const a = setup(); a.reply();
    const b = setup(); b.reply();
    const bb = b.st.rel.mgr[b.who]!;
    const snap = { c: bb.chemi, r: bb.rapport, g: bb.guard };
    expect(rtAfterReply(a.st, a.t.id, a.plan.dueAt + 2 * H, R)).toBe(true);
    expect(rtAfterReply(b.st, b.t.id, b.plan.dueAt + 2 * H + 1, R)).toBe(false);
    expect({ c: bb.chemi, r: bb.rapport, g: bb.guard }).toEqual(snap); // 늦어도 값이 안 변함
    expect(b.t.lines.at(-1)!.kind === 'result' && /호감도 \+1$/.test(b.t.lines.at(-1)!.text)).toBe(false);
  });
  it('한 통에 한 번만 따짐 · 답하기 전에는 안 줌 · 도착 전 시각이면 안 줌', () => {
    const { st, t, plan, reply } = setup();
    expect(rtAfterReply(st, t.id, plan.dueAt + H, R)).toBe(false); // 아직 답 안 함
    reply();
    expect(rtAfterReply(st, t.id, plan.dueAt - 1, R)).toBe(false);
    const { st: st2, t: t2, plan: p2, reply: r2 } = setup(); r2();
    expect(rtAfterReply(st2, t2.id, p2.dueAt + H, R)).toBe(true);
    expect(rtAfterReply(st2, t2.id, p2.dueAt + H, R)).toBe(false);
  });
  it('실시간 선톡은 답 안 해도 읽씹 벌이 없음(하루를 넘겨도)', () => {
    const { st, t, who } = setup();
    const rel = { ...st.rel.mgr[who]! };
    st.day += 2; act.chat.pulse(st);
    expect(t.status).toBe('wait');
    expect(st.rel.mgr[who]).toEqual(rel);
  });
});

describe('화면 글 규칙', () => {
  it('새 화면 글에 숨김 값 이름이 없음', () => {
    const files: Record<string, string> = { 'TomorrowPreview.tsx': tomorrowSrc, 'rt-store.ts': rtStoreSrc, 'return-loop.json': JSON.stringify(rlJson), 'preview.ts': previewSrc };
    for (const [f, src] of Object.entries(files)) {
      const code = src.split('\n').filter((l: string) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
      expect(code, f).not.toMatch(/케미|라포|가드/);
    }
  });
});
