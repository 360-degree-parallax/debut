// PULSE · 시리즈 · 팬 글의 옮길 수 있는 범위: 범위 첫날 · 끝날로 옮기면 게임이 뽑고, 그 밖은 저장 검사가 막는다.
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { R } from '../src/game';
import { eligibleStories } from '../src/core/conditional';
import { pickFanLife } from '../src/core/fan-life';
import { SEGMENTS, watchActivity } from '../src/core/fan-watch';
import { ensureFeed, feedNight } from '../src/core/feed';
import { releasePersonal } from '../src/core/personal-pulse';
import { libraryFor, retainSeries } from '../src/core/series';
import { deliverStory } from '../src/core/story-channels';
import { DB } from '../src/core/stat';
// @ts-ignore 툴 모듈에는 타입이 없다
import { check } from '../tools/event-tool/check-db.mjs';
// @ts-ignore 툴 모듈에는 타입이 없다
import { RANGE } from '../tools/event-tool/move/range.mjs';
// @ts-ignore 툴 모듈에는 타입이 없다
import { MOVE } from '../tools/event-tool/move/index.mjs';
// @ts-ignore 툴 모듈에는 타입이 없다
import { NOTES } from '../tools/event-tool/move/pulse.mjs';
import pulse from './move/pulse';
import { on } from './move/harness';

type Range = { from: number; to: number; min?: number; minWhy?: string };
const ranges = RANGE as Record<string, Range>;
// 시험 파일들이 이벤트 자료를 나눠 쓰므로(isolate: false) 끝나면 원래 옮김 표시를 돌려놓음. 안 그러면 뒤에 도는 자동 진행 시험의 결과가 달라짐
const was = structuredClone(DB.marks);
afterAll(() => { for (const k of Object.keys(DB.marks)) delete DB.marks[k]; Object.assign(DB.marks, was); });
afterEach(() => { for (const k of Object.keys(DB.marks)) delete DB.marks[k]; });

/** 그날의 새 판: 데뷔 평가 날(83)부터는 데뷔한 저장 */
function save(day: number, seed = 12345) {
  const s = on(day, seed);
  s.company.debutDay = day >= 83 ? 83 : null;
  s.phase = 'night';
  return s;
}
const some = (n: number, f: (k: number) => boolean) => Array.from({ length: n }, (_, i) => i + 1).some(f);
const posted = (day: number) => {
  const s = save(day);
  s.firstWeek08!.decision = 'posted';
  s.feed!.posts = [];
  delete s.feed!.personal;
  return s;
};

/** id → 그날 게임이 그것을 뽑는가 */
const DRAWS: Record<string, (day: number) => boolean> = {
  'SERIES/C03': (day) => libraryFor(save(day)).some((e) => e.id === 'C03'),
  'SERIES/L02': (day) => libraryFor(save(day)).some((e) => e.id === 'L02'),
  'SERIES/L2-05': (day) => {
    const s = save(day);
    for (const id of Object.keys(s.rel.mgr)) s.rel.mgr[id]!.rapport = 60;
    s.team = { roles: {}, plans: [], ...s.team, set: true } as never;
    return eligibleStories(s).some((e) => e.id === 'L2-05');
  },
  'PP/J13': (day) => some(1, () => {
    const s = posted(day);
    // 앞선 우선 글이 없는 날을 만든다: J13만 남기고 본 것으로 둔다
    releasePersonal(s, R, day * 1440 + 1439, (p) => ({ ...p, id: 'x', likes: 0, comments: 0 }));
    const state = s.feed!.personal as { day: number; public: Record<string, unknown>; private: Record<string, unknown>; queue: unknown[] };
    for (const id of Object.keys(state.public)) if (id !== 'J13') state.public[id] = { at: 0, post: 'seen' };
    for (let k = 0; k < 80 && !state.public.J13; k++) { state.day = -1; releasePersonal(s, R, day * 1440 + 1439, (p) => ({ ...p, id: 'x' + k, likes: 0, comments: 0 })); }
    return !!state.public.J13;
  }),
  'DRAFT/4': (day) => some(600, (k) => {
    const s = save(day);
    s.feed!.salt = k as never;
    s.feed!.lastDraft = null;
    feedNight(s, R);
    return s.feed!.tasks.some((t) => t.kind === 'draft' && !t.cutId && t.item === 4);
  }),
  'TROLL/0': (day) => some(60, (k) => {
    const s = save(day);
    s.group.name = 'team' + k;
    s.group.opinion = 10;
    s.feed!.lastTroll = null;
    feedNight(s, R);
    return s.feed!.tasks.some((t) => t.kind === 'troll' && t.item === 0);
  }),
  'FANACC/fan_light': (day) => {
    const s = save(day);
    s.group.fandom = 100;
    feedNight(s, R);
    return !!s.feed?.posts.some((p) => p.author === 'fan_light' && p.at >= day * 1440 + 1290);
  },
  'FANLIFE/1': (day) => {
    const s = save(day);
    s.feed!.storyLog = {};
    return some(1, () => ['song', 'photo', 'post'].some(() => {
      s.feed!.posts = [{ id: 'p', at: day * 1440, kind: 'official', author: 'official', text: '', photo: '단체 사진', likes: 0, comments: 0, lines: [], signal: null }];
      // 다른 줄은 본 것으로 두고 1번만 남긴다
      for (let n = 2; n <= 20; n++) s.feed!.storyLog!['fan-life:' + n + ':2'] = '0';
      s.afterBroadcast = { ...s.afterBroadcast, aired: { prerec: day * 1440, live: day * 1440, radio: day * 1440 }, greetingAt: day * 1440 } as never;
      s.albumShelf = [{ day, kind: 'group' }] as never;
      return pickFanLife(s, day * 1440 + 1290, R)?.key.startsWith('1:') ?? false;
    }));
  },
  'WATCH/part/fan_core': (day) => {
    const s = save(day), seg = SEGMENTS[0]!, at = day * 1440;
    s.fanWatch = { done: [], answers: [], sources: [{ id: 'r', day: day - 1, seg: seg.id, posts: [{ id: 'p', ver: 'full', at }] }],
      obs: [{ id: 'o', src: 'r', seg: seg.id, ver: 'full', post: 'p', line: 0, account: 'fan_core', target: { kind: 'member', id: seg.front }, reason: 'step', act: '', kind: 'positive', text: '', at }] } as never;
    return !!watchActivity(s, R, at + 1290, () => false);
  },
  ...Object.fromEntries(['cast', 'text', 'seat', 'leave', 'save', 'wait', 'other'].map((key) => ['EARLY/' + key, (day: number) => {
    const s = save(day);
    s.inbox.push({ id: 'opening:lineup', channel: 'news', from: 'system', to: 'manager', day: 0, minute: 0, read: true, text: '' });
    // NHF 데뷔 소식과 앞 글, 보관해 둔 첫 소개
    s.inbox.push({ id: 'feed:news:rival_debut:x', channel: 'news', from: 'system', to: 'manager', day: 48, minute: 0, read: true, text: '' });
    s.firstWeek08!.decision = 'keep';
    ensureFeed(s, R).storyLog = { 'early:cast': key === 'cast' ? '' : 'x', 'free-post:rain': 'x', 'free-post:again': 'x', 'free-post:vote': 'x', 'free-post:school': 'x', 'free-post:birthday': 'x', 'free-post:call': 'x' };
    s.feed!.posts = [];
    // 글쓴 계정이 그날 새로 쉬지 않게(계정의 자기 생활)
    for (const a of s.feed!.fans) a.busyUntil = day;
    // 그날 다른 글은 올린 것으로 두고 이 글만 남긴다
    for (const other of earlyKeys) if (other !== key && other !== 'cast') s.feed!.storyLog!['early:' + other] = 'x';
    feedNight(s, R);
    return !!s.feed!.storyLog!['early:' + key] && s.feed!.storyLog!['early:' + key] !== 'x';
  }])),
  ...Object.fromEntries(['STORY/photo', 'STORY/clip', 'STORY/debut-photo', 'EARLY/saved-intro', 'STORY/station'].map((id) => [id, (day: number) => {
    const s = save(day), t = s.opening!.t4!, key = id.split('/')[1]!;
    t.flags = { 'main:w11': '1' };
    s.firstWeek08!.decision = key === 'debut-photo' ? 'posted' : key === 'saved-intro' ? 'keep' : undefined;
    deliverStory(s, R);
    return !!t.flags['sent:' + key];
  }])),
};
const earlyKeys = (MOVE as string[]).filter((id) => id.startsWith('EARLY/')).map((id) => id.slice(6));
/** day부터 최소 기간만큼 */
const span = (id: string, day: number) => ({ day, until: day + (ranges[id]!.min ?? 1) - 1 });
const at = (id: string, day: number) => { DB.marks[id + '#main'] = { at: span(id, day) }; };
const refused = (id: string, when: { day: number; until?: number }) => check({ marks: { [id + '#main']: { at: when } } }, {}, undefined, MOVE, RANGE).length > 0;

/** {from, from+최소-1}에 놓고 20일 전부터 날마다 돌려, 처음 나온 날 */
function shown(id: string, from: number, lead = 20) {
  at(id, from);
  const key = id.split('/')[1]!, s = save(from - lead);
  s.company.debutDay = 83;
  for (const who of Object.keys(s.rel.mgr)) s.rel.mgr[who]!.rapport = 60;
  s.team = { roles: {}, plans: [], ...s.team, set: true } as never;
  s.firstWeek08!.decision = 'posted';
  delete s.feed!.personal;
  for (let day = from - lead; day < from + ranges[id]!.min!; day++) {
    s.day = day;
    s.activity!.phase = 'gap';
    s.activity!.shows = 3;
    s.activity!.records = [{ day: 20, end: day - 3, shows: 3, fansigns: 3, gain: { core: 1 }, win: true, opinion: 'up' }] as never;
    retainSeries(s);
    releasePersonal(s, R, day * 1440 + 1439, (p) => ({ ...p, id: 'x' + day, likes: 0, comments: 0 }));
    for (const r of Object.values(s.series ?? {})) r.done = true;
    const p = s.feed!.personal as { public: object; private: object; queue: { id: string }[] } | undefined;
    if (s.series?.[key] || p && (key in p.public || key in p.private || p.queue.some((q) => q.id === key))) return day;
  }
}

describe('PULSE · 시리즈 · 팬 글의 범위', () => {
  it('내 종류는 모두 범위와 알림이 있다', () => {
    for (const [kind, cases] of Object.entries(pulse)) {
      expect(cases.length).toBeGreaterThan(0);
      expect(NOTES[kind]?.length, kind).toBeGreaterThan(0);
    }
    const mine = (MOVE as string[]).filter((id) => /^(SERIES|PP|DRAFT|EARLY|STORY|FANLIFE|FANACC|WATCH|TROLL)\//.test(id));
    expect(mine.filter((id) => !ranges[id])).toEqual([]);
  });
  it.each(Object.keys(DRAWS))('%s: 첫날 · 끝날에는 나오고 밖은 막는다', (id) => {
    const { from, to, min = 1 } = ranges[id]!;
    for (const [start, day] of [[from, from], [to - min + 1, to]] as const) {
      at(id, start);
      expect([day, refused(id, span(id, start)), DRAWS[id]!(day)]).toEqual([day, false, true]);
    }
    if (from > 0) expect(refused(id, span(id, from - 1))).toBe(true);
    if (to < 755) expect(refused(id, span(id, to - min + 2))).toBe(true);
  }, 120000);
  it('최소 기간보다 짧으면 까닭을 보이며 막고, 기한이 없으면 받는다', () => {
    const short = Object.keys(ranges).filter((id) => (ranges[id]!.min ?? 1) > 1 && (MOVE as string[]).includes(id) && /^(SERIES|PP|DRAFT|EARLY|FANLIFE|WATCH|TROLL)\//.test(id));
    expect(short.length).toBeGreaterThan(200);
    for (const id of short) {
      const { to, min, minWhy } = ranges[id]!, day = to - min! - 20;
      const why = (until?: number) => (check({ marks: { [id + '#main']: { at: { day, ...(until === undefined ? {} : { until }) } } } }, {}, undefined, MOVE, RANGE) as { text: string }[]).map((p) => p.text);
      expect(minWhy, id).toContain(`${min}일 이상`);
      expect(why(day + min! - 2).join(), id).toContain(minWhy);
      // 요일 조건이 따로 있는 것은 여기서 보지 않는다
      expect(why(day + min! - 1).join(), id).not.toContain(minWhy);
      expect(why().join(), id).not.toContain(minWhy);
    }
  });
  it('같은 차례를 여럿 옮기면: 확실히 못 나오면 막고, 상황에 따라 다르면 알리기만 한다', () => {
    const put = (rows: [string, number, number?][]) => (check({ marks: Object.fromEntries(rows.map(([id, day, until]) =>
      [id + '#main', { at: { day, ...(until === undefined ? {} : { until }) } }])) }, {}, undefined, MOVE, RANGE) as { where: string; text: string; soft?: boolean }[]);
    // 공백기 편은 닷새에 하나: 5일 안에 둘은 확실히 안 돼요
    const hard = put([['SERIES/H05', 200, 204], ['SERIES/H09', 200, 204]]);
    expect(hard.map((p) => [p.where, !!p.soft])).toEqual([['SERIES/H05#main', false], ['SERIES/H09#main', false]]);
    expect(hard[0]!.text).toContain('2개인데 1개까지만');
    // 6일이면 둘 다 넣을 자리는 있지만, 바로 앞날에 다른 편이 왔으면 모자라요
    const soft = put([['SERIES/H05', 200, 205], ['SERIES/H09', 200, 205]]);
    expect(soft.length).toBe(1);
    expect(soft[0]!.soft).toBe(true);
    expect(put([['SERIES/H05', 200, 214], ['SERIES/H09', 200, 214]])).toEqual([]);
    expect(put([['SERIES/H05', 200], ['SERIES/H09', 200]])).toEqual([]);
    expect(put([['TROLL/0', 200, 205], ['TROLL/1', 200, 205]]).every((p) => !p.soft)).toBe(true);
    expect(put([['TROLL/0', 200, 205], ['TROLL/1', 206, 211]])).toEqual([]);
  });
  // 최소 기간이면 간격이 걸려 있어도 그 안에 나온다
  it.each(['SERIES/H05', 'SERIES/H2-05', 'SERIES/L2-05', 'SERIES/PP80-T09', 'SERIES/PP80-J01', 'PP/S41'])('%s: 최소 기간 안에 나온다', (id) => {
    const missed = Array.from({ length: 10 }, (_, k) => 200 + k).filter((from) => shown(id, from) === undefined);
    expect(missed).toEqual([]);
  }, 120000);
  // 게임의 문이 정말 거기인지: 하루 앞으로 옮기면 검사를 지나쳐도 게임이 안 뽑는다
  it.each(['SERIES/C03', 'DRAFT/4', 'TROLL/0', 'FANACC/fan_light', 'FANLIFE/1', 'WATCH/part/fan_core'])('%s: 범위 하루 앞은 게임도 안 뽑는다', (id) => {
    const day = ranges[id]!.from - 1;
    at(id, day);
    expect(DRAWS[id]!(day)).toBe(false);
  }, 120000);
});
