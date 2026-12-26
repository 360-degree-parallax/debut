// DEC-219 「데뷔까지」: 노래 줄 · 무대 5분 전 · 평가 갈래 · 쇼케이스 뒤 첫 기사 사진.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { deserialize, serialize } from '../src/core/save';
import { ensureTeam } from '../src/core/team';
import { openEval } from '../src/core/opening';
import { ensureHand } from '../src/core/hand';
import { ROAD, articlePhotos, articleShown, songSlots, weakAxis } from '../src/core/road';
const stand = Object.keys(import.meta.glob('../public/art/stand/*')).map((k) => k.replace('../public/', ''));
import { albumPosts } from '../src/ui/pulse/album-posts';
import type { GameState, Grade } from '../src/core/model';

function base(extra: string | null = null): GameState {
  const s = newStoryGame(12);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
  s.chat = null; s.incidents = []; s.opening!.stage = 'play'; s.firstWeek08 = { personal: [], free: true };
  act.song.devOpen(s); act.song.demo(s, 'glass'); s.song!.openedDay = -200; act.song.arrange(s, 'revised');
  Object.assign(s.song!, { stage: 'ready', firstVerse: 'T01', ending: 'T03', extra });
  const P = (vocal = '서브', dance = '서브', rap = '서브') => ({ vocal, dance, rap });
  Object.assign(ensureTeam(s), { roles: { T01: { leader: true, parts: P('리드') }, T02: { parts: P('서브', '메인') }, T20: { parts: P('서브', '서브', '메인') }, T03: { center: true, parts: P('메인') } }, set: true, roleOpen: false, setDay: 0, meeting: null });
  s.opening!.step = R.opening.checkpoints.length - 1;
  s.checkpoint = { day: 83, name: '데뷔 평가', done: false, result: null };
  return s;
}
function evalNight(s: GameState, o: { skill?: boolean; pop?: boolean } = {}): GameState {
  s.day = 82; s.phase = 'night'; s.hand = null;
  for (const m of s.members) { m.skills.vocal = o.skill ? 30 : 90; m.skills.rap = o.skill ? 28 : 88; m.skills.dance = o.skill ? 8 : 84; m.skills.stage = 90; } // DEC-415: 데뷔 조건의 무대
  s.group.popularity = o.pop ? 3 : 60; s.group.fandom = 12;
  act.endDay(s); s.chat = null; s.incidents = [];
  return s;
}
function showcase(grade: Grade): GameState {
  const s = evalNight(base());
  act.closeEval(s); ensureHand(s, R);
  s.activity!.today = { day: s.day, cycle: s.activity!.cycle, kind: 'showcase', show: null, grade, line: '', step: 'live', popularity: s.group.popularity, fandom: s.group.fandom };
  return s;
}

describe('노래 줄', () => {
  it('곡이 있으면 다섯 칸(+화음이 있으면 여섯), 곡이 없는 옛 저장은 보컬 · 랩 · 춤 세 칸', () => {
    expect(songSlots(base()).map((x) => [x.key, x.member])).toEqual([['firstVerse', 'T01'], ['rap', 'T20'], ['vocal', 'T03'], ['dance', 'T02'], ['ending', 'T03']]);
    expect(songSlots(base('T20')).map((x) => x.key)).toEqual(['firstVerse', 'rap', 'vocal', 'extra', 'dance', 'ending']);
    const old = base(); old.song = null;
    expect(songSlots(old).map((x) => x.key)).toEqual(['vocal', 'rap', 'dance']);
  });
  it('가장 낮은 축', () => {
    expect(weakAxis(evalNight(base(), { skill: true }))).toBe('dance');
  });
});

describe('데뷔 평가 갈래와 무대 5분 전', () => {
  it.each([
    ['통과', {}, true],
    ['본업 미달', { skill: true }, false],
    ['인기 미달', { pop: true }, false],
    ['둘 다 미달', { skill: true, pop: true }, false],
  ] as const)('%s: 옆에 앉아도 판정은 그대로, 의욕만 한 번 오름', (_, o, pass) => {
    const s = evalNight(base(), o);
    const e = openEval(s)!;
    expect(e.debut).toBe(true);
    expect(e.pass).toBe(pass);
    const before = JSON.stringify([e.avg, e.target, e.pass, e.stage]);
    const mot = () => s.members.map((m) => m.state.motivation);
    const m0 = mot();
    act.road.sit(s, 'T20');
    const i = s.members.findIndex((m) => m.id === 'T20');
    expect(mot().map((v, k) => v - m0[k]!)).toEqual(s.members.map((_, k) => (k === i ? Math.min(R.opening.evalFirst.motivation, 100 - m0[k]!) : 0)));
    expect(JSON.stringify([e.avg, e.target, e.pass, e.stage])).toBe(before);
    // 연타 · 다른 멤버 · 새로고침 뒤에도 다시 오르지 않음
    const once = mot();
    act.road.sit(s, 'T20'); act.road.sit(s, 'T01');
    expect(mot()).toEqual(once);
    const loaded = deserialize(serialize(s));
    expect(openEval(loaded)!.sat).toBe('T20');
    act.road.sit(loaded, 'T02');
    expect(loaded.members.map((m) => m.state.motivation)).toEqual(once);
  });
  it('연장 뒤 다시 보는 평가에도 나옴(2회째)', () => {
    const s = evalNight(base(), { pop: true });
    act.road.sit(s, 'T01'); act.closeEval(s);
    s.day = s.checkpoint.day - 1; s.phase = 'night'; s.hand = null; s.group.popularity = 0;
    act.endDay(s); s.chat = null; s.incidents = [];
    const e = openEval(s)!;
    expect(s.opening!.extensions).toBe(2);
    expect(e.sat).toBeUndefined();
    act.road.sit(s, 'T01');
    expect(e.sat).toBe('T01');
  });
});

describe('쇼케이스 뒤 첫 기사 사진', () => {
  it('안 좋은 결과에는 웃는 사진 후보가 없음', () => {
    expect(articlePhotos('great')).toEqual(ROAD.art.article.good);
    for (const g of ['fail', 'botch'] as Grade[]) expect(articlePhotos(g).some((p) => ROAD.art.article.good.includes(p) && !ROAD.art.article.low.includes(p))).toBe(false);
  });
  it('사진 이름(저장 값)은 그대로, 보이는 그림은 새 그림이고 세 장이 서로 다름', () => {
    for (const set of [ROAD.art.article.good, ROAD.art.article.low]) {
      const shown = set.map(articleShown);
      expect(new Set(shown).size).toBe(3);
      for (const x of shown) { expect(stand).toContain(x); }
    }
    for (const x of Object.values(ROAD.art.showcase)) expect(x).toMatch(/^art\/stand\//);
  });
  it('고른 사진은 앨범에도 같은 그림', () => {
    const s = showcase('success');
    act.road.closeShowcase(s);
    act.road.pickArticle(s, ROAD.art.article.good[1]!);
    s.minute += 600;
    expect(albumPosts(s, R).find((p) => p.post === s.activity!.article!.post)?.image).toBe(articleShown(ROAD.art.article.good[1]!));
  });
  it.each(['great', 'success', 'fail', 'botch'] as Grade[])('%s: 사진 세 장 모두 공식 글 하나가 올라가고 값이 내려가지 않음', (grade) => {
    for (const art of articlePhotos(grade)) {
      const s = showcase(grade);
      act.road.closeShowcase(s);
      expect(s.activity!.today!.step).toBe('article');
      const v = () => [s.group.popularity, s.group.fandom, s.members.reduce((a, m) => a + m.state.motivation, 0)];
      const before = v(), posts = s.feed!.posts.length;
      expect(act.road.pickArticle(s, art)).toBe(true);
      expect(act.road.pickArticle(s, art)).toBe(false);
      expect(s.feed!.posts.length).toBe(posts + 1);
      const after = v();
      after.forEach((x, i) => expect(x).toBeGreaterThanOrEqual(before[i]!));
      const loaded = deserialize(serialize(s));
      expect(loaded.activity!.article).toEqual(s.activity!.article);
      act.road.closeArticle(loaded);
      expect(loaded.activity!.today!.step).toBe('done');
    }
  });
  it('한 번만: 지난 활동 기록이 있으면 쇼케이스에서 바로 끝', () => {
    const s = showcase('success');
    s.activity!.records = [{} as never];
    act.road.closeShowcase(s);
    expect(s.activity!.today!.step).toBe('done');
    act.road.closeShowcase(s);
    expect(s.activity!.today!.step).toBe('done');
  });
});
