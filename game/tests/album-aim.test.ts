// #378 P1 「이번 앨범에서 보여 줄 장면」. 두 가지를 증명한다: 선택은 성적 숫자 · 난수를 바꾸지 않고, 나간 영상 티저만 공개됐다고 말한다.
import { DB } from '../src/core/stat';
import { beforeAll, describe, expect, it } from 'vitest';
import { act, newStoryGame } from '../src/game';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import {
  AIM_TEXT, aimOptions, confirmTeaserScene, publishedScene, recallView, recentLooks, setAim, setTeaserScene, settleLine, teaserAsk, teaserScene, type AimPick,
} from '../src/core/album-aim';
import { registerRelease, type AlbumEntry } from '../src/core/album-shelf';
import { modeOn } from '../src/core/calendar';
import { closeMeeting, decideConcept, meetingBudget, openConceptMeeting, pickCenter, pickTitle } from '../src/core/concept';
import { advance, endDay } from '../src/core/day';
import { ensureHand, startHandDay } from '../src/core/hand';
import { publishTeasers } from '../src/core/feed';
import { chooseIncident, incidentDef, openIncidents } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { Rng } from '../src/core/rng';
import { deserialize, serialize } from '../src/core/save';
import { SONG_TEXT, takeKeepForConcept } from '../src/core/song';
import { draft } from '../src/core/studio';
import { blankRole, ensureTeam, planFor, PART_AXES } from '../src/core/team';
import { markPublished, relinkComeback, shiftTeasers, startTeaserPlan } from '../src/core/teaser-plan';

const D = 83, C = D + 135;

/** 데뷔를 마치고 컴백 6주 전인 저장 하나(회의 열기 전). */
function baseSave(): string {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획');
  act.prologue(s, '매니저', 'f', 'nerve');
  act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.firstWeek08 = { personal: [] } as never;
  s.calendar = { comebacks: [C], day0Weekday: 0 };
  s.company.debutDay = D;
  s.checkpoint.done = true;
  s.day = C - 42;
  s.mode = modeOn(s.day, s.calendar, R);
  s.studio = draft(s, R);
  s.company.balance = 3e7;
  const t = ensureTeam(s);
  s.members.forEach((m, i) => {
    t.roles[m.id] = { ...blankRole(), center: i === 0, leader: i === 1 };
    for (const [k, ax] of PART_AXES.entries()) t.roles[m.id]!.parts[ax] = i === k ? '메인' : '서브';
  });
  t.set = true;
  return serialize(s);
}
let BASE = '';
beforeAll(() => {
  // 앨범 자체의 수치 불변 검사는 이벤트맵의 별도 보상을 비운 상태에서 비교한다.
  const marks = DB.marks;
  DB.marks = { ...marks, 'ALBUM/tracks#aim': {}, 'ALBUM/teaser#pick': {} };
  BASE = baseSave();
  return () => { DB.marks = marks; };
});
const load = () => deserialize(BASE);
const id = (s: GameState, i: number) => s.members[i]!.id;
/** 안준희 → 진태건 */
const PAIR: AimPick = { kind: 'pair', who: ['T20', 'T02'] };

function meeting(s: GameState, aim: AimPick | null, budget: 'basic' | 'normal' = 'basic') {
  openConceptMeeting(s, R);
  if (aim) expect(setAim(s, aim, R)).toBe(true);
  pickCenter(s, id(s, 0), null, R);
  decideConcept(s, 'ceo', null, R);
  meetingBudget(s, budget, R);
  const mt = s.team!.meeting!;
  const seen = structuredClone({ cards: mt.cards, ceoPick: mt.ceoPick, chosen: mt.chosen, budget: mt.budget, held: mt.budgetHeld, lines: mt.lines, recommend: mt.recommend });
  if (mt.step === 'budget') meetingBudget(s, 'basic', R);
  expect(pickTitle(s, 'mass', R)).toBeNull();
  return seen;
}

function answer(s: GameState) {
  for (const i of openIncidents(s)) chooseIncident(s, i.uid, incidentDef(i.id)!.options[0]!.id, new Rng(5), R);
}
function playDay(s: GameState) {
  ensureHand(s, R);
  startHandDay(s, R);
  for (let g = 0; g < 60 && s.phase === 'running'; g++) { advance(s, 60, R); answer(s); }
  s.phase = 'night';
  answer(s);
  endDay(s, R, F);
}
const playTo = (s: GameState, day: number) => { for (let g = 0; s.day < day && g < 120; g++) playDay(s); expect(s.day).toBe(day); };

/** 새 선택 칸과 티저 글에 붙은 장면 말만 지운 상태. 나머지는 모두 같아야 함. */
function stripped(s: GameState, scenes: string[]) {
  const o = JSON.parse(serialize(s), (k, v) => (['aim', 'scene', 'shown', 'aimLine', 'spots'].includes(k) ? undefined : v)) as GameState;
  // 선택한 답 외에 비교에서 빠지는 기록은 없다.
  const seen = o.story?.seen ?? {};
  for (const key of Object.keys(seen)) if (/^ALBUM\/(tracks(#aim)?|teaser(#pick)?)(=(self|cost|first|pair|four|none))?$/.test(key)) delete seen[key];
  let text = JSON.stringify(o);
  for (const t of scenes) text = text.split(' · ' + t).join('');
  return JSON.parse(text) as GameState;
}

describe('목표는 회의 결과를 바꾸지 않는다', () => {
  it.each(['basic', 'normal'] as const)('콘셉트 카드 · 대표 카드 · 결재 · 잔고 · 난수 · plan.fit이 같다(%s 예산)', (budget) => {
    const runs = [null, PAIR, { kind: 'four' } as AimPick, { kind: 'first', who: ['T03'] } as AimPick].map((aim) => {
      const s = load();
      const seen = meeting(s, aim, budget);
      return { seen, balance: s.company.balance, rng: s.rng, seed: s.activity!.seed, fit: planFor(s, C)!.fit, plan: planFor(s, C)!, state: stripped(s, []) };
    });
    for (const r of runs.slice(1)) {
      expect(r.seen).toEqual(runs[0]!.seen);
      expect([r.balance, r.rng, r.seed, r.fit]).toEqual([runs[0]!.balance, runs[0]!.rng, runs[0]!.seed, runs[0]!.fit]);
      expect(r.state).toEqual(runs[0]!.state);
    }
    expect(runs[0]!.plan.aim).toBeUndefined();
    expect(runs[1]!.plan.aim).toMatchObject({ kind: 'pair', who: ['T20', 'T02'], names: ['안준희', '진태건'] });
  });
});

describe('발매 · 활동 · 결산까지', () => {
  const variants: { key: string; aim: AimPick | null; teaser?: AimPick | null }[] = [
    { key: 'none', aim: null },
    { key: 'pair', aim: PAIR },
    { key: 'other', aim: PAIR, teaser: { kind: 'four' } },
    { key: 'skip', aim: PAIR, teaser: null },
    { key: 'only', aim: null, teaser: { kind: 'first', who: ['T03'] } },
  ];
  const done: Record<string, GameState> = {};
  beforeAll(() => {
    for (const v of variants) {
      const s = load();
      meeting(s, v.aim);
      if (v.teaser !== undefined) expect(setTeaserScene(s, C, v.teaser)).toBe(true);
      closeMeeting(s);
      playTo(s, C + 30);
      done[v.key] = s;
    }
  }, 120000);
  const teaserPosts = (s: GameState) => s.feed!.posts.filter((p) => p.kind === 'official' && p.text.includes('영상 티저 공개')).map((p) => p.text);
  const rec = (s: GameState) => s.activity!.records.find((r) => r.comeback === C)!;

  it('CycleRecord의 숫자 · 멤버 · 잔고 · 난수 등 나머지 상태 전부가 같다', () => {
    const scenes = ['안준희에서 진태건으로 이어지는 부분', '네 사람의 후렴 동선', '남도하의 첫 소절'];
    const base = stripped(done.none!, scenes);
    for (const v of variants.slice(1)) {
      const s = done[v.key]!;
      const { aimLine, ...a } = rec(s);
      expect(a).toEqual(rec(done.none!));
      expect(s.members).toEqual(done.none!.members);
      expect([s.rng, s.company.balance, s.company.trust]).toEqual([done.none!.rng, done.none!.company.balance, done.none!.company.trust]);
      expect(stripped(s, scenes)).toEqual(base);
    }
  });
  it('티저 글 · 결산 문구 · 앨범 기록만 다르다', () => {
    expect(teaserPosts(done.none!)).toHaveLength(1);
    expect(teaserPosts(done.pair!)[0]).toContain('안준희에서 진태건으로 이어지는 부분');
    expect(teaserPosts(done.other!)[0]).toContain('네 사람의 후렴 동선');
    expect(teaserPosts(done.skip!)[0]).toBe(teaserPosts(done.none!)[0]);
    expect(rec(done.none!).aimLine).toBeUndefined();
    expect(rec(done.pair!).aimLine).toBe('안준희가 끝낸 자리에서 진태건이 이어받는 부분이 영상 티저로 나갔어요.');
    expect(rec(done.other!).aimLine).toBe('안준희에서 진태건으로 이어지는 부분을 보여 주려고 했는데, 영상 티저에는 네 사람의 후렴 동선이 나갔어요.');
    expect(rec(done.skip!).aimLine).toBe('안준희에서 진태건으로 이어지는 부분은 이번 영상 티저에 담지 않았어요.');
    expect(rec(done.only!).aimLine).toBe('영상 티저에 남도하의 첫 소절이 나갔어요.');
    const entry = (s: GameState) => s.albumShelf!.find((e) => e.day === C)!;
    expect([entry(done.none!).aim, entry(done.none!).shown]).toEqual([undefined, undefined]);
    expect(entry(done.pair!)).toMatchObject({ aim: { kind: 'pair' }, shown: { kind: 'pair', who: ['T20', 'T02'] } });
    expect(entry(done.skip!).aim).toMatchObject({ kind: 'pair' });
    expect(entry(done.skip!).shown).toBeUndefined();
    expect(entry(done.other!).shown!.who).toEqual(done.other!.members.map((m) => m.id));
  });
});

/** 회의를 마친 판 */
function planned(aim: AimPick | null = PAIR) {
  const s = load();
  meeting(s, aim);
  closeMeeting(s);
  return s;
}
const item = (s: GameState, c = C) => s.teasers![String(c)]!.items.find((x) => x.step === 'teaser')!;
const videoPosts = (s: GameState) => s.feed!.posts.filter((p) => p.kind === 'official' && p.text.includes('영상 티저'));

describe('앨범 선택은 편집 중에는 적용하지 않는다', () => {
  const variants: (AimPick | null)[] = [PAIR, {kind:'first',who:['T03']}, {kind:'four'}, null, {kind:'cost'}];
  function reward(key:string, ans:string) {
    DB.marks[key] = { fx: { [ans]: [{ who:'team', stat:'popularity', op:'+', a:1 }] } };
  }
  for(const pick of variants) {
    const answer = pick?.kind ?? 'self';
    it('타이틀 확정 때 마지막 목표 한 번만 · '+answer, () => {
      const s=load();
      openConceptMeeting(s,R);
      s.activity!.records = [{ debut:false, production:9_000_000 } as never];
      const key='ALBUM/tracks#aim';
      reward(key,answer);
      expect(setAim(s,PAIR,R)).toBe(true);
      expect(setAim(s,pick,R)).toBe(true);
      expect(s.story?.seen[key]).toBeUndefined();
      pickCenter(s,id(s,0),null,R);
      decideConcept(s,'ceo',null,R);
      meetingBudget(s,'basic',R);
      const start=s.group.popularity;
      expect(pickTitle(s,'mass',R)).toBeNull();
      expect(pickTitle(s,'mass',R)).not.toBeNull();
      expect(s.story?.seen[key+'='+answer]).toBe(s.day);
      expect(s.group.popularity).toBe(start+1);
      DB.marks[key]={};
    });
    if(pick?.kind==='cost') continue;
    const scene=pick?.kind ?? 'none';
    it('통합 공개 때 직접 고른 장면만 한 번 · '+scene, () => {
      const s=planned();
      const key='ALBUM/teaser#pick';
      reward(key,scene);
      expect(setTeaserScene(s,C,{kind:'four'})).toBe(true);
      expect(setTeaserScene(s,C,pick)).toBe(true);
      expect(s.story?.seen[key]).toBeUndefined();
      s.teasers![String(C)]!.items.find(x=>x.step==='tracklist')!.day=item(s).day;
      s.day=item(s).day;
      const start=s.group.popularity;
      publishTeasers(s,R); publishTeasers(s,R);
      expect(s.story?.seen[key+'='+scene]).toBe(s.day);
      expect(s.group.popularity).toBe(start+1);
      DB.marks[key]={};
    });
  }
  it('답 없이 닫은 목표나 티저는 선택으로 치지 않는다',()=>{
    const s=planned(null);
    confirmTeaserScene(s,C);
    s.day=item(s).day;
    publishTeasers(s,R);
    expect(s.story?.seen['ALBUM/tracks#aim']).toBeUndefined();
    expect(s.story?.seen['ALBUM/teaser#pick']).toBeUndefined();
  });
});

describe('나간 것만 공개됐다고 말한다', () => {
  it('나가기 전에는 공개 장면이 없고, 나간 뒤에는 못 바꾸며 두 번 나가지 않는다', () => {
    const s = planned();
    expect(publishedScene(s, C)).toBeNull();
    expect(teaserScene(s, C)).toMatchObject({ kind: 'pair' }); // 기본값 = 회의 목표
    s.day = item(s).day - 1;
    publishTeasers(s, R);
    expect(publishedScene(s, C)).toBeNull();
    s.day = item(s).day;
    publishTeasers(s, R);
    expect(publishedScene(s, C)).toMatchObject({ kind: 'pair', who: ['T20', 'T02'] });
    expect(setTeaserScene(s, C, { kind: 'four' })).toBe(false);
    expect(setTeaserScene(s, C, null)).toBe(false);
    confirmTeaserScene(s, C);
    const n = videoPosts(s).length;
    publishTeasers(s, R);
    s.day++;
    publishTeasers(s, R);
    expect(videoPosts(s)).toHaveLength(n);
    expect(publishedScene(s, C)).toMatchObject({ kind: 'pair' });
  });
  it('트랙리스트와 통합 공개면 그 글 하나에 장면이 붙는다', () => {
    const s = planned();
    const items = s.teasers![String(C)]!.items;
    items.find((x) => x.step === 'tracklist')!.day = item(s).day;
    s.day = item(s).day;
    publishTeasers(s, R);
    expect(videoPosts(s)).toHaveLength(1);
    expect(videoPosts(s)[0]!.text).toContain('트랙리스트 · 영상 티저 공개 · 안준희에서 진태건으로 이어지는 부분');
    expect(publishedScene(s, C)).toMatchObject({ kind: 'pair' });
  });
  it('티저 일정이 없거나 안 나갔으면 공개되지 않았다고 말한다', () => {
    const s = planned();
    delete s.teasers![String(C)];
    expect(teaserScene(s, C)).toBeNull();
    expect(setTeaserScene(s, C, { kind: 'four' })).toBe(false);
    expect(settleLine(s, C, 1)).toBe('영상 티저가 나가지 않아서 안준희에서 진태건으로 이어지는 부분은 공개되지 않았어요.');
    const late = planned();
    expect(settleLine(late, C, 1)).toContain('공개되지 않았어요');
    expect(settleLine(planned(null), C, 1)).toBe('');
  });
  it('발매일에 티저가 나가면 이미 올라간 앨범 기록에도 적는다', () => {
    const s = planned();
    item(s).day = C;
    s.day = C;
    registerRelease(s, 9, C, R);
    expect(s.albumShelf!.at(-1)!.shown).toBeUndefined();
    publishTeasers(s, R);
    expect(s.albumShelf!.at(-1)!.shown).toMatchObject({ kind: 'pair' });
  });
  it('컴백 날이 바뀌어도 목표와 담긴 장면이 따라간다', () => {
    const s = planned();
    setTeaserScene(s, C, { kind: 'first', who: ['T03'] });
    const moved = structuredClone(s);
    expect(shiftTeasers(moved, C, C + 7, R)).toBeNull();
    expect(item(moved, C + 7).scene).toEqual(item(s).scene);
    expect(relinkComeback(s, C, C + 7, R)).toBeNull();
    expect(planFor(s, C + 7)!.aim).toMatchObject({ kind: 'pair' });
    expect(teaserScene(s, C + 7)).toMatchObject({ kind: 'first', who: ['T03'] });
    // 나간 뒤에 옮겨도 그대로
    markPublished(s, C + 7, 'tracklist', s.day);
    markPublished(s, C + 7, 'teaser', s.day);
    expect(publishedScene(s, C + 7)).toMatchObject({ kind: 'first' });
  });
  it('안 나간 장면에 떠난 멤버가 있으면 담지 않고, 나간 기록은 그대로', () => {
    const s = planned();
    const published = structuredClone(s);
    s.members = s.members.filter((m) => m.id !== 'T02');
    expect(teaserScene(s, C)).toBeNull();
    s.day = item(s).day;
    publishTeasers(s, R);
    expect(publishedScene(s, C)).toBeNull();
    expect(videoPosts(s)[0]!.text).not.toContain('진태건');
    expect(settleLine(s, C, 1)).toBe('안준희에서 진태건으로 이어지는 부분은 이번 영상 티저에 담지 않았어요.');
    published.day = item(published).day;
    publishTeasers(published, R);
    published.members = published.members.filter((m) => m.id !== 'T02');
    expect(publishedScene(published, C)!.names).toEqual(['안준희', '진태건']);
    expect(settleLine(published, C, 1)).toBe('안준희가 끝낸 자리에서 진태건이 이어받는 부분이 영상 티저로 나갔어요.');
  });
});

describe('고를 수 있는 것', () => {
  it('첫 소절: 직전 담당은 빼고, 기록이 없으면 「맡기기」로 모두', () => {
    const s = load();
    openConceptMeeting(s, R);
    let first = aimOptions(s, R).find((o) => o.kind === 'first')!;
    expect([first.label, first.who.length]).toEqual([AIM_TEXT.options.firstPlain, 4]);
    s.song = { record: { firstVerse: 'T01' } } as never;
    first = aimOptions(s, R).find((o) => o.kind === 'first')!;
    expect(first.label).toBe(AIM_TEXT.options.first);
    expect(first.who).not.toContain('T01');
    expect(setAim(s, { kind: 'first', who: ['T01'] }, R)).toBe(false);
    // 직전 앨범의 공개 장면이 데뷔곡보다 먼저
    s.albumShelf = [album(1, { kind: 'first', who: ['T02'] })];
    expect(aimOptions(s, R).find((o) => o.kind === 'first')!.who).not.toContain('T02');
  });
  it('둘은 서로 다른 사람, 인원이 다르면 「모두」, 타이틀 확정 뒤에는 못 바꾼다', () => {
    const s = load();
    openConceptMeeting(s, R);
    expect(setAim(s, { kind: 'pair', who: ['T01', 'T01'] }, R)).toBe(false);
    expect(setAim(s, { kind: 'pair', who: ['T01'] }, R)).toBe(false);
    expect(aimOptions(s, R).find((o) => o.kind === 'four')!.label).toBe(AIM_TEXT.options.four);
    const three = structuredClone(s);
    three.members.pop();
    expect(aimOptions(three, R).find((o) => o.kind === 'four')!.label).toBe(AIM_TEXT.options.fourAll);
    expect(setAim(s, PAIR, R)).toBe(true);
    expect(setAim(s, null, R)).toBe(true);
    expect(s.team!.meeting!.aim).toBeUndefined();
    s.team!.meeting!.step = 'done';
    expect(setAim(s, PAIR, R)).toBe(false);
  });
  it('제작비 줄이기: 직전이 데뷔가 아니고 기본 예산보다 컸을 때만, 결산 금액으로 확인', () => {
    const s = load();
    openConceptMeeting(s, R);
    const has = () => aimOptions(s, R).some((o) => o.kind === 'cost');
    expect(has()).toBe(false);
    s.activity!.records = [{ debut: true, production: 9e6 } as never];
    expect(has()).toBe(false);
    s.activity!.records = [{ debut: false, production: 1 } as never];
    expect(has()).toBe(false);
    s.activity!.records = [{ debut: false, production: 9_000_000 } as never];
    expect(has()).toBe(true);
    expect(setAim(s, { kind: 'cost' }, R)).toBe(true);
    pickCenter(s, id(s, 0), null, R); decideConcept(s, 'ceo', null, R); meetingBudget(s, 'basic', R); pickTitle(s, 'mass', R);
    expect(teaserScene(s, C)).toBeNull(); // 티저 기본값은 담지 않기
    expect(settleLine(s, C, 4_000_000)).toBe('제작비를 지난번보다 500만원 줄였어요.');
    expect(settleLine(s, C, 9_000_000)).toBe('제작비가 지난번보다 줄지 않았어요.');
  });
  it('밤 HOME 줄은 티저 3일 전부터 전날까지, 한 번 확인하면 사라진다', () => {
    const s = planned();
    s.activity!.phase = 'prep';
    s.phase = 'night';
    const at = (left: number) => { s.day = item(s).day - left; return teaserAsk(s); };
    expect([at(4), at(3), at(1), at(0)]).toEqual([null, C, C, null]);
    at(2);
    s.phase = 'morning';
    expect(teaserAsk(s)).toBeNull();
    s.phase = 'night';
    confirmTeaserScene(s, C);
    expect(teaserAsk(s)).toBeNull();
    expect(teaserScene(s, C)).toMatchObject({ kind: 'pair' });
  });
});

describe('저장하고 다시 열기', () => {
  const reopen = (s: GameState) => deserialize(serialize(s));
  it('회의 중 · 티저 전날 · 결산 직전', () => {
    const s = load();
    openConceptMeeting(s, R);
    setAim(s, PAIR, R);
    const a = reopen(s);
    expect(a.team!.meeting!.aim).toEqual(s.team!.meeting!.aim);
    pickCenter(a, id(a, 0), null, R); decideConcept(a, 'ceo', null, R); meetingBudget(a, 'basic', R); pickTitle(a, 'mass', R); closeMeeting(a);
    setTeaserScene(a, C, { kind: 'first', who: ['T03'] });
    playTo(a, item(a).day - 1);
    const b = reopen(a);
    expect(teaserScene(b, C)).toMatchObject({ kind: 'first', who: ['T03'] });
    playTo(b, C + 27);
    const c = reopen(b);
    playTo(c, C + 30);
    playTo(b, C + 30);
    const line = (x: GameState) => x.activity!.records.find((r) => r.comeback === C)!.aimLine;
    expect(line(c)).toBe(line(b));
    expect(line(c)).toContain('남도하의 첫 소절');
    expect(line(reopen(c))).toBe(line(c));
  }, 60000);
  it('새 칸이 없는 옛 저장은 예전과 같다', () => {
    const s = planned(null);
    expect(JSON.stringify(s.team!.plans)).not.toContain('"aim"');
    const old = reopen(s);
    old.day = item(old).day;
    publishTeasers(old, R);
    expect(item(old).published).toBe(true);
    expect('scene' in item(old)).toBe(false);
    expect(videoPosts(old)[0]!.text).toBe(['테스트 · ' + planFor(old, C)!.album!.name, '영상 티저 공개', '발매 DAY ' + (C + 1)].join(' · '));
    expect(settleLine(old, C, 1)).toBe('');
    registerRelease(old, 1, C, R);
    expect(Object.keys(old.albumShelf![0]!)).not.toEqual(expect.arrayContaining(['aim']));
    expect(old.albumShelf![0]!.shown).toBeUndefined();
  });
});

function album(n: number, shown?: { kind: 'first' | 'pair' | 'four'; who: string[] }, extra: Partial<AlbumEntry> = {}): AlbumEntry {
  return {
    cycle: n, day: n * 10, name: '앨범' + n, theme: '', visual: '', sound: '', title: null,
    ...(shown ? { shown: { ...shown, names: shown.who } } : {}), ...extra,
  };
}
describe('요즘 자주 보이는 모습', () => {
  const pair = { kind: 'pair' as const, who: ['T20', 'T02'] };
  const four = { kind: 'four' as const, who: ['T01', 'T02', 'T03', 'T20'] };
  const first = (m: string) => ({ kind: 'first' as const, who: [m] });
  const looks = (shelf: AlbumEntry[]) => recentLooks({ albumShelf: shelf } as GameState).map((l) => [l.kind, l.albums.map((a) => a.cycle)]);
  it('한 장뿐이면 없고 두 장이면 한 줄', () => {
    expect(looks([album(1, pair)])).toEqual([]);
    expect(looks([album(1, pair), album(2, pair)])).toEqual([['pair', [1, 2]]]);
    expect(looks([album(1), album(2)])).toEqual([]);
  });
  it('세 장 밖으로 밀려난 앨범과 멤버 작업물은 세지 않는다', () => {
    expect(looks([album(1, pair), album(2, pair), album(3), album(4)])).toEqual([]);
    expect(looks([album(1, pair), album(2, pair, { kind: 'member' })])).toEqual([]);
    expect(looks([album(1, pair), album(2), album(3, pair), album(4, four, { kind: 'member' })])).toEqual([['pair', [1, 3]]]);
  });
  it('첫 소절은 사람이 모두 다를 때만, 횟수 · 최근 · id 순으로 두 줄', () => {
    expect(looks([album(1, first('T01')), album(2, first('T01'))])).toEqual([]);
    expect(looks([album(1, first('T01')), album(2, first('T02'))])).toEqual([['first', [1, 2]]]);
    expect(looks([album(1, four), album(2, pair), album(3, four)])).toEqual([['four', [1, 3]]]);
  });
});

describe('회의 첫 줄과 keep', () => {
  it('직전 앨범에 공개 근거가 있을 때만, 대화는 안준희 → 진태건일 때만', () => {
    const s = load();
    openConceptMeeting(s, R);
    const view = () => recallView(s, SONG_TEXT.concept.keepLine as Record<string, string>);
    expect(view()).toEqual({ keep: '', scene: '', talk: [] });
    s.albumShelf = [album(1, { kind: 'pair', who: ['T02', 'T20'] })];
    expect([view().scene !== '', view().talk]).toEqual([true, []]);
    s.albumShelf = [album(1, { kind: 'pair', who: ['T20', 'T02'] })];
    expect(view().talk.map((l) => l.who)).toEqual(['안준희', '매니저', '안준희', '진태건']);
  });
  it('데뷔곡 첫 결산 메모는 회의에 들어온 원문을 읽기만 하고 한 번만 쓰인다', () => {
    const s = load();
    const keepId = R.song.keepIds[0]!;
    s.song = { keep: keepId } as GameState['song'];
    openConceptMeeting(s, R);
    expect(s.song!.keepUsed).toBe(true);
    const before = serialize(s);
    const v = recallView(s, SONG_TEXT.concept.keepLine as Record<string, string>);
    expect(v.keep).toBe((SONG_TEXT.concept.keepLine as Record<string, string>)[keepId]);
    expect(serialize(s)).toBe(before);
    expect(takeKeepForConcept(s, s.team!.meeting!.cards, R)).toBeNull();
  });
});
