import live from '../config/studio-live.json';
// 데뷔곡 제작(core/song.ts): 새 저장만 · 셋째 달(데뷔 평가 전) · 후보 고정 · 편곡 한 번(수정이면 리허설 카드 한 장) · 역할 회의 뒤 곡 파트 · 녹음 테이크(표승재 훅) ·
// 공개 기록 + PULSE 한 번 · 첫 결산 → 첫 컴백 콘셉트 추천. 옛 저장은 그대로.
import { describe, expect, it } from 'vitest';
import { RULES as BASE, TEST_FIXTURE as F } from '../src/core/config';
import { ensureActivity } from '../src/core/activity';
import { closeWeekReport, confirmTeam, finishPrologue, newOpeningGame, togglePick } from '../src/core/opening';
import { CORE_SKILLS, SAVE_VERSION, type GameState } from '../src/core/model';
import { morningKinds } from '../src/core/morning';
import { deserialize, serialize } from '../src/core/save';
import {
  SONGS, SONG_TEXT, canRetake, checkParts, chooseArrange, chooseTake, closeSummary, daysLeft, keepOne, needsExtra, openSong, pickDemo, recommendParts,
  recordCenterTake, releaseSong, reviseLocked, setParts, settleRehearsal, songDue, songHoldsRoles, songMeetingOpen, songMorning, songRehearsed, songStepDay, songStepReady, songView, syncReview, syncSong,
  songWaitsRoles, takeKeepForConcept,
} from '../src/core/song';
import { openConceptMeeting, conceptMeetingView } from '../src/core/concept';
import { handOf } from '../src/core/hand';
import { ensureFeed } from '../src/core/feed';
import { sjDef } from '../src/core/seungjae';
import { roleMeetingOpen } from '../src/core/team';
import { act, newStoryGame } from '../src/game';
import songsJson from '../data/songs.json';
import rulesJson from '../config/rules.json';

const R = BASE;
const O = R.opening;
const newSave = (seed = 7): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
const rig = (st: GameState, v: number) => { for (const m of st.members) for (const k of [...CORE_SKILLS, 'stage'] as const) { m.skills[k] = v; m.potential.ceiling[k] = Math.max(v, m.potential.ceiling[k]); } };
const pass = (st: GameState) => { st.phase = 'night'; act.endDay(st); };
const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };
/** 새 저장을 날짜 day의 아침까지 보냄(본업 90으로 맞춤 — 월말 평가를 통과). */
const runTo = (st: GameState, day: number): GameState => {
  for (let i = 0; st.day < day; i++) {
    expect(i).toBeLessThan(200);
    clearUrgent(st);
    if (st.opening?.weekReport && !st.opening.weekReport.closed) closeWeekReport(st);
    st.group.popularity = Math.max(st.group.popularity, 60); // DEC-128: 데뷔 평가에 인기 기준이 더해져서 평가를 넘기려면 인기가 필요
    pass(st);
  }
  return st;
};
/** 셋째 달 첫 아침(곡 제작이 열리는 날). */
const monthThree = (seed = 7): GameState => { const st = newSave(seed); rig(st, 90); return runTo(st, R.song.openDay); };
/** 데뷔 평가 통과 아침. */
const debuted = (seed = 7): GameState => runTo(monthThree(seed), O.checkpoints[2]!.day);
/** 곡 상태만 있는 판(진행 없이): 4인 새 저장 · 셋째 달 첫날 · 아직 데뷔 전(평가 day 83). */
const bare = (): GameState => {
  const st = newSave();
  st.day = R.song.openDay;
  st.checkpoint = { day: O.checkpoints[2]!.day, name: O.checkpoints[2]!.name, done: false, result: null };
  return st;
};
/** 데뷔한 판처럼 만듦(공개 기록 시험용: 오늘 활동일). */
const goLive = (st: GameState): void => { st.company.debutDay = st.day; st.calendar = { comebacks: [st.day], day0Weekday: F.calendar.day0Weekday }; st.activity = null; };
const ids = (st: GameState) => st.members.map((m) => m.id);
const toParts = (st: GameState, song: string, how: 'original' | 'revised'): void => {
  openSong(st, R);
  st.song!.cands = [song];
  expect(pickDemo(st, song, R)).toBeNull();
  expect(chooseArrange(st, how, R)).toBeNull();
  st.team = { roles: {}, set: true, roleOpen: false, setDay: st.day, meeting: null, plans: [], subTold: [] };
  syncSong(st);
};

describe('1. 열리는 조건 — 새 저장 · 셋째 달 첫날부터 · 데뷔 평가 전', () => {
  it('셋째 달 첫 아침(day 56)에 열리고 그 전에는 없음 · 데모가 먼저(역할 회의는 붙잡힘)', () => {
    const st = newSave();
    rig(st, 90);
    expect(R.song.openDay).toBe(O.checkpoints[1]!.day + 1); // 둘째 월말 평가 다음 날
    runTo(st, R.song.openDay - 1);
    expect(st.song).toBeUndefined();
    expect(songDue(st)).toBe(false);
    runTo(st, R.song.openDay);
    expect(st.day).toBe(R.song.openDay);
    expect(st.song).toBeTruthy();
    expect(st.song!.openedDay).toBe(R.song.openDay);
    expect(st.song!.stage).toBe('demo');
    expect(typeof st.company.debutDay).not.toBe('number'); // 아직 데뷔 전
    expect(songMeetingOpen(st)).toBe(true);
    expect(songHoldsRoles(st)).toBe(true);
    expect(roleMeetingOpen(st)).toBe(false); // 데모 · 편곡을 마칠 때까지 역할 회의는 안 열림
    expect(morningKinds(st, true)).toContain('meeting');
  });
  it('옛 저장 · 빠른 시작 판 · 다른 시기는 열리지 않음(현행 흐름)', () => {
    const quick = newStoryGame(3, 'select');
    quick.day = R.song.openDay;
    expect(songDue(quick)).toBe(false);
    const st = newSave();
    expect(songDue(st)).toBe(false); // 첫 주
    st.day = R.song.openDay;
    expect(songDue(st)).toBe(true);
    st.company.debutDay = st.day;
    expect(songDue(st)).toBe(false); // 이미 데뷔한 저장(옛 시기)
    st.company.debutDay = null;
    st.team = { roles: {}, set: true, roleOpen: false, setDay: 0, meeting: null, plans: [], subTold: [] };
    expect(songDue(st)).toBe(false); // 이미 역할을 정한 저장
  });
  it('곡 상태가 없는 저장은 그대로 불러오고 곡 단계가 없음', () => {
    const st = newSave();
    const back = deserialize(serialize(st));
    expect(back.song).toBeUndefined();
    expect(songMeetingOpen(back)).toBe(false);
    expect(songView(back, R)).toBeNull();
    expect(back.version).toBe(SAVE_VERSION);
  });
  it('옛 시기(데뷔 뒤)에 열린 곡 상태가 있는 저장은 그대로 이어짐 · 새로 안 열림', () => {
    const st = debuted();
    expect(typeof st.company.debutDay).toBe('number');
    const old = structuredClone(st);
    old.song = { openedDay: old.day, stage: 'arrange', cands: ['station', 'glass'], picked: 'glass', arrange: null, firstVerse: null, ending: null, extra: null, record: null, keep: null };
    const back = deserialize(serialize(old));
    expect(back.song!.stage).toBe('arrange');
    songMorning(back, R);
    expect(back.song!.stage).toBe('arrange');
    expect(back.song!.openedDay).toBe(old.song.openedDay);
    expect(songMeetingOpen(back)).toBe(true);
    expect(chooseArrange(back, 'original', R)).toBeNull(); // 흐름을 끝까지 갈 수 있음
    expect(songDue(old)).toBe(false);
  });
  it('데뷔 평가 전에 끝까지 마칠 수 있고, 평가는 곡을 채점하지 않음(곡은 공개를 기다림)', () => {
    const st = monthThree(5);
    const evalDay = O.checkpoints[2]!.day;
    expect(daysLeft(st)).toBe(evalDay - st.day);
    const g = st.song!;
    expect(act.song.demo(st, g.cands[0]!)).toBeNull();
    expect(act.song.arrange(st, 'original')).toBeNull();
    const parts = { vocal: {}, dance: {}, rap: {} } as Record<'vocal' | 'dance' | 'rap', Record<string, '메인' | '리드' | '서브'>>;
    for (const ax of ['vocal', 'dance', 'rap'] as const) for (const [i, m] of st.members.entries()) parts[ax][m.id] = i === 0 ? '메인' : '서브';
    expect(act.team.roles(st, { leader: ids(st)[0]!, center: ids(st)[1]!, parts })).toBeNull();
    expect(act.song.parts(st, recommendParts(st))).toBeNull();
    expect(act.song.take(st, 'keep')).toBeNull();
    expect(act.song.summary(st)).toBe(true);
    expect(st.song!.stage).toBe('ready');
    expect(st.day).toBeLessThan(evalDay); // 평가 전에 마침
    expect(songMeetingOpen(st)).toBe(false);
    runTo(st, evalDay); // 평가 통과 → 데뷔
    expect(typeof st.company.debutDay).toBe('number');
    expect(st.song!.stage === 'ready' || st.song!.stage === 'released').toBe(true);
    expect(st.song!.picked).toBe(g.cands[0]); // 고른 곡이 그대로(기록)
    songMorning(st, R);
    if (st.song!.record) expect(st.song!.record.day).toBeGreaterThanOrEqual(st.company.debutDay as number); // 공개 = 데뷔 뒤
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
    st.checkpoint.day = st.day + 1; // 데뷔 평가까지 하루 남음
    expect(daysLeft(st)).toBe(1);
    expect(reviseLocked(st, tight)).toBe(true);
    expect(reviseLocked(st, R)).toBe(true); // 가안 값 2: 하루 남았으면 수정은 잠김
    st.checkpoint.day = st.day + R.song.reviseMinDays;
    expect(reviseLocked(st, R)).toBe(false);
    openSong(st, tight);
    pickDemo(st, st.song!.cands[0]!, tight);
    expect(chooseArrange(st, 'revised', tight)).toBeTruthy();
    expect(st.song!.stage).toBe('arrange');
    expect(chooseArrange(st, 'original', tight)).toBeNull();
    expect(st.song!.arrange).toBe('original');
  });
  it('편곡을 정하면 역할 회의 주 월요일에 기존 역할 회의가 열리고, 역할을 마치면 곡 파트로(저장해도 같음)', () => {
    const st = monthThree();
    expect(act.song.demo(st, st.song!.cands[0]!)).toBeNull();
    runTo(st, songStepDay(st, R));
    expect(act.song.arrange(st, 'original')).toBeNull();
    expect(st.song!.stage).toBe('roles');
    expect(songWaitsRoles(st)).toBe(true);
    expect(roleMeetingOpen(st)).toBe(false); // 편곡 바로 뒤에 붙지 않음
    expect(songMeetingOpen(st)).toBe(false);
    runTo(st, songStepDay(st, R));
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
    expect(solo.song!.stage).toBe('take'); // 녹음 · 테이크 다음에 정리
    expect(setParts(solo, { firstVerse: b!, ending: a!, extra: null }, R)).toBeTruthy(); // 한 번뿐
    expect(chooseTake(solo, 'keep', R)).toBeNull();
    expect(solo.song!.stage).toBe('summary');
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
    expect(chooseTake(st, 'keep', R)).toBeNull();
    closeSummary(st);
    return st;
  };
  it('첫 활동일이 되기 전엔 기록하지 않고, 되면 한 번만 기록(불러와도 두 번 안 씀)', () => {
    const st = ready('station', 'original', 80);
    st.company.debutDay = st.day; // 데뷔는 했지만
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
    for (const st of [hi, lo]) { goLive(st); songMorning(st, R); }
    expect(hi.song!.record!.landed).toBe(true);
    expect(lo.song!.record!.landed).toBe(false);
    expect(JSON.stringify(hi.song!.record)).not.toMatch(/skill|vocal|dance|85|90/);
    expect(Object.values(hi.song!.record!).every((x) => typeof x !== 'number' || x === hi.song!.record!.day)).toBe(true);
  });
  it('첫 결산: 팬 반응은 맞았을 때만, 흔들렸으면 다음 회의에 쓸 관찰 · 가져갈 것 하나를 고름', () => {
    for (const [skill, landed] of [[90, true], [5, false]] as const) {
      const st = ready('glass', 'revised', skill);
      goLive(st);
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
  it('데모 두 곡과 제작 단계 제목이 채워져 있다', () => {
    const extra = (Object.values(live) as {kind:string; id:string; title:string}[]).filter(r=>r.kind==='song');
    expect(songsJson.songs.map(s=>s.title)).toEqual(['셋 하면 뛰어!', 'LOVE IN FREEFALL']);
    expect(SONGS.map(s=>s.title)).toEqual(['셋 하면 뛰어!', 'LOVE IN FREEFALL', ...extra.map(r=>r.title)]);
    expect(SONGS.map(s=>s.id)).toEqual(['station','glass', ...extra.map(r=>r.id)]);
    expect(songsJson).not.toHaveProperty('_todo');
    expect(songsJson.status).toBe('가안');
    for (const v of [SONG_TEXT.demo.head, SONG_TEXT.arrange.head, SONG_TEXT.parts.head, SONG_TEXT.summary.head, SONG_TEXT.review.head]) expect(v).toMatch(/^(?!.*\(자리글\))(?=.*\S)/);
  });
  it('규칙 값은 모두 status · source가 있음', () => {
    const raw = (R.song as unknown as Record<string, unknown>);
    expect(Object.keys(raw)).toEqual(expect.arrayContaining(['candidates', 'reviseMinDays', 'pick', 'pressure', 'land', 'keepIds', 'openDay', 'rehearsal', 'take', 'keepConcept', 'pulse']));
    const rules = rulesJson.song as unknown as Record<string, { status?: string; source?: string }>;
    for (const [k, v] of Object.entries(rules)) if (!k.startsWith('_')) { expect(v.status, k).toBeTruthy(); expect(v.source, k).toBeTruthy(); }
    expect(rules.openDay!.status).toBe('가안');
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
    const st = monthThree(11);
    const g = st.song!;
    expect(act.song.demo(st, g.cands[1]!)).toBeNull();
    expect(act.song.arrange(st, 'revised')).toBeNull();
    const parts = { vocal: {}, dance: {}, rap: {} } as Record<'vocal' | 'dance' | 'rap', Record<string, '메인' | '리드' | '서브'>>;
    for (const ax of ['vocal', 'dance', 'rap'] as const) for (const [i, m] of st.members.entries()) parts[ax][m.id] = i === 0 ? '메인' : '서브';
    expect(act.team.roles(st, { leader: ids(st)[0]!, center: ids(st)[1]!, parts })).toBeNull();
    const rec = recommendParts(st);
    expect(act.song.parts(st, rec)).toBeNull();
    expect(st.song!.stage).toBe('take');
    expect(act.song.take(st, 'keep')).toBeNull();
    expect(act.song.summary(st)).toBe(true);
    expect(st.song!.stage).toBe('ready');
  });
});

// ── DEC-125 ──────────────────────────────────────────
/** 곡 파트까지 정한 판(편곡 선택 포함). 날짜는 셋째 달 첫 아침. */
const atTake = (how: 'original' | 'revised', skill = 80): GameState => {
  const st = bare();
  rig(st, skill);
  openSong(st, R);
  st.song!.cands = ['glass'];
  expect(pickDemo(st, 'glass', R)).toBeNull();
  expect(chooseArrange(st, how, R)).toBeNull();
  st.team = { roles: {}, set: true, roleOpen: false, setDay: st.day, meeting: null, plans: [], subTold: [] };
  syncSong(st);
  const [a, b] = ids(st);
  expect(setParts(st, { firstVerse: a!, ending: b!, extra: how === 'revised' ? a! : null }, R)).toBeNull();
  st.day = songStepDay(st, R); // 녹음 주 월요일(rules song.steps)
  return st;
};
const rehearsalCards = (st: GameState) => handOf(st).cards.filter((c) => c.task === R.song.rehearsal.task);

describe('6. 수정안 리허설 카드(DEC-125 ②)', () => {
  it('수정안을 고르면 손패에 한 장만 들어가고(평가 전 날까지), 원안이면 안 들어감', () => {
    const rev = bare(); openSong(rev, R); rev.song!.cands = ['glass']; pickDemo(rev, 'glass', R);
    expect(rehearsalCards(rev)).toHaveLength(0);
    expect(chooseArrange(rev, 'revised', R)).toBeNull();
    const cards = rehearsalCards(rev);
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ song: true, expires: O.checkpoints[2]!.day - R.song.rehearsal.lastDayBeforeEval });
    expect(cards[0]!.members).toHaveLength(4);
    expect(rev.song!.rehearsal).toEqual({ by: cards[0]!.expires, done: false, reverted: false });
    expect(chooseArrange(rev, 'revised', R)).toBeTruthy(); // 한 번뿐
    songMorning(rev, R); syncSong(rev);
    expect(rehearsalCards(rev)).toHaveLength(1); // 아침마다 불러도 더 안 만듦
    const org = bare(); openSong(org, R); org.song!.cands = ['station']; pickDemo(org, 'station', R);
    expect(chooseArrange(org, 'original', R)).toBeNull();
    expect(rehearsalCards(org)).toHaveLength(0);
    expect(org.song!.rehearsal).toBeUndefined();
  });
  it('하루 칸 하나를 쓰는 평범한 카드이고 다시 뽑기로 안 버려짐 · 쓰면 리허설 완료 표시', () => {
    const st = monthThree(9);
    const g = st.song!;
    act.song.demo(st, g.cands[0]!);
    expect(act.song.arrange(st, 'revised')).toBeNull();
    const card = rehearsalCards(st)[0]!;
    expect(act.hand.place(st, 'am', card.uid)).toBe(true);
    expect(handOf(st).slots.am).toMatchObject({ type: 'card', card: card.uid });
    act.hand.reroll(st); // 다시 뽑기
    expect(rehearsalCards(st)).toHaveLength(1);
    expect(st.song!.rehearsal!.done).toBe(false);
    songRehearsed(st, 'train_team4', R);
    expect(st.song!.rehearsal!.done).toBe(false); // 다른 업무는 아님
    songRehearsed(st, R.song.rehearsal.task, R);
    expect(st.song!.rehearsal!.done).toBe(true);
  });
  it('일정에서 실제로 마치면(onTask) 완료로 표시됨', () => {
    const st = monthThree(9);
    act.song.demo(st, st.song!.cands[0]!);
    act.song.arrange(st, 'revised');
    const card = rehearsalCards(st)[0]!;
    expect(act.hand.place(st, 'am', card.uid)).toBe(true);
    act.hand.start(st);
    for (let i = 0; i < 20 && st.phase === 'running'; i++) { act.finishAll(st); clearUrgent(st); }
    expect(st.song!.rehearsal!.done).toBe(true);
  });
  it('마감까지 안 쓰면 엔딩 멤버 부담이 원안 값으로 돌아감(한 번만) · 썼으면 그대로', () => {
    const unused = atTake('revised');
    const used = atTake('revised');
    songRehearsed(used, R.song.rehearsal.task, R);
    const end = ids(unused)[1]!;
    const mental = (s: GameState) => s.members.find((m) => m.id === end)!.state.mental;
    for (const s of [unused, used]) for (const m of s.members) m.state.mental = 70;
    settleRehearsal(unused, R); settleRehearsal(used, R); // 마감 전
    expect(mental(unused)).toBe(70);
    const by = unused.song!.rehearsal!.by;
    unused.day = by + 1; used.day = by + 1;
    settleRehearsal(unused, R); settleRehearsal(used, R);
    const after = mental(unused);
    expect(after).toBeLessThan(70);
    expect(mental(used)).toBe(70);
    expect(unused.song!.rehearsal!.reverted).toBe(true);
    settleRehearsal(unused, R); songMorning(unused, R);
    expect(mental(unused)).toBe(after); // 두 번 안 깎음
  });
  it('저장해도 리허설 상태가 유지됨', () => {
    const st = atTake('revised');
    const back = deserialize(serialize(st));
    expect(back.song!.rehearsal).toEqual(st.song!.rehearsal);
    expect(handOf(back).cards.filter((c) => c.song)).toHaveLength(1);
  });
});

describe('7. 녹음 · 테이크 단계(DEC-125 ④)', () => {
  it('곡 파트 다음이 녹음이고, 테이크 훅(표승재 이벤트 · 출연 · 도하 검토)이 한 번만 불림', () => {
    const st = atTake('original');
    expect(st.song!.stage).toBe('take');
    expect(songMeetingOpen(st)).toBe(true);
    expect(songView(st, R)!.take).toEqual({ canRetake: true });
    expect(st.seungjae?.centerTests ?? 0).toBe(0);
    expect(act.song.take(st, 'keep')).toBeNull();
    expect(st.song!.takes).toEqual(['T01']);
    expect(st.song!.stage).toBe('summary');
    expect(st.seungjae!.centerTests).toBe(1);
    expect(st.seungjae!.facts).toMatchObject({ castTake: true, dohaReview: true });
    const def = sjDef('seungjae_center_take')!;
    expect(st.seungjae!.events[def.id]).toBeTruthy();
    expect(st.chat!.threads.filter((t) => t.tpl === `sj:${def.id}`)).toHaveLength(1);
    expect(act.song.take(st, 'keep')).toBeTruthy(); // 한 번뿐
    expect(st.seungjae!.centerTests).toBe(1);
  });
  it('센터는 테이크가 바꾸지 않음(매니저가 따로 정함)', () => {
    const st = atTake('original');
    const before = JSON.stringify(st.team!.roles);
    act.song.take(st, 'keep');
    expect(JSON.stringify(st.team!.roles)).toBe(before);
  });
  it('한 번 더: 시간이 남을 때만 · 엔딩 체력 −(가안) · 공개 무대 보너스는 한 번', () => {
    const st = atTake('original');
    const end = ids(st)[1]!;
    const sta = () => st.members.find((m) => m.id === end)!.state.stamina;
    for (const m of st.members) m.state.stamina = 80;
    expect(canRetake(st, R)).toBe(true);
    expect(act.song.take(st, 'retake')).toBeNull();
    expect(st.song!.retake).toBe(true);
    expect(sta()).toBe(80 - R.song.take.retakeStamina);
    const tight = atTake('original');
    tight.checkpoint.day = tight.day + R.song.take.retakeMinDays - 1; // 평가 직전
    expect(songView(tight, R)!.take).toEqual({ canRetake: false });
    expect(act.song.take(tight, 'retake')).toBeTruthy();
    expect(tight.song!.stage).toBe('take'); // 막힘 — 단계 그대로
    expect(tight.seungjae?.centerTests ?? 0).toBe(0); // 훅도 안 불림
    expect(act.song.take(tight, 'keep')).toBeNull();
    // 한 번 더 보너스(+2)는 문턱(55) 근처에서만 결과를 바꾸고, 표승재의 「한 번 더」가 겹쳐도 한 번만
    const mk = (skill: number, retake: boolean, sj: boolean): GameState => {
      const s = atTake('original', skill);
      s.song!.retake = retake;
      if (sj) s.seungjae = { events: {}, shoots: 0, centerTests: 0, shootRole: null, extraTake: true, facts: {} };
      s.song!.stage = 'ready'; goLive(s); releaseSong(s, R);
      return s;
    };
    expect(R.song.land.bar).toBe(55);
    expect(R.song.take.retakeBonus).toBe(2);
    expect(mk(53, false, false).song!.record!.landed).toBe(false);
    expect(mk(53, true, false).song!.record!.landed).toBe(true); // 보너스로 문턱을 넘음
    expect(mk(53, false, true).song!.record!.landed).toBe(true); // 표승재 이벤트의 한 번 더도 같은 한 번 더
    expect(mk(51, true, true).song!.record!.landed).toBe(false); // 둘 다여도 +2 한 번(+4가 아님)
  });
  it('T03 없이는 표승재 「한 번 더」가 숨고(canRetake=false), T01이 없으면 훅 자체를 안 부름', () => {
    const noDoha = atTake('original');
    noDoha.members = noDoha.members.filter((m) => m.id !== 'T03');
    expect(act.song.take(noDoha, 'keep')).toBeNull();
    const th = noDoha.chat!.threads.find((t) => t.tpl === 'sj:seungjae_center_take');
    expect(JSON.stringify(th?.vars ?? {})).toContain('one_more'); // 숨길 답 목록에 한 번 더
    expect(noDoha.seungjae!.facts.dohaReview).toBeUndefined();
    const noSj = atTake('original');
    noSj.members = noSj.members.filter((m) => m.id !== 'T01');
    expect(act.song.take(noSj, 'keep')).toBeNull();
    expect(noSj.song!.takes ?? []).toEqual([]);
    expect(noSj.seungjae?.centerTests ?? 0).toBe(0);
  });
});

describe('8. 첫 결산 keep → 첫 컴백 콘셉트 회의(DEC-125 ③)', () => {
  const withKeep = (keep: string | null): GameState => {
    const st = atTake('original');
    chooseTake(st, 'keep', R);
    st.song!.keep = keep;
    st.song!.stage = 'done';
    st.company.debutDay = st.day;
    return st;
  };
  it('고른 keep이 첫 회의에 대사 한 줄 + 맞는 카드 하나에 추천 표시, 두 번째 회의에는 없음', () => {
    for (const keep of ['strength', 'problem', 'roles']) {
      const st = withKeep(keep);
      const mt = openConceptMeeting(st, R, st.day + 10)!;
      expect(mt.keep).toBe(keep);
      const order = R.song.keepConcept[keep]!;
      expect(mt.recommend).toBe(order.find((id) => mt.cards.includes(id)));
      expect(mt.cards).toContain(mt.recommend);
      const th = st.chat!.threads.find((t) => t.id === mt.thread)!;
      expect(th.lines.some((l) => l.text === `프로듀서: ${SONG_TEXT.concept.keepLine[keep]}`)).toBe(true);
      const v = conceptMeetingView(st)!;
      expect(v.cards.filter((c) => c.recommended)).toHaveLength(1);
      expect(v.recommendText).toBe(SONG_TEXT.concept.recommended);
      expect(st.song!.keepUsed).toBe(true);
      st.team!.meeting = null;
      const mt2 = openConceptMeeting(st, R, st.day + 20)!;
      expect(mt2.keep).toBeUndefined();
      expect(conceptMeetingView(st)!.cards.some((c) => c.recommended)).toBe(false);
    }
  });
  it('keep이 없으면 아무것도 안 붙음 · 규칙 목록은 콘셉트 5개를 모두 덮음 · 저장해도 유지', () => {
    const st = withKeep(null);
    const mt = openConceptMeeting(st, R, st.day + 10)!;
    expect(mt.keep).toBeUndefined();
    expect(takeKeepForConcept(st, mt.cards, R)).toBeNull();
    const ids5 = ['bright_summer', 'dark_story', 'band_fresh', 'strong_perf', 'dreamy_retro'];
    for (const l of Object.values(R.song.keepConcept)) expect([...l].sort()).toEqual([...ids5].sort());
    const st2 = withKeep('roles');
    openConceptMeeting(st2, R, st2.day + 10);
    const back = deserialize(serialize(st2));
    expect(back.team!.meeting!.recommend).toBe(st2.team!.meeting!.recommend);
    expect(back.song!.keepUsed).toBe(true);
  });
});

describe('9. 공개 날 PULSE(DEC-125 ⑤)', () => {
  const released = (skill: number): GameState => {
    const st = atTake('revised', skill);
    chooseTake(st, 'keep', R);
    closeSummary(st);
    act.skipTips(st); // 소식 탭 PULSE가 열림
    goLive(st);
    return st;
  };
  const posts = (st: GameState) => ensureFeed(st, R).posts;
  it('공개 기록과 같이 공식 글 1 + 맞았으면 팬 글 3(문서 원고 한 줄 포함), 한 번만', () => {
    const st = released(90);
    const n0 = posts(st).length;
    songMorning(st, R);
    expect(st.song!.record!.landed).toBe(true);
    const added = posts(st).slice(n0);
    expect(added.filter((p) => p.kind === 'official')).toHaveLength(1);
    expect(added.filter((p) => p.kind === 'fan')).toHaveLength(R.song.pulse.fansLanded);
    expect(added.some((p) => p.text === songsJson.songs[1]!.fan.revised)).toBe(true);
    expect(added.every((p) => p.text.length > 0 && p.at >= st.day * 1440)).toBe(true);
    expect(st.song!.posted).toBe(true);
    songMorning(st, R); releaseSong(st, R);
    const back = deserialize(serialize(st));
    songMorning(back, R);
    expect(posts(st).length).toBe(n0 + 1 + R.song.pulse.fansLanded);
    expect(posts(back).length).toBe(posts(st).length);
  });
  it('흔들렸으면 팬 글이 적고 잘됐다는 글을 안 올림', () => {
    const st = released(5);
    const n0 = posts(st).length;
    songMorning(st, R);
    expect(st.song!.record!.landed).toBe(false);
    const added = posts(st).slice(n0);
    expect(added.filter((p) => p.kind === 'fan')).toHaveLength(R.song.pulse.fansShaky);
    expect(added.some((p) => p.text === songsJson.songs[1]!.fan.revised)).toBe(false);
    for (const p of added) expect(p.text).toMatch(/^(?!.*\(자리글\))(?=.*\S)/);
  });
  it('공개 글에 숨김 낱말 · 숫자가 없음', () => {
    const j = JSON.stringify([SONG_TEXT.take, SONG_TEXT.rehearsal, SONG_TEXT.concept, SONG_TEXT.pulse]);
    expect(JSON.stringify(songsJson)).not.toContain('(자리글)');
    expect(j).not.toMatch(/"(?:head|title|reason|post|text|photo)":"\s*"/);
    for (const w of ['라포', '가드', '케미', '콤비', '크랙', '기질', '화법', '포텐', '성공률']) expect(j).not.toContain(w);
  });
});

describe('10. 옛 저장 · 새 칸 없는 저장', () => {
  it('새 선택 칸(rehearsal · retake · posted · keepUsed · song 카드 표시)이 없는 곡 상태가 그대로 열리고 끝까지 감', () => {
    const st = atTake('original');
    delete (st.song as Partial<typeof st.song>)!.rehearsal;
    const back = deserialize(serialize(st));
    expect(back.song!.retake).toBeUndefined();
    expect(back.song!.rehearsal).toBeUndefined();
    settleRehearsal(back, R); // 아무 일 없음
    expect(act.song.take(back, 'keep')).toBeNull();
    expect(closeSummary(back)).toBe(true);
    // 옛 시기에 summary에 멈춘 저장
    const old = deserialize(serialize(atTake('original')));
    old.song!.stage = 'summary'; delete old.song!.takes;
    expect(closeSummary(old)).toBe(true);
    expect(old.song!.stage).toBe('ready');
  });
});

describe('9. 한 주에 한 단계씩(DEC-117 ④ · rules song.steps)', () => {
  it('셋째 달 첫 아침엔 데모만 · 편곡 · 역할 회의와 곡 파트 · 녹음이 각각 다음 주 월요일 아침에 열림 · 데뷔 평가 전에 끝남', () => {
    const st = monthThree(5);
    const W = R.song.steps;
    const week0 = Math.floor(st.song!.openedDay / 7);
    const evalDay = O.checkpoints[2]!.day;
    expect(act.song.demo(st, st.song!.cands[0]!)).toBeNull();
    expect(st.song!.stage).toBe('arrange');
    expect(songMeetingOpen(st)).toBe(false); // 같은 아침에 편곡이 이어 뜨지 않음
    expect(morningKinds(st, true)).not.toContain('meeting');
    runTo(st, (week0 + W.arrange) * 7 - 1);
    expect(songMeetingOpen(st)).toBe(false);
    runTo(st, (week0 + W.arrange) * 7);
    expect(st.day % 7).toBe(0); // 월요일
    expect(songMeetingOpen(st)).toBe(true);
    expect(act.song.arrange(st, 'original')).toBeNull();
    expect(roleMeetingOpen(st)).toBe(false);
    runTo(st, (week0 + W.roles) * 7 - 1);
    expect(roleMeetingOpen(st)).toBe(false);
    runTo(st, (week0 + W.roles) * 7);
    expect(roleMeetingOpen(st)).toBe(true);
    expect(morningKinds(st, true)).toContain('meeting');
    const parts = { vocal: {}, dance: {}, rap: {} } as Record<'vocal' | 'dance' | 'rap', Record<string, '메인' | '리드' | '서브'>>;
    for (const ax of ['vocal', 'dance', 'rap'] as const) for (const [i, m] of st.members.entries()) parts[ax][m.id] = i === 0 ? '메인' : '서브';
    expect(act.team.roles(st, { leader: ids(st)[0]!, center: ids(st)[1]!, parts })).toBeNull();
    expect(songMeetingOpen(st)).toBe(true); // 곡 파트는 역할 회의와 같은 날
    expect(act.song.parts(st, recommendParts(st))).toBeNull();
    expect(st.song!.stage).toBe('take');
    expect(songMeetingOpen(st)).toBe(false); // 녹음은 다음 주
    runTo(st, (week0 + W.take) * 7);
    expect(songMeetingOpen(st)).toBe(true);
    expect(songView(st, R)!.take).toEqual({ canRetake: true });
    expect(act.song.take(st, 'keep')).toBeNull();
    expect(songMeetingOpen(st)).toBe(true); // 정리는 녹음과 같은 날
    expect(act.song.summary(st)).toBe(true);
    expect(st.song!.stage).toBe('ready');
    expect(st.day).toBeLessThan(evalDay);
  });
  it('수정안 리허설 카드는 편곡 주에 들어가 평가 전 날까지 쓸 수 있음', () => {
    const st = monthThree(5);
    expect(act.song.demo(st, st.song!.cands[0]!)).toBeNull();
    runTo(st, songStepDay(st, R));
    expect(reviseLocked(st, R)).toBe(false);
    expect(act.song.arrange(st, 'revised')).toBeNull();
    expect(st.song!.rehearsal!.by).toBe(O.checkpoints[2]!.day - R.song.rehearsal.lastDayBeforeEval);
  });
  it('데뷔 뒤 · 평가 날이 당겨진 판은 기다리지 않음', () => {
    const st = bare();
    openSong(st, R);
    pickDemo(st, st.song!.cands[0]!, R);
    expect(songStepReady(st, R)).toBe(false);
    st.checkpoint!.day = st.day + 1;
    expect(songStepReady(st, R)).toBe(true); // 평가 전 날까지는 열림
    st.checkpoint!.day = O.checkpoints[2]!.day;
    st.company.debutDay = st.day;
    expect(songStepReady(st, R)).toBe(true);
    expect(songMeetingOpen(st, R)).toBe(true);
  });
});
