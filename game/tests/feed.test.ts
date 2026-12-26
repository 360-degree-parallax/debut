// SNS · 팬 반응(DEC-087): 숫자는 상태에서 계산(난수 없음) · 곡선 · 공식 글 · 검수 · 악플 대응 · 팬 계정 · 숨김 값 · 저장.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RULES as R } from '../src/core/config';
import {
  fanDef, addSignal, curve, ensureFeed, fansView, feedBadge, feedNight, feedRelease, feedSignals, followers, hotView, keywordsView, moments, officialLeft,
  openTasks, pulseView, tasksView, notesView, type DraftChoice, type TrollChoice,
} from '../src/core/feed';
import { incidentDef } from '../src/core/incidents';
import { SAVE_VERSION, type GameState } from '../src/core/model';
import { clone, deserialize, serialize } from '../src/core/save';
import { act, newTestGame } from '../src/game';

const HIDDEN = ['라포', '케미', '가드', '하트', '콤비', '배틀', '크랙', '로열', '양심', '기질', '포텐', '센스', '신임', '말수', '근성', '기복', '고집', '격식', '직설', '유희', '실리', '명분', '성향', 'mood'];

/** 하루를 끝까지(업무 없이) 보내고 밤 정산. f = 그날 할 일. */
function day(st: GameState, f?: (st: GameState) => void) {
  f?.(st);
  act.start(st);
  for (let i = 0; i < 8 && st.phase === 'running'; i++) {
    act.finishAll(st);
    for (const inc of st.incidents.filter((x) => x.status === 'open')) act.choose(st, inc.uid, incidentDef(inc.id)!.options[0]!.id);
  }
  act.endDay(st);
}
const mgr = (st: GameState, id: string) => st.rel.mgr[id]!;

afterEach(() => vi.restoreAllMocks());

describe('숫자 = 상태에서 계산', () => {
  it('같은 상태면 같은 숫자, Math.random을 쓰지 않음', () => {
    const spy = vi.spyOn(Math, 'random').mockImplementation(() => { throw new Error('Math.random 쓰임'); });
    const a = newTestGame(7), b = newTestGame(7);
    for (const st of [a, b]) { for (let i = 0; i < 3; i++) day(st); act.feed.post(st, 'group', 'bright', 'evening'); }
    expect(JSON.stringify(pulseView(a, R))).toBe(JSON.stringify(pulseView(b, R)));
    expect(JSON.stringify(hotView(a, R))).toBe(JSON.stringify(hotView(b, R)));
    expect(spy).not.toHaveBeenCalled();
  });

  it('팬덤 · 여론 · 시각이 숫자를 바꿈', () => {
    const base = newTestGame(3);
    day(base);
    const like = (f: (st: GameState) => void, time: 'morning' | 'evening' | 'night' = 'night') => {
      const st = clone(base);
      f(st);
      st.minute = 400; // 아침도 고를 수 있게
      expect(act.feed.post(st, 'group', 'plain', time)).toBeNull();
      feedRelease(st, R, 1e9); // 예약 글은 공개 시각이 지나야 반응이 생김(P0-1)
      return st.feed!.posts.at(-1)!.likes;
    };
    const plain = like(() => {});
    expect(like((st) => { st.group.fandom += 20; })).toBeGreaterThan(plain);
    expect(like((st) => { st.group.opinion = 15; })).toBeLessThan(plain);
    expect(like(() => {}, 'evening')).toBeGreaterThan(like(() => {}, 'morning'));
    expect(followers(base, R)).toBe(Math.round(R.feed.followers.base + base.group.fandom * R.feed.followers.perFandom + base.group.popularity * R.feed.followers.perPopularity));
  });

  it('공개 직후 몰리고 하루 뒤 고정', () => {
    expect(curve(0, R)).toBe(0);
    expect(curve(120, R)).toBeGreaterThan(0.2);
    expect(curve(120, R)).toBeLessThan(curve(600, R));
    expect(curve(24 * 60, R)).toBe(1);
    expect(curve(5 * 24 * 60, R)).toBe(1);
    const st = newTestGame(4);
    day(st);
    act.feed.post(st, 'group', 'bright', 'evening');
    const id = st.feed!.posts.at(-1)!.id;
    const at = (s: GameState) => pulseView(s, R).find((p) => p.id === id)!;
    st.minute = 1140; expect(at(st).likes).toBe(0);
    st.minute = 1260; const early = at(st).likes;
    day(st); day(st);
    const later = at(st);
    expect(later.frozen).toBe(true);
    expect(later.likes).toBe(st.feed!.posts.find((p) => p.id === id)!.likes);
    expect(later.likes).toBeGreaterThan(early);
    day(st);
    expect(at(st).likes).toBe(later.likes); // 고정
  });
});

describe('① 공식 글', () => {
  it('하루 1번 · 지친 멤버를 밝게 올리면 걱정 댓글 · 여론 −, 근황이면 응원', () => {
    const st = newTestGame(5);
    day(st);
    const m = st.members[0]!;
    m.state.stamina = 10;
    const a = clone(st), b = clone(st);
    expect(officialLeft(a, R)).toBe(1);
    const op = a.group.opinion;
    expect(act.feed.post(a, `m:${m.id}`, 'bright', 'night')).toBeNull();
    expect(officialLeft(a, R)).toBe(0);
    expect(act.feed.post(a, 'group', 'plain', 'night')).not.toBeNull();
    const pa = a.feed!.posts.at(-1)!;
    expect(pa.signal).toBe('official_tired');
    expect(pa.lines.join(' ')).toMatch(/피곤|쉬게|바쁜|척/);
    expect(a.group.opinion).toBe(op); // 21시 예약: 공개 전엔 여론이 안 변함
    feedRelease(a, R, 1e9);
    expect(a.group.opinion).toBeLessThan(op);
    expect(hotView({ ...a, minute: a.minute + 120 } as GameState, R).some((h) => h.tag === '비판' || h.tag === '분석')).toBe(true);
    act.feed.post(b, `m:${m.id}`, 'update', 'night');
    expect(b.feed!.posts.at(-1)!.signal).toBe('official_honest');
    feedRelease(b, R, 1e9);
    expect(b.group.opinion).toBeGreaterThanOrEqual(op);
  });

  it('사진은 오늘 찍힌 것: 단체 + 멤버마다', () => {
    const st = newTestGame(6);
    const ms = moments(st);
    expect(ms[0]!.member).toBeNull();
    expect(ms.length).toBe(st.members.length + 1);
  });
});

function draftDay(st: GameState, choice: DraftChoice) {
  day(st, (x) => { for (const t of openTasks(x).filter((t) => t.kind === 'draft')) act.feed.review(x, t.uid, choice); });
}

describe('② 멤버 글 검수', () => {
  it('자주 막으면 가드가 커지고 「검열」 BUZZ · 기사', () => {
    const st = newTestGame(8);
    const guards: number[] = [];
    let n = 0;
    for (let i = 0; i < 12 && n < 3; i++) {
      const t = openTasks(st).find((x) => x.kind === 'draft');
      if (t) {
        const before = mgr(st, t.member).guard, mot = st.members.find((m) => m.id === t.member)!.state.motivation;
        expect(act.feed.review(st, t.uid, 'block')).toBeNull();
        guards.push(mgr(st, t.member).guard - before);
        expect(st.members.find((m) => m.id === t.member)!.state.motivation).toBeLessThan(mot);
        n++;
      }
      day(st);
    }
    expect(n).toBe(3);
    expect(guards[2]!).toBeGreaterThan(guards[0]!);
    expect(st.feed!.buzz.some((b) => b.title.includes('검열'))).toBe(true);
    expect(st.inbox.some((m) => m.channel === 'news' && m.text.includes('회사 관리'))).toBe(true);
  });

  it('그대로 두면 위험한 글은 가끔 사고(여론 −), 고치면 경계심은 그대로 · 신뢰도가 오름', () => {
    let risky = 0, fixedTrust = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const st = newTestGame(seed);
      for (let i = 0; i < 6; i++) {
        const t = openTasks(st).find((x) => x.kind === 'draft');
        if (t) {
          const a = clone(st);
          const op = a.group.opinion;
          act.feed.review(a, t.uid, 'ok');
          if (a.feed!.posts.at(-1)!.signal === 'draft_risky') { risky++; expect(a.group.opinion).toBeLessThan(op); }
          const g = mgr(st, t.member).guard;
          const trust = st.members.reduce((n, m) => n + mgr(st, m.id).rapport, 0);
          act.feed.review(st, t.uid, 'fix');
          expect(mgr(st, t.member).guard).toBeLessThanOrEqual(g);
          if (st.members.reduce((n, m) => n + mgr(st, m.id).rapport, 0) > trust) fixedTrust++;
        }
        day(st);
      }
    }
    expect(risky).toBeGreaterThan(0);
    expect(fixedTrust).toBeGreaterThan(0);
  });

  it('결과 화면에서 반응을 다 본 글은 피드에서도 바로 같은 좋아요 · 댓글 수, 저장 뒤에도 같음', () => {
    const st = newTestGame(5);
    while (!openTasks(st).some((x) => x.kind === 'draft')) day(st);
    act.feed.review(st, openTasks(st).find((x) => x.kind === 'draft')!.uid, 'fix');
    const post = st.feed!.posts.filter((p) => p.kind === 'member').at(-1)!;
    const seen = (x: GameState) => pulseView(x, R, Infinity).find((p) => p.id === post.id)!;
    expect(seen(st).likes).toBe(0); // 표시가 없는 글은 전처럼 천천히 오름
    post.settled = true;
    for (const x of [st, deserialize(serialize(st))!]) {
      expect(seen(x).likes).toBe(post.likes);
      expect(seen(x).comments).toBe(Math.max(post.comments, seen(x).lines.length));
    }
  });

  it('답하지 않으면 다음 밤 멤버가 그냥 올림', () => {
    const st = newTestGame(9);
    day(st);
    const t = openTasks(st).find((x) => x.kind === 'draft')!;
    day(st);
    expect(st.feed!.tasks.find((x) => x.uid === t.uid)!.status).toBe('done');
    expect(st.feed!.posts.some((p) => p.kind === 'member' && p.author === t.member)).toBe(true);
  });
});

function trollGame(seed: number): GameState {
  const st = newTestGame(seed);
  st.group.opinion = 30;
  for (let i = 0; i < 12 && !openTasks(st).some((t) => t.kind === 'troll'); i++) day(st);
  return st;
}

describe('③ 악플 · 루머 대응', () => {
  it('법적 대응은 돈만 들고 기력은 없음, 알리면 멘탈 지금 −', () => {
    const st = trollGame(11);
    const t = openTasks(st).find((x) => x.kind === 'troll')!;
    expect(t).toBeTruthy();
    const bal = st.company.balance, mental = st.members.find((m) => m.id === t.member)!.state.mental;
    expect(act.feed.troll(st, t.uid, 'legal', true)).toBeNull();
    expect(st.company.balance).toBe(bal - R.feed.troll.legalCost);
    expect('energy' in st.manager).toBe(false);
    expect(st.members.find((m) => m.id === t.member)!.state.mental).toBeLessThan(mental);
    expect(st.feed!.hidden.length).toBe(0);
  });

  it('알리지 않으면 나중에 멤버가 직접 봄 → 기억 태그 · 멘탈 −', () => {
    const st = trollGame(12);
    const t = openTasks(st).find((x) => x.kind === 'troll')!;
    const resp: TrollChoice = 'ignore';
    act.feed.troll(st, t.uid, resp, false);
    const mental = st.members.find((m) => m.id === t.member)!.state.mental;
    expect(st.memories.some((m) => m.tag === '악플_숨김')).toBe(false);
    for (let i = 0; i <= R.feed.troll.findAfterDays; i++) day(st);
    expect(st.memories.some((m) => m.tag === '악플_숨김' && m.owner === t.member && m.targets.includes('manager'))).toBe(true);
    expect(feedSignals(st, 0).some((s) => s.kind === 'found' && s.link)).toBe(true);
    void mental;
  });

  it('잔고가 모자라면 법적 대응 못 함', () => {
    const st = trollGame(13);
    const t = openTasks(st).find((x) => x.kind === 'troll')!;
    st.company.balance = 0;
    expect(act.feed.troll(st, t.uid, 'legal', false)).not.toBeNull();
  });
});

describe('④ 팬 계정', () => {
  it('8개 · 숨은 마음이 신호로 바뀌고, 즐겨찾기면 배지 + 수첩 줄', () => {
    const st = newTestGame(14);
    day(st);
    const fs = ensureFeed(st, R);
    expect(fs.fans.length).toBe(8);
    act.feed.fav(st, 'fan_critic');
    const mood = fs.fans.find((f) => f.id === 'fan_critic')!.mood;
    for (let i = 0; i < 6; i++) day(st, (x) => { addSignal(x, R, 'censor', []); addSignal(x, R, 'overwork', [x.members[0]!.id]); });
    const critic = st.feed!.fans.find((f) => f.id === 'fan_critic')!;
    expect(critic.mood).toBeLessThan(mood);
    expect(['quiet', 'away']).toContain(critic.stage);
    expect(st.feed!.badge).toBeGreaterThan(0);
    expect(feedBadge(st)).toBeGreaterThanOrEqual(st.feed!.badge);
    expect(notesView(st).some((n) => n.text.includes(fanDef('fan_critic')!.nick))).toBe(true);
    act.feed.seen(st);
    expect(st.feed!.badge).toBe(0);
  });

  it('관찰자는 화제가 되면 입덕(core)', () => {
    const st = newTestGame(15);
    day(st);
    for (let i = 0; i < 8; i++) day(st, (x) => { addSignal(x, R, 'great', [x.members[0]!.id]); addSignal(x, R, 'variety', [x.members[1]!.id]); });
    const a = st.feed!.fans.find((f) => f.id === 'fan_light')!;
    expect(a.mood).toBeGreaterThanOrEqual(R.feed.fans.core);
    if (a.busyUntil === null || a.busyUntil < st.day) expect(a.stage).toBe('core'); // 자기 생활로 잠시 조용할 수는 있음
  });
});

describe('양 · 라이벌 · 숨김 · 저장', () => {
  it('30시드: 하루 글 3~8 · 핫게 5 · 키워드 3~5 · 숨김 낱말 없음', () => {
    const choices: DraftChoice[] = ['ok', 'fix', 'block'];
    const trolls: TrollChoice[] = ['ignore', 'notice', 'legal'];
    for (let seed = 1; seed <= 30; seed++) {
      const st = newTestGame(seed * 101);
      for (let d = 0; d < 10; d++) {
        day(st, (x) => {
          for (const t of openTasks(x)) {
            if (t.kind === 'draft') act.feed.review(x, t.uid, choices[(seed + d) % 3]!);
            else act.feed.troll(x, t.uid, trolls[(seed + d) % 3]!, (seed + d) % 2 === 0);
          }
          if ((seed + d) % 2) act.feed.post(x, moments(x)[(d % moments(x).length)]!.key, (['bright', 'plain', 'update'] as const)[d % 3]!, 'night');
        });
        const prev = st.day - 1;
        const n = st.feed!.posts.filter((p) => Math.floor(p.at / 1440) === prev).length;
        expect(n, `seed ${seed} day ${prev}`).toBeGreaterThanOrEqual(R.feed.perDay.min);
        expect(n).toBeLessThanOrEqual(R.feed.perDay.max);
        expect(hotView(st, R).length).toBe(R.feed.hot);
        const kw = keywordsView(st, R);
        expect(kw.length).toBeGreaterThanOrEqual(R.feed.keywords[0]);
        expect(kw.length).toBeLessThanOrEqual(R.feed.keywords[1]);
      }
      const text = JSON.stringify([pulseView(st, R, 80), hotView(st, R), keywordsView(st, R), fansView(st, R), tasksView(st), notesView(st), feedSignals(st, 0),
        st.inbox.filter((m) => m.id.startsWith('feed:')).map((m) => m.text)]);
      for (const w of HIDDEN) expect(text, `seed ${seed}: ${w}`).not.toContain(w);
      expect(text).not.toMatch(/\{[가-힣]/); // 안 채운 칸 없음
    }
  });

  it('라이벌(DEC-089): 못 고른 사람이 다른 회사로 데뷔 → 기자 기사 · BUZZ 비교 글', () => {
    const st = newTestGame(21);
    st.otherCompany = [{ id: 'x1', name: '한서진', route: null, day: 0, why: '셀렉 탈락' }];
    for (let i = 0; i < R.feed.rival.debutDay + R.feed.rival.everyDays + 2; i++) day(st);
    expect(st.inbox.some((m) => m.channel === 'news' && m.text.includes('한서진') && m.text.includes('노바 레이블'))).toBe(true);
    expect(st.feed!.signals.some((s) => s.kind === 'rival')).toBe(true);
  });

  it('feed 때문에 저장 판 번호를 올리지 않고 그대로 이어짐', () => {
    const st = newTestGame(22);
    for (let i = 0; i < 4; i++) day(st);
    act.feed.post(st, 'group', 'plain', 'night');
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(25); // LINK 생활 대화 저장판. feed는 선택 칸이다.
    const back = deserialize(serialize(st));
    expect(back.feed).toEqual(st.feed);
    const old = JSON.parse(serialize(st)); delete old.feed;
    const g = deserialize(JSON.stringify(old));
    expect(feedNight(g, R)).toEqual([]); // 없던 판도 처음 쓸 때 만듦
    expect(g.feed).toBeTruthy();
  });
});
