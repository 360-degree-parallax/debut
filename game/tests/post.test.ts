// POST(메일) 엔진(post.ts · post-state.ts): 건 ID로 묶기 · 필터 · 정렬 · 정산 줄 · 일정 조정 · 회신 적용(한 번에 · 실패하면 그대로) · 배지.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { ensureHand } from '../src/core/hand';
import { draft, jobCost, launch, offerList } from '../src/core/studio';
import { makeSettle } from '../src/core/settle-fmt';
import { PT, applyPlan, filterRows, needsSync, offerDetail, planOffer, postCounts, postRows, replyText, sendReply, settleLines, sortRows, syncPost, markRowRead } from '../src/core/post';
import type { GameState, Message } from '../src/core/model';

// 시드 고정: 「겹치는 제안」 카드가 손패에 나와야 하는 시험이라 시작 실력(손패 뽑기)이 바뀌면 시드를 다시 골라야 함(2026-12-14 등급 개편, 시드 5).
function setup(day = 7, seed = 5) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
  s.incidents = []; s.inbox = [];
  return s;
}
const offers = (s: GameState) => s.hand!.cards.filter((c) => c.kind === 'chance');
const mail = (s: GameState, id: string, over: Partial<Message> = {}) => { s.inbox.push({ id, from: 'system', to: 'manager', channel: 'mail', text: '알림 글입니다. 두 번째 문장.', day: s.day, minute: 540, read: false, ...over }); };
/** 오늘 일정을 가득 채우는 제안(촬영)과 안 겹치는 제안(미팅)을 가려낸다. */
const pickFit = (s: GameState) => offers(s).find((c) => !planOffer(s, R, c.uid).conflict)!;
// 두 칸 촬영은 한 칸 연습 뒤에도 들어간다. 낮 두 칸을 채운 뒤 이동을 검사한다.
const pickClash = (s: GameState) => {
  const w=s.studio=draft(s,R);
  w.jobs.push({task:'train_solo',approach:'vocal',members:['T20'],half:'pm'});
  return offers(s).find(c=>c.task==='field_shoot'&&planOffer(s,R,c.uid).conflict)!;
};

describe('메일함 목록', () => {
  it('손패의 기회 카드가 제안 메일로 보이고, 키우기 카드는 메일이 아니다', () => {
    const s = setup();
    const rows = postRows(s, R);
    expect(rows.map((r) => r.id).sort()).toEqual(offers(s).map((c) => c.uid).sort());
    expect(rows.every((r) => r.kind === 'offer' && r.state === 'need' && r.bucket === 'need' && r.unread)).toBe(true);
    expect(s.hand!.cards.some((c) => c.kind === 'grow')).toBe(true);
  });
  it('회신 필요는 기한이 가까운 것부터, 나머지는 최신순', () => {
    const rows = [
      { id: 'a', bucket: 'done', at: 10, deadline: null }, { id: 'b', bucket: 'need', at: 5, deadline: 300 },
      { id: 'c', bucket: 'done', at: 90, deadline: null }, { id: 'd', bucket: 'need', at: 7, deadline: 100 },
    ] as never[];
    expect(sortRows(rows).map((r) => r.id)).toEqual(['d', 'b', 'c', 'a']);
  });
  it('필터: 전체 · 회신 필요 · 처리 완료, 검색은 제목 · 보낸 곳', () => {
    const s = setup();
    mail(s, 'm1', { text: '읽기만 하는 안내입니다.' });
    const rows = postRows(s, R);
    expect(filterRows(rows, 'all').length).toBe(rows.length);
    expect(filterRows(rows, 'need').every((r) => r.bucket === 'need')).toBe(true);
    expect(filterRows(rows, 'done').map((r) => r.id)).toEqual(['msg:m1']);
    expect(filterRows(rows, 'all', '읽기만').map((r) => r.id)).toEqual(['msg:m1']);
    expect(filterRows(rows, 'all', '없는낱말')).toEqual([]);
    expect(filterRows(rows, 'all')[0]!.bucket).toBe('need'); // 회신 필요가 맨 앞
  });
  it('같은 사건의 메일은 건 ID(사건 uid) 하나로 묶고, 제목이나 보낸 이가 같아도 다른 사건은 합치지 않는다', () => {
    const s = setup();
    mail(s, 'x1', { incident: 'u1', from: s.members[0]!.id });
    mail(s, 'x2', { incident: 'u1', from: s.members[0]!.id, minute: 600 });
    mail(s, 'y1', { incident: 'u2', from: s.members[0]!.id });
    mail(s, 'z1', { from: s.members[0]!.id, text: '같은 글입니다.' });
    mail(s, 'z2', { from: s.members[0]!.id, text: '같은 글입니다.' });
    const ids = postRows(s, R).filter((r) => r.kind !== 'offer').map((r) => r.id).sort();
    expect(ids).toEqual(['inc:u1', 'inc:u2', 'msg:z1', 'msg:z2']);
    expect(postRows(s, R).find((r) => r.id === 'inc:u1')!.msgs).toEqual(['x1', 'x2']);
  });
  it('읽기 전용 메일은 열람과 처리가 따로: 읽어도 목록에 남고 점만 사라진다', () => {
    const s = setup();
    mail(s, 'm1');
    const row = postRows(s, R).find((r) => r.id === 'msg:m1')!;
    expect(row.unread && row.state === 'info').toBe(true);
    markRowRead(s, row);
    expect(postRows(s, R).find((r) => r.id === 'msg:m1')!.unread).toBe(false);
  });
  it('제안을 열면 읽음, 그래도 회신 필요는 그대로', () => {
    const s = setup();
    const c = offers(s)[0]!;
    markRowRead(s, { id: c.uid, kind: 'offer', msgs: [] });
    const r = postRows(s, R).find((x) => x.id === c.uid)!;
    expect(r.unread).toBe(false);
    expect(r.state).toBe('need');
  });
  it('배지: 회신 필요 건 수(같은 제안은 한 번), 처리할 것이 없고 안 읽은 건 있으면 점', () => {
    const s = setup();
    const n = offers(s).length;
    expect(postCounts(s, R).action).toBe(n);
    s.hand!.cards = s.hand!.cards.filter((c) => c.kind !== 'chance');
    mail(s, 'm1');
    expect(postCounts(s, R)).toEqual({ action: 0, info: 1 });
  });
});

describe('제안 상세 정산', () => {
  it('정산 줄: 수입 · 지출 · 순수입을 따로, 순수입에 비용이 이미 들어 있어 더 빼지 않는다', () => {
    const l = settleLines(makeSettle(true, 30000, 100000, 100000));
    expect(l.income).toBe('+10만원');
    expect(l.cost).toBe('−3만원');
    expect(l.net).toEqual({ text: '+7만원', tone: 'pos' });
  });
  it('미확정 범위는 한 번만(범위 그대로), 정산 미정 · 비용 없음은 한 줄', () => {
    const r = settleLines(makeSettle(true, 0, 0, 220000));
    expect(r.net!.tone).toBe('mixed');
    expect(r.net!.text).toBe(r.income);
    expect(settleLines(makeSettle(false, 0, 0, 0)).note).toBe(PT.detail.unknown);
    expect(settleLines(makeSettle(true, 0, 0, 0)).note).toBe(PT.detail.none);
  });
  it('상세는 카드 값에서: 기한 · 시간 · 참여자 · 정산, 잔고는 건드리지 않는다', () => {
    const s = setup();
    const c = offers(s)[0]!;
    const bal = s.company.balance;
    const d = offerDetail(s, R, c.uid)!;
    expect(d.title).toBe(c.title);
    expect(d.minutes).toBeGreaterThan(0);
    expect(d.history.map((h) => h.kind)).toEqual(['inquiry']);
    expect(s.company.balance).toBe(bal);
  });
});

describe('일정 조정 · 회신', () => {
  it('안 겹치는 제안은 조정 없이 바로 수락(일정 이동 없음)', () => {
    const s = setup();
    const c = pickFit(s);
    const p = planOffer(s, R, c.uid);
    expect(p.state).toBe('ok');
    expect(p.conflict).toBe(false);
    const r = sendReply(s, R, c.uid, { kind: 'accept' });
    expect(r.ok).toBe(true);
    expect(s.studio!.jobs.some((j) => j.card === c.uid)).toBe(true);
    expect(s.post!.cases[c.uid]!.status).toBe('booked');
    expect(s.post!.cases[c.uid]!.replies.map((x) => x.kind)).toEqual(['accept', 'confirm']);
  });
  it('겹치면 겹치는 기존 일정과 옮길 날 후보를 주고, 옮기고 수락하면 시간표와 새 일정이 같이 바뀐다', () => {
    const s = setup();
    const c = pickClash(s);
    const p = planOffer(s, R, c.uid);
    expect(p.conflict).toBe(true);
    expect(p.overlap).not.toBeNull();
    expect(p.moves.length).toBeGreaterThan(0);
    expect(p.moves.length).toBeLessThanOrEqual(R.post.maxMoveDays * (p.w!.jobs.length));
    expect(p.moves.every((m) => m.day > s.day)).toBe(true);
    const mv = p.moves[0]!;
    const r = sendReply(s, R, c.uid, { kind: 'accept', move: { jobIndex: mv.jobIndex, day: mv.day } });
    expect(r.ok).toBe(true);
    expect(s.studio!.jobs.map((j) => j.card)).toContain(c.uid);
    expect(Object.keys(s.studio!.calendar).map(Number)).toContain(mv.day - s.studio!.week * 7);
    expect(s.post!.cases[c.uid]!.moved?.day).toBe(mv.day);
  });
  it('옮길 날을 안 고르면 실패하고, 일정 · 기록은 둘 다 그대로', () => {
    const s = setup();
    const c = pickClash(s);
    s.studio = draft(s, R);
    const snapStudio = JSON.stringify(s.studio);
    const snapPost = JSON.stringify(s.post ?? null);
    const r = sendReply(s, R, c.uid, { kind: 'accept' });
    expect(r.ok).toBe(false);
    expect(JSON.stringify(s.studio)).toBe(snapStudio);
    expect(JSON.stringify(s.post ?? null)).toBe(snapPost);
  });
  it('수락 직전 재검사: 기한이 지났거나 이미 넣었으면 실패, 두 번 눌러도 한 번만 들어간다', () => {
    const s = setup();
    const c = pickFit(s);
    expect(sendReply(s, R, c.uid, { kind: 'accept' }).ok).toBe(true);
    const again = sendReply(s, R, c.uid, { kind: 'accept' });
    expect(again.ok).toBe(false);
    expect(s.studio!.jobs.filter((j) => j.card === c.uid).length).toBe(1);
    const s2 = setup();
    const c2 = pickFit(s2);
    s2.day += 10;
    expect(sendReply(s2, R, c2.uid, { kind: 'accept' }).ok).toBe(false);
  });
  it('자금이 모자라면 비용이 드는 제안의 수락이 실패하고 일정 · 기록은 그대로', () => {
    const s = setup();
    s.company.balance = -500_000_000;
    s.studio = draft(s, R);
    const snap = JSON.stringify(s.studio), snapPost = JSON.stringify(s.post ?? null);
    const costly = offers(s).filter((c) => jobCost(s, offerList(s, R).find((o) => o.job.card === c.uid)!.job, R) > 0);
    for (const c of costly) {
      const p = planOffer(s, R, c.uid);
      const r = sendReply(s, R, c.uid, { kind: 'accept', move: p.moves[0] ? { jobIndex: p.moves[0].jobIndex, day: p.moves[0].day } : null });
      expect(r.ok).toBe(false);
    }
    expect(JSON.stringify(s.studio)).toBe(snap);
    expect(JSON.stringify(s.post ?? null)).toBe(snapPost);
  });
  it('일정을 정하는 아침이 아니면 수락은 막힌다(보류 · 거절은 가능)', () => {
    const s = setup();
    const c = pickFit(s);
    s.phase = 'night';
    expect(planOffer(s, R, c.uid).state).toBe('blocked');
    expect(sendReply(s, R, c.uid, { kind: 'accept' }).ok).toBe(false);
    expect(sendReply(s, R, c.uid, { kind: 'hold' }).ok).toBe(true);
  });
  it('보류: 기록과 수첩 할 일(기한 글)이 남고 제안은 그대로 열려 있다', () => {
    const s = setup();
    const c = offers(s)[0]!;
    expect(sendReply(s, R, c.uid, { kind: 'hold' }).ok).toBe(true);
    expect(postRows(s, R).find((r) => r.id === c.uid)!.state).toBe('hold');
    expect(postRows(s, R).find((r) => r.id === c.uid)!.bucket).toBe('need');
    const todo = s.book!.todos.find((t) => t.id === `post:${c.uid}`)!;
    expect(todo.label).toContain(c.title);
    expect(s.hand!.cards.some((x) => x.uid === c.uid)).toBe(true);
    sendReply(s, R, c.uid, { kind: 'hold' }); // 두 번 눌러도 이력 · 할 일은 한 번
    expect(s.post!.cases[c.uid]!.replies.filter((x) => x.kind === 'hold').length).toBe(1);
    expect(s.book!.todos.filter((t) => t.id === `post:${c.uid}`).length).toBe(1);
  });
  it('보류했다가 수락하면 수첩 할 일이 닫힌다', () => {
    const s = setup();
    const c = pickFit(s);
    sendReply(s, R, c.uid, { kind: 'hold' });
    expect(sendReply(s, R, c.uid, { kind: 'accept' }).ok).toBe(true);
    expect(s.book!.todos.find((t) => t.id === `post:${c.uid}`)!.doneDay).toBe(s.day);
  });
  it('거절: 기존 일정은 그대로, 제안은 손패에서도 빠지고 처리 완료로 간다', () => {
    const s = setup();
    s.studio = draft(s, R);
    const jobs = JSON.stringify(s.studio.jobs);
    const c = offers(s)[0]!;
    expect(sendReply(s, R, c.uid, { kind: 'decline' }).ok).toBe(true);
    expect(JSON.stringify(s.studio.jobs)).toBe(jobs);
    expect(s.hand!.cards.some((x) => x.uid === c.uid)).toBe(false);
    const row = postRows(s, R).find((r) => r.id === c.uid)!;
    expect(row.state).toBe('declined');
    expect(row.bucket).toBe('done');
  });
  it('잔고는 회신으로 바뀌지 않는다(정산 전에는 올리지 않음)', () => {
    const s = setup();
    const bal = s.company.balance;
    sendReply(s, R, pickFit(s).uid, { kind: 'accept' });
    expect(s.company.balance).toBe(bal);
  });
  it('회신 미리 보기 글은 실제 보내는 글과 같고, 제목 · 일정은 실제 값에서 나온다', () => {
    const s = setup();
    const c = pickFit(s);
    const text = replyText(s, R, c.uid, { kind: 'accept' });
    expect(text).toContain(c.title ?? '');
    const r = sendReply(s, R, c.uid, { kind: 'accept' });
    expect(r.ok && r.text).toBe(text);
  });
  it('수락 미리 보기: 옮기면 바뀐 시간표에 새 일정이 들어 있다', () => {
    const s = setup();
    const c = pickClash(s);
    const mv = planOffer(s, R, c.uid).moves[0]!;
    const a = applyPlan(s, R, c.uid, { jobIndex: mv.jobIndex, day: mv.day });
    expect('error' in a).toBe(false);
    if (!('error' in a)) {
      expect(a.after.some((x) => x.tag === 'new')).toBe(true);
      expect(a.moved?.day).toBe(mv.day);
      const reply = replyText(s, R, c.uid, { kind: 'accept', move: { jobIndex: mv.jobIndex, day: mv.day } });
      expect(reply).not.toContain('옮기고');
      expect(reply).not.toContain(a.moved!.name);
      expect(a.before.length).toBeGreaterThan(0);
    }
  });
});

describe('같은 제안의 동기화(HOME · 수첩 · 메일)', () => {
  it('HOME에서 넣은 제안도 메일에서는 「확정」으로 한 줄, 일정이 시작되면 기록에 남는다', () => {
    const s = setup();
    const c = pickFit(s);
    const w = draft(s, R);
    const job = offerList(s, R).find((o) => o.job.card === c.uid)!.job;
    s.studio = { ...w, jobs: [...w.jobs, job] };
    const rows = postRows(s, R).filter((r) => r.id === c.uid);
    expect(rows.length).toBe(1);
    expect(rows[0]!.state).toBe('booked');
    expect(rows[0]!.bucket).toBe('done');
    expect(launch(s, s.studio, R)).toBe(true);
    expect(s.hand!.cards.some((x) => x.uid === c.uid)).toBe(false);
    expect(s.post!.cases[c.uid]!.status).toBe('booked');
    expect(postRows(s, R).filter((r) => r.id === c.uid).length).toBe(1);
  });
  it('기한이 지나 사라진 제안은 「기한 지남」으로 남고 보류 할 일은 닫힌다', () => {
    const s = setup();
    const c = offers(s)[0]!;
    syncPost(s);
    sendReply(s, R, c.uid, { kind: 'hold' });
    s.day = c.expires + 2;
    s.hand!.cards = s.hand!.cards.filter((x) => x.uid !== c.uid);
    expect(needsSync(s)).toBe(true);
    syncPost(s);
    expect(needsSync(s)).toBe(false);
    expect(postRows(s, R).find((r) => r.id === c.uid)!.state).toBe('expired');
    expect(s.book!.todos.find((t) => t.id === `post:${c.uid}`)!.doneDay).not.toBeNull();
  });
});

describe('숨김 값 · 예시값', () => {
  it('화면 글(post-ui.json)에 숨김 값 낱말이 없다', () => {
    const text = JSON.stringify(PT);
    for (const w of ['신임', '성향', '기질', '화법', '포텐', '콤비', '크랙', '충성', '성공 확률']) expect(text).not.toContain(w);
  });
});

it('POST 방송 동행과 세 명의 합동 연습을 같은 시간에 저장한다',async()=>{
  const s=setup(7,11); // PR #411 시작 값에서 방송 동행 제안이 오는 시드
  const c=offers(s).find(x=>x.task==='field_escort')!;
  const w=s.studio=draft(s,R);
  w.jobs=[{task:'train_team4',approach:'order',members:s.members.map(m=>m.id)},{task:'train_team4',approach:'order',members:s.members.map(m=>m.id),half:'pm'},{task:'rest_dorm',approach:'dorm',members:[],half:'eve'}];
  const move=planOffer(s,R,c.uid).moves.find(m=>m.split&&m.jobIndex===1);
  expect(move).toBeDefined();
  expect(sendReply(s,R,c.uid,{kind:'accept',move}).ok).toBe(true);
  const j=s.studio!.jobs.find(j=>j.card===c.uid)!;
  expect(j.alongside?.[0]?.members).toEqual(s.members.map(m=>m.id).filter(id=>!c.members.includes(id)));
  const {serialize,deserialize}=await import('../src/core/save');
  const restored=deserialize(serialize(s));
  expect(launch(restored,restored.studio!,R)).toBe(true);
  const {advance,startRun}=await import('../src/core/day');
  startRun(restored);
  const rows=advance(restored,720,R);
  const side=rows.find(r=>r.order.concurrent&&r.order.task==='train_team4');
  expect(side?.order.members).toEqual(j.alongside![0]!.members);
  expect(side!.event.deltas.filter(d=>d.kind==='skill').map(d=>'member' in d?d.member:'')).not.toContain(c.members[0]);
});

it('먼저 확정한 방송 동행을 유지한 채 나머지 멤버에게만 안무 연습을 배정한다',async()=>{
  const s=setup(7,11); // PR #411 시작 값에서 방송 동행 제안이 오는 시드
  const c=offers(s).find(x=>x.task==='field_escort')!;
  const w=s.studio=draft(s,R);
  w.jobs=[];
  expect(sendReply(s,R,c.uid,{kind:'accept'}).ok).toBe(true);
  const {assignBlock}=await import('../src/core/week-blocks');
  const result=assignBlock(s,s.studio!,R,0,'choreo');
  expect(result.error).toBe('');
  const job=result.next.jobs.find(j=>j.card===c.uid)!;
  expect(job.members).toEqual(c.members);
  expect(job.alongside?.[0]?.members).toEqual(s.members.map(m=>m.id).filter(id=>!c.members.includes(id)));
});
