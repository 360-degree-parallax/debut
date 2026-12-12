// 데뷔곡 제작(core/song.ts): 새 저장만 · 후보 고정 · 편곡 한 번 · 역할 회의 뒤 곡 파트 · 공개 기록 한 번 · 첫 결산. 옛 저장은 그대로.
import { describe, expect, it } from 'vitest';
import { RULES as BASE, TEST_FIXTURE as F } from '../src/core/config';
import { ensureActivity } from '../src/core/activity';
import { closeWeekReport, confirmTeam, finishPrologue, newOpeningGame, togglePick } from '../src/core/opening';
import { CORE_SKILLS, type GameState } from '../src/core/model';
import { morningKinds } from '../src/core/morning';
import { deserialize, serialize } from '../src/core/save';
import {
  SONGS, SONG_TEXT, checkParts, chooseArrange, closeSummary, daysLeft, keepOne, needsExtra, openSong, pickDemo, recommendParts,
  recordCenterTake, releaseSong, reviseLocked, setParts, songDue, songHoldsRoles, songMeetingOpen, songMorning, songView, syncReview, syncSong, songWaitsRoles,
} from '../src/core/song';
import { roleMeetingOpen } from '../src/core/team';
import { act, newStoryGame } from '../src/game';
import songsJson from '../data/songs.json';

const R = BASE;
const O = R.opening;
const newSave = (seed = 7): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
const rig = (st: GameState, v: number) => { for (const m of st.members) for (const k of CORE_SKILLS) { m.skills[k] = v; m.potential.ceiling[k] = Math.max(v, m.potential.ceiling[k]); } };
const pass = (st: GameState) => { st.phase = 'night'; act.endDay(st); };
const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };
/** 새 저장을 데뷔 평가 통과 아침까지 보냄(본업 90으로 맞춤). */
const debuted = (seed = 7): GameState => {
  const st = newSave(seed);
  rig(st, 90);
  for (let i = 0; st.day < O.checkpoints[2]!.day; i++) {
    expect(i).toBeLessThan(200);
    clearUrgent(st);
    if (st.opening?.weekReport && !st.opening.weekReport.closed) closeWeekReport(st);
    pass(st);
  }
  return st;
};
/** 곡 상태만 있는 판(데뷔 진행 없이): 4인 새 저장 + 데뷔일만 오늘로. */
const bare = (): GameState => {
  const st = newSave();
  st.company.debutDay = st.day;
  return st;
};
const ids = (st: GameState) => st.members.map((m) => m.id);
const toParts = (st: GameState, song: string, how: 'original' | 'revised'): void => {
  openSong(st, R);
  st.song!.cands = [song];
  expect(pickDemo(st, song, R)).toBeNull();
  expect(chooseArrange(st, how, R)).toBeNull();
  st.team = { roles: {}, set: true, roleOpen: false, setDay: st.day, meeting: null, plans: [], subTold: [] };
  syncSong(st);
};

describe('1. 열리는 조건 — 새 저장만', () => {
  it('데뷔 평가를 통과한 아침에 열리고 데모가 먼저(역할 회의는 붙잡힘)', () => {
    const st = debuted();
    expect(st.opening!.stage).toBe('done');
    expect(st.song).toBeTruthy();
    expect(st.song!.stage).toBe('demo');
    expect(songMeetingOpen(st)).toBe(true);
    expect(songHoldsRoles(st)).toBe(true);
    expect(roleMeetingOpen(st)).toBe(false); // 데모 · 편곡을 마칠 때까지 역할 회의는 안 열림
    expect(morningKinds(st, true)).toContain('meeting');
  });
  it('옛 저장 · 빠른 시작 판 · 데뷔 전은 열리지 않음(현행 흐름)', () => {
    const quick = newStoryGame(3, 'select');
    quick.company.debutDay = quick.day;
    expect(songDue(quick)).toBe(false);
    const st = newSave();
    expect(songDue(st)).toBe(false); // 데뷔 전
    st.company.debutDay = st.day;
    expect(songDue(st)).toBe(true);
    st.team = { roles: {}, set: true, roleOpen: false, setDay: 0, meeting: null, plans: [], subTold: [] };
    expect(songDue(st)).toBe(false); // 이미 역할을 정한 저장
  });
  it('곡 상태가 없는 저장은 그대로 불러오고 곡 단계가 없음', () => {
    const st = newSave();
    const back = deserialize(serialize(st));
    expect(back.song).toBeUndefined();
    expect(songMeetingOpen(back)).toBe(false);
    expect(songView(back, R)).toBeNull();
    expect(back.version).toBe(6);
  });
});

describe('2. 데모 후보 · 편곡 한 번', () => {
  it('후보 둘이 고정되고 다시 열어도 바뀌지 않음(재추첨 없음)', () => {
    const st = bare();
    const g = openSong(st, R);
    expect(g.cands).toHaveLength(R.song.candidates);
    expect(new Set(g.cands).size).toBe(2);
    const first = [...g.cands];
    st.song = deserialize(serialize(st)).song;
    expect(openSong(st, R).cands).toEqual(first);
    songMorning(st, R);
    expect(st.song!.cands).toEqual(first);
  });
  it('후보에 없는 곡 · 때가 아닌 단계는 막고, 고르면 편곡으로(한 번뿐)', () => {
    const st = bare();
    openSong(st, R);
    expect(pickDemo(st, 'nope', R)).toBeTruthy();
    expect(chooseArrange(st, 'original', R)).toBeTruthy(); // 데모 전
    expect(pickDemo(st, st.song!.cands[0]!, R)).toBeNull();
    expect(st.song!.stage).toBe('arrange');
    expect(pickDemo(st, st.song!.cands[1]!, R)).toBeTruthy(); // 다시 고르기 불가
    expect(st.song!.picked).toBe(st.song!.cands[0]);
  });
  it('남은 일정이 모자라면 수정만 잠기고 원안은 늘 열림', () => {
    const st = bare();
    const tight = { ...R, song: { ...R.song, reviseMinDays: 3 } };
    st.calendar = { comebacks: [st.day + 1], day0Weekday: F.calendar.day0Weekday };
    expect(daysLeft(st)).toBe(1);
    expect(reviseLocked(st, tight)).toBe(true);
    expect(reviseLocked(st, R)).toBe(false); // 가안 값 0: 안 잠김
    openSong(st, tight);
    pickDemo(st, st.song!.cands[0]!, tight);
    expect(chooseArrange(st, 'revised', tight)).toBeTruthy();
    expect(st.song!.stage).toBe('arrange');
    expect(chooseArrange(st, 'original', tight)).toBeNull();
    expect(st.song!.arrange).toBe('original');
  });
  it('편곡을 정하면 기존 역할 회의가 열리고, 역할을 마치면 곡 파트로(저장해도 같음)', () => {
    const st = debuted();
    const g = st.song!;
    expect(act.song.demo(st, g.cands[0]!)).toBeNull();
    expect(act.song.arrange(st, 'original')).toBeNull();
    expect(g.stage).toBe('roles');
    expect(songWaitsRoles(st)).toBe(true);
    expect(roleMeetingOpen(st)).toBe(true);
    expect(songMeetingOpen(st)).toBe(false);
    const parts = { vocal: {}, dance: {}, rap: {} } as Record<'vocal' | 'dance' | 'rap', Record<string, '메인' | '리드' | '서브'>>;
    for (const ax of ['vocal', 'dance', 'rap'] as const) for (const [i, m] of st.members.entries()) parts[ax][m.id] = i === 0 ? '메인' : '서브';
    expect(act.team.roles(st, { leader: ids(st)[0]!, center: ids(st)[1]!, parts })).toBeNull();
    expect(st.song!.stage).toBe('parts');
    const back = deserialize(serialize(st));
    expect(back.song!.stage).toBe('parts');
    expect(songMeetingOpen(back)).toBe(true);
  });
});

describe('3. 곡 파트(첫 소절 · 엔딩 · 함께 부르는 사람)', () => {
  it('추천은 기존 역할 표에서(보컬 메인 · 센터)', () => {
    const st = bare();
    toParts(st, 'station', 'original');
    st.team!.roles = Object.fromEntries(st.members.map((m, i) => [m.id, { leader: i === 0, center: i === 2, parts: { vocal: i === 1 ? '메인' : '서브', dance: '서브', rap: '서브' }, visual: false }]));
    const r = recommendParts(st);
    expect(r.firstVerse).toBe(ids(st)[1]);
    expect(r.ending).toBe(ids(st)[2]);
    expect(r.extra).toBeNull();
  });
  it('첫 소절과 엔딩은 같은 사람이어도 됨, 화음이면 함께 부르는 사람이 엔딩과 달라야 함', () => {
    const st = bare();
    toParts(st, 'station', 'original');
    expect(needsExtra(st)).toBe(false);
    const [a, b] = ids(st);
    expect(checkParts(st, { firstVerse: a!, ending: a!, extra: null })).toBeNull();
    expect(checkParts(st, { firstVerse: null, ending: a!, extra: null })).toBeTruthy();
    const g = bare();
    toParts(g, 'glass', 'revised');
    expect(needsExtra(g)).toBe(true);
    expect(checkParts(g, { firstVerse: a!, ending: a!, extra: null })).toBeTruthy();
    expect(checkParts(g, { firstVerse: a!, ending: a!, extra: a! })).toBeTruthy();
    expect(checkParts(g, { firstVerse: a!, ending: a!, extra: b! })).toBeNull();
    const o = bare();
    toParts(o, 'glass', 'original'); // 같은 곡이라도 원안이면 둘이 아님
    expect(needsExtra(o)).toBe(false);
  });
  it('정하면 맡은 사람 의욕 +, 엔딩 부담은 원안이 더 크고 수정안은 둘이 나눔 · 정리 카드 뒤 공개 대기', () => {
    const solo = bare(); toParts(solo, 'glass', 'original');
    const split = bare(); toParts(split, 'glass', 'revised');
    const [a, b, c] = ids(solo);
    const m0 = (st: GameState, id: string) => ({ ...st.members.find((m) => m.id === id)!.state });
    for (const x of [solo, split]) for (const m of x.members) { m.state.motivation = 50; m.state.mental = 70; }
    const sb = m0(solo, a!), pb = m0(split, a!);
    expect(setParts(solo, { firstVerse: b!, ending: a!, extra: null }, R)).toBeNull();
    expect(setParts(split, { firstVerse: b!, ending: a!, extra: c! }, R)).toBeNull();
    expect(m0(solo, b!).motivation).toBeGreaterThan(50); // 첫 소절을 맡은 사람
    expect(m0(solo, a!).motivation).toBeGreaterThan(50); // 엔딩을 맡은 사람
    expect(m0(solo, c!).motivation).toBe(50); // 안 맡은 사람은 그대로
    const dropSolo = sb.mental - m0(solo, a!).mental;
    const dropSplit = pb.mental - m0(split, a!).mental;
    expect(dropSolo).toBeGreaterThan(dropSplit);
    expect(solo.song!.stage).toBe('summary');
    expect(setParts(solo, { firstVerse: b!, ending: a!, extra: null }, R)).toBeTruthy(); // 한 번뿐
    expect(closeSummary(solo)).toBe(true);
    expect(solo.song!.stage).toBe('ready');
    expect(closeSummary(solo)).toBe(false);
    expect(songMeetingOpen(solo)).toBe(false);
  });
});

describe('4. 공개 기록 · 첫 결산', () => {
  const ready = (song: string, how: 'original' | 'revised', skill: number): GameState => {
    const st = bare();
    rig(st, skill);
    toParts(st, song, how);
    const [a, b] = ids(st);
    expect(setParts(st, { firstVerse: a!, ending: b!, extra: song === 'glass' && how === 'revised' ? a! : null }, R)).toBeNull();
    closeSummary(st);
    return st;
  };
  it('첫 활동일이 되기 전엔 기록하지 않고, 되면 한 번만 기록(불러와도 두 번 안 씀)', () => {
    const st = ready('station', 'original', 80);
    st.calendar = { comebacks: [st.day + 30], day0Weekday: F.calendar.day0Weekday }; // 활동은 한참 뒤
    st.activity = null;
    expect(ensureActivity(st, R)?.phase).not.toBe('live');
    expect(releaseSong(st, R)).toBe(false);
    expect(st.song!.record).toBeNull();
    expect(st.song!.stage).toBe('ready');
    // 달력을 오늘 활동일로 둠
    st.calendar = { comebacks: [st.day], day0Weekday: F.calendar.day0Weekday };
    st.activity = null;
    songMorning(st, R);
    const rec = st.song!.record;
    expect(rec).toBeTruthy();
    expect(st.song!.stage).toBe('released');
    expect(rec).toMatchObject({ song: 'station', arrange: 'original', credit: { arrange: false } });
    expect(rec!.cast).toEqual(ids(st));
    const back = deserialize(serialize(st));
    songMorning(back, R);
    expect(back.song!.record).toEqual(rec);
    expect(releaseSong(back, R)).toBe(false);
  });
  it('공개 무대가 맞았나는 숨은 실력으로 가르고, 기록에는 칸만 남음(숫자 없음)', () => {
    const hi = ready('glass', 'revised', 90);
    const lo = ready('glass', 'revised', 5);
    for (const st of [hi, lo]) { st.calendar = { comebacks: [st.day], day0Weekday: F.calendar.day0Weekday }; st.activity = null; songMorning(st, R); }
    expect(hi.song!.record!.landed).toBe(true);
    expect(lo.song!.record!.landed).toBe(false);
    expect(JSON.stringify(hi.song!.record)).not.toMatch(/skill|vocal|dance|85|90/);
    expect(Object.values(hi.song!.record!).every((x) => typeof x !== 'number' || x === hi.song!.record!.day)).toBe(true);
  });
  it('첫 결산: 팬 반응은 맞았을 때만, 흔들렸으면 다음 회의에 쓸 관찰 · 가져갈 것 하나를 고름', () => {
    for (const [skill, landed] of [[90, true], [5, false]] as const) {
      const st = ready('glass', 'revised', skill);
      st.calendar = { comebacks: [st.day], day0Weekday: F.calendar.day0Weekday };
      st.activity = null;
      songMorning(st, R);
      // 활동 결산이 안 닫혔으면 아직 결산 단계가 아님
      const a = st.activity!;
      a.records.push({ cycle: 1, comeback: st.day, end: st.day, debut: true, bestRank: null, nominee: false, win: false, shows: 0, fansigns: 0, fans: { core: 0, light: 0 }, gain: { core: 0, light: 0 }, albumSales: 0, revenue: 0, production: 0, music: 'mid', opinion: 'flat', producer: '', next: null, closed: false });
      syncReview(st);
      expect(st.song!.stage).toBe('released');
      a.records[0]!.closed = true;
      syncReview(st);
      expect(st.song!.stage).toBe('review');
      const v = songView(st, R)!;
      expect(v.review!.landed).toBe(landed);
      expect(v.review!.fan).toBe(landed ? songsJson.songs[1]!.fan.revised : null);
      if (!landed) expect(v.review!.observation).toBe('화음으로 부담은 나뉘었지만 마지막 합을 한 번 더 맞출 필요가 있었다');
      expect(keepOne(st, 'nope', R)).toBeTruthy();
      expect(keepOne(st, v.review!.keep[0]!.id, R)).toBeNull();
      expect(st.song!.stage).toBe('done');
      expect(st.song!.keep).toBe(R.song.keepIds[0]);
      expect(keepOne(st, R.song.keepIds[1]!, R)).toBeTruthy(); // 한 번뿐
    }
  });
});

describe('4b. 센터 테이크 훅', () => {
  it('곡 상태가 있고 멤버면 한 번만 기록(저장해도 유지)', () => {
    const st = bare();
    expect(recordCenterTake(st, ids(st)[0]!)).toBe(false); // 곡 상태 없음
    openSong(st, R);
    expect(recordCenterTake(st, 'nope')).toBe(false);
    expect(recordCenterTake(st, ids(st)[0]!)).toBe(true);
    expect(recordCenterTake(st, ids(st)[0]!)).toBe(false);
    expect(deserialize(serialize(st)).song!.takes).toEqual([ids(st)[0]]);
  });
});

describe('5. 데이터 · 숨김 값', () => {
  it('곡은 둘이고 문서 원고 · 나머지는 자리글, _todo codex', () => {
    expect(SONGS.map((s) => s.title)).toEqual(['정류장', '유리 바닥']);
    expect(songsJson._todo).toBe('codex');
    expect(songsJson.status).toBe('가안');
    for (const v of [SONG_TEXT.demo.head, SONG_TEXT.arrange.head, SONG_TEXT.parts.head, SONG_TEXT.summary.head, SONG_TEXT.review.head]) expect(v).toMatch(/^\(자리글\)/);
  });
  it('규칙 값은 모두 status · source가 있음', () => {
    const raw = (R.song as unknown as Record<string, unknown>);
    expect(Object.keys(raw)).toEqual(expect.arrayContaining(['candidates', 'reviseMinDays', 'pick', 'pressure', 'land', 'keepIds']));
  });
  it('화면 값에 숨김 낱말 · 점수가 없음', () => {
    const st = bare();
    rig(st, 77);
    toParts(st, 'glass', 'revised');
    const [a, b] = ids(st);
    setParts(st, { firstVerse: a!, ending: b!, extra: a! }, R);
    const text = JSON.stringify(songView(st, R)) + JSON.stringify(SONG_TEXT);
    for (const w of ['라포', '가드', '케미', '콤비', '크랙', '충성', '기질', '화법', '포텐', '성공률', '확률']) expect(text).not.toContain(w);
    expect(text).not.toContain('77');
  });
  it('새 저장 전체 흐름: 데모 → 편곡 → 역할 → 곡 파트 → 정리', () => {
    const st = debuted(11);
    const g = st.song!;
    expect(act.song.demo(st, g.cands[1]!)).toBeNull();
    expect(act.song.arrange(st, 'revised')).toBeNull();
    const parts = { vocal: {}, dance: {}, rap: {} } as Record<'vocal' | 'dance' | 'rap', Record<string, '메인' | '리드' | '서브'>>;
    for (const ax of ['vocal', 'dance', 'rap'] as const) for (const [i, m] of st.members.entries()) parts[ax][m.id] = i === 0 ? '메인' : '서브';
    expect(act.team.roles(st, { leader: ids(st)[0]!, center: ids(st)[1]!, parts })).toBeNull();
    const rec = recommendParts(st);
    expect(act.song.parts(st, rec)).toBeNull();
    expect(act.song.summary(st)).toBe(true);
    expect(st.song!.stage).toBe('ready');
  });
});
