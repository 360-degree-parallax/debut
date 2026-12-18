// 선택지 효과 한 줄(DEC-099 D안) 시험: 예시 문장 · 숫자 · 숨김 값 이름 훑기(모든 사건 · 채팅 틀 · 먼저 보내기 · 업무) · 먼저 보내기 방 안 흐름.
// 조각 글은 Codex가 다시 쓴다(DEC-100, docs/text-handoff/dec-099-hints.md). 글이 바뀌어도 훑기 시험은 그대로 지킴.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { CHAT, ensureChat, sendFirst, toEffects, type Reply } from '../src/core/chat';
import type { ChatThread } from '../src/core/chat-model';
import type { Effects } from '../src/core/effects';
import { HINTS, effectHint, firstChoices, firstHint, optionHint, replyHint, taskHint } from '../src/core/hint';
import { INCIDENTS } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { ACT_TASKS, FIXED_TASKS, TASKS } from '../src/core/tasks';
import { OFF_INCIDENTS } from '../src/core/week';
import { newTestGame } from '../src/game';

const BAD = /[0-9０-９]|라포|가드|케미|콤비|크랙|충성|기질|화법|포텐|말수|근성|기복|고집|센스|undefined|NaN|\{|\}/;
const clean = (h: string, where: string) => {
  expect(BAD.test(h), `${where}: ${h}`).toBe(false);
  if (h) expect(h.trim(), where).toBe(h);
};

/** 효과 키를 모두 모음(멤버 축은 member.<값>으로). 기억 태그 · 풀기는 숨김이라 뺌. */
function keysOf(eff: Effects | undefined, out: Map<string, Set<'+' | '-'>>) {
  for (const [k0, v] of Object.entries(eff ?? {})) {
    const k = k0.replace(/^pre\./, ''); // pre.<키>(데뷔 전에만, DEC-180)는 <키>와 같은 조각
    if (k.includes(':') || !v || k === 'forecast') continue;
    const [scope, stat] = k.split('.');
    const key = ['m', 'all', 'others'].includes(scope!) ? `member.${stat}` : k;
    (out.get(key) ?? out.set(key, new Set()).get(key)!).add(v > 0 ? '+' : '-');
  }
}

function chatReplies(): Reply[] {
  const out: Reply[] = [...CHAT.lineDefault, ...CHAT.calls.flatMap((c) => c.choices)];
  for (const t of [...CHAT.templates, ...CHAT.outsiders, ...CHAT.arcs.flatMap((a) => a.parts)]) for (const turn of t.turns ?? []) out.push(...turn.replies);
  return out;
}

describe('효과 한 줄 — 예시', () => {
  const st = newTestGame(1);
  const [a, b] = st.members.map((m) => m.id) as [string, string];
  it('안부 묻기 · 칭찬 · 전화(밤에만)', () => {
    expect(firstHint(st, a, 'hi', R)).toBe('기분이 조금 나아질 것 같다.') // 관계 증감(가까워짐)은 답 뒤에 공개(DEC-138) — 답 앞 짐작 한 줄에서는 뺌;
    expect(firstHint(st, a, 'call', R)).toMatch(/· 밤에만$/);
  });
  it('판정 선택지는 「잘되면 」, 필요한 기술은 이름만', () => {
    const def = INCIDENTS.find((d) => d.id === 'settle_q')!;
    const o = def.options.find((x) => x.check && x.need)!;
    const h = optionHint(st, o, [a], R);
    expect(h.startsWith(HINTS.judged)).toBe(true);
    expect(h).toMatch(/· 필요: 협상$/);
  });
  it('매니저 비용은 뒤 문장(나는 …), 대표는 주어가 바뀌면 쉼표로', () => {
    expect(effectHint(st, { 'm.rapport': 1, 'me.conscience': -2 }, R, { members: [a] })).toBe('조금 가까워질 것 같다. 나는 마음이 꽤 무거워진다.');
    expect(effectHint(st, { 'all.rapport': 2, 'co.trust': -2 }, R)).toBe('멤버들은 가까워지고, 대표 눈 밖에 꽤 날 수 있다.');
  });
  it('조각은 maxClauses개까지(큰 것부터)', () => {
    const h = effectHint(st, { 'm.rapport': 1, 'm.mental': 10, 'm.guard': -3, 'm.motivation': 2 }, R, { members: [a] });
    expect(h.split(/고 |고, /).length).toBe(R.hint.maxClauses);
    expect(h).toMatch(/기분이/);
  });
  it('이름을 써야 할 때(name)와 쌍', () => {
    expect(effectHint(st, { 'm.rapport': 2 }, R, { members: [a], name: true })).toContain(st.members[0]!.name);
    expect(effectHint(st, { 'pair.crack': -2 }, R, { members: [a, b] })).toBe('둘 사이가 풀릴 것 같다.');
    expect(effectHint(st, { 'pair.crack': -2 }, R, { members: [a] })).toBe(''); // 쌍이 없으면 안 일어남
  });
  it('모르는 키 · 효과 없음 · 기억 태그만 → 빈 글', () => {
    expect(effectHint(st, {}, R)).toBe('');
    expect(effectHint(st, { 'mem:경청:1': 1, 'resolve:x': 1, 'zzz.yyy': 3 }, R, { members: [a] })).toBe('');
  });
  it('같은 상태 → 같은 문장(난수 없음)', () => {
    const before = st.rng;
    expect(firstHint(st, a, 'praise', R)).toBe(firstHint(st, a, 'praise', R));
    expect(st.rng).toEqual(before);
  });
  it('연달아 보내면 「덜」', () => {
    const s2 = newTestGame(2);
    const id = s2.members[0]!.id;
    ensureChat(s2).firstLog[id] = [s2.day - 1];
    const h = firstHint(s2, id, 'hi', R);
    expect(h.startsWith(HINTS.fadeLead)).toBe(true);
    expect(h).toContain(HINTS.size.fade.trim());
  });
});

describe('효과 한 줄 — 훑기(숫자 · 숨김 값 이름 없음)', () => {
  const st = newTestGame(3);
  const ids = st.members.map((m) => m.id);
  it('모든 사건 · 공백기 사건 선택지', () => {
    let n = 0;
    for (const d of [...INCIDENTS, ...OFF_INCIDENTS]) for (const o of d.options) for (const mem of [[], ids.slice(0, 1), ids.slice(0, 2)]) {
      const h = optionHint(st, o, mem, R);
      clean(h, `${d.id}/${o.id}`);
      if (h) n++;
    }
    expect(n).toBeGreaterThan(100);
  });
  it('모든 채팅 답 · 단톡 끼어들기 · 먼저 보내기', () => {
    for (const r of chatReplies()) for (const mem of [ids.slice(0, 1), ids.slice(0, 2)]) clean(effectHint(st, toEffects(r.eff, R.chat.effectScale), R, { members: mem }), r.label);
    for (const g of CHAT.group) clean(effectHint(st, toEffects(g.join.good.eff, 1), R, { members: ids.slice(0, 3), judged: true }), g.id);
    for (const k of CHAT.first.kinds) {
      const h = firstHint(st, ids[0]!, k.id, R);
      clean(h, k.id);
      if (Object.keys(k.eff).some((e) => !['r', 'c', 'g'].includes(e))) expect(h, k.id).not.toBe(''); // 관계만 바꾸는 먼저 보내기는 답 앞 짐작이 비어도 됨(DEC-138)
    }
  });
  it('실제 열린 채팅 줄기의 답(replyHint)', () => {
    const s = newTestGame(4);
    const waits = (s.chat?.threads ?? []).filter((t: ChatThread) => t.status === 'wait');
    for (const t of waits) for (const o of ['r0', 'r1', 'r2', 'line', 'join', 'watch']) clean(replyHint(s, t, o, R), `${t.tpl}/${o}`);
  });
  it('합동 연습: 정해 주기 = 성공 쉬움, 알아서 = 호흡이 꽤(DEC-103)', () => {
    const two = ids.slice(0, 2);
    const order = taskHint(st, 'train_joint', 'order', two, R);
    const free = taskHint(st, 'train_joint', 'free', two, R);
    expect(free).not.toBe(order);
    expect(free).toContain('꽤');
  });
  it('모든 업무 · 방식(손패 · 고정 · 활동)', () => {
    for (const t of [...TASKS, ...FIXED_TASKS, ...ACT_TASKS]) for (const a of t.approaches) clean(taskHint(st, t.id, a.id, ids.slice(0, Math.max(1, t.arity)), R), `${t.id}/${a.id}`);
  });
  it('데이터에 나오는 효과 키 · 부호마다 조각이 있다(없으면 그 조각만 조용히 빠짐)', () => {
    const keys = new Map<string, Set<'+' | '-'>>();
    for (const d of [...INCIDENTS, ...OFF_INCIDENTS]) for (const o of d.options) for (const e of [o.effects, o.success]) keysOf(e, keys);
    for (const t of [...TASKS, ...FIXED_TASKS, ...ACT_TASKS]) { keysOf(t.success, keys); for (const a of t.approaches) keysOf(a.always, keys); }
    for (const r of chatReplies()) keysOf(toEffects(r.eff, 1), keys);
    for (const k of CHAT.first.kinds) keysOf(toEffects(k.eff, 1), keys);
    const missing: string[] = [];
    for (const [k, signs] of keys) for (const sg of signs) if (!HINTS.pieces[k]?.[sg]) missing.push(`${k}${sg}`);
    expect(missing).toEqual([]);
  });
  it('조각 글 자체에도 숫자 · 숨김 이름 없음, {adv} 자리는 c · f 둘 다 같게', () => {
    for (const [k, p] of Object.entries(HINTS.pieces)) for (const sg of ['+', '-'] as const) {
      const f = p[sg];
      if (!f) continue;
      for (const x of [f.c, f.f]) expect(BAD.test(x.replace('{adv}', '')), `${k}${sg}: ${x}`).toBe(false);
      expect(f.c.includes('{adv}'), k).toBe(f.f.includes('{adv}'));
    }
  });
});

describe('먼저 보내기 — 멤버 방 안(DEC-099)', () => {
  const open = (seed: number): GameState => {
    const st = newTestGame(seed);
    st.day = Math.max(st.day, 8);
    ensureChat(st);
    return st;
  };
  it('답할 것이 없으면 종류가 선택지로 · 보내면 남은 횟수가 줄고 · 다 쓰면 사라짐', () => {
    const st = open(5);
    const id = st.members[0]!.id;
    for (const t of st.chat!.threads) if (t.room === id) t.status = 'done';
    for (const i of st.incidents) i.status = 'done';
    const v = firstChoices(st, id, R)!;
    expect(v).not.toBeNull();
    expect(v.kinds.map((k) => k.id)).toEqual(CHAT.first.kinds.filter((k) => k.id !== 'status_ask').map((k) => k.id)); // 상태 보고 묻기는 상태가 바뀌고 카드를 열었을 때만(link-status.test)
    for (const k of v.kinds) clean(k.hint, k.id);
    const left = v.left;
    expect(sendFirst(st, id, 'hi', R)).not.toBeNull();
    const after = firstChoices(st, id, R);
    if (left > 1) expect(after!.left).toBe(left - 1);
    while (firstChoices(st, id, R)) sendFirst(st, id, 'praise', R);
    expect(firstChoices(st, id, R)).toBeNull();
  });
  it('답 기다리는 톡이 있으면 숨김 · 닫힌 방 · 단톡 · 바깥 방은 없음', () => {
    const st = open(6);
    const id = st.members[0]!.id;
    for (const t of st.chat!.threads) if (t.room === id) t.status = 'done';
    for (const i of st.incidents) i.status = 'done';
    expect(firstChoices(st, id, R)).not.toBeNull();
    st.chat!.threads.push({ id: 'x', kind: 'member', room: id, tpl: CHAT.templates[0]!.id, members: [id], at: 0, lines: [], turn: 0, status: 'wait', read: false, chosen: [], vars: {} });
    expect(firstChoices(st, id, R)).toBeNull();
    st.chat!.threads.pop();
    expect(firstChoices(st, 'group', R)).toBeNull();
    st.chat!.closed[id] = st.day;
    expect(firstChoices(st, id, R)).toBeNull();
  });
  it('전화 걸기는 오늘 이미 걸었으면 막힘, 힌트엔 「밤에만」', () => {
    const st = open(7);
    const id = st.members[0]!.id;
    for (const t of st.chat!.threads) if (t.room === id) t.status = 'done';
    for (const i of st.incidents) i.status = 'done';
    ensureChat(st).callDay = st.day;
    const call = firstChoices(st, id, R)!.kinds.find((k) => k.id === 'call')!;
    expect(call.disabled).toBe(true);
    expect(call.hint).toContain(HINTS.notes.callNight);
  });
});
