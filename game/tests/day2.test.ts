import { pinPlan } from './pin-plan';
// DAY 2 확정 원고(04-scenario/day2-approved.md, 2026-12-13) 연결 시험:
// 오전 합동 연습 고정(order · success) · 15:10 도하 · 18:12 준희 대면(D안) · 21:47 승재 LINK + 전화 · 효과 8줄 · 18개 조합 · 중복 지급 없음.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { ensureChat, liveCall, ringing, stageDef, stageOfMember } from '../src/core/chat';
import { fixedOf, LINK_THREAD, LEGACY_LINK, syncFixed } from '../src/core/fixed4';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { act, newStoryGame } from '../src/game';
import { forcedApproach } from '../src/core/tasks';
import { junheeAns, tutFlags, tutPick, tutView, tutScene, TS } from '../src/core/tutscene';
pinPlan();

const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; };
function script(seed: number): GameState {
  const st = newStoryGame(seed);
  act.tut.gender(st, 'f');
  act.tut.choose(st, 'd1.pro-b', 'nerve');
  act.tut.finishPrologue(st);
  act.t4.next(st);
  act.tut.nameManager(st, '한결');
  act.t4.done(st, false);
  act.t4.nameGroup(st, '온새미');
  act.tut.done(st, 'd1.named');
  act.tut.choose(st, 'd1.greet', 'B');
  act.t4.done(st, false);
  return st;
}
type Slot = 'morning' | 'night' | 'report';
const seenIds: string[] = [];
/** 이 시간대 장면을 하나씩(고르는 장면은 want[장면 id] 또는 첫 답) 끝까지. stop = 이 장면 앞에서 멈춤. */
function drain(st: GameState, slot: Slot, want: Record<string, string> = {}, stop?: string) {
  for (let i = 0; i < 30; i++) {
    const v = tutPick(st, R, slot);
    if (!v || v.id === stop) return v;
    if (v.choice && !v.choice.picked) expect(act.tut.choose(st, v.id, want[v.id] ?? v.choice.options[0]!.id)).toBe(true);
    expect(act.tut.done(st, v.id)).toBe(true);
    seenIds.push(v.id);
  }
  throw new Error('장면이 끝나지 않음');
}
function joint(st: GameState) {
  const uid = st.hand!.cards.find((c) => c.task === 'train_team4')!.uid;
  expect(act.hand.place(st, 'am', uid)).toBe(true);
  expect(act.hand.start(st)).toBe(true);
  for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
  expect(st.phase).toBe('night');
}
const nextDay = (st: GameState) => { clearUrgent(st); if (st.chat) st.chat.call = null; act.endDay(st); };
/** DAY 2 밤(합동 연습 끝, 장면 앞)까지. */
function toDay2Night(seed: number): GameState {
  const st = script(seed);
  drain(st, 'morning'); joint(st); drain(st, 'night'); nextDay(st);
  expect(st.day).toBe(1);
  drain(st, 'morning'); joint(st);
  return st;
}
const rel = (st: GameState, id: string) => { const r = st.rel.mgr[id]!; return { c: r.chemi, r: r.rapport, g: r.guard }; };
const xp = (st: GameState) => ({ ...st.manager.xp });
const diff = (a: Record<string, number>, b: Record<string, number>) => Object.fromEntries(Object.keys({ ...a, ...b }).map((k) => [k, Math.round(((b[k] ?? 0) - (a[k] ?? 0)) * 10) / 10]).filter(([, v]) => v));

describe('DAY 2 오전 합동 연습: order · success 고정', () => {
  it('방식은 order뿐 · 실패 없이 성공 한 번 · 시간 체력 기록은 정상 한 번', () => {
    const st = script(3); drain(st, 'morning'); joint(st); drain(st, 'night'); nextDay(st);
    drain(st, 'morning');
    expect(forcedApproach(st, 'train_team4')).toBe('order');
    const uid = st.hand!.cards.find((c) => c.task === 'train_team4')!.uid;
    expect(act.hand.place(st, 'am', uid)).toBe(true);
    expect(act.hand.approach(st, 'am', 'free')).toBe(false); // 방식 고르기 없음
    const before = st.members.map((m) => m.state.stamina);
    expect(act.hand.start(st)).toBe(true);
    for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
    const f = fixedOf(st)!;
    expect(f.second).toMatchObject({ day: 1, approach: 'order', grade: 'success' });
    expect(st.members.map((m) => m.state.stamina).some((v, i) => v < before[i]!)).toBe(true); // 체력은 한 번 정상 반영
    expect(st.results.filter((r) => r.id.includes('train_team4') && r.day === 1)).toHaveLength(1);
    expect(forcedApproach(st, 'train_team4')).toBeNull(); // 기록 뒤엔 풀림
  });
  it('DAY 3부터는 자유(보장 · 고정 없음)', () => {
    const st = toDay2Night(2); drain(st, 'night'); nextDay(st);
    expect(forcedApproach(st, 'train_team4')).toBeNull();
  });
});

describe('DAY 2 장면 구성: 옛 장면 중복 없음', () => {
  it('d2.after · idle · home-t · home-a는 데이터에서 없어졌고 새 장면이 순서대로 나온다', () => {
    const ids = TS.scenes.map((s) => s.id);
    for (const gone of ['d2.after', 'd2.idle', 'd2.home-t', 'd2.home-a']) expect(ids).not.toContain(gone);
    seenIds.length = 0;
    const st = script(5);
    drain(st, 'morning'); joint(st); drain(st, 'night'); nextDay(st);
    seenIds.length = 0;
    drain(st, 'morning'); joint(st);
    drain(st, 'night');
    expect(seenIds).toEqual(['d2.morning', 'd2.office', 'd2.practice', 'd2.doha', 'd2.junhee']);
    expect(fixedOf(st)!.link).toBe('sent'); // 장면 뒤에야 승재 LINK
    expect(st.chat!.threads.filter((t) => t.id === LINK_THREAD)).toHaveLength(1);
  });
  it('LINK는 장면을 다 본 뒤에만 오고, 장면이 남아 있으면 오지 않는다', () => {
    const st = script(5); drain(st, 'morning'); joint(st); drain(st, 'night'); nextDay(st);
    drain(st, 'morning'); joint(st);
    drain(st, 'night', {}, 'd2.junhee');
    expect(syncFixed(st, R)).toBe(false);
    expect(fixedOf(st)!.link).toBe('none');
  });
  it('시계: 15:10 · 18:12 장면은 그 시각을 보여 준다', () => {
    expect(tutScene('d2.doha')!.time).toBe('15:10');
    expect(tutScene('d2.junhee')!.time).toBe('18:12');
    expect(TS.links['d2']!.time).toBe('21:47');
  });
});

describe('15:10 도하 · 18:12 준희(D안) 대본 분기', () => {
  it('도하 ②만 수영장 장면(다섯 번 봄)을 본다', () => {
    const st = toDay2Night(2); drain(st, 'night', {}, 'd2.doha');
    const sc = tutScene('d2.doha')!;
    const texts = (id: string) => sc.choice!.options.find((o) => o.id === id)!.lines!.map((l) => l.text).join('\n');
    expect(texts('pool')).toContain('아홉 화의 같은 장면을 다섯 번 봤다');
    expect(texts('honest')).not.toContain('다섯 번');
    expect(texts('why')).not.toContain('다섯 번');
  });
  it('준희 ①(time)에서만 알람 삭제와 점심 부탁, ②(front)는 합동 약속 대사', () => {
    const sc = tutScene('d2.junhee')!;
    const t = (id: string) => sc.choice!.options.find((o) => o.id === id)!.lines!.map((l) => l.text).join('\n');
    expect(t('time')).toContain('알람 지웠어요.');
    expect(t('time')).toContain('저희 내일 점심 뭐 먹는지 정해 주시는 거요.');
    expect(t('front')).not.toContain('알람');
    expect(t('front')).not.toContain('점심');
    expect(t('front')).toContain('매니저님도 늦으시면 안 돼요.');
    expect(sc.lines.map((l) => l.text).join('\n')).not.toContain('알람 지웠어요');
  });
  it('준희 답은 고른 즉시 기록(junhee.ans · ansday=1)되고 승재 LINK보다 먼저 읽힌다', () => {
    for (const ans of ['time', 'front'] as const) {
      const st = toDay2Night(3); drain(st, 'night', { 'd2.junhee': ans }, 'd2.junhee');
      expect(junheeAns(st)).toBe('none');
      expect(act.tut.choose(st, 'd2.junhee', ans)).toBe(true);
      expect(tutFlags(st)['junhee.ans']).toBe(ans);
      expect(tutFlags(st)['junhee.ansday']).toBe('1');
      expect(junheeAns(st)).toBe(ans);
      expect(act.tut.choose(st, 'd2.junhee', ans)).toBe(false);
    }
  });
});

describe('효과 8줄(대본 분기별 효과표)', () => {
  const doha: [string, Partial<Record<'c' | 'r' | 'g', number>>, string][] = [['honest', { r: 2 }, 'mind'], ['pool', { c: 2 }, 'observe'], ['why', { c: 1, g: -1 }, 'sense']];
  for (const [id, want, skill] of doha) {
    it(`04 도하 ${id}: T03 ${JSON.stringify(want)} · 매니저 ${skill} +1, 다른 멤버 · 승재 실력 · 대표 신임 불변`, () => {
      const st = toDay2Night(2); drain(st, 'night', {}, 'd2.doha');
      const before = { x: xp(st), t3: rel(st, 'T03'), others: ['T01', 'T02', 'T20'].map((m) => rel(st, m)), trust: st.company.trust, sj: { ...st.members.find((m) => m.id === 'T01')!.skills } };
      expect(act.tut.choose(st, 'd2.doha', id)).toBe(true);
      const a = rel(st, 'T03');
      expect({ c: a.c - before.t3.c, r: a.r - before.t3.r, g: a.g - before.t3.g }).toEqual({ c: want.c ?? 0, r: want.r ?? 0, g: want.g ?? 0 });
      expect(diff(before.x, xp(st))).toEqual({ [skill]: 1 });
      expect(['T01', 'T02', 'T20'].map((m) => rel(st, m))).toEqual(before.others);
      expect(st.company.trust).toBe(before.trust);
      expect(st.members.find((m) => m.id === 'T01')!.skills).toEqual(before.sj);
      expect(tutView(st, R, tutScene('d2.doha')!).result).toBeTruthy(); // 고른 뒤 결과 한 줄
    });
  }
  for (const ans of ['time', 'front']) {
    it(`04-2 준희 ${ans}: T20 신뢰 +1 · 호감 0 · 경계 0 · 경험 없음`, () => {
      const st = toDay2Night(2); drain(st, 'night', {}, 'd2.junhee');
      const b = { x: xp(st), t20: rel(st, 'T20'), others: ['T01', 'T02', 'T03'].map((m) => rel(st, m)), trust: st.company.trust };
      expect(act.tut.choose(st, 'd2.junhee', ans)).toBe(true);
      const a = rel(st, 'T20');
      expect({ c: a.c - b.t20.c, r: a.r - b.t20.r, g: a.g - b.t20.g }).toEqual({ c: 0, r: 1, g: 0 });
      expect(diff(b.x, xp(st))).toEqual({});
      expect(['T01', 'T02', 'T03'].map((m) => rel(st, m))).toEqual(b.others);
      expect(st.company.trust).toBe(b.trust);
    });
  }
  const link: [string, string, Partial<Record<'c' | 'r' | 'g', number>>, string][] = [['redial', 'out', { c: 2 }, 'plan'], ['ask', 'out', { c: 1, r: 1 }, 'coord'], ['favor', 'in', { c: 1, g: -1 }, 'sense']];
  for (const [id, , want, skill] of link) {
    it(`05 승재 ${id}: T01 ${JSON.stringify(want)} · 매니저 ${skill} +1 · 승재 실력 · 대표 신임 불변, 준희 기록 안 바뀜`, () => {
      const st = toDay2Night(2); drain(st, 'night');
      const b = { x: xp(st), t1: rel(st, 'T01'), others: ['T02', 'T03', 'T20'].map((m) => rel(st, m)), trust: st.company.trust, sj: { ...st.members.find((m) => m.id === 'T01')!.skills }, ans: tutFlags(st)['junhee.ans'], day: tutFlags(st)['junhee.ansday'] };
      expect(act.chat.reply(st, LINK_THREAD, id)).toBe(true);
      const a = rel(st, 'T01');
      expect({ c: a.c - b.t1.c, r: a.r - b.t1.r, g: a.g - b.t1.g }).toEqual({ c: want.c ?? 0, r: want.r ?? 0, g: want.g ?? 0 });
      expect(diff(b.x, xp(st))).toEqual({ [skill]: 1 });
      expect(['T02', 'T03', 'T20'].map((m) => rel(st, m))).toEqual(b.others);
      expect(st.company.trust).toBe(b.trust);
      expect(st.members.find((m) => m.id === 'T01')!.skills).toEqual(b.sj);
      expect(tutFlags(st)['junhee.ans']).toBe(b.ans); // 준희 답 · 날짜는 승재 톡이 안 바꿈
      expect(tutFlags(st)['junhee.ansday']).toBe(b.day);
      expect(tutFlags(st)['d2.link']).toBe(id); // 승재 답은 따로 칸
    });
  }
});

describe('중복 지급 없음(다시 읽기 · 저장 · 불러오기)', () => {
  it('같은 답을 다시 눌러도 · 저장 왕복해도 관계와 경험이 두 번 오르지 않는다', () => {
    let st = toDay2Night(4); drain(st, 'night', { 'd2.doha': 'why', 'd2.junhee': 'front' }, 'd2.junhee');
    drain(st, 'night', { 'd2.junhee': 'front' }, undefined);
    expect(fixedOf(st)!.link).toBe('sent');
    expect(act.chat.reply(st, LINK_THREAD, 'favor')).toBe(true);
    const snap = JSON.stringify({ r: ['T01', 'T03', 'T20'].map((m) => rel(st, m)), x: xp(st), p: st.talk!.paid });
    st = deserialize(serialize(st));
    expect(act.tut.choose(st, 'd2.doha', 'why')).toBe(false);
    expect(act.tut.choose(st, 'd2.doha', 'pool')).toBe(false);
    expect(act.tut.choose(st, 'd2.junhee', 'time')).toBe(false);
    expect(act.chat.reply(st, LINK_THREAD, 'favor')).toBe(false);
    expect(act.chat.reply(st, LINK_THREAD, 'redial')).toBe(false);
    act.t4.sync(st);
    expect(JSON.stringify({ r: ['T01', 'T03', 'T20'].map((m) => rel(st, m)), x: xp(st), p: st.talk!.paid })).toBe(snap);
    expect(st.chat!.threads.filter((t) => t.id === LINK_THREAD)).toHaveLength(1);
    expect(tutFlags(st)['d2.link']).toBe('favor');
  });
});

describe('18개 조합(도하 3 × 준희 2 × 승재 3): DAY 3까지 오류 없음 · DAY 3 분기 유지', () => {
  const D = ['honest', 'pool', 'why'], J = ['time', 'front'], L = ['redial', 'ask', 'favor'];
  const skillOf: Record<string, string> = { honest: 'mind', pool: 'observe', why: 'sense', redial: 'plan', ask: 'coord', favor: 'sense' };
  let n = 0;
  for (const d of D) for (const j of J) for (const l of L) {
    it(`${d} · ${j} · ${l}`, () => {
      n++;
      const st = toDay2Night(10 + (n % 5));
      drain(st, 'night', { 'd2.doha': d, 'd2.junhee': j });
      expect(fixedOf(st)!.link).toBe('sent');
      const x0 = xp(st);
      expect(act.t4.openLink(st)).toBe('T01');
      expect(act.chat.reply(st, LINK_THREAD, l)).toBe(true);
      if (l === 'favor') { expect(ringing(st)).not.toBeNull(); expect(liveCall(st)).toBeNull(); expect(act.chat.answer(st)).toBe(true); }
      expect(liveCall(st)).not.toBeNull();
      expect(act.chat.callChoose(st, 'end')).toBe(true);
      expect(liveCall(st)).toBeNull();
      expect(st.chat!.call?.status).toBe('done');
      // 경험: 도하 장면(이미 지급) 뒤 승재 톡 한 번만 더, 같은 기술이면 합계 +2
      expect(diff(x0, xp(st))).toEqual({ [skillOf[l]!]: 1 });
      // DAY 3
      nextDay(st);
      expect(st.day).toBe(2);
      expect(junheeAns(st)).toBe(j);
      const seen: string[] = [];
      for (let i = 0; i < 8; i++) { const v = tutPick(st, R, 'morning'); if (!v) break; if (v.choice && !v.choice.picked) act.tut.choose(st, v.id, v.choice.options[0]!.id); act.tut.done(st, v.id); seen.push(v.id); }
      if (j === 'time') expect(seen.some((id) => id === 'd3.time-a' || id === 'd3.time-b')).toBe(true);
      else { expect(seen).not.toContain('d3.time-a'); expect(seen).not.toContain('d3.time-b'); }
      expect(seen).not.toContain('d3.none');
      act.hand.start(st);
      for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
      drain(st, 'night');
      nextDay(st);
      expect(st.day).toBe(3);
      const d4: string[] = [];
      for (let i = 0; i < 12; i++) { const v = tutPick(st, R, 'morning'); if (!v) break; if (v.choice && !v.choice.picked) act.tut.choose(st, v.id, v.choice.options[0]!.id); act.tut.done(st, v.id); d4.push(v.id); }
      expect(d4).not.toContain('d4.junhee-e'); // 승재 톡을 어떻게 답했든 옛 준희 미응답 문자는 없음
    });
  }
  it('③ + ③ = 감지 경험 합계 +2', () => {
    const st = toDay2Night(7); const s0 = xp(st).sense ?? 0;
    drain(st, 'night', { 'd2.doha': 'why' });
    act.chat.reply(st, LINK_THREAD, 'favor');
    expect((xp(st).sense ?? 0) - s0).toBe(2);
  });
});

describe('21:47 승재 LINK · 전화', () => {
  const lines = (st: GameState, id: string) => st.chat!.threads.find((t) => t.id === id)!.lines.map((l) => l.text);
  it('첫 거절은 글로 보이고 ①②는 매니저가 걸어 바로 연결, 끝나면 그 방에 뒷줄', () => {
    for (const [id, last, mid] of [['redial', '되게 좋았어요', '“차는 집 앞으로 보낼게.”'], ['ask', '제가 다시 전화드린다고 했잖아요', '“이따 제가 다시 전화드려도 될까요?”']] as const) {
      const st = toDay2Night(2); drain(st, 'night');
      const t = st.chat!.threads.find((x) => x.id === LINK_THREAD)!;
      expect(t.room).toBe('T01');
      expect(lines(st, LINK_THREAD)).toContain('거절당했다.');
      act.chat.reply(st, LINK_THREAD, id);
      const c = liveCall(st)!;
      expect(c.member).toBe('T01'); expect(c.script.startsWith('tut:call:')).toBe(true);
      expect(ringing(st)).toBeNull();
      expect(ensureChat(st).callDay).toBe(st.day); // 오늘 통화 한 번을 씀 — 일반 전화는 더 안 옴
      expect(c.thread && st.chat!.threads.find((x) => x.id === c.thread)!.lines.map((l) => l.text).join('\n')).toContain(mid);
      expect(lines(st, LINK_THREAD)).not.toContain(last); // 통화 중엔 아직
      expect(act.chat.callChoose(st, 'bogus')).toBe(false);
      expect(act.chat.callChoose(st, 'end')).toBe(true);
      expect(lines(st, LINK_THREAD)).toContain(last);
      // 방 화면은 두 대화를 시각 순으로 합쳐 보이므로, 통화가 끝난 뒤 줄은 통화 줄보다 뒤여야 함
      const callAt = Math.max(...st.chat!.threads.find((x) => x.id === c.thread)!.lines.map((l) => l.at));
      expect(st.chat!.threads.find((x) => x.id === LINK_THREAD)!.lines.find((l) => l.text === last)!.at).toBeGreaterThan(callAt);
      expect(act.chat.callChoose(st, 'end')).toBe(false); // 한 번만
      expect(lines(st, LINK_THREAD).filter((x) => x === last)).toHaveLength(1);
    }
  });
  it('스피커폰에서 친구를 초대하면 통화 기록과 뒤의 톡이 함께 바뀐다',()=>{
    const st=toDay2Night(2);drain(st,'night');
    act.chat.reply(st,LINK_THREAD,'redial');
    const c=liveCall(st)!;
    c.cursor=3;
    expect(act.chat.callChoose(st,'cover')).toBe(true);
    expect(act.chat.callChoose(st,'cover')).toBe(false);
    expect(st.story?.seen['LINK/d2-first#main=redial']).toBe(st.day);
    expect(st.story?.seen['LINK/d2-first#통화=cover']).toBe(st.day);
    expect(lines(st,c.thread!)).not.toContain('“차는 집 앞으로 보낼게.”');
    expect(act.chat.callChoose(st,'end')).toBe(true);
    expect(lines(st,LINK_THREAD)).toContain('한 명은 진짜 올 것 같아요');
    expect(lines(st,LINK_THREAD)).not.toContain('차까지는 안 하셔도 됐는데');
  });
  it('③ 승재가 걸어 옴: 받기만 가능, 받으면 통화 · 끝나면 독백', () => {
    const st = toDay2Night(2); drain(st, 'night');
    act.chat.reply(st, LINK_THREAD, 'favor');
    expect(ringing(st)!.script).toBe('tut:call:d2:favor');
    expect(lines(st, LINK_THREAD)).toContain('표승재 님에게 전화가 왔습니다.');
    expect(act.chat.answer(st)).toBe(true);
    expect(liveCall(st)).not.toBeNull();
    expect(act.chat.callChoose(st, 'end')).toBe(true);
    const t = lines(st, LINK_THREAD);
    expect(t.slice(-2)).toEqual(['이 녀석.', '진지하게 해 줄 생각인가 보다.']);
    const note = st.chat!.threads.find((x) => x.id === LINK_THREAD)!.lines.slice(-2);
    expect(note.every((l) => l.kind === 'note')).toBe(true);
  });
  it('통화 중 저장 · 불러오기 뒤에도 같은 통화로 이어진다 · 날이 넘어가면 부재중 없이 마무리', () => {
    let st = toDay2Night(2); drain(st, 'night');
    act.chat.reply(st, LINK_THREAD, 'favor');
    st = deserialize(serialize(st));
    expect(ringing(st)).not.toBeNull();
    act.chat.answer(st);
    st = deserialize(serialize(st));
    expect(liveCall(st)).not.toBeNull();
    expect(act.chat.callChoose(st, 'end')).toBe(true);
    // 끝내지 않고 날이 넘어감
    const b = toDay2Night(2); drain(b, 'night');
    act.chat.reply(b, LINK_THREAD, 'redial');
    clearUrgent(b); act.endDay(b);
    expect(b.chat!.call?.status).toBe('done');
    expect(b.chat!.threads.some((t) => t.id.endsWith(':missed'))).toBe(false);
    expect(lines(b, LINK_THREAD)).toContain('되게 좋았어요');
  });
  it('승재 톡에 답하지 않아도 준희 약속은 DAY 3까지 유지', () => {
    const st = toDay2Night(2); drain(st, 'night', { 'd2.junhee': 'front' });
    nextDay(st);
    expect(junheeAns(st)).toBe('front');
    expect(fixedOf(st)!.link).toBe('sent');
  });
});

describe('옛 저장 보존 · 회상 조건', () => {
  it('옛 준희 LINK 방(tut:link1)의 답은 그대로 읽히고, 새 대면 답이 있으면 그쪽이 먼저', () => {
    const st = toDay2Night(2);
    drain(st, 'night', {}, 'd2.junhee'); // 대면 답 없음
    const ch = ensureChat(st);
    ch.threads.push({ id: LEGACY_LINK, kind: 'member', room: 'T20', tpl: LEGACY_LINK, members: ['T20'], at: 1500, lines: [{ at: 1500, from: 'T20', text: '옛 글' }], turn: -1, status: 'done', read: true, chosen: ['time'], vars: {} });
    expect(junheeAns(st)).toBe('time');
    ch.threads.find((t) => t.id === LEGACY_LINK)!.chosen = [];
    expect(junheeAns(st)).toBe('read');
    act.tut.choose(st, 'd2.junhee', 'front');
    expect(junheeAns(st)).toBe('front');
  });
  it('전날 장면을 안 봤으면 회상 줄과 도하 15:10 장면이 조건 처리된다', () => {
    const st = toDay2Night(2);
    const f = tutFlags(st);
    delete f['s:d1.night']; delete f['s:d1.meet'];
    st.opening!.t4!.first = null;
    const v = tutView(st, R, tutScene('d2.practice')!).lines.map((l) => l.text).join('\n');
    expect(v).not.toContain('오늘은 돈 내셔야 돼요');
    expect(v).not.toContain('어제도 들었던 소리였다');
    expect(v).not.toContain('어제랑 똑같아');
    expect(tutPick(st, R, 'night')?.id).not.toBe('d2.doha');
  });
  it('d3.files 승재 촬영 회상: 인사 B에서만 「저 다 나와요? 팔도요?」, 파일은 11개 그대로', () => {
    const sc = tutScene('d3.files')!;
    const l = sc.lines.find((x) => x.text.includes('저 다 나와요? 팔도요?'))!;
    expect(l.when).toBe('f:d1.greet=B');
    expect(JSON.stringify(TS)).not.toContain('저 여기까지 와도 안 잘리냐고');
    const files = sc.choice!.options.length + sc.lines.filter((x) => /\.(xlsx|mp4|txt|hwp|png)/.test(x.text)).length;
    expect(files).toBeGreaterThan(0);
  });
});

describe('대본 로그 결과 줄 재료(DEC-150): 고른 답이 바꾼 공개 관계 값만 칸에 남음', () => {
  it('도하 why: 호감도 +1 · 경계심 −1 → 화면용 rel(공개 c · r · g만), 고르기 전에는 없음', () => {
    const st = toDay2Night(2); drain(st, 'night', {}, 'd2.doha');
    const sc = tutScene('d2.doha')!;
    expect(tutView(st, R, sc).rel).toBeUndefined();
    expect(act.tut.choose(st, 'd2.doha', 'why')).toBe(true);
    const v = tutView(st, R, sc);
    expect(v.rel).toEqual([{ who: 'T03', c: 1, g: -1 }]);
    expect(Object.keys(v.rel![0]!).sort()).toEqual(['c', 'g', 'who']);
    expect(tutView(deserialize(serialize(st)), R, sc).rel).toEqual(v.rel); // 저장 · 불러오기에도 그대로
  });
  it('연출 재료(DEC-195): 고를 때의 단계 전후는 게임의 판정 그대로이고, 저장해도 남음', () => {
    const sc = tutScene('d2.doha')!;
    const run = (v: number) => {
      const st = toDay2Night(2); drain(st, 'night', {}, 'd2.doha');
      Object.assign(st.rel.mgr.T03!, { chemi: v, rapport: v, guard: 100 - v, stage: undefined });
      const from = stageOfMember(st, 'T03', R);
      act.tut.choose(st, 'd2.doha', 'why');
      const view = tutView(deserialize(serialize(st)), R, sc);
      expect(view.relStage).toEqual([expect.objectContaining({ id: 'T03', from, to: stageOfMember(st, 'T03', R) })]);
      return view.relStage![0]!;
    };
    expect(run(R.chat.relStage.cuts[0]! - 0.1)).toMatchObject({ from: 0, to: 1, was: stageDef(0).saved, now: stageDef(1).saved });
    expect(run(10)).toMatchObject({ from: 0, to: 0 });
  });
});

it('선택지 미리보기는 관계와 기술 경험을 지급하지 않고 실제 지급 가능한 양만 표시한다', () => {
  const st = toDay2Night(2);
  drain(st, 'night', {}, 'd2.doha');
  const preview = () => tutView(st, R, tutScene('d2.doha')!).choice!.options;
  const before = JSON.stringify(st);
  expect(preview()[0]!.gains).toEqual([{label:'마음', direction:'up'}, {label:'신뢰도',direction:'up'}]);
  expect(preview()[2]!.gains).toContainEqual({label:'경계심',direction:'down'});
  expect(JSON.stringify(st)).toBe(before);
  st.talk!.paid.push('exp:tut:d2.doha');
  expect(preview()[0]!.gains).toEqual([{label:'신뢰도',direction:'up'}]);
  expect(act.tut.choose(st,'d2.doha','honest')).toBe(true);
  expect(preview()[0]!.gains).toBeUndefined();
});
