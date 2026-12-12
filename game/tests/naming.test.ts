// 회사명 · 그룹명 짓기(DEC-091): 이름 검사 · 프롤로그 회사 이름 · 데뷔 단톡 그룹명 투표 · 글 칸 {회사} · {그룹}이 지은 이름으로 채워짐 · 저장.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { fillText } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { NAMING_TEXT, cleanName, groupVoteDue, groupVoteOpen, openGroupVote, voteCounts } from '../src/core/naming';
import { deserialize, serialize } from '../src/core/save';
import { PART_AXES, partsOf, roleMeetingOpen } from '../src/core/team';
import { act, newStoryGame, newTestGame } from '../src/game';

describe('이름 검사', () => {
  it('앞뒤 공백 빼고 가운데 공백 하나 · 1~12글자 · 기호 막음', () => {
    expect(cleanName('  새벽   기획 ', R)).toEqual({ ok: true, name: '새벽 기획' });
    expect(cleanName('', R).ok).toBe(false);
    expect(cleanName('    ', R).ok).toBe(false);
    expect(cleanName('가'.repeat(12), R).ok).toBe(true);
    expect(cleanName('가'.repeat(13), R).ok).toBe(false);
    for (const bad of ['<b>별</b>', '{그룹}', '별|빛', 'a\\b', '`x`', '[별]', 'https://x', '별\u0007']) expect(cleanName(bad, R).ok, bad).toBe(false);
    expect(cleanName('NOVA 7', R)).toEqual({ ok: true, name: 'NOVA 7' });
    const e = cleanName('가'.repeat(13), R);
    if (!e.ok) expect(e.error).toContain(String(R.naming.maxLen));
  });
});

/** 창업 판을 셀렉까지 마침(화면과 같은 act 길). */
function story(seed = 5, company = '온결엔터'): GameState {
  const st = newStoryGame(seed, 'select');
  expect(act.nameCompany(st, company)).toBeNull();
  act.prologue(st, '한결', 'f', 'nerve');
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) act.togglePick(st, c.member.id);
  expect(act.confirmTeam(st)).toBeNull();
  return st;
}

describe('회사 이름(프롤로그)', () => {
  it('새 판은 짓기 전 말 · 지으면 그 이름 · 잘못된 이름은 거절', () => {
    const st = newStoryGame(3, 'select');
    expect(st.company.name).toBe(R.naming.placeholder.company);
    expect(st.group.name).toBe(R.naming.placeholder.group);
    expect(act.nameCompany(st, '<script>')).toBe(NAMING_TEXT.errors.mark);
    expect(st.company.name).toBe(R.naming.placeholder.company);
    expect(act.nameCompany(st, NAMING_TEXT.company.suggestions[0]!)).toBeNull();
    expect(st.company.name).toBe('새벽기획');
    expect(st.naming!.company).toBe(true);
  });
});

/** 데뷔 → 1일 아침(역할 회의만, 투표는 아직) → 역할을 정함 → 2일 아침(투표). con-05-debut-album §1-1. */
function debutTwoMornings(st: GameState): void {
  st.company.debutDay = st.day;
  st.opening!.stage = 'done';
  st.phase = 'night';
  act.endDay(st);
  expect(roleMeetingOpen(st)).toBe(true);
  expect(groupVoteOpen(st)).toBeNull();
  const parts = partsOf(st);
  for (const ax of PART_AXES) parts[ax][st.members[0]!.id] = '메인';
  expect(act.team.roles(st, { leader: st.members[0]!.id, center: st.members[1]!.id, parts })).toBeNull();
  expect(groupVoteOpen(st)).toBeNull(); // 같은 날엔 안 열림
  st.phase = 'night';
  act.endDay(st);
  expect(roleMeetingOpen(st)).toBe(false);
}

describe('그룹 이름(데뷔 단톡 투표)', () => {
  it('데뷔 1일 아침은 역할 회의, 2일 아침에 투표가 열리고 단톡에 대표 · 멤버 말풍선이 남음', () => {
    const st = story(6);
    expect(groupVoteDue(st)).toBe(false); // 데뷔 전
    debutTwoMornings(st);
    const v = groupVoteOpen(st)!;
    expect(v).not.toBeNull();
    expect(v.cands).toHaveLength(R.naming.vote.members);
    expect(v.cands[0]!.by).toBe('ceo');
    expect(new Set(v.cands.map((c) => c.name)).size).toBe(v.cands.length);
    for (const c of v.cands) expect(NAMING_TEXT.group.pool).toContain(c.name);
    expect(Object.keys(v.votes).sort()).toEqual(st.members.map((m) => m.id).sort());
    expect(voteCounts(v).reduce((a, b) => a + b, 0)).toBe(st.members.length);
    const t = st.chat!.threads.find((x) => x.id === v.thread)!;
    expect(t.room).toBe('group');
    expect(t.lines.some((l) => l.from === 'ceo')).toBe(true);
    expect(t.lines.filter((l) => st.members.some((m) => m.id === l.from)).length).toBe(st.members.length);
    for (const l of t.lines) expect(l.text).not.toMatch(/[{}]|undefined/);
    // 같은 판 = 같은 후보 · 같은 표
    const st2 = story(6);
    debutTwoMornings(st2);
    expect(groupVoteOpen(st2)).toEqual(v);
    // 하루 더 넘겨도 투표는 하나
    expect(openGroupVote(st, R)).toBe(v);
  });
  it('후보를 고르면 그룹 이름 · 낸 멤버에게 작은 효과 · 투표 닫힘 · 단톡에 반응', () => {
    const st = newTestGame(21);
    const v = openGroupVote(st, R);
    const i = v.cands.findIndex((c) => c.by !== 'ceo');
    const by = v.cands[i]!.by;
    const r0 = st.rel.mgr[by]!.rapport;
    expect(act.nameGroup(st, i)).toBeNull();
    expect(st.group.name).toBe(v.cands[i]!.name);
    expect(st.rel.mgr[by]!.rapport).toBeGreaterThan(r0);
    expect(groupVoteOpen(st)).toBeNull();
    expect(st.naming!.group).toBe(true);
    const t = st.chat!.threads.find((x) => x.id === v.thread)!;
    expect(t.lines.some((l) => l.from === 'manager' && l.text.includes(st.group.name))).toBe(true);
    expect(st.briefing.at(-1)).toContain(st.group.name);
  });
  it('직접 쓰기: 검사를 거치고, 잘못되면 그대로 열려 있음', () => {
    const st = newTestGame(22);
    openGroupVote(st, R);
    expect(act.nameGroup(st, '{그룹}')).toBe(NAMING_TEXT.errors.mark);
    expect(groupVoteOpen(st)).not.toBeNull();
    expect(act.nameGroup(st, '  새 별  ')).toBeNull();
    expect(st.group.name).toBe('새 별');
  });
});

describe('글 칸 {회사} · {그룹}이 지은 이름으로', () => {
  it('사건 · 단톡 · 소식(기사 · 팬 글)에 지은 이름이 나오고 예전 이름은 안 나옴', () => {
    const st = newTestGame(23);
    act.nameCompany(st, '작은별 컴퍼니');
    openGroupVote(st, R);
    act.nameGroup(st, '새별');
    expect(fillText(st, '{그룹:은/는} 오늘도 연습', [])).toBe('새별은 오늘도 연습');
    // 소식: 악플 법적 대응 기사(틀 「[{기자}] {회사}, {그룹} 관련 …」)
    act.feed.seen(st);
    const fs = st.feed ?? (act.endDay(st), st.feed!);
    fs.tasks.push({ uid: 'troll:test', kind: 'troll', member: st.members[0]!.id, day: st.day, item: 0, status: 'open', chosen: null });
    act.feed.troll(st, 'troll:test', 'legal', true);
    const news = st.inbox.find((m) => m.id.startsWith('feed:news:legal'))!;
    expect(news.text).toContain('작은별 컴퍼니');
    expect(news.text).toContain('새별');
    // 며칠 지나며 쌓인 글
    for (let d = 0; d < 6; d++) { st.phase = 'night'; act.endDay(st); }
    const texts = [
      ...st.chat!.threads.flatMap((t) => t.lines.map((l) => l.text)),
      ...st.feed!.posts.map((p) => p.text), ...st.feed!.buzz.map((b) => b.title), ...st.inbox.map((m) => m.text),
    ];
    for (const t of texts) { expect(t).not.toContain('시험조'); expect(t).not.toContain('시험 회사'); expect(t).not.toContain(R.naming.placeholder.group); }
    expect(texts.some((t) => t.includes('새별'))).toBe(true);
  });
  it('이름 · 투표 상태는 저장 · 불러오기 뒤에도 남음(판 번호 그대로)', () => {
    const st = newTestGame(24);
    act.nameCompany(st, '온결엔터');
    const v = openGroupVote(st, R);
    const back = deserialize(serialize(st));
    expect(back.company.name).toBe('온결엔터');
    expect(groupVoteOpen(back)).toEqual(v);
    act.nameGroup(back, 0);
    const b2 = deserialize(serialize(back));
    expect(b2.group.name).toBe(v.cands[0]!.name);
    expect(b2.naming).toEqual({ company: true, group: true, vote: null });
  });
});
