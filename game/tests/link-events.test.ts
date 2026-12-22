// LINK 관계 사건 · 전화 · 개인톡(Codex LINK 대본, link-events.ts · data/link-events.json · rules.link).
// 데이터 검사 · 첫 주엔 안 나옴 · 조건(실제 상태) · 모든 사건이 곁가지까지 끝까지 · 놓친 전화 · 하루 한 통 · 한 번만 · 옛 저장 · 숨김 값 없음.
import { describe, expect, it } from 'vitest';
// @ts-expect-error mjs 도구
import { allowedMoods } from '../tools/mood-check.mjs';
import { RULES as R } from '../src/core/config';
import { CHAT, absNow, callOptions, ensureChat, liveCall, ringing, threadOptions } from '../src/core/chat';
import { LINK, lkSync, test as lkTest, type LkEvent } from '../src/core/link-events';
import type { ChatThread } from '../src/core/chat-model';
import { SAVE_VERSION, type GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { fixedIntroView } from '../src/core/fixed4';
import { recommendParts, setParts } from '../src/core/song';
import { freshFeed } from '../src/core/feed';
import { act, newStoryGame } from '../src/game';

const HIDDEN = ['라포', '가드', '케미', '콤비', '크랙', '충성', '기질', '화법', '포텐', '성공 확률'];
const started = (seed = 7): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  act.t4.next(st);
  act.t4.done(st, false);
  expect(fixedIntroView(st)!.step).toBe('name');
  act.t4.nameGroup(st, '온새미');
  act.t4.done(st, false);
  return st;
};
const NAMES: Record<string, string> = { T01: '표승재', T02: '진태건', T03: '남도하', T20: '안준희' };
/** 조건을 모두 갖춘 판: 업무 기록 · 승재가 제작을 맡음 · 곡 편곡 · 공개된 곡에 준희 · 공개 글 · P04 댓글 · 라이벌 · 같은 칭찬 · 도하 × 준희 업무 결과. */
// 시드 고정: LINK 사건이 열리는 시점 · 읽씹 서운함 대상이 시작 실력 · 뽑기에 따라 달라짐(시작 실력 개편 때 시드 1로 다시 고름).
function rich(seed = 1): GameState {
  const st = started(seed);
  for (const t of ['ext_meeting', 'ext_meeting', 'field_shoot', 'train_joint', 'rel_meal']) st.processed.push(`d${st.processed.length}:${t}.small:T03`);
  st.seungjae = { events: {}, shoots: 1, centerTests: 0, shootRole: 'produce', extraTake: false, facts: {} };
  (st as any).song = { openedDay: 3, stage: 'done', cands: [], picked: 'x', arrange: 'original', firstVerse: null, ending: null, extra: null, record: { day: 5, song: 'x', arrange: 'original', firstVerse: 'a', ending: 'b', extra: null, cast: ['T01', 'T20'], credit: { arrange: false }, landed: true }, keep: null, takes: ['T01', 'T20'] };
  (st as any).feed = { seq: 0, salt: 1, posts: [{ id: 'p', at: 0, kind: 'official', author: 'official', photo: null, text: '', likes: 0, comments: 3, lines: ['a', '나 재하 검색하다 여기까지 옴 ㅋㅋ', 'c'], lineIds: ['x', 'team_search_jaeha', 'z'], signal: null }], buzz: [], fans: [], officialDay: null, blocks: [], tasks: [], hidden: [], signals: [], notes: [], badge: 0, lastNight: null, lastDraft: null, lastTroll: null, rival: { name: '라이벌', members: [], debuted: null, last: null } };
  st.results.push({ id: 'r', day: 5, minute: 0, title: '섭외 미팅 — 남도하, 안준희', approach: null, text: '', roll: null, changes: [], relationNotes: [] });
  st.link = { ev: {}, lastStart: -99, today: { day: -1, n: 0, c: 0 }, praise: { T20: 100, T02: 101 } };
  return st;
}
const clear = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; };
const newDay = (st: GameState) => { clear(st); st.day += 1; st.minute = 9 * 60; st.phase = 'morning'; if (st.hand) st.hand.day = st.day; };
const toNight = (st: GameState) => { clear(st); st.phase = 'night'; st.minute = 22 * 60 + 30; };

/** 채팅 대화는 keepDays 뒤 정리되므로, 시험은 본 대화를 따로 모아 둠(참조라 나중 변화도 보임). */
const SEEN = new WeakMap<GameState, Map<string, ChatThread>>();
const track = (st: GameState) => {
  const m = SEEN.get(st) ?? new Map<string, ChatThread>();
  SEEN.set(st, m);
  for (const t of ensureChat(st).threads) if (t.tpl.startsWith('lk:')) m.set(t.id, t);
};
type Pick = 'first' | 'last' | number;
const choose = (opts: { id: string }[], pick: Pick) => (pick === 'first' ? opts[0] : pick === 'last' ? opts.at(-1) : opts[Math.min(pick, opts.length - 1)])!;
/** 하루: 아침 톡 → 답 → 밤 전화 → 받기(또는 놓침) → 고르기. 이 틀이 하루에 보낸 장면 수를 돌려줌. */
function play(st: GameState, pick: Pick, missCalls = false, ignoreName = false, callPick: Pick = pick): { beats: number; calls: number } {
  newDay(st);
  act.chat.pulse(st);
  const n0 = st.link?.today.day === st.day ? st.link.today.n : 0;
  let calls = 0;
  const answerWaiting = () => {
    for (const t of ensureChat(st).threads.filter((x) => x.status === 'wait' && x.kind !== 'call' && !x.tpl.startsWith('tut:'))) {
      if (ignoreName && t.tpl === "lk:slate:name") continue;
      const o = threadOptions(st, t);
      if (!o.length) continue;
      if (t.tpl.startsWith('lk:')) act.chat.reply(st, t.id, choose(o, pick).id);
      else act.chat.reply(st, t.id, (o.find((x) => !x.line) ?? o[0]!).id); // 다른 연락은 다정하게 답해 사적 LINK가 닫히지 않게
    }
  };
  st.minute = 12 * 60;
  act.chat.pulse(st);
  track(st);
  answerWaiting();
  toNight(st);
  act.chat.pulse(st);
  answerWaiting();
  const c = ringing(st);
  if (c && c.script.startsWith('lk:')) {
    calls++;
    if (missCalls) { track(st); act.chat.decline(st); }
    else {
      act.chat.answer(st);
      const live = liveCall(st);
      if (live) { const opts = callOpts(st); if (opts.length) act.chat.callChoose(st, choose(opts, callPick).id); }
    }
  } else if (c) { act.chat.answer(st); const o = callOpts(st); if (o.length) act.chat.callChoose(st, o[0]!.id); } // 일반 전화는 받음
  lkSync(st, R);
  track(st);
  void n0;
  return { beats: st.link?.today.day === st.day ? st.link.today.n : 0, calls: st.link?.today.day === st.day ? st.link.today.c : 0 };
}
const callOpts = (st: GameState) => callOptions(st, R);

const lkThreads = (st: GameState): ChatThread[] => { track(st); return [...(SEEN.get(st)?.values() ?? [])]; };
const allText = (e: LkEvent) => e.beats.flatMap((b) => [...b.lines, ...(b.missed ?? []), ...(b.unread ?? []), ...(b.opts ?? []).flatMap((o) => [...(o.lines ?? []), ...(o.to ?? []).flatMap((x) => x.lines)])]);

describe('데이터', () => {
  it('사건 28개 · 첫 월말 두 편 + 24개 첫 직원 사건(A~F 18 + G 6) + EP01~06 + 전화/DM 4', () => {
    expect(LINK.events.map((e) => e.id)).toEqual(['rice', 'slate', 'l01', 'l02', 'l04', 'l03', 'g2', 'c', 'f', 'g1', 'a', 'e', 'd', 'b', 'g4', 'g5', 'g6', 'g3', 'ep04', 'ep02', 'drawing', 'ep03', 'ep01', 'ep06', 'ep05', 'verse', 'paper', 'drawer']);
    const ids = new Set(LINK.events.map((e) => e.id));
    expect(ids.size).toBe(LINK.events.length);
    for (const g of ['a', 'b', 'c', 'd', 'e', 'f']) expect(LINK.events.find((e) => e.id === g)!.beats.filter((b) => !/b$/.test(b.id) || g === 'e').length).toBeGreaterThanOrEqual(3);
  });
  it('자리글 · 숨김 값 낱말 · 허용 밖 표정이 없고, 멤버는 T01 · T02 · T03 · T20만', () => {
    const moods: Set<string> = allowedMoods();
    for (const e of LINK.events) {
      expect(e.id).toMatch(/^[a-z0-9]+$/);
      for (const [who, text, mood] of allText(e)) {
        expect(text, e.id).not.toContain('(자리글)');
        for (const h of HIDDEN) expect(text, `${e.id}: ${text}`).not.toContain(h);
        expect(text, e.id).not.toMatch(/\d\s?%/);
        if (mood) expect(moods.has(mood), `${e.id} mood ${mood}`).toBe(true);
        expect(['M', 'N', 'T01', 'T02', 'T03', 'T20', 'ceo', 'writer', 'senior', 'visitor', 'planner', 'rivalmgr', 'applicant', 'crew', 'trainer'], `${e.id} ${who}`).toContain(who);
        if (!['M', 'N'].includes(who) && !/^T/.test(who)) expect(CHAT.rooms[who], `${e.id} room ${who}`).toBeTruthy();
      }
      for (const b of e.beats) for (const o of b.opts ?? []) { expect(o.label).not.toContain('(자리글)'); expect(R.link.fx[o.fx ?? 'w'], `${e.id}.${b.id} fx`).toBeTruthy(); }
    }
  });
  it('모든 전화 장면에 고를 답이 있고, 모든 조건 이름이 읽힌다', () => {
    const st = rich();
    for (const e of LINK.events) {
      for (const b of e.beats) {
        if (b.ch === 'call') expect(b.opts?.length, `${e.id}.${b.id}`).toBeGreaterThan(0);
        for (const c of [...(b.if ?? []), ...(b.req ?? [])]) expect(() => lkTest(st, R, c, { start: 0, i: 0, due: 0, wait: null, picks: {}, done: false })).not.toThrow();
      }
      for (const c of e.gate) expect(() => lkTest(st, R, c)).not.toThrow();
    }
  });
  it('rules.link 값마다 상태 · 출처가 가안 + Codex LINK 대본', () => {
    expect(R.link.firstDay).toBe(7);
    expect(R.link.perDay).toBe(1);
    expect(R.link.hold.ceoPast).toBe(true); // 2026-12-13 사용자: EP05 켬
  });
});

describe('조건', () => {
  it('첫 주(내부 7일 전)에는 아무 사건도 안 열린다', () => {
    const st = rich();
    for (let d = st.day; d < R.link.firstDay - 1; d++) play(st, 'first');
    expect(st.day).toBeLessThan(R.link.firstDay);
    expect(lkThreads(st)).toHaveLength(0);
    expect(st.link?.ev ?? {}).toEqual({});
  });
  it('조건이 없는 판(업무 · 공개 · 곡 기록 없음)에서는 실제 사건을 인용하는 사건이 안 열린다', () => {
    const st = started();
    st.day = 20;
    for (let i = 0; i < 12; i++) play(st, 'first');
    const opened = Object.keys(st.link?.ev ?? {});
    for (const id of ['l01', 'l02', 'l04', 'l03', 'c', 'f', 'a', 'e', 'd', 'b', 'g4', 'g5', 'g6', 'ep02', 'ep03', 'ep04', 'ep01', 'ep06']) expect(opened, id).not.toContain(id); // EP05는 회사 사정(대표 과거)이라 업무 기록 없이도 열림
  });
  it('승재가 제작을 안 맡았으면 A · L02 · EP03은 안 열리고, 팀원이 빠지면 그 사건이 안 열린다', () => {
    const st = rich();
    st.seungjae!.shootRole = 'deferred';
    st.day = 10;
    for (let i = 0; i < 40; i++) play(st, 'first');
    for (const id of ['a', 'l02', 'ep03']) expect(Object.keys(st.link?.ev ?? {}), id).not.toContain(id);
    const t = rich();
    t.members = t.members.filter((m) => m.id !== 'T03');
    t.day = 10;
    for (let i = 0; i < 40; i++) play(t, 'first');
    for (const id of ['l01', 'b', 'd', 'f', 'ep02', 'ep06']) expect(Object.keys(t.link?.ev ?? {}), id).not.toContain(id);
  });
  it('EP04: 같은 칭찬 기록이 없거나 준희가 늦게 받았으면 건너뜀 · 있으면 실제 보낸 문장을 인용', () => {
    const st = rich();
    st.link!.praise = { T20: 105, T02: 101 };
    expect(lkTest(st, R, 'praise2')).toBe(false);
    st.link!.praise = { T02: 101 };
    expect(lkTest(st, R, 'praise2')).toBe(false);
    const ok = rich();
    expect(lkTest(ok, R, 'praise2')).toBe(true);
    ok.day = 10;
    for (let i = 0; i < 60; i++) play(ok, 'first');
    const t = lkThreads(ok).find((x) => x.id === 'lk:ep04:b3');
    expect(t).toBeTruthy();
    expect(t!.lines.some((l) => l.from === 'manager' && l.text === CHAT.first.kinds.find((x) => x.id === 'praise')!.text)).toBe(true);
    expect(t!.lines.some((l) => l.text.includes('%'))).toBe(false);
  });
  it('EP05는 rules link.hold.ceoPast가 꺼져 있으면 안 열리고, 켜면 열린다', () => {
    const off = rich();
    const R0 = { ...R, link: { ...R.link, hold: { ceoPast: false } } };
    expect(lkTest(off, R0, 'rule:ceoPast')).toBe(false);
    expect(lkTest(off, R, 'rule:ceoPast')).toBe(true);
    const st = rich();
    st.day = 25;
    for (let i = 0; i < 90; i++) play(st, 'first'); // DEC-162 선톡 틀 쉼 14일 뒤 61번째에 열림 — 여유 있게 90
    expect(Object.keys(st.link?.ev ?? {})).toContain('ep05');
  });
});

describe('끝까지', () => {
  const run = (pick: Pick, missCalls: boolean, seed = 7) => {
    const st = rich(seed);
    st.day = 8;
    st.processed.push('d3:train_solo.vocal:T01:a', 'd5:train_solo.vocal:T03:b', 'song:parts:3:changed');
    st.song!.keepUsed = true;
    const perDay: number[] = [];
    for (let i = 0; i < 160; i++) { const r = play(st, pick, missCalls); perDay.push(r.beats); if (r.calls > 1) throw new Error('하루 전화 2통'); }
    return { st, perDay };
  };
  for (const [name, pick, miss] of [['첫 답', 'first', false], ['마지막 답', 'last', false], ['전화를 다 놓침', 'first', true]] as [string, Pick, boolean][]) {
    it(`${name}으로 160일: 열린 사건이 모두 끝나고, 하루 한 통을 넘지 않고, 같은 대화가 겹치지 않는다`, () => {
      const { st, perDay } = run(pick, miss);
      expect(Math.max(...perDay)).toBeLessThanOrEqual(R.link.perDay);
      const ev = st.link!.ev;
      expect(Object.keys(ev).length).toBeGreaterThanOrEqual(14);
      for (const [id, e] of Object.entries(ev)) expect(e.done, `${id} ${JSON.stringify(e)}`).toBe(true);
      const ids = lkThreads(st).map((t) => t.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const t of lkThreads(st)) for (const l of t.lines) { expect(l.text).not.toContain('(자리글)'); expect(l.text).not.toContain('%'); }
    });
  }
  it('모든 장면이 한 번이라도 나온다(곁가지는 답 번호를 돌려 가며)', { timeout: 20000 }, () => {
    const seen = new Set<string>();
    for (const pick of ['first', 'last', 1, 2, 0] as Pick[]) {
      const { st } = run(pick, false, 7 + (typeof pick === 'number' ? pick : 0));
      for (const [id, e] of Object.entries(st.link!.ev)) for (const [b, p] of Object.entries(e.picks)) if (p !== 'skip') seen.add(`${id}.${b}`);
    }
    // 공개본을 택한 뒤 전화에서 두 번째와 세 번째 답도 누른다.
    for (const choice of [1, 2]) {
      const st = rich(); st.day = 8;
      for (let day = 0; day < 160 && !st.link?.ev.ep03?.done; day++) play(st, 'first', false, false, choice);
      for (const [b, p] of Object.entries(st.link!.ev.ep03!.picks)) if (p !== 'skip') seen.add('ep03.' + b);
    }
    // 무응답과 부재중 경로도 게임의 실제 시계를 거쳐 수집한다.
    for(const ignore of [true,false]){
      const st=rich(7);st.day=8;
      for(let day=0;day<160&&!st.link?.ev.drawer?.done;day++)play(st,'first',!ignore,ignore);
      for(const id of ['rice','slate','drawer']){
        const e=st.link!.ev[id];
        if(e)for(const [b,p] of Object.entries(e.picks))if(p!=='skip')seen.add(id+'.'+b);
      }
    }
    for (const e of LINK.events) {
      if (e.id === 'ep05') continue;
      for (const b of e.beats) if (`${e.id}.${b.id}` !== 'ep06.b4n') expect(seen.has(`${e.id}.${b.id}`), `${e.id}.${b.id} 안 나옴`).toBe(true); // b4n은 아래 EP06 시험이 따로
    }
  });
  it('놓친 전화: 부재중 알림 + 그 장면의 멤버 글이 남고 다음 장면으로 이어진다(C2 · D1 · F2 · EP01)', () => {
    const { st } = run('first', true);
    for (const [e, b] of [['c', 'c2'], ['d', 'd1'], ['ep01', 'b4']] as const) {
      expect(st.link!.ev[e]!.picks[b], `${e}.${b}`).toBe('missed');
      const def = LINK.events.find((x) => x.id === e)!.beats.find((x) => x.id === b)!;
      const th = lkThreads(st).find((t) => t.tpl===`lk:${e}:${b}` && t.id.endsWith(':missed'))!;
      expect(th, e).toBeTruthy();
      expect(th.lines[0]!.text).toBe(CHAT.notes.missed);
      expect(th.lines.slice(1).map((l) => l.text)).toEqual(def.missed!.map((l) => l[1]));
    }
    expect(st.link!.ev['ep01']!.picks['b5']).toBe('skip'); // 놓쳤으면 같이 하자는 답 장면은 안 옴
  });
  it('전화는 하루 한 통: 이 틀의 전화가 걸린 밤에 일반 전화가 겹치지 않는다', () => {
    const st = rich();
    st.day = 8;
    for (let i = 0; i < 80; i++) {
      play(st, 'first');
      const calls = Object.values(ensureChat(st).threads).filter((t) => t.kind === 'call' && Math.floor(t.at / 1440) === st.day && t.id.endsWith(':talk'));
      expect(calls.length).toBeLessThanOrEqual(1);
    }
  });
  it('답을 안 하면 기한(rules link.expire) 뒤 「답 없음」으로 닫히고 사건은 가지를 따라 계속(읽씹 서운함 없음)', () => {
    const st = rich();
    st.day = 8;
    let t: ReturnType<typeof ensureChat>['threads'][number] | undefined;
    for (let i = 0; i < 30 && !t; i++) { newDay(st); act.chat.pulse(st); t = lkThreads(st).find((x) => x.status === 'wait' && x.kind !== 'call'); }
    expect(t).toBeTruthy();
    const day = st.day;
    const sulk = { ...ensureChat(st).sulk };
    // 이 시험은 LINK 사건의 읽씹만 본다 — 일반 선톡(다른 틀)에 답하지 않아 생기는 서운함(sulk)은 가리고 센다(연락 습관 · 사연이 뽑는 틀을 바꿔도 결과가 안 흔들리게)
    const mute = () => { for (const x of ensureChat(st).threads) if (!x.tpl.startsWith('lk:') && x.status === 'wait') x.status = 'done'; };
    for (let i = 0; i < R.link.expire; i++) { mute(); newDay(st); mute(); act.chat.pulse(st); mute(); }
    expect(st.day - day).toBe(R.link.expire);
    expect(lkThreads(st).find((x) => x.id === t!.id)!.status).toBe('done');
    expect(ensureChat(st).sulk).toEqual(sulk);
    const [eid, bid] = t!.tpl.split(':').slice(1) as [string, string];
    expect(st.link!.ev[eid]!.picks[bid]).toBe('none');
  });
  it('EP06: 안 읽고 지나간 단톡은 삭제 표시와 뒤쪽 줄만 남는다', () => {
    const st = rich();
    st.day = 8;
    for (let i = 0; i < 80 && !lkThreads(st).some((t) => t.id === 'lk:ep06:b2'); i++) play(st, 'first');
    const t = lkThreads(st).find((x) => x.id === 'lk:ep06:b2');
    // 첫 답으로 b1을 눌렀으니 b2가 와 있고, play가 첫 답을 눌러 버렸을 수 있음 → 새 판에서 직접
    const s2 = rich(11);
    s2.day = 8;
    let b2: typeof t;
    for (let i = 0; i < 80 && !b2; i++) {
      newDay(s2); act.chat.pulse(s2);
      for (const x of lkThreads(s2).filter((y) => y.status === 'wait' && y.id !== 'lk:ep06:b2')) act.chat.reply(s2, x.id, threadOptions(s2, x)[0]!.id);
      b2 = lkThreads(s2).find((x) => x.id === 'lk:ep06:b2');
    }
    expect(b2).toBeTruthy();
    for (let i = 0; i < 2; i++) { newDay(s2); act.chat.pulse(s2); }
    const done = lkThreads(s2).find((x) => x.id === 'lk:ep06:b2')!;
    expect(done.lines.filter((l) => l.kind === 'deleted').length).toBeGreaterThanOrEqual(2);
    expect(done.lines.some((l) => l.text === '무슨 일 있어?')).toBe(true);
    expect(done.lines.some((l) => l.text.includes('형이 준희 해'))).toBe(false);
    // 아무것도 못 보고 넘어간 길: 준희가 메뉴를 바꾸려고 연락(역할극을 설명하지 않음)
    for (let i = 0; i < 6; i++) { newDay(s2); act.chat.pulse(s2); }
    expect(s2.link!.ev['ep06']!.picks['b2']).toBe('none');
    const n = lkThreads(s2).find((x) => x.id === 'lk:ep06:b4n')!;
    expect(n.lines[0]!.text).toBe('저 진짜로 메뉴 바꾸려고 전화한 건데요. 뒤에서 자꾸 웃어서.');
  });
});

describe('말풍선 · 표정', () => {
  it('줄마다 표정(mood)이 붙어 채팅 얼굴이 바뀌고, 지문은 알림 줄이다', () => {
    const { st } = (() => { const s = rich(); s.day = 8; for (let i = 0; i < 100; i++) play(s, 'first'); return { st: s }; })();
    const lines = lkThreads(st).flatMap((t) => t.lines);
    expect(lines.some((l) => l.mood === 'smile')).toBe(true);
    expect(lines.filter((l) => l.mood).every((l) => l.from !== 'manager' && l.from !== 'system')).toBe(true);
    expect(lines.filter((l) => l.kind === 'note').every((l) => l.from === 'system')).toBe(true);
  });
});

describe('저장', () => {
  it('판 번호 7(DEC-138) · link 칸이 없는 옛 저장도 정상으로 이어진다', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(25);
    const st = rich();
    const old = deserialize(serialize(st));
    old.link = undefined; // 이 칸이 없던 옛 저장
    old.day = 8;
    for (let i = 0; i < 20; i++) play(old, 'first');
    const L = (old as { link?: { ev: Record<string, unknown> } }).link;
    expect(Object.keys(L?.ev ?? {}).length).toBeGreaterThan(0);
    expect(Object.keys(L?.ev ?? {})).not.toContain('ep04'); // 칭찬 기록이 없으면 건너뜀
  });
  it('중간에 저장했다 불러와도 같은 장면이 두 번 오지 않고 그대로 이어진다', () => {
    const st = rich();
    st.day = 8;
    for (let i = 0; i < 30; i++) play(st, 'first');
    const mid = deserialize(serialize(st));
    const before = lkThreads(mid).length;
    for (let i = 0; i < 60; i++) play(mid, 'first');
    const ids = lkThreads(mid).map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThan(before);
    for (const e of Object.values(mid.link!.ev)) expect(e.i).toBeLessThanOrEqual(10);
    // 같은 날 다시 뽑아도 새로 안 옴
    const n = lkThreads(mid).length;
    act.chat.pulse(mid); act.chat.pulse(mid);
    expect(lkThreads(mid).length).toBe(n);
  });
});

describe('하루 흐름', () => {
  it('새 사건은 startGap일 간격 · 첫 장면 시각은 도착 전에 보이지 않는다', () => {
    const st = rich();
    st.day = 8;
    const starts: number[] = [];
    for (let i = 0; i < 40; i++) { play(st, 'first'); for (const e of Object.values(st.link?.ev ?? {})) if (!starts.includes(e.start)) starts.push(e.start); }
    const s = [...starts].sort((a, b) => a - b);
    for (let i = 1; i < s.length; i++) expect(s[i]! - s[i - 1]!).toBeGreaterThanOrEqual(R.link.startGap);
    expect(absNow(st)).toBeGreaterThan(0);
  });
});


for(const [id,lo,hi] of [['rice',14,21],['slate',21,28]] as const){
  it(id+' 첫 주 금지 · 시작 기간과 네 명 확인',()=>{
    const s=started(),e=LINK.events.find(x=>x.id===id)!;
    expect(e.members.slice().sort()).toEqual(['T01','T02','T03','T20']);
    for(const day of [0,lo-1,lo,hi-1,hi,hi+10]){
      s.day=day;
      expect(e.gate.every(c=>lkTest(s,R,c))).toBe(day>=lo&&day<hi);
    }
  });
}

describe('EP04 · 잘했다고 한 날만', () => {
  for (const [pick, cast, expected, follow] of [
    ['first', true, 'A', 'hand'], [1, true, 'B', 'breath'],
    [1, null, 'C', 'b5'], [1, false, 'C', 'b5'], ['last', true, 'C', 'b5'],
    ['first', true, 'missed', null],
  ] as const) {
    it(`공개곡 참여 ${cast} · ${expected} → ${follow ?? '후속 없음'}`, () => {
      const s = rich();
      if (cast === null) s.song!.record = null;
      else if (!cast) s.song!.record!.cast = ['T01'];
      s.day = 8;
      for (let day = 0; day < 120 && !s.link?.ev.ep04?.done; day++)
        play(s, pick, expected === 'missed');
      const e = s.link!.ev.ep04!;
      expect(e.done).toBe(true);
      expect(e.picks.b4).toBe(expected);
      const ids = lkThreads(s).map(t => t.tpl).filter(id => /^lk:ep04:(hand|breath|b5)$/.test(id));
      expect(ids).toEqual(follow ? ['lk:ep04:' + follow] : []);
    });
  }
});

describe('P1 · 대화 밖에 남는 것', () => {
  for (const choice of ['first', 'last'] as const) {
    it('공개 답글과 공개 영상만 팬 글로 한 번씩 남는다 · ' + choice, () => {
      const s = rich();
      s.day = 8;
      s.feed!.fans = freshFeed(s, R).fans;
      const seen = new Set<string>();
      for (let i = 0; i < 120; i++) {
        play(s, choice);
        for (const post of s.feed!.posts) {
          if (post.kind === 'fan' && /안준희/.test(post.text)) {
            seen.add(post.id);
            expect(post.text).not.toMatch(/엄마|매니저|전화|네 줄/);
          }
        }
      }
      expect(s.link!.ev.drawing!.picks.reply).toBe(choice === 'first' ? 'send' : 'wait');
      expect(s.link!.ev.ep03!.picks.b1).toBe(choice === 'first' ? '1' : '2');
      expect(seen.size).toBe(choice === 'first' ? 2 : 0);
    });
  }
  it('예약 글은 공개되기 전까지 사건의 근거가 아니다', () => {
    const s = rich();
    s.feed!.posts[0]!.at = absNow(s) + 1;
    for (const key of ['feed:official', 'feedline:team_search_jaeha']) expect(lkTest(s, R, key)).toBe(false);
  });
  it('도하와 승재가 같은 주에 보컬을 연습해야 두 파일이 있다', () => {
    const s = rich(); s.day = 25;
    s.processed.push('d13:train_solo.vocal:T01:a', 'd14:train_solo.vocal:T03:b', 'd15:train_solo.dance:T01:c');
    expect(lkTest(s, R, 'vocals:T01+T03')).toBe(false);
    s.processed.push('d16:train_solo.vocal:T01:d');
    expect(lkTest(s, R, 'vocals:T01+T03')).toBe(true);
  });
  for (const changed of [true, false]) {
    it('첫 소절 추천 변경과 다음 회의가 모두 필요 · ' + changed, () => {
      const s = rich(); s.song!.stage = 'parts';
      const draft = recommendParts(s);
      if (changed) draft.firstVerse = s.members.find(m => m.id !== draft.firstVerse)!.id;
      expect(setParts(s, draft, R)).toBeNull();
      expect(lkTest(s, R, 'changedVerse')).toBe(false);
      s.song!.keepUsed = true;
      expect(lkTest(s, R, 'changedVerse')).toBe(changed);
    });
  }
});

it('EP02 첫 연락 뒤 한 달 넘게 지나도 공개곡이 나오면 이어진다', () => {
  const s = rich(); s.day = 8;
  const record = s.song!.record;
  s.song!.record = null;
  for (let i = 0; i < 85; i++) play(s, 'first');
  expect(s.link!.ev.ep02?.done).toBe(true);
  expect(s.link!.ev.drawing).toBeUndefined();
  s.song!.record = record;
  for (let i = 0; i < 40; i++) play(s, 'first');
  expect(s.link!.ev.drawing?.picks.reply).toBe('send');
});

describe('V3 · 사건 시작 분산 (balance-plan §4 V3, DEC-170)', () => {
  const memberEv = LINK.events.filter((e) => e.members.length > 0 && !e.id.startsWith('openup_'));
  const floorOf = (e: { gate: string[] }) => Math.max(0, ...e.gate.filter((g) => /^day:\d+$/.test(g)).map((g) => Number(g.slice(4))));
  it('멤버 사건 중 DAY 36(내부 35) 전에 열 수 있는 것은 절반 이하, 모두 내부 80일 전에는 열 수 있음', () => {
    const early = memberEv.filter((e) => floorOf(e) < 36).length;
    expect(early / memberEv.length).toBeLessThanOrEqual(0.5);
    expect(memberEv.filter((e) => floorOf(e) >= 36).length).toBeGreaterThanOrEqual(Math.floor(memberEv.length / 3));
    expect(memberEv.filter((e) => floorOf(e) >= 50).length).toBeGreaterThanOrEqual(3);
    for (const e of LINK.events) expect(floorOf(e)).toBeLessThanOrEqual(60);
  });
  it('첫 주 · rice · slate · 튜토리얼 주간 사건 날짜는 그대로', () => {
    const f = (id: string) => floorOf(LINK.events.find((e) => e.id === id)!);
    expect([f('rice'), f('slate'), f('g2'), f('g1'), f('l03'), f('l04'), f('g3'), f('ep05')]).toEqual([14, 21, 8, 9, 9, 0, 14, 20]);
  });
});
