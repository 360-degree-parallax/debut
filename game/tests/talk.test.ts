// DEC-138 톡 보상 · 관계 세 값 공개: 시작값 · 선택지 전수 기술 · 총 2점 교체 · 하루 경험 한도 · 관계 100이어도 경험 · 올바른 멤버만 · 중복 지급 없음 · 대표 신임 불변 · 수첩 공개 화면.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { CHAT, absNow, ensureChat, replyChat, replyReward, sendFirst, threadOptions } from '../src/core/chat';
import type { ChatThread } from '../src/core/chat-model';
import { isLifeThread } from '../src/core/link-life';
import { callSkill, replyHint, replySkill } from '../src/core/hint';
import { SKILL_NAME } from '../src/core/manager';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { auditChoices } from '../src/core/talk-audit';
import { expOpen, ensureTalk, payTalk, rewardOf } from '../src/core/talk';
import { act, newStoryGame, newTestGame } from '../src/game';
import { memberRel } from '../src/ui/notebook-view';
import first from '../data/first-cast.json';

const started = (seed: number): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
let n = 0;
/** 멤버 방에 답을 기다리는 일반 톡 한 줄기를 직접 놓는다(틀 id · 첫 줄기). */
function put(st: GameState, tpl: string, room: string, kind: ChatThread['kind'] = 'member'): ChatThread {
  const t: ChatThread = { id: `t:test${n++}`, kind, room, tpl, members: [room], at: absNow(st), lines: [{ at: absNow(st), from: room, text: '안녕' }], turn: 0, status: 'wait', read: false, chosen: [], vars: {} };
  ensureChat(st).threads.push(t);
  return t;
}
const rel = (st: GameState, id: string) => { const r = st.rel.mgr[id]!; return { c: r.chemi, r: r.rapport, g: r.guard }; };
const results = (t: ChatThread) => t.lines.filter((l) => l.kind === 'result').map((l) => l.text);
const ids = (st: GameState) => st.members.map((m) => m.id);

describe('시작값(고정 4인 · 새 저장)', () => {
  it('배정 직후 · 첫 선택 전: 표승재 · 진태건 · 남도하 · 안준희의 호감 · 신뢰 · 경계심', () => {
    const st = started(7);
    expect(st.day).toBe(0);
    const want = R.talk.start;
    expect(first.assignment.members.sort()).toEqual(['T01', 'T02', 'T03', 'T20']);
    expect(rel(st, 'T01')).toEqual({ c: 28, r: 32, g: 50 });
    expect(rel(st, 'T02')).toEqual({ c: 25, r: 38, g: 45 });
    expect(rel(st, 'T03')).toEqual({ c: 30, r: 30, g: 55 });
    expect(rel(st, 'T20')).toEqual({ c: 37, r: 35, g: 28 });
    for (const [id, v] of Object.entries(want)) expect(rel(st, id)).toEqual({ c: v.chemi, r: v.rapport, g: v.guard });
  });
  it('매니저 기술 경험: 동선 · 조율 · 마음 · 지도 각 4, 나머지 11개 0', () => {
    const st = started(8);
    for (const k of ['route', 'coord', 'mind', 'coach']) expect(st.manager.xp[k], k).toBe(4);
    const others = Object.keys(SKILL_NAME).filter((k) => !['route', 'coord', 'mind', 'coach'].includes(k));
    expect(others).toHaveLength(11);
    for (const k of others) expect(st.manager.xp[k] ?? 0, k).toBe(0);
  });
  it('값은 rules.json talk에 확정으로 있음 · 저장을 거쳐도 그대로', () => {
    const j = (JSON.parse(JSON.stringify(R.talk)) as typeof R.talk);
    expect(j.start.T01).toEqual({ chemi: 28, rapport: 32, guard: 50 });
    const back = deserialize(serialize(started(9)));
    expect(rel(back, 'T20')).toEqual({ c: 37, r: 35, g: 28 });
  });
});

describe('모든 선택지에 기술이 붙음(전수)', () => {
  const rows = auditChoices(R);
  it('일반 · 바깥 · 사연 · 전화 · 단톡 · 먼저 보내기 · LINK · 근황 · 후속 · 승재 · 첫 주 — 한 건도 빠지지 않음', () => {
    expect(rows.length).toBeGreaterThan(300);
    const groups = new Set(rows.map((r) => r.group));
    for (const g of ['일반 톡', '바깥 인물', '사연', '전화', '단톡', '먼저 보내기', 'LINK 사건', '떠난 멤버 근황', '결과 후속 톡', '표승재 이벤트', '첫 주 LINK', '선 긋기 기본 답']) expect(groups.has(g), g).toBe(true);
    for (const r of rows) expect(SKILL_NAME[r.meta.skill], `${r.key} → ${r.meta.skill}`).toBeTruthy();
    expect(rows.filter((r) => r.group === '일반 톡').length).toBe(CHAT.templates.reduce((a, t) => a + (t.turns ?? []).reduce((b, u) => b + u.replies.length, 0), 0));
  });
  it('관계 점수: 좋은 답은 호감 + 신뢰 합 1 또는 2, 선 긋기는 호감 · 신뢰 없음', () => {
    for (const r of rows) {
      const sum = (r.meta.rel.c ?? 0) + (r.meta.rel.r ?? 0);
      if (r.meta.rel.c !== undefined && r.meta.rel.c < 0 || r.meta.rel.r !== undefined && r.meta.rel.r < 0) continue; // 상처 주는 답은 기존 음수 그대로
      expect(sum === 0 || sum === 1 || sum === 2, `${r.key} ${JSON.stringify(r.meta.rel)}`).toBe(true);
    }
    for (const r of rows.filter((x) => x.group === '선 긋기 기본 답')) expect((r.meta.rel.c ?? 0) + (r.meta.rel.r ?? 0)).toBe(0);
  });
  it('실제로 답한 줄기의 키가 전수 표에 있음(키 모양이 지급 때와 같음)', () => {
    const keys = new Set(rows.map((r) => r.key));
    const st = newTestGame(21);
    for (let d = 0; d < 10; d++) {
      for (const t of st.chat?.threads ?? []) {
        for (let g = 0; g < 3 && t.status === 'wait'; g++) {
          const o = threadOptions(st, t)[0];
          if (!o) break;
          const m = replyKeyOf(st, t, o.id);
          if (isLifeThread(t)) expect(replyReward(st,t,o.id,R)).toBeNull();
          else if (m) expect(keys.has(m) || m.endsWith(':line'), m).toBe(true);
          if (!replyChat(st, t.id, o.id, R)) break;
        }
      }
      act.enqueue(st, 'train_solo', 'vocal', [ids(st)[0]!]); act.start(st); act.finishAll(st); act.endDay(st);
    }
  });
});
function replyKeyOf(st: GameState, t: ChatThread, optId: string): string | null {
  const m = rewardOfKey(st, t, optId);
  return m;
}
import { replyCtx, tplOf } from '../src/core/chat';
function rewardOfKey(_st: GameState, t: ChatThread, optId: string): string | null {
  if (t.kind === 'group') return optId === 'join' ? `group:${t.tpl}:join` : null;
  if (t.tpl.startsWith('lk:')) return null;
  return replyCtx(t, tplOf(t), undefined, optId, '', false).key;
}

describe('톡 보상 한 규칙', () => {
  const fresh = (seed = 31) => { const st = newTestGame(seed); st.day = 5; st.minute = 600; return st; };
  const m0 = (st: GameState) => ids(st)[0]!;

  it('관계 선택 한 묶음 = 총 2점: 기존 신뢰 효과를 교체(덧붙이지 않음) · 다른 멤버 · 경계심 · 호감은 그대로', () => {
    const st = fresh();
    const a = m0(st);
    st.rel.mgr[a]!.rapport = 50; st.rel.mgr[a]!.chemi = 50; st.rel.mgr[a]!.guard = 50;
    const before = Object.fromEntries(ids(st).map((id) => [id, rel(st, id)]));
    const trust = st.company.trust;
    const t = put(st, 'mt_jayo', a);
    expect(replyChat(st, t.id, 'r0', R)).toBe(true); // 기존 데이터: 신뢰 +1(이전) → 이제 총 2점
    expect(rel(st, a)).toEqual({ c: 50, r: 52, g: 50 });
    for (const id of ids(st).slice(1)) expect(rel(st, id), id).toEqual(before[id]);
    expect(st.company.trust).toBe(trust); // 대표 신임은 변하지 않음
    expect(results(t)).toHaveLength(1);
    expect(results(t)[0]).toMatch(/신뢰도 \+2/);
    expect(results(t)[0]).toMatch(/나 · 마음 경험 \+1 \(5\/10\)/);
  });
  it('짧은 일상 답(생활 조각 톡)은 1점', () => {
    const st = fresh(32);
    const a = m0(st);
    const tpl = CHAT.templates.find((x) => x.trig === 'life' && x.turns?.[0]?.replies.some((r) => Number(r.eff?.['r'] ?? 0) > 0 && r.tone !== 'line'))!;
    const idx = tpl.turns![0]!.replies.findIndex((r) => Number(r.eff?.['r'] ?? 0) > 0 && r.tone !== 'line');
    st.rel.mgr[a]!.rapport = 50; st.rel.mgr[a]!.chemi = 50;
    const t = put(st, tpl.id, a);
    expect(replyChat(st, t.id, tpl.turns![0]!.replies[idx]!.id ?? `r${idx}`, R)).toBe(true);
    const x = rel(st, a);
    expect(x.c - 50 + x.r - 50).toBe(1);
  });
  it('하루 경험 한도 1건: 둘째 대화는 관계만 · 예고(기술 이름)도 사라짐 · 다음 날 다시 지급', () => {
    const st = fresh(33);
    const [a, b] = ids(st) as [string, string];
    const t1 = put(st, 'mt_jayo', a), t2 = put(st, 'mt_jayo', b);
    expect(replySkill(st, t1, 'r0', R)).toBe('마음');
    expect(replySkill(st, t2, 'r0', R)).toBe('마음');
    const xp = st.manager.xp['mind'] ?? 0;
    replyChat(st, t1.id, 'r0', R);
    expect(st.manager.xp['mind']).toBe(xp + 1);
    expect(expOpen(st, R)).toBe(false);
    expect(replySkill(st, t2, 'r0', R)).toBe('');
    const r0 = rel(st, b).r;
    replyChat(st, t2.id, 'r0', R);
    expect(st.manager.xp['mind']).toBe(xp + 1); // 더 안 오름
    expect(rel(st, b).r).toBe(r0 + 2); // 관계 효과는 유지
    expect(results(t2)[0]).not.toMatch(/경험/);
    expect(results(t2)[0]).toMatch(/신뢰도 \+2/);
    st.day += 1;
    expect(expOpen(st, R)).toBe(true);
    const t3 = put(st, 'mt_jayo', a);
    replyChat(st, t3.id, 'r0', R);
    expect(st.manager.xp['mind']).toBe(xp + 2);
  });
  it('두 번 답하는 한 대화(2턴)도 경험은 한 번 · 관계는 답마다', () => {
    const st = fresh(34);
    const a = m0(st);
    st.rel.mgr[a]!.rapport = 50; st.rel.mgr[a]!.chemi = 50;
    const t = put(st, 'mt_jayo', a);
    replyChat(st, t.id, 'r0', R); // 1턴: 아니, 안 자
    expect(t.turn).toBe(1);
    replyChat(st, t.id, 'r0', R); // 2턴: 나도 잠 안 와
    expect(t.status).toBe('done');
    expect(t.lines.filter((l) => l.kind === 'result' && /경험/.test(l.text))).toHaveLength(1);
    expect(t.lines.filter((l) => l.kind === 'result')).toHaveLength(2);
    expect(rel(st, a).r).toBe(54);
  });
  it('관계가 100이어도 경험은 지급 · 이미 찬 값은 결과 줄에 안 나옴', () => {
    const st = fresh(35);
    const a = m0(st);
    st.rel.mgr[a]!.rapport = 100; st.rel.mgr[a]!.chemi = 100;
    const xp = st.manager.xp['mind'] ?? 0;
    const t = put(st, 'mt_jayo', a);
    replyChat(st, t.id, 'r0', R);
    expect(rel(st, a).r).toBe(100);
    expect(st.manager.xp['mind']).toBe(xp + 1);
    expect(results(t)[0]).not.toMatch(/신뢰도/);
    expect(results(t)[0]).toMatch(/경험 \+1/);
  });
  it('다시 읽기 · 다시 답하기 · 저장 → 불러오기 · 같은 키 재지급에도 두 번 주지 않음', () => {
    const st = fresh(36);
    const a = m0(st);
    const one = CHAT.templates.find((x) => x.turns?.length === 1 && x.trig === 'state' && Number(x.turns[0]!.replies[0]!.eff?.['r'] ?? 0) > 0)!;
    const rid = one.turns![0]!.replies[0]!.id ?? 'r0';
    const t = put(st, one.id, a);
    replyChat(st, t.id, rid, R);
    const snap = JSON.stringify([rel(st, a), st.manager.xp]);
    expect(replyChat(st, t.id, rid, R)).toBe(false);
    const back = deserialize(serialize(st));
    const t2 = back.chat!.threads.find((x) => x.id === t.id)!;
    expect(replyChat(back, t2.id, rid, R)).toBe(false);
    expect(payTalk(back, R, { key: `chat:${t.id}:0:${rid}`, talkId: t.id, label: 'x', meta: rewardOf({ key: 'k', label: 'x', kind: 'member', eff: { r: 1 } }, R), targets: [a] })).toBeNull();
    expect(JSON.stringify([rel(back, a), back.manager.xp])).toBe(snap);
  });
  it('멤버 실력은 대화 안에서 직접 해 볼 때(try)만 · 포텐 천장 안', () => {
    const st = fresh(37);
    const a = m0(st);
    const mem = st.members.find((m) => m.id === a)!;
    mem.skills.comm = 40; mem.potential.ceiling.comm = 90;
    const t = put(st, 'mt_jayo', a);
    replyChat(st, t.id, 'r0', R);
    expect(mem.skills.comm).toBe(40); // 일반 답은 실력을 안 줌
    const reply = CHAT.templates.find((x) => x.id === 'mt_jayo')!.turns![0]!.replies[0]!;
    reply.try = 'comm';
    try {
      st.day += 1;
      const t2 = put(st, 'mt_jayo', a);
      replyChat(st, t2.id, 'r0', R);
      expect(mem.skills.comm).toBe(41);
      expect(results(t2)[0]).toMatch(/소통 \+1/);
      st.day += 1; mem.skills.comm = 89.5; mem.potential.ceiling.comm = 89.5;
      const t3 = put(st, 'mt_jayo', a);
      replyChat(st, t3.id, 'r0', R);
      expect(mem.skills.comm).toBe(89.5); // 천장
      expect(results(t3)[0]).not.toMatch(/소통/);
    } finally { delete reply.try; }
  });
  it('단톡: 반응한 멤버에게만 총 2점을 나눔 · 안 좋은 분위기는 관계 없이 경험만', () => {
    const st = fresh(38);
    const [a, b, c] = ids(st) as [string, string, string];
    const g = CHAT.group.find((x) => x.id === 'g_snack_vote')!;
    let good = false, bad = false;
    for (let i = 0; i < 40 && !(good && bad); i++) {
      st.day += 1;
      const t: ChatThread = { id: `gx${i}:${g.id}`, kind: 'group', room: 'group', tpl: g.id, members: [a, b, c], at: absNow(st), lines: [], turn: 0, status: 'wait', read: false, chosen: [], vars: {} };
      ensureChat(st).threads.push(t);
      for (const id of [a, b, c]) { st.rel.mgr[id]!.chemi = 50; st.rel.mgr[id]!.rapport = 50; }
      const xp = st.manager.xp['mind'] ?? 0;
      expect(replyChat(st, t.id, 'join', R)).toBe(true);
      const d = [a, b, c].map((id) => rel(st, id).c - 50);
      expect([a, b, c].every((id) => rel(st, id).r === 50)).toBe(true);
      if (d.some((x) => x > 0)) { good = true; expect(d.reduce((s, x) => s + x, 0)).toBe(2); expect(d[2]).toBe(0); } // 셋 중 둘에게 1점씩
      else { bad = true; expect(d).toEqual([0, 0, 0]); }
      expect(st.manager.xp['mind']).toBe(xp + 1);
    }
    expect(good && bad).toBe(true);
  });
  it('먼저 보내기: 첫 보냄은 보상 · 연달아 보낸 날(반복 전송)은 보상 없음', () => {
    const st = fresh(39);
    const a = m0(st);
    st.rel.mgr[a]!.rapport = 50;
    const t = sendFirst(st, a, 'hi', R)!;
    expect(rel(st, a).r).toBe(52);
    expect(results(t)[0]).toMatch(/신뢰도 \+2/);
    st.day += 1; st.rel.mgr[a]!.rapport = 50;
    const xp = st.manager.xp['mind'] ?? 0;
    const t2 = sendFirst(st, a, 'hi', R)!;
    expect(rel(st, a).r).toBe(50);
    expect(results(t2)).toHaveLength(0);
    expect(st.manager.xp['mind'] ?? 0).toBe(xp);
  });
  it('답 앞에는 기술 이름만(숫자 · 관계 증감 없음)', () => {
    const st = fresh(40);
    const t = put(st, 'mt_jayo', m0(st));
    for (const o of threadOptions(st, t)) {
      const s = replySkill(st, t, o.id, R);
      expect(s).toMatch(/^[가-힣]+$/);
      expect(Object.values(SKILL_NAME)).toContain(s);
      expect(replyHint(st, t, o.id, R)).not.toMatch(/가까워|멀어|호감|신뢰|경계/);
    }
    expect(callSkill(st, 'r0', R)).toBe(''); // 전화 없음
  });
});

describe('수첩 멤버 카드: 관계 세 값 공개', () => {
  it('호감도 · 신뢰도 · 경계심 현재값 + 100점 막대 · 경계심은 낮을수록 열림 표시 · 내부 이름 · 숨김 값 없음', () => {
    const st = started(41);
    const v = memberRel(st, 'T01')!;
    expect(v.bars.map((b) => b.label)).toEqual(['호감도', '신뢰도', '경계심']);
    expect(v.bars.map((b) => b.value)).toEqual([28, 32, 50]);
    expect(v.bars.map((b) => b.pct)).toEqual([28, 32, 50]);
    expect(v.bars.find((b) => b.key === 'guard')!.openLower).toBe(true);
    expect(JSON.stringify(v)).not.toMatch(/케미|라포|가드|콤비|크랙|충성|기질|화법|포텐|신임|성공|%/);
  });
  it('최근 행동: 톡으로 관계가 바뀌면 그 답 글, 바뀐 적 없으면 비어 있음 글', () => {
    const st = newTestGame(42); st.day = 5;
    const a = ids(st)[0]!;
    st.rel.mgr[a]!.rapport = 50;
    const none = memberRel(st, a)!.recent;
    const t = put(st, 'mt_jayo', a);
    replyChat(st, t.id, 'r0', R);
    const label = CHAT.templates.find((x) => x.id === 'mt_jayo')!.turns![0]!.replies[0]!.label;
    const v = memberRel(st, a)!;
    expect(v.recent).toBe(`「${label.length > R.talk.recentLabelMax ? `${label.slice(0, R.talk.recentLabelMax)}…` : label}」`);
    expect(v.recent).not.toBe(none);
    expect(ensureTalk(st).recent[a]!.day).toBe(5);
  });
});
