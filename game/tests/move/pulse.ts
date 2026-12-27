// PULSE · 시리즈 · 팬 글(move/pulse.mjs). out = 원래 날 조건이 안 맞는 날.
import { R } from '../../src/game';
import { eligibleStories, nextPublication } from '../../src/core/conditional';
import { pickFanLife } from '../../src/core/fan-life';
import { SEGMENTS, watchActivity } from '../../src/core/fan-watch';
import { ensureFeed, feedNight } from '../../src/core/feed';
import { planExtra, releasePersonal } from '../../src/core/personal-pulse';
import { libraryFor } from '../../src/core/series';
import { deliverStory } from '../../src/core/story-channels';
import type { GameState } from '../../src/core/model';
import pp80 from '../../data/series-80.json';
import fanData from '../../data/feed.json';
import type { Case } from './harness';
import { on } from './harness';

const seeds = <T>(n: number, f: (seed: number) => T[]) => [...new Set(Array.from({ length: n }, (_, i) => f(i + 1)).flat())];
const only = (ids: string[], want: string[]) => ids.filter((id) => want.includes(id));
/** day → draw. out이 있으면 원래 날 밖의 날 */
const at = (day: number, draw: (day: number) => string[], out?: number): Case => () =>
  ({ day, draw: () => draw(day), ...(out === undefined ? {} : { out: { day: out, draw: () => draw(out) } }) });

/** 데뷔 전 첫 두 달(EARLY · STORY) */
function early(day: number) {
  const s = on(day);
  s.company.debutDay = null;
  return s;
}
// 154편의 나이 문턱(series.ts)
const library = (day: number) => only(libraryFor(on(day)).map((e) => 'SERIES/' + e.id), ['SERIES/C03', 'SERIES/C04']);
// 276편(conditional.ts). 2주년 뒤(672일)에도 옮긴 편은 열린다
const follow = (day: number) => {
  const s = on(day);
  for (const id of Object.keys(s.rel.mgr)) s.rel.mgr[id]!.rapport = 60;
  s.team = { roles: {}, plans: [], ...s.team, set: true } as never;
  return only(eligibleStories(s).map((e) => 'SERIES/' + e.id), ['SERIES/L2-05']);
};
const published = (day: number) => {
  const s = on(day);
  s.feed!.personal = { day, public: {}, private: {}, queue: [] };
  s.activity!.phase = 'live';
  const next = nextPublication(s);
  return next ? ['SERIES/' + next.id] : [];
};
const extra = (day: number) => seeds(400, (k) => {
  const s = on(day);
  s.feed!.salt = k as never;
  const state = (s.feed!.personal = { day, public: {}, private: {}, queue: [] });
  s.activity!.phase = 'gap';
  planExtra(s, state);
  return only([...state.queue.map((q: { id: string }) => q.id), ...Object.keys(state.private)].map((id) => 'SERIES/' + id), ['SERIES/PP80-J01']);
});

const personal = (day: number) => {
  const s = early(day);
  s.firstWeek08!.decision = 'posted';
  s.feed!.posts = [];
  delete s.feed!.personal;
  releasePersonal(s, R, day * 1440 + 1439, (p) => ({ ...p, id: 'x', likes: 0, comments: 0 }));
  return Object.keys((s.feed!.personal as { public: object } | undefined)?.public ?? {}).map((id) => 'PP/' + id);
};

const draft = (day: number) => seeds(600, (k) => {
  const s = on(day);
  s.feed!.salt = k as never;
  if (day < 100) Object.assign(s.company, { debutDay: null });
  s.phase = 'night';
  s.feed!.lastDraft = null;
  feedNight(s, R);
  return only(s.feed!.tasks.filter((t) => t.kind === 'draft' && !t.cutId).map((t) => 'DRAFT/' + t.item), ['DRAFT/8']);
});

const troll = (day: number) => seeds(40, (k) => {
  const s = on(day);
  s.group.name = 'team' + k;
  s.group.opinion = 10;
  s.phase = 'night';
  s.feed!.lastTroll = null;
  feedNight(s, R);
  return s.feed!.tasks.filter((t) => t.kind === 'troll').map((t) => 'TROLL/' + t.item);
});

const thread = (day: number) => {
  const s = early(day);
  s.phase = 'night';
  s.inbox.push({ id: 'opening:lineup', channel: 'news', from: 'system', to: 'manager', day: 0, minute: 0, read: true, text: '' });
  ensureFeed(s, R).storyLog = {};
  feedNight(s, R);
  return Object.keys(s.feed!.storyLog ?? {}).filter((k) => k.startsWith('early:')).map((k) => 'EARLY/' + k.slice(6));
};

/** 편지 한 통의 저장 열쇠(sent:…) → id */
const story = (day: number) => {
  const s = early(day);
  s.phase = 'night';
  const t = s.opening!.t4!;
  t.flags = { 'main:w11': '1' };
  s.firstWeek08!.decision = undefined;
  s.feed!.posts = [];
  const ids: string[] = [];
  const run = () => { deliverStory(s, R); ids.push(...Object.keys(t.flags!).filter((k) => k.startsWith('sent:')).map((k) => k.slice(5))); };
  run();
  // 소개 글이 올라간 저장
  s.firstWeek08!.decision = 'posted';
  s.feed!.posts.push({ id: 'o', at: day * 1440, kind: 'official', author: 'official', material: 'intro08', text: '', photo: null, likes: 0, comments: 0, lines: [], signal: null });
  run();
  // 보관한 저장
  s.firstWeek08!.decision = 'keep';
  run();
  return [...new Set(ids)].map((k) => (k === 'saved-intro' ? 'EARLY/' : 'STORY/') + k);
};
const sent = (id: string, day: number) => at(day, (d) => only(story(d), [id]), day === 35 ? 45 : 35);

const fanLife = (day: number) => {
  const s = on(day);
  s.feed!.posts = [{ id: 'p', at: day * 1440, kind: 'official', author: 'official', text: '', photo: '단체 사진', likes: 0, comments: 0, lines: [], signal: null }];
  s.feed!.storyLog = {};
  const got = pickFanLife(s, day * 1440 + 1290, R);
  return got ? ['FANLIFE/' + got.key.split(':')[0]] : [];
};

const baseText = new Map<string, string[]>(fanData.fans.map((f) => [f.id, f.posts.map((p) => p.split('{')[0]!)]));
/** 밤에 올라온 팬 계정의 평소 글 */
const fanAccounts = (day: number, moved = false) => {
  const s = on(day);
  if (moved) s.company.debutDay = null;
  s.phase = 'night';
  s.group.fandom = 100;
  feedNight(s, R);
  return only([...new Set(s.feed!.posts.filter((p) => p.kind === 'fan' && p.at >= day * 1440 + 1290 && baseText.get(p.author)?.some((t) => p.text.startsWith(t))).map((p) => 'FANACC/' + p.author))], ['FANACC/fan_light', 'FANACC/fan_all', 'FANACC/fan_core']);
};

const watch = (day: number) => {
  const s = on(day), seg = SEGMENTS[0]!, at = day * 1440;
  s.fanWatch = { done: [], answers: [], sources: [{ id: 'r', day: day - 1, seg: seg.id, posts: [{ id: 'p', ver: 'full', at }] }],
    obs: [{ id: 'o', src: 'r', seg: seg.id, ver: 'full', post: 'p', line: 0, account: 'fan_core', target: { kind: 'member', id: seg.front }, reason: 'step', act: '', kind: 'positive', text: '', at }] } as never;
  const got = watchActivity(s, R, at + 1290, () => false);
  return got ? ['WATCH/part/' + got.author] : [];
};

export default {
  'SERIES:dated': [at(224, library, 20), at(224, follow, 30), at(224, follow, 750), at(224, published, 17), at(225, extra, 17)],
  PP: [at(34, personal)],
  'DRAFT:phase': [at(9, draft, 224)],
  EARLY: [at(7, thread, 30), () => ({ day: 33, draw: () => only(story(33), ['EARLY/saved-intro']), out: { day: 45, draw: () => only(story(45), ['EARLY/saved-intro']) } })],
  STORY: [sent('STORY/photo', 32), sent('STORY/debut-photo', 32), sent('STORY/clip', 40), () => ({ day: 74, draw: () => only(story(74), ['STORY/station']), out: { day: 80, draw: () => only(story(80), ['STORY/station']) } })],
  FANLIFE: [at(224, fanLife)],
  FANACC: [() => ({ day: 224, draw: () => fanAccounts(224), out: { day: 40, draw: () => fanAccounts(40, true) } })],
  WATCH: [at(224, watch)],
  TROLL: [at(8, troll)],
} satisfies Record<string, Case[]>;
