// DEC-377 실력 사진(LINK) · DEC-370 ① LINK 사진첩 「팀」 칸.
import { describe, expect, it } from 'vitest';
import { act, F, newStoryGame, newTestGame, R } from '../src/game';
import { CORE_SKILLS, type GameState } from '../src/core/model';
import { points } from '../src/core/points';
import { grantPosters, pendingPosters, posterId, posters, STAGES } from '../src/core/team-record';
import { isPosterThread, posterEvening, posterText } from '../src/core/poster-photo';
import { replyChat, threadOptions, waitingCount } from '../src/core/chat';
import { endDay } from '../src/core/day';
import { deserialize, serialize } from '../src/core/save';
import { ensureFeed } from '../src/core/feed';
import { cuts } from '../src/core/pulsePhotos';
import { GROUP_SHOT } from '../src/core/gallery';
import { galleryItems, GALLERY } from '../src/ui/gallery-defs';
import { albumPosts } from '../src/ui/pulse/album-posts';
import { teamShots } from '../src/ui/team-album';
import posterData from '../data/poster.json';

const TEAM = ['T01', 'T02', 'T03', 'T20'];
function setup(seed = 3, day = 7) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
  s.calendar ??= { comebacks: [], day0Weekday: 0 } as never; s.firstWeek08 ??= { personal: [] } as never;
  return s;
}
const goal = () => points(R.opening.checkpoints[0]!.target, R);
const raise = (s: GameState, ...ids: string[]) => { for (const m of s.members) if (ids.includes(m.id)) for (const k of CORE_SKILLS) m.skills[k] = goal() / R.studio.pointScale; };
const sent = (s: GameState) => (s.chat?.threads ?? []).filter(isPosterThread);

describe('실력 사진', () => {
  it('사진이 있는 단계에는 네 명 글이 모두 있음', () => {
    for (const stage of STAGES) for (const who of Object.keys(stage.art)) {
      const text = posterText(stage.id)!.photos[who]!;
      expect(text.lines.length).toBeGreaterThan(0);
      expect(text.lines.length).toBeLessThanOrEqual(2);
      expect(text.replies).toHaveLength(2);
      expect(text.alt).toBeTruthy();
    }
    expect(Object.keys((posterData.stages[0] as { art: Record<string, string> }).art)).toEqual(TEAM);
  });

  it('저녁마다 한 명씩 멤버 순서대로, 한 사람 한 번. 안내 줄 · 말 · 사진 차례', () => {
    const s = setup();
    expect(posterEvening(s, R)).toBe(false);
    raise(s, ...TEAM);
    const order: string[] = [];
    for (let i = 0; i < 6; i++) {
      posterEvening(s, R); posterEvening(s, R); // 같은 날 두 번 불러도 하나
      for (const t of sent(s)) if (!order.includes(t.room)) order.push(t.room);
      expect(sent(s).length).toBeLessThanOrEqual(i + 1);
      s.day += 1;
    }
    expect(order).toEqual(s.members.map((m) => m.id));
    expect(sent(s)).toHaveLength(4);
    const first = sent(s)[0]!;
    expect(first.lines.map((l) => l.kind)).toEqual(['note', undefined, undefined, 'photo']);
    expect(first.lines[0]!.text).toBe('첫 월말 평가 기준까지 실력을 채웠어요');
    expect(s.gallery?.[first.tpl]).toBeTruthy(); // 사진첩 연결: 대화 = 사진첩 id
    expect(GALLERY.some((g) => g.id === first.tpl)).toBe(true);
    expect(galleryItems(s, { kind: 'who', who: first.room }).some((g) => g.id === first.tpl)).toBe(true);
  });

  it('하루 마치기에서 옴 · 밀린 답장으로 세지 않음 · 답해도 수치는 그대로', () => {
    const s = setup();
    raise(s, 'T02');
    const day = s.day;
    endDay(s, R, F);
    const t = sent(s)[0]!;
    expect(t.room).toBe('T02');
    expect(Math.floor(s.gallery![t.tpl]!.at / 1440)).toBe(day);
    const before = waitingCount(s);
    t.status = 'done'; expect(waitingCount(s)).toBe(before); t.status = 'wait';
    const opts = threadOptions(s, t);
    expect(opts.map((o) => o.label)).toEqual(['네 사진이잖아', '얼굴 빨간데?']);
    const keep = JSON.stringify([s.members, s.company, s.rel]);
    expect(replyChat(s, t.id, opts[0]!.id, R)).toBeTruthy();
    expect(JSON.stringify([s.members, s.company, s.rel])).toBe(keep);
    expect(t.status).toBe('done');
    expect(t.lines.slice(-3).map((l) => l.text)).toEqual(['네 사진이잖아', '네', '그럼 가질게요']);
  });

  it('이미 받은 저장에서는 다시 보내지 않음', () => {
    const s = setup();
    raise(s, 'T01');
    grantPosters(s, R);
    const back = deserialize(serialize(s));
    back.day += 1;
    expect(posterEvening(back, R)).toBe(false);
    expect(sent(back)).toHaveLength(0);
  });

  it('화면이 읽는 것만으로는 저장이 바뀌지 않음', () => {
    const s = setup();
    raise(s, ...TEAM);
    const before = JSON.stringify(s);
    posters(s, R); pendingPosters(s, R); galleryItems(s);
    expect(JSON.stringify(s)).toBe(before);
    const ui = import.meta.glob('../src/ui/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.entries(ui).filter(([, src]) => /grantPosters|posterEvening/.test(src)).map(([p]) => p)).toEqual([]);
  });
});

describe('사진첩 「팀」 칸', () => {
  it('옛 PULSE 사진첩의 게시 사진 · 소장 컷이 하나도 빠지지 않음', () => {
    const s = newTestGame(5), fs = ensureFeed(s, R);
    const post = { id: 'hello', at: 0, kind: 'official' as const, author: 'official', photo: '프로필 4장', text: '첫 인사', likes: 0, comments: 0, lines: [], signal: null };
    fs.posts = [post,
      { ...post, id: 'mine', kind: 'member', author: s.members[0]!.id, photo: s.members[0]!.name + ' 사진' },
      { ...post, id: 'personal', kind: 'member', author: 'T01', personalId: 'S51', photo: null } as never];
    const free = cuts[0]!;
    s.feed!.photoShelf = { count: 1, history: [free.id] };
    s.gallery = { [GROUP_SHOT]: { at: 0, heart: false } };
    const saved = cuts[1]!;
    const shots = teamShots(s, R, cuts, { saved: [saved.id], owned: [] });
    const posted = albumPosts(s, R);
    expect(posted.length).toBeGreaterThan(4);
    expect(shots.filter((x) => x.photo).map((x) => x.photo!.key)).toEqual(posted.map((p) => p.key));
    expect(shots.filter((x) => x.cut).map((x) => x.cut!.id)).toEqual([free.id, saved.id]);
    expect(shots.some((x) => x.id === GROUP_SHOT)).toBe(true);
    expect(new Set(shots.map((x) => x.id)).size).toBe(shots.length);
  });
});
