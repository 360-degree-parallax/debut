// Codex 감사(07-ideation/management-audit-20261213.md · social-observations.csv)의 재현 11건을 회귀 시험으로.
// 기대값 = 재현 기록의 「수정 후 확인」 열. P0-1 예약 글 반응은 공개 시각 뒤 한 번 · P0-2 글 주인 · P0-3 보이는 댓글만 사건 조건 · P1 검수 시한.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import {
  FEED_DATA, ensureFeed, feedNight, feedOnTask, feedRelease, hotView, mailMeta, openTasks, pulseView, reviewMail, tasksView, visibleLines,
  type ToneId,
} from '../src/core/feed';
import { incidentDef } from '../src/core/incidents';
import { LINK, lkSync, test as lkTest } from '../src/core/link-events';
import type { FeedPost, GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import type { TaskResult } from '../src/core/tasks';
import { act, newTestGame } from '../src/game';
import feedUi from '../data/feed-ui.json';

const day = (st: GameState, f?: (st: GameState) => void) => {
  f?.(st);
  act.start(st);
  for (let i = 0; i < 8 && st.phase === 'running'; i++) {
    act.finishAll(st);
    for (const inc of st.incidents.filter((x) => x.status === 'open')) act.choose(st, inc.uid, incidentDef(inc.id)!.options[0]!.id);
  }
  act.endDay(st);
};
const EVENING = R.feed.times.evening.minute; // 19:00
const names = (st: GameState, ids: string[]) => ids.map((id) => st.members.find((m) => m.id === id)!.name);
/** 아침 8시 · 첫 멤버(체력이 모자라면 tired) · 다른 멤버는 멀쩡 */
function morning(seed: number, tired: boolean): GameState {
  const st = newTestGame(seed);
  day(st);
  st.minute = R.feed.times.morning.minute;
  for (const m of st.members) { m.state.stamina = 90; m.state.mental = 90; }
  st.members[0]!.state.stamina = tired ? 5 : 90;
  return st;
}
const gauge = (st: GameState) => [st.group.fandom, st.group.popularity, st.group.opinion];
const officialPosts = (st: GameState) => st.feed!.posts.filter((p) => p.kind === 'official' && p.rx);
const officialSignals = (st: GameState) => st.feed!.signals.filter((s) => s.kind.startsWith('official_'));
const tick = (st: GameState, minute: number) => { st.minute = minute; act.tick(st, 0); };

describe('R01~R06 · P0-1 저녁 19시로 예약한 공식 글은 공개 전에 반응이 없다', () => {
  for (const tone of ['bright', 'update', 'plain'] as ToneId[]) {
    for (const tired of [true, false]) {
      it(`${tone} · ${tired ? '피로' : '정상'}: 18:59까지 변화 없음 → 19:00 이후 한 번`, () => {
        const st = morning(3, tired);
        const who = st.members[0]!;
        const before = gauge(st);
        const buzz0 = st.feed!.buzz.length;
        expect(act.feed.post(st, `m:${who.id}`, tone, 'evening')).toBeNull();
        // 예약 직후 · 18:59: 표시 · 잔여 횟수만 바뀜
        for (const m of [st.minute, 600, EVENING - 1]) {
          tick(st, m);
          expect(gauge(st)).toEqual(before);
          expect(officialSignals(st)).toHaveLength(0);
          expect(st.feed!.buzz).toHaveLength(buzz0);
          expect(hotView(st, R).some((h) => h.title === FEED_DATA.buzz.find((b) => b.on.startsWith('official_'))?.title)).toBe(false);
        }
        expect(pulseView(st, R).find((p) => p.kind === 'official')!.scheduled).toBe(true);
        expect(pulseView(st, R).find((p) => p.kind === 'official')!.members).toEqual([]); // 공개 전엔 사람 연결도 없음
        expect(act.feed.post(st, 'group', 'plain', 'evening')).not.toBeNull(); // 하루 한 번(잔여 0)
        // 19:00 통과
        tick(st, EVENING);
        expect(officialSignals(st)).toHaveLength(1);
        const after = gauge(st);
        tick(st, EVENING + 30);
        tick(st, EVENING + 30); // 여러 번 불러도 한 번
        expect(gauge(st)).toEqual(after);
        expect(officialSignals(st)).toHaveLength(1);
        expect(officialPosts(st)[0]!.rx!.pending).toBe(false);
        const sig = officialSignals(st)[0]!;
        expect(sig.day * 1440 + sig.minute).toBe(officialPosts(st)[0]!.at); // 반응 기준 시각 = 원래 공개 시각
        // 반응이 이전 재현과 같은 방향으로 실제 적용됨
        const dx = gauge(st).map((v, i) => v - before[i]!);
        expect(dx.some((v) => v !== 0)).toBe(true);
      });
    }
  }
});

describe('R01~R06 보강 · 공개 시각을 지나는 세 길과 미게시', () => {
  const posted = () => { const st = morning(3, false); expect(act.feed.post(st, `m:${st.members[0]!.id}`, 'plain', 'evening')).toBeNull(); return st; };
  it('시계가 크게 뛰어도(반나절 · 다음 날) 원래 공개 시각으로 한 번', () => {
    const st = posted();
    const at = officialPosts(st)[0]!.at;
    st.day += 1; st.minute = 600; // 다음 날 오전에 처음 확인
    feedRelease(st, R);
    expect(officialSignals(st)).toHaveLength(1);
    const sig = officialSignals(st)[0]!;
    expect(sig.day * 1440 + sig.minute).toBe(at);
    const buzz = st.feed!.buzz.find((b) => b.signal === sig.id);
    if (buzz) expect(buzz.at).toBe(at);
    feedRelease(st, R);
    expect(officialSignals(st)).toHaveLength(1);
  });
  it('밤 건너뛰기: 저녁 전에 하루를 넘겨도 그날 예약 글은 한 번 풀림', () => {
    const st = posted();
    const op = gauge(st);
    st.phase = 'night';
    act.endDay(st);
    expect(officialSignals(st)).toHaveLength(1);
    expect(gauge(st)).not.toEqual(op);
    const snap = gauge(st);
    feedNight(st, R); feedRelease(st, R);
    expect(gauge(st)).toEqual(snap);
    expect(officialSignals(st)).toHaveLength(1);
  });
  it('저장 → 불러오기(공개 전에 저장 · 공개 뒤에 저장) 각각 한 번', () => {
    const st = posted();
    const back = deserialize(serialize(st));
    expect(officialSignals(back)).toHaveLength(0);
    expect(officialPosts(back)[0]!.rx!.pending).toBe(true);
    tick(back, EVENING + 5);
    expect(officialSignals(back)).toHaveLength(1);
    const g = gauge(back);
    const again = deserialize(serialize(back));
    tick(again, EVENING + 10);
    expect(officialSignals(again)).toHaveLength(1);
    expect(gauge(again)).toEqual(g);
  });
  it('게시하지 않은 길(이미 올림 · 지난 시각 · 없는 사진)은 예약도 반응도 없음', () => {
    const st = morning(3, false);
    expect(act.feed.post(st, 'nope', 'plain', 'evening')).not.toBeNull();
    st.minute = 1300;
    expect(act.feed.post(st, 'group', 'plain', 'morning')).not.toBeNull();
    expect(officialPosts(st)).toHaveLength(0);
    feedRelease(st, R, 1e9);
    expect(officialSignals(st)).toHaveLength(0);
  });
  it('지금 시각에 올리는 글(공개 시각 = 지금)은 예전처럼 바로 반응', () => {
    const st = morning(3, false);
    st.minute = R.feed.times.morning.minute;
    expect(act.feed.post(st, 'group', 'plain', 'morning')).toBeNull();
    expect(officialSignals(st)).toHaveLength(1);
    expect(officialPosts(st)[0]!.rx!.pending).toBe(false);
  });
});

describe('P0-2 같은 글의 주인을 PULSE · BUZZ가 같게 본다 (R01~R06 관련 멤버)', () => {
  const published = (tone: ToneId, photo: (st: GameState) => string, tired = true) => {
    const st = morning(3, tired);
    expect(act.feed.post(st, photo(st), tone, 'evening')).toBeNull();
    tick(st, EVENING + 5);
    return st;
  };
  for (const tone of ['bright', 'update', 'plain'] as ToneId[]) {
    it(`${tone}: 개인 사진은 PULSE · BUZZ 모두 같은 멤버 · 게시 5분 뒤에도`, () => {
      const st = published(tone, (x) => `m:${x.members[0]!.id}`);
      const who = st.members[0]!.name;
      const post = pulseView(st, R).find((p) => p.kind === 'official')!;
      expect(post.members).toEqual([who]);
      expect(post.subjects).toMatchObject({ photo: [who], scope: 'member', author: null });
      const sig = officialSignals(st)[0]!;
      const buzz = hotView(st, R).filter((h) => st.feed!.buzz.find((b) => b.id === h.id)?.signal === sig.id);
      for (const h of buzz) expect(h.members).toEqual(post.members);
    });
  }
  it('반응 종류(signal)는 그대로, 원본 id(sigId)가 따로: DAY 5 분기가 읽는 official_tired 유지', () => {
    const st = published('bright', (x) => `m:${x.members[0]!.id}`);
    const p = officialPosts(st)[0]!;
    expect(p.signal).toBe('official_tired');
    expect(p.sigId).toBeTruthy();
    expect(p.sigId).not.toBe(p.signal);
    expect(st.feed!.signals.some((s) => s.id === p.sigId)).toBe(true);
  });
  it('단체 사진: 사진 속은 전원 · 지친 한 명은 지목만 · 단체 전체를 대신하지 않음', () => {
    const st = published('bright', () => 'group');
    const tiredName = st.members[0]!.name;
    const post = pulseView(st, R).find((p) => p.kind === 'official')!;
    expect(post.subjects!.scope).toBe('group');
    expect(post.subjects!.photo).toEqual(st.members.map((m) => m.name));
    expect(post.subjects!.pointed).toEqual([tiredName]);
    expect(post.members).toEqual([tiredName]);
    const sig = officialSignals(st)[0]!;
    for (const h of hotView(st, R).filter((x) => st.feed!.buzz.find((b) => b.id === x.id)?.signal === sig.id)) expect(h.members).toEqual(post.members);
  });
  it('단체 사진인데 아무도 안 지쳤으면 지목 없음 · 이름 칩 없음', () => {
    const st = published('bright', () => 'group', false);
    const post = pulseView(st, R).find((p) => p.kind === 'official')!;
    expect(post.subjects!.pointed).toEqual([]);
    expect(post.members).toEqual([]);
  });
  it('원본 신호가 없는 옛 글(sigId 없음 · 종류만)은 읽기만: 사람을 지어내지 않음', () => {
    const st = published('bright', (x) => `m:${x.members[0]!.id}`);
    const p = officialPosts(st)[0]!;
    delete (p as Partial<FeedPost>).sigId;
    delete (p as Partial<FeedPost>).rx;
    const v = pulseView(st, R).find((x) => x.id === p.id)!;
    expect(v.members).toEqual([]);
    expect(v.subjects).toBeNull();
  });
});

describe('R08~R11 · 멤버 글(검수)의 대상이 PULSE · BUZZ에 남고, 저장 뒤 밤을 두 번 불러도 한 번만 게시', () => {
  const draftGame = (seed: number) => {
    const st = newTestGame(seed);
    for (let i = 0; i < 12 && !openTasks(st).some((t) => t.kind === 'draft'); i++) day(st);
    return st;
  };
  const memberPosts = (st: GameState, m: string) => st.feed!.posts.filter((p) => p.kind === 'member' && p.author === m);
  for (const choice of ['ok', 'fix', 'block', 'wait'] as const) {
    it(`R${{ ok: '08', fix: '09', block: '10', wait: '11' }[choice]} · ${choice}`, () => {
      const st = draftGame(9);
      const t = openTasks(st).find((x) => x.kind === 'draft')!;
      const who = names(st, [t.member])[0]!;
      const n0 = memberPosts(st, t.member).length;
      if (choice !== 'wait') expect(act.feed.review(st, t.uid, choice)).toBeNull();
      const back = deserialize(serialize(st)); // 저장 재개
      if (choice === 'wait') { day(back); } // 시한이 지나면 원문
      feedNight(back, R); feedNight(back, R);
      const posts = memberPosts(back, t.member).slice(n0);
      if (choice === 'block') {
        expect(posts).toHaveLength(0);
        return;
      }
      expect(posts).toHaveLength(1);
      const v = pulseView(back, R).find((p) => p.id === posts[0]!.id)!;
      expect(v.members).toEqual([who]); // 작성자 연결(예전: 빈 배열)
      expect(v.subjects!.author).toBe(who);
      const sig = back.feed!.signals.find((s) => s.id === posts[0]!.sigId)!;
      for (const h of hotView(back, R).filter((x) => back.feed!.buzz.find((b) => b.id === x.id)?.signal === sig.id)) expect(h.members).toEqual(v.members);
      day(back); // 다음 밤 · 중복 게시 없음
      expect(memberPosts(back, t.member).slice(n0).filter((p) => p.sigId === posts[0]!.sigId)).toHaveLength(1);
    });
  }
});

describe('R07 · P0-3 보이지 않는 댓글은 LINK 사건 조건을 열지 않는다', () => {
  const T = FEED_DATA.team;
  const KEY = 'feedline:team_search_jaeha';
  const teamPost = (st: GameState, final: number, at: number): FeedPost => {
    const p: FeedPost = { id: 'pt', at, kind: 'fan', author: 'x', photo: T.photo, text: T.post, likes: 100, comments: final, lines: [...T.lines], lineIds: [...T.ids!], signal: 'team:d1:x', sigId: 'team:d1:x' };
    ensureFeed(st, R).posts.push(p);
    return p;
  };
  const game = () => newTestGame(5);
  it('팀 글 댓글 세 줄에 뜻 id가 붙어 있다(문구를 다듬어도 사건이 사라지지 않음)', () => {
    expect(T.ids).toHaveLength(T.lines.length);
    expect(T.ids).toContain('team_search_jaeha');
    expect(JSON.stringify(LINK.events)).toContain(KEY);
  });
  it('최종 1개: 보이는 줄 0~1 · 조건은 끝까지 거짓', () => {
    const st = game();
    const p = teamPost(st, 1, st.day * 1440 + 100);
    for (const m of [100, 101, 130, 400, 1400]) {
      st.minute = m;
      expect(visibleLines(p, st.day * 1440 + st.minute, R).length).toBeLessThanOrEqual(1);
      expect(lkTest(st, R, KEY)).toBe(false);
    }
    st.day += 5; // 며칠 뒤에도
    expect(lkTest(st, R, KEY)).toBe(false);
  });
  it('댓글이 충분하면: 공개 직후엔 거짓, 세 번째 줄이 실제로 보이는 때부터 참(PULSE 화면과 같은 기준)', () => {
    const st = game();
    st.minute = 100;
    const at = st.day * 1440 + 100;
    teamPost(st, 40, at);
    expect(lkTest(st, R, KEY)).toBe(false); // 공개 직후(보이는 댓글 0)
    let flipped = -1;
    for (let m = 101; m < 1440; m += 5) {
      st.minute = m;
      const lines = pulseView(st, R).find((p) => p.id === 'pt')!.lines;
      const open = lkTest(st, R, KEY);
      expect(open).toBe(lines.length >= 3 && lines[2] === T.lines[2]); // 화면에 세 번째 줄이 있을 때만 참
      if (open && flipped < 0) flipped = m;
    }
    expect(flipped).toBeGreaterThan(100);
  });
  it('예전 글귀 방식 인자도 보이는 줄만 읽음', () => {
    const st = game();
    st.minute = 100;
    teamPost(st, 40, st.day * 1440 + 100);
    expect(lkTest(st, R, 'feedline:재하 검색하다')).toBe(false);
    st.minute = 1000;
    expect(lkTest(st, R, 'feedline:재하 검색하다')).toBe(true);
  });
  it('실제 합동 연습 성공 글: 팀 글에 뜻 id가 따라붙고, 글이 없어도 사건 판정은 오류 없이 돈다', () => {
    const st = game();
    ensureFeed(st, R);
    expect(() => lkSync(st, R)).not.toThrow(); // 글 없음(도하의 기본 업무는 글과 무관)
    expect(st.link?.ev.ep02).toBeUndefined();
    const ids = st.members.map((m) => m.id);
    feedOnTask(st, R, { order: { uid: 'u', task: 'train_team4', approach: 'order', members: ids, minutes: 180 }, def: { id: 'train_team4', name: '합동 연습(네 명)', area: '실력' }, roll: { target: 50, roll: 10, grade: 'success', skill: null }, event: { id: 'd:t4:1' } } as unknown as TaskResult);
    const p = st.feed!.posts.find((x) => x.signal?.startsWith('team:'));
    expect(p?.lineIds).toEqual(T.ids);
    expect(p?.sigId).toBe(p?.signal);
  });
});

describe('P1 · 검수 시한과 바로가기', () => {
  const draftGame = (seed = 9) => {
    const st = newTestGame(seed);
    for (let i = 0; i < 12 && !openTasks(st).some((t) => t.kind === 'draft'); i++) day(st);
    return st;
  };
  it('카드가 시한(DAY n 밤)을 알려 주고, 정말 그 밤에 원문으로 올라간다', () => {
    const st = draftGame();
    const t = openTasks(st).find((x) => x.kind === 'draft')!;
    const v = tasksView(st).find((x) => x.uid === t.uid)!;
    expect(v.deadlineDay).toBe(t.day);
    expect(feedUi.review.deadline).toContain('{날}');
    while (st.day < t.day) {
      expect(st.feed!.tasks.find((x) => x.uid === t.uid)!.status).toBe('open'); // 시한 전엔 그대로
      day(st);
    }
    const left = () => st.feed!.tasks.find((x) => x.uid === t.uid)!;
    expect(left().status).toBe('open');
    st.phase = 'night'; act.endDay(st); // 시한 날 밤
    expect(left().status).toBe('done');
    expect(left().auto).toBe(true);
    expect(left().chosen).toBe('ok');
  });
  it('검수 요청 메일: 열린 건은 바로가기 대상, 처리 뒤엔 결과 · 메일 읽음과 승인은 따로', () => {
    const st = draftGame();
    const t = openTasks(st).find((x) => x.kind === 'draft')!;
    const mail = st.inbox.find((m) => m.id === `feed:${t.uid}`)!;
    expect(mail.text).toContain('브리핑'); // 탭 이름이 지금 이름과 같음
    expect(mail.text).not.toContain('소식 ›');
    expect(reviewMail(st, mail)).toMatchObject({ uid: t.uid, open: true, result: null });
    mail.read = true; // 메일을 읽는다고 승인되진 않음
    expect(openTasks(st).some((x) => x.uid === t.uid)).toBe(true);
    expect(act.feed.review(st, t.uid, 'fix')).toBeNull();
    expect(reviewMail(st, mail)).toMatchObject({ open: false, result: 'fix' });
    expect(mailMeta(st, mail).answer).toBeNull(); // 새 알림 · 답 필요 칩을 늘리지 않음
  });
  it('메일이 검수가 아니면 null · 시한이 지나 자동 게시되면 결과는 auto', () => {
    const st = draftGame();
    const t = openTasks(st).find((x) => x.kind === 'draft')!;
    expect(reviewMail(st, { id: 'x', day: 0, minute: 0, channel: 'mail', from: 'system', to: 'manager', text: '', read: false })).toBeNull();
    while (openTasks(st).some((x) => x.uid === t.uid)) day(st);
    expect(reviewMail(st, st.inbox.find((m) => m.id === `feed:${t.uid}`)!)).toMatchObject({ open: false, result: 'auto' });
  });
  it('화면 글(feed-ui)은 _todo codex · 숨김 값 낱말이 없음', () => {
    expect((feedUi.review as { _todo?: string })._todo).toBe('codex');
    expect(JSON.stringify(feedUi.review)).not.toMatch(/케미|라포|가드|콤비|크랙|충성|기질|화법|포텐/);
  });
});
