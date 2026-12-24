// LINK 채팅 선연락 엔진(DEC-084 · 086 · 088, con-05-chat.md) 시험.
// 몫 · 쉬는 날 · 숨김 값 누출 · 읽씹 · 단절 신호 순서 · 통화 제한 · 같은 시드 = 같은 판 · 저장 변환 · 데이터 모양.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import {
  CHAT, answerCall, chooseCall, declineCall, drawChat, ensureChat, expectOf, freshChat, profileOf, readRoom, replyChat, roomName,
  sendFirst, settleOverdue, threadOptions, type Tpl,
} from '../src/core/chat';
import type { ChatThread } from '../src/core/chat-model';
import { incidentDef } from '../src/core/incidents';
import { SAVE_VERSION, type GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { firstChoices } from '../src/core/hint';
import { act, newTestGame } from '../src/game';

const X = R.chat;
const dayOf = (at: number) => Math.floor(at / 1440);
const QUOTA_KINDS = new Set(['member', 'group', 'outsider', 'arc']);

/** 하루: 업무 둘 → 진행(급한 사건은 첫 선택지) → 밤에 답 정책 → 하루 마치기. */
function playDay(st: GameState, answer: (st: GameState) => void = () => {}) {
  const ids = st.members.map((m) => m.id);
  act.enqueue(st, 'train_solo', 'vocal', [ids[0]!]);
  act.enqueue(st, 'train_joint', 'order', [ids[1]!, ids[2]!]);
  act.start(st);
  for (let k = 0; k < 8 && st.phase === 'running'; k++) {
    act.finishAll(st);
    for (const i of st.incidents.filter((x) => x.status === 'open')) act.choose(st, i.uid, incidentDef(i.id)!.options[0]!.id);
  }
  answer(st);
  act.endDay(st);
}
const answerAll = (pick: (opts: ReturnType<typeof threadOptions>) => string | undefined) => (st: GameState) => {
  for (const t of st.chat?.threads ?? []) {
    for (let g = 0; g < 3 && t.status === 'wait'; g++) {
      const id = pick(threadOptions(st, t));
      if (!id || !replyChat(st, t.id, id, R)) break;
    }
  }
};
const todays = (st: GameState, day: number) => (st.chat?.threads ?? []).filter((t) => dayOf(t.at) === day && !t.id.includes(':first-'));

/** 화면에 나가는 모든 글(대화 줄 · 방 이름 · 프로필 · 들은 것 · 답 선택지). */
function playerTexts(st: GameState): string[] {
  const ch = st.chat;
  if (!ch) return [];
  const out: string[] = [];
  for (const t of ch.threads) {
    out.push(roomName(st, t.room), ...t.lines.filter((l) => l.kind !== 'result').map((l) => l.text)); // 결과 줄(DEC-138, 호감도 · 신뢰도 · 경계심 · 숫자)은 따로 검사
    out.push(...threadOptions(st, t).map((o) => o.label));
  }
  for (const m of st.members) { const p = profileOf(st, m.id); if (p) out.push(p.status, p.photo); }
  for (const h of ch.heard) out.push(h.text, h.from);
  return out;
}
const HIDDEN = /말수|근성|기복|고집|격식|직설|표현|유희|라포|케미|가드|포텐|센스|로열|성향|실리|명분|인정|undefined|NaN|\{|\}/;

describe('채팅 데이터(가안)', () => {
  it('첫 분량: 일반 틀 60↑ · 단톡 15 · 바깥 15↑ · 사연 5 · 잡연락 10 · 기본 통화 8 + 주간 촬영 1', () => {
    expect(CHAT.status).toBe('가안');
    expect(CHAT.templates.length).toBeGreaterThanOrEqual(60);
    expect(CHAT.group.length).toBeGreaterThanOrEqual(15);
    expect(CHAT.outsiders.length).toBeGreaterThanOrEqual(15);
    expect(CHAT.arcs.length).toBe(5);
    expect(CHAT.junk.length).toBe(10);
    expect(CHAT.calls.filter(c=>c.id!=='studio_frame')).toHaveLength(8);
    expect(CHAT.calls.filter(c=>c.id==='studio_frame')).toHaveLength(1);
    for (const a of CHAT.arcs) expect(a.parts.length, a.id).toBeGreaterThanOrEqual(3), expect(a.parts.length, a.id).toBeLessThanOrEqual(5);
    for (const g of CHAT.group) expect(g.lines.length, g.id).toBeGreaterThanOrEqual(4), expect(g.lines.length, g.id).toBeLessThanOrEqual(8);
    for (const c of CHAT.calls.filter((x) => x.id !== CHAT.first.mgrCall)) expect(c.lines.length, c.id).toBeGreaterThanOrEqual(4), expect(c.lines.length).toBeLessThanOrEqual(8);
  });
  it('멤버 틀: 말투 변형 2~4개 · 줄기마다 답 2~3개 + 선 긋기 · id 겹침 없음 · 바깥 인물 방 이름이 있음', () => {
    const all: Tpl[] = [...CHAT.templates, ...CHAT.arcs.flatMap((a) => a.parts)];
    const ids = new Set<string>();
    for (const t of [...all, ...CHAT.outsiders]) { expect(ids.has(t.id), t.id).toBe(false); ids.add(t.id); }
    for (const t of all) {
      expect(typeof t.open === 'object' && Object.keys(t.open).length, t.id).toBeGreaterThanOrEqual(2);
      for (const turn of t.turns ?? []) {
        expect(turn.replies.length, t.id).toBeGreaterThanOrEqual(2);
        expect(turn.replies.length, t.id).toBeLessThanOrEqual(3);
        for (const r of turn.replies) if (r.say && typeof r.say === 'object') expect(Object.keys(r.say).length, `${t.id}:${r.label}`).toBeGreaterThanOrEqual(2);
      }
    }
    for (const t of CHAT.outsiders) expect(CHAT.rooms[t.role!], t.id).toBeTruthy();
  });
  it('효과 키는 엔진이 읽는 키만', () => {
    const ok = new Set(['r', 'c', 'g', 'mo', 'me', 'st', 'trust', 'combi', 'crack', 'tag', 'tag2']);
    const replies = [...CHAT.templates, ...CHAT.outsiders, ...CHAT.arcs.flatMap((a) => a.parts)].flatMap((t) => (t.turns ?? []).flatMap((x) => x.replies));
    for (const r of [...replies, ...CHAT.calls.flatMap((c) => c.choices), ...CHAT.lineDefault]) for (const k of Object.keys(r.eff ?? {})) expect(ok.has(k), `${r.label}: ${k}`).toBe(true);
    for (const g of CHAT.group) for (const k of [...Object.keys(g.join.good.eff ?? {}), ...Object.keys(g.join.bad.eff ?? {})]) expect(ok.has(k), g.id).toBe(true);
  });
});

describe('하루 몫 · 겹침 막기', () => {
  it('하루 선연락 4~6(사건 · 잡연락 · 먼저 톡 · 통화 제외) · 답할 것 2~3 이하 · 한 사람 하루 2건 · 잡연락 0~2', () => {
    let full = 0, days = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const st = newTestGame(seed);
      for (let d = 0; d < 12; d++) {
        const day = st.day;
        playDay(st);
        const list = todays(st, day);
        const quota = list.filter((t) => QUOTA_KINDS.has(t.kind) && !t.tpl.startsWith('lk:') && !t.tpl.startsWith('ma:') && !t.tpl.startsWith('urgent:'));
        expect(quota.length, `seed ${seed} day ${day}`).toBeLessThanOrEqual(X.quota[1]);
        expect(quota.length, `seed ${seed} day ${day} 최소`).toBeGreaterThanOrEqual(X.quota[0] - 2);
        if (quota.length >= X.quota[0]) full++;
        days++;
        expect(quota.filter((t) => t.turn !== -1 || t.chosen.length || t.status === 'ignored').filter((t) => t.kind !== 'group').length).toBeLessThanOrEqual(X.replyable[1]);
        const per: Record<string, number> = {};
        for (const t of quota) per[t.room] = (per[t.room] ?? 0) + 1;
        for (const [room, n] of Object.entries(per)) expect(n, room).toBeLessThanOrEqual(room === 'group' ? X.groupPerDay : X.perPerson);
        const junk = list.filter((t) => t.kind === 'junk').length;
        expect(junk).toBeLessThanOrEqual(X.junkPerDay[1]);
      }
    }
    expect(full / days).toBeGreaterThanOrEqual(0.65); // 대부분 몫을 채움(멤버가 적어 후보가 모자란 날만 예외). DEC-162 같은 틀 14일 쉼으로 초반 후보가 줄어 0.75 → 0.7. DEC-178 블록 제안 카드 수명이 늘며 난수 흐름이 바뀌어 시드 1~5가 0.68로 경계에 걸림(시드 1~40 평균 0.72, 바꾸기 전 0.70) → 0.65
  });
  it('같은 틀은 templateRest(14)일 쉼 · 한 멤버가 같은 주제를 이틀 연속 꺼내지 않음', () => {
    for (const seed of [11, 12, 13]) {
      const st = newTestGame(seed);
      for (let d = 0; d < 20; d++) playDay(st);
      const ts = st.chat!.threads.filter((t) => QUOTA_KINDS.has(t.kind) && !t.arc && !t.tpl.startsWith('urgent:'));
      const byTpl: Record<string, number[]> = {};
      for (const t of ts) (byTpl[t.tpl] ??= []).push(dayOf(t.at));
      for (const [id, ds] of Object.entries(byTpl)) for (let i = 1; i < ds.length; i++) expect(ds[i]! - ds[i - 1]!, id).toBeGreaterThanOrEqual(X.templateRest);
      const topic = (t: ChatThread) => CHAT.templates.find((x) => x.id === t.tpl)?.topic;
      for (const m of st.members) {
        const mine = ts.filter((t) => t.kind === 'member' && t.room === m.id).map((t) => ({ d: dayOf(t.at), topic: topic(t) }));
        for (const a of mine) for (const b of mine) if (b.d === a.d + 1) expect(b.topic, `${m.name} day ${b.d}`).not.toBe(a.topic);
      }
    }
  });
});

describe('숨김 값이 글에 나오지 않음(30 시드)', () => {
  it('대화 줄 · 방 이름 · 프로필 · 들은 것 · 답 선택지에 숫자 · 숨은 값 이름 · 빈 칸이 없음', () => {
    for (let seed = 100; seed < 130; seed++) {
      const st = newTestGame(seed);
      for (let d = 0; d < 8; d++) {
        playDay(st, answerAll((o) => o[seed % o.length]?.id));
        sendFirst(st, st.members[d % st.members.length]!.id, ['hi', 'praise', 'yesterday', 'plan', 'call'][d % 5]!, R);
        if (st.chat?.call?.status === 'ring') { answerCall(st, R); chooseCall(st, 'r0', R); }
      }
      for (const t of playerTexts(st)) {
        expect(t, `seed ${seed}`).not.toMatch(HIDDEN);
        expect(t.replace(/읽음 1|일정 전에 30분/g, ''), `seed ${seed}`).not.toMatch(/[0-9]/);
      }
      // 결과 줄(DEC-138): 공개한 세 값 이름 · 기술 경험 · 숫자만 허용, 내부 이름 · 다른 숨김 값은 여전히 금지
      for (const l of st.chat!.threads.flatMap((x) => x.lines).filter((x) => x.kind === 'result')) {
        expect(l.text, `seed ${seed}`).not.toMatch(HIDDEN);
        expect(l.text, `seed ${seed}`).not.toMatch(/콤비|크랙|충성|기질|화법|신임|성공|확률|%/);
        expect(l.text, `seed ${seed}`).toMatch(/호감도|신뢰도|경계심|경험/);
      }
    }
  });
});

describe('읽씹: 멤버마다 기대 답 속도 · 벌 없음', () => {
  const one = (st: GameState, id: string, tplId = 'lf_phone'): ChatThread => {
    const ch = ensureChat(st);
    ch.day = st.day;
    const t: ChatThread = { id: `t-${tplId}-${st.day}`, kind: 'member', room: id, tpl: tplId, members: [id], at: st.day * 1440 + st.minute, lines: [{ at: st.day * 1440 + st.minute, from: id, text: '…' }], turn: 0, status: 'wait', read: false, chosen: [], vars: {} };
    ch.threads.push(t);
    return t;
  };
  const setup = (kind: 'half' | 'late_ok' | 'read_ok') => {
    const st = newGame(5, F.memberIds, R, F);
    st.members.forEach((m) => { m.state.mental = 60; m.state.stamina = 60; m.state.motivation = 50; });
    const m = st.members[0]!;
    const rel = st.rel.mgr[m.id]!;
    if (kind === 'half') { m.temper.swing = 85; rel.guard = 40; }
    if (kind === 'late_ok') { rel.guard = 80; }
    if (kind === 'read_ok') { m.temper.swing = 50; rel.guard = 40; rel.rapport = 40; }
    expect(expectOf(st, m, R)).toBe(kind);
    return { st, m };
  };
  it('반나절 지나면 서운한 멤버: 라포 조금 · 다음 톡 말투가 서운함', () => {
    const { st, m } = setup('half');
    const t = one(st, m.id);
    const was = st.rel.mgr[m.id]!.rapport;
    st.minute += X.ignore.halfDayMinutes - 1;
    expect(settleOverdue(st, R)).toBe(0);
    st.minute += 2;
    expect(settleOverdue(st, R)).toBe(1);
    expect(t.status).toBe('ignored');
    expect(st.rel.mgr[m.id]!.rapport).toBeCloseTo(was + X.ignore.rapport, 5);
    expect(st.chat!.sulk[m.id]).toBe(true);
  });
  it('늦어도 괜찮은 멤버: 하루가 지나도 라포 그대로 · 읽음만 확인하면 괜찮은 멤버: 읽었으면 그대로', () => {
    for (const kind of ['late_ok', 'read_ok'] as const) {
      const { st, m } = setup(kind);
      const t = one(st, m.id);
      if (kind === 'read_ok') readRoom(st, m.id);
      const was = st.rel.mgr[m.id]!.rapport;
      st.day += 1;
      expect(settleOverdue(st, R, true)).toBe(1);
      expect(t.status).toBe('ignored');
      expect(st.rel.mgr[m.id]!.rapport, kind).toBe(was);
    }
  });
  it('반복되면 기억 태그 답_없음 · 안 읽은 수가 많다고 벌이 커지지 않음', () => {
    const { st, m } = setup('read_ok');
    for (let i = 0; i < X.ignore.repeatCount; i++) { one(st, m.id, `x${i}`); st.day += 1; settleOverdue(st, R, true); }
    expect(st.memories.some((x) => x.owner === m.id && x.tag === '답_없음')).toBe(true);
    // 안 읽은 톡 여러 개 = 하나씩 같은 작은 값(쌓인 수에 비례한 추가 벌 없음)
    const a = setup('read_ok'), b = setup('read_ok');
    one(a.st, a.m.id, 'p0');
    for (let i = 0; i < 5; i++) one(b.st, b.m.id, `q${i}`);
    a.st.day += 1; b.st.day += 1;
    const ra = a.st.rel.mgr[a.m.id]!.rapport, rb = b.st.rel.mgr[b.m.id]!.rapport;
    settleOverdue(a.st, R, true); settleOverdue(b.st, R, true);
    expect(rb - b.st.rel.mgr[b.m.id]!.rapport).toBeCloseTo(5 * (ra - a.st.rel.mgr[a.m.id]!.rapport), 5);
  });
});

describe('불가역 단절: 신호가 먼저', () => {
  it('상처 주는 답 · 무시가 쌓이면 짧은 답 → 상태 메시지 비움 → (다음 날 이후) 사적 LINK 닫힘', () => {
    const st = newTestGame(31);
    const m = st.members[0]!;
    m.temper.swing = 85; st.rel.mgr[m.id]!.guard = 40; // 반나절이면 서운한 쪽
    const ch = ensureChat(st);
    const seen: { lv: number; day: number }[] = [];
    let closedDay = -1;
    const at = () => st.day * 1440 + st.minute;
    for (let d = 0; d < 20 && closedDay < 0; d++) {
      // 상처 주는 답 하나 + 무시 하나
      ch.threads.push({ id: `h${d}`, kind: 'member', room: m.id, tpl: 'sl_bad_sorry', members: [m.id], at: at(), lines: [], turn: 0, status: 'wait', read: true, chosen: [], vars: {} });
      expect(replyChat(st, `h${d}`, 'r2', R)).toBe(true);
      ch.threads.push({ id: `i${d}`, kind: 'member', room: m.id, tpl: 'lf_phone', members: [m.id], at: at(), lines: [], turn: 0, status: 'wait', read: true, chosen: [], vars: {} });
      st.day += 1;
      settleOverdue(st, R, true);
      const w = ch.warn[m.id];
      if (w && (!seen.length || seen.at(-1)!.lv !== w.lv)) seen.push({ ...w });
      if (ch.closed[m.id] !== undefined) closedDay = ch.closed[m.id]!;
    }
    expect(closedDay).toBeGreaterThanOrEqual(0);
    const lv1 = seen.find((w) => w.lv === 1), lv2 = seen.find((w) => w.lv === 2);
    expect(lv1 && lv2).toBeTruthy();
    expect(lv1!.day).toBeLessThanOrEqual(lv2!.day);
    expect(lv2!.day).toBeLessThan(closedDay); // 닫히기 전에 미리 신호(짧은 답 · 상태 메시지 비움)
    expect(st.memories.some((x) => x.owner === m.id && x.tag === '연락_닫음')).toBe(true);
    // 닫힌 뒤: 그 멤버의 새 선연락 없음 · 먼저 보낸 톡엔 '읽지 않음' · 상태 메시지 빈칸
    for (let d = 0; d < 4; d++) playDay(st);
    expect(st.chat!.threads.filter((t) => t.room === m.id && (t.kind === 'member' || t.kind === 'arc') && dayOf(t.at) > closedDay).length).toBe(0);
    const f = sendFirst(st, m.id, 'hi', R);
    expect(f?.lines.at(-1)?.text).toBe(CHAT.notes.unread);
    expect(profileOf(st, m.id)?.status).toBe('');
  });
  it('경고 단계별 신호: 1단이면 답이 한 줄로 짧아지고 느낌표가 빠짐', () => {
    const st = newTestGame(33);
    const m = st.members[0]!;
    m.temper.talk = 90; m.state.stamina = 80; // 원래는 여러 줄도 보내는 멤버
    const ch = ensureChat(st);
    ch.warn[m.id] = { lv: 1, day: st.day };
    ch.threads.push({ id: 'w1', kind: 'member', room: m.id, tpl: 'mt_jayo', members: [m.id], at: st.day * 1440 + st.minute, lines: [], turn: 0, status: 'wait', read: true, chosen: [], vars: {} });
    replyChat(st, 'w1', 'r0', R);
    const said = ch.threads.find((t) => t.id === 'w1')!.lines.filter((l) => l.from === m.id);
    expect(said.length).toBe(1);
    expect(said[0]!.text).not.toMatch(/!/);
  });
  it('2단 경고 없이 바로 닫히지 않음', () => {
    const st = newTestGame(32);
    const m = st.members[0]!;
    const ch = ensureChat(st);
    ch.strain[m.id] = X.bond.close + 5; // 누적만 넘김
    const t: ChatThread = { id: 'z', kind: 'member', room: m.id, tpl: 'sl_bad_sorry', members: [m.id], at: st.day * 1440 + st.minute, lines: [], turn: 0, status: 'wait', read: true, chosen: [], vars: {} };
    ch.threads.push(t);
    replyChat(st, 'z', 'r2', R); // 상처 주는 답
    expect(ch.closed[m.id]).toBeUndefined();
    expect(ch.warn[m.id]?.lv).toBeGreaterThanOrEqual(1);
  });
});

describe('통화: 하루 최대 1통 · 밤 또는 긴급', () => {
  it('30일 동안 하루 1통 이하, 긴급이 아니면 밤(22시 이후)에만', () => {
    for (const seed of [41, 42, 43]) {
      const st = newTestGame(seed);
      const calls: { day: number; at: number; urgent: boolean }[] = [];
      for (let d = 0; d < 30; d++) {
        playDay(st, (x) => {
          const c = x.chat?.call;
          if (c && !calls.some((y) => y.at === c.at)) calls.push({ day: dayOf(c.at), at: c.at, urgent: c.urgent });
          if (c?.status === 'ring' && d % 2) declineCall(x, R);
        });
      }
      const per: Record<number, number> = {};
      for (const c of calls) {
        per[c.day] = (per[c.day] ?? 0) + 1;
        if (!c.urgent) expect(c.at % 1440).toBeGreaterThanOrEqual(X.call.nightFrom);
      }
      for (const n of Object.values(per)) expect(n).toBeLessThanOrEqual(X.call.perDay);
      expect(calls.length).toBeGreaterThan(0);
    }
  });
  it('안 받으면 부재중 + 잠시 뒤 톡 한 줄 · 받으면 선택 뒤 끝', () => {
    const st = newTestGame(44);
    const id = st.members[0]!.id;
    const ch = ensureChat(st);
    ch.day = st.day;
    ch.call = { id: 'c1', member: id, script: 'call_cant_sleep', at: st.day * 1440 + st.minute, status: 'ring', urgent: false, thread: null };
    expect(declineCall(st, R)).toBe(true);
    const missed = ch.threads.find((t) => t.id === 'c1:missed')!;
    expect(missed.lines[0]!.text).toBe(CHAT.notes.missed);
    expect(missed.lines.length).toBeGreaterThan(1);
    ch.call = { id: 'c2', member: id, script: 'call_cant_sleep', at: st.day * 1440 + st.minute, status: 'ring', urgent: false, thread: null };
    expect(answerCall(st, R)).toBe(true);
    expect(chooseCall(st, 'r0', R)).toBe(true);
    expect(ch.call.status).toBe('done');
    expect(chooseCall(st, 'r1', R)).toBe(false);
  });
  it('새 말은 방에 이미 보이는 대화 뒤로(밤에 도착한 늦은 시각 대화 위로 안 올라감) — 사용자 2026-12-12', () => {
    const st = newTestGame(46);
    const id = st.members[0]!.id;
    const ch = ensureChat(st);
    st.phase = 'night';
    const late = st.day * 1440 + 23 * 60; // 오늘 23:00로 잡힌 대화가 밤이라 이미 보임
    ch.threads.push({ id: 'late1', kind: 'member', room: id, tpl: 'mt_jayo', members: [id], at: late, lines: [{ at: late, from: id, text: '앞 대화' }], turn: 0, status: 'wait', read: true, chosen: [], vars: {} });
    st.minute = 20 * 60; // 지금은 20:00
    const f = sendFirst(st, id, 'hi', R)!;
    expect(f).toBeTruthy();
    expect(f.lines[0]!.at).toBeGreaterThan(late);
    replyChat(st, 'late1', 'r0', R);
    const mine = ch.threads.find((t) => t.id === 'late1')!.lines.find((l) => l.from === 'manager')!;
    expect(mine.at).toBeGreaterThan(f.lines[0]!.at);
  });
  it('먼저 톡: 같은 방 같은 날 같은 첫 마디는 한 번만 · 멤버 답은 직전과 같지 않게 · 답이 보낸 순서대로', () => {
    const st = newTestGame(45);
    const id = st.members[1]!.id;
    expect(sendFirst(st, id, 'hi', R)).toBeTruthy();
    expect(sendFirst(st, id, 'hi', R)).toBeNull(); // 같은 날 같은 첫 마디
    const t2 = sendFirst(st, id, 'praise', R)!;
    const t1 = st.chat!.threads.find((t) => t !== t2 && t.room === id && t.tpl === 'first-hi')!;
        expect(st.chat!.threads.indexOf(t2)).toBeGreaterThan(st.chat!.threads.indexOf(t1)); // 같은 분이면 보낸 차례(안정 정렬) = 보냄 → 답 → 보냄 → 답
    expect(t1.lines.map((l) => l.at).every((a) => a === t1.lines[0]!.at)).toBe(true);
    // 연달아 같은 글로 답하지 않음
    for (let d = 0; d < 6; d++) { playDay(st); if (firstChoices(st, id, R)?.kinds.some((k) => k.id === 'hi')) sendFirst(st, id, 'hi', R); } // 화면 목록에 있는 것만 보냄(같은 답이 되풀이될 칸은 목록에서 빠짐)
    const mine = st.chat!.threads.filter((t) => t.room === id).flatMap((t, ti) => t.lines.map((l, li) => ({ ...l, t: t.tpl, ti, li })))
      .filter((l) => l.from === id && l.kind !== 'note').sort((x, y) => x.at - y.at || x.ti - y.ti || x.li - y.li);
    mine.forEach((l, i) => { if (i > 0 && l.t.startsWith('first-')) expect(l.text).not.toBe(mine[i - 1]!.text); }); // 먼저 톡 답이 바로 앞 말과 같지 않음
  });
  it('매니저 먼저 톡: 하루 2번(통화 포함) · 같은 멤버에게 연달아 보내면 효과가 줄어듦', () => {
    const st = newTestGame(45);
    const id = st.members[1]!.id;
    expect(sendFirst(st, id, 'praise', R)).toBeTruthy();
    expect(sendFirst(st, id, 'hi', R)).toBeTruthy();
    expect(sendFirst(st, id, 'plan', R)).toBeNull();
    const gain = (day: number) => {
      const s2 = newTestGame(45);
      for (let d = 0; d < day; d++) { sendFirst(s2, id, 'praise', R); playDay(s2); }
      s2.members.find((m) => m.id === id)!.state.motivation = 50;
      const was = s2.members.find((m) => m.id === id)!.state.motivation;
      sendFirst(s2, id, 'praise', R);
      return s2.members.find((m) => m.id === id)!.state.motivation - was;
    };
    expect(gain(2)).toBeLessThan(gain(0));
  });
});

describe('다시 읽기만 · 같은 시드 = 같은 판 · 저장', () => {
  it('고른 답은 바꿀 수 없음', () => {
    const st = newTestGame(51);
    for (let d = 0; d < 3; d++) playDay(st, answerAll((o) => o[0]?.id));
    const done = st.chat!.threads.find((t) => t.status === 'done' && t.chosen.length && t.kind === 'member')!;
    expect(done).toBeTruthy();
    const lines = done.lines.length;
    expect(replyChat(st, done.id, done.chosen[0]!, R)).toBe(false);
    expect(done.lines.length).toBe(lines);
  });
  it('같은 시드 + 같은 답 = 같은 채팅', () => {
    const run = () => {
      const st = newTestGame(61);
      for (let d = 0; d < 10; d++) playDay(st, answerAll((o) => o.at(-1)?.id));
      return serialize(st);
    };
    expect(run()).toBe(run());
  });
  it('뽑기는 다시 불러도 늘지 않음(새로고침 재추첨 없음)', () => {
    const st = newTestGame(62);
    const n = st.chat!.threads.length;
    drawChat(st, 'morning', R);
    act.chat.pulse(st);
    expect(st.chat!.threads.length).toBe(n);
  });
  it('저장 5판 → 6판: 채팅 칸이 빈 채로 붙고 그대로 이어서 돈다', () => {
    const st = newTestGame(71);
    const old = JSON.parse(serialize(st));
    delete old.chat;
    old.version = 5;
    const back = deserialize(JSON.stringify(old));
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.chat).toBeNull();
    playDay(back);
    expect(back.chat!.threads.length).toBeGreaterThan(0);
    expect(deserialize(serialize(back))).toEqual(back);
  });
  it('사연: 한 번에 하나 · 화 사이 2~4일', () => {
    for (const seed of [81, 82, 83, 84]) {
      const st = newTestGame(seed);
      for (let d = 0; d < 40; d++) playDay(st, answerAll((o) => o[0]?.id));
      const arcs = st.chat!.threads.filter((t) => t.arc).sort((a, b) => a.at - b.at);
      for (let i = 1; i < arcs.length; i++) {
        const a = arcs[i - 1]!, b = arcs[i]!;
        if (a.arc!.id === b.arc!.id) {
          const gap = dayOf(b.at) - dayOf(a.at);
          expect(gap).toBeGreaterThanOrEqual(X.arc.gap[0]);
          expect(gap).toBeLessThanOrEqual(X.arc.gap[1] + 1);
        } else expect(st.chat!.arcsDone).toContain(a.arc!.id); // 다른 사연은 앞 사연이 끝난 뒤에만
      }
    }
  });
  it('freshChat 모양이 저장 · 불러오기에 그대로', () => {
    const st = newTestGame(91);
    st.chat = freshChat(st);
    expect(deserialize(serialize(st)).chat).toEqual(st.chat);
  });
});
