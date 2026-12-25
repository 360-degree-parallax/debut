// 회사명 · 그룹명 짓기(DEC-091): 이름 검사 · 프롤로그 회사 이름 · 그룹 이름 · 데뷔 뒤 회의 흐름 · 글 칸 {회사} · {그룹}이 지은 이름으로 채워짐 · 저장.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { fillText } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { conceptMeetingOpen } from '../src/core/concept';
import { morningKinds } from '../src/core/morning';
import { NAMING_TEXT, cleanName } from '../src/core/naming';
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

describe('그룹 이름 직접 짓기', () => {
  it('검사를 거쳐 이름 칸에 들어가고 브리핑에 남음', () => {
    const st = newTestGame(22);
    const before = st.group.name;
    expect(act.nameGroup(st, '{그룹}')).toBe(NAMING_TEXT.errors.mark);
    expect(st.group.name).toBe(before);
    expect(act.nameGroup(st, '  새 별  ')).toBeNull();
    expect(st.group.name).toBe('새 별');
    expect(st.naming!.group).toBe(true);
    expect(st.briefing.at(-1)).toContain('새 별');
  });
});

describe('데뷔 뒤 흐름(DEC-368: 그룹명 투표 없음)', () => {
  it('팀 이름이 비어 있어도 1일 아침 역할 회의 → 다음 아침 콘셉트(곡) 회의', () => {
    const st = story(6);
    st.company.debutDay = st.day;
    st.opening!.stage = 'done';
    st.phase = 'night';
    act.endDay(st);
    expect(roleMeetingOpen(st)).toBe(true);
    const parts = partsOf(st);
    for (const ax of PART_AXES) parts[ax][st.members[0]!.id] = '메인';
    expect(act.team.roles(st, { leader: st.members[0]!.id, center: st.members[1]!.id, parts })).toBeNull();
    expect(morningKinds(st, true)).not.toContain('meeting');
    st.phase = 'night';
    act.endDay(st);
    // 투표가 있던 2일 아침엔 곧바로 다음 회의(콘셉트 · 곡)
    expect(conceptMeetingOpen(st)?.step).toBe('center');
    expect(st.group.name).toBe(R.naming.placeholder.group);
  });
});

describe('글 칸 {회사} · {그룹}이 지은 이름으로', () => {
  it('사건 · 단톡 · 소식(기사 · 팬 글)에 지은 이름이 나오고 예전 이름은 안 나옴', () => {
    const st = newTestGame(23);
    act.nameCompany(st, '작은별 컴퍼니');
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
  it('이름은 저장 · 불러오기 뒤에도 남고, 옛 저장의 투표 · 선물 칸이 있어도 열림(판 번호 그대로)', () => {
    const st = newTestGame(24);
    act.nameCompany(st, '온결엔터');
    act.nameGroup(st, '새별');
    const back = deserialize(serialize(st));
    expect(back.company.name).toBe('온결엔터');
    expect(back.group.name).toBe('새별');
    expect(back.naming).toEqual({ company: true, group: true });
    const old = JSON.parse(serialize(st));
    old.naming.vote = { day: 1, cands: [{ name: '늘봄', by: 'ceo' }], votes: {}, thread: null };
    old.bonds = { known: {}, birthdays: {}, gifts: [{ day: 1, member: 'T06', tag: '운동화', r: 1 }] };
    const o = deserialize(JSON.stringify(old));
    expect(o.version).toBe(st.version);
    expect(morningKinds(o, true)).not.toContain('meeting');
  });
});
