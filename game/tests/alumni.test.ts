// DEC-098: 떠난 멤버 근황 — 숨은 갈 길 · 소식 간격 · LINK 톡 · 목표 장부 「거쳐 간 사람」 · 저장.
import { describe, expect, it } from 'vitest';
import { ALUMNI_TEXT, ensureAlumni, noteAlumni, pathWeights, type AlumniRules } from '../src/core/alumni';
import { alumniNews, alumniNight, alumniView, devAlumni } from '../src/core/alumni-night';
import { replyChat, roomName, threadOptions } from '../src/core/chat';
import { RULES, TEST_FIXTURE as F, type Rules } from '../src/core/config';
import { exitMoney, exitTalk } from '../src/core/exit';
import { lifeNight } from '../src/core/life-night';
import { SAVE_VERSION, type GameState, type Member } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { ensureFeed, pulseView } from '../src/core/feed';
import { act, newStoryGame } from '../src/game';

const R = RULES;
const HIDDEN = /라포|가드|크랙|콤비|배틀|로열|케미|기질|화법|포텐|말수|근성|기복|고집|멘탈|의욕|체력|숨김|warm|met|solo|actor|retire|rival/;
const REAL = /BTS|블랙핑크|뉴진스|아이브|에스파|세븐틴|트와이스|엑소|빅뱅|소녀시대|레드벨벳|르세라핌|NCT|SM|YG|JYP|하이브|멜론|엠카|뮤직뱅크|인기가요/;
const withAlumni = (f: (a: AlumniRules) => void): Rules => {
  const RR = structuredClone(R) as Rules;
  f(RR.alumni);
  return RR;
};

/** 창업 판: 셀렉에서 5명 고름 → 3명은 떠남(셀렉에서 안 뽑음). 기능은 모두 엶. */
function selected(seed = 7): GameState {
  const st = newStoryGame(seed, 'select');
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) act.togglePick(st, c.member.id);
  expect(act.confirmTeam(st)).toBeNull();
  act.skipTips(st);
  return st;
}
/** 날짜만 넘기며 근황 밤만 돌림(다른 엔진은 안 건드림). */
function nights(st: GameState, n: number, RR: Rules = R) {
  for (let i = 0; i < n; i++) { alumniNight(st, RR); st.day++; }
}
const newsDays = (st: GameState, id: string) => st.inbox.filter((m) => m.id.startsWith(`alumni:${id}:`)).map((m) => m.day);

describe('떠난 사람 기록 · 숨은 갈 길', () => {
  it('셀렉에서 안 뽑은 3명이 기록되고, 첫 소식 전엔 길이 안 보임', () => {
    const st = selected();
    const a = st.alumni!;
    expect(a.people).toHaveLength(3);
    expect(a.people.every((p) => p.why === 'select' && p.met.length === R.opening.debutTeamSize)).toBe(true);
    const v = alumniView(st);
    expect(v.rows).toHaveLength(3);
    expect(v.rows.every((r) => r.now === ALUMNI_TEXT.none && !r.seen)).toBe(true);
    const shown = JSON.stringify(v);
    for (const label of Object.values(ALUMNI_TEXT.path)) expect(shown).not.toContain(label);
  });

  it('무게는 숨김 값에서: 실력 높음 → 솔로, 멘탈 · 의욕 바닥 → 은퇴, 라포 낮음 · 가드 높음 → 라이벌', () => {
    const st = newGame(7, F.memberIds, R, F);
    const m = structuredClone(st.members[0]!) as Member;
    for (const k of ['vocal', 'dance', 'rap'] as const) m.skills[k] = 95;
    m.skills.variety = 40; m.skills.allure = 50; m.temper.talk = 50; m.temper.stubborn = 50;
    m.state = { stamina: 70, mental: 70, motivation: 70 };
    let w = pathWeights(st, m, 'exit', R, { rapport: 60, guard: 40 });
    expect(w.solo).toBeGreaterThan(Math.max(w.actor, w.retire, w.rival));
    for (const k of ['vocal', 'dance', 'rap'] as const) m.skills[k] = 40;
    m.state = { stamina: 40, mental: 5, motivation: 5 };
    w = pathWeights(st, m, 'exit', R, { rapport: 60, guard: 40 });
    expect(w.retire).toBeGreaterThan(Math.max(w.actor, w.solo, w.rival));
    m.state = { stamina: 70, mental: 60, motivation: 60 };
    w = pathWeights(st, m, 'exit', R, { rapport: 10, guard: 90 });
    expect(w.rival).toBeGreaterThan(Math.max(w.actor, w.solo, w.retire));
  });

  it('탈퇴로 나가면 「탈퇴」로 기록, 함께 지낸 멤버 = 남은 멤버', () => {
    const RR = structuredClone(R) as Rules;
    RR.life.exit.talk = { ...RR.life.exit.talk, fit: 0, near: 0, wrong: 0, perAptPoint: 0, perMindLevel: 0 };
    const st = newGame(7, F.memberIds, RR, F);
    st.company.debutDay = 0;
    st.opening = { stage: 'done', pools: { street: [], audition: [], released: [] }, offers: [], joined: {}, skipTips: true, step: 0, extensions: 0 };
    const id = st.members[2]!.id;
    for (let i = 0; i <= RR.life.exit.days; i++) {
      const m = st.members.find((x) => x.id === id)!;
      m.state.motivation = 10; m.state.mental = 15; st.rel.mgr[id]!.rapport = 30;
      lifeNight(st, RR); st.day++;
    }
    exitTalk(st, 'dream', RR);
    expect(exitMoney(st, 'let', RR)).toBeNull();
    const p = st.alumni!.people.find((x) => x.id === id)!;
    expect(p.why).toBe('exit');
    expect(p.warm).toBe(false);
    expect(p.met.sort()).toEqual(st.members.map((m) => m.id).sort());
  });
});

describe('소식 간격(가안)', () => {
  it('첫 소식은 떠난 뒤 30~60일, 그다음은 60~120일마다(하루 한 명씩이라 며칠 밀릴 수 있음)', () => {
    for (const seed of [3, 7, 11]) {
      const st = selected(seed);
      const left = st.day;
      nights(st, 420);
      const T = R.alumni.timing;
      const slack = st.alumni!.people.length; // perDayMax 1 → 같은 날 몰리면 하루씩 밀림
      for (const p of st.alumni!.people) {
        const days = newsDays(st, p.id);
        expect(days.length, `${seed} ${p.id}`).toBeGreaterThanOrEqual(3);
        expect(days[0]! - left).toBeGreaterThanOrEqual(T.firstNews[0]);
        expect(days[0]! - left).toBeLessThanOrEqual(T.firstNews[1] + slack);
        for (let i = 1; i < days.length; i++) {
          expect(days[i]! - days[i - 1]!).toBeGreaterThanOrEqual(T.every[0]);
          expect(days[i]! - days[i - 1]!).toBeLessThanOrEqual(T.every[1] + slack);
        }
      }
      const perDay = new Map<number, number>();
      for (const m of st.inbox.filter((x) => x.id.startsWith('alumni:'))) perDay.set(m.day, (perDay.get(m.day) ?? 0) + 1);
      expect(Math.max(...perDay.values())).toBeLessThanOrEqual(T.perDayMax);
    }
  });

  it('소식 = 기사 + PULSE(팬 계정이 퍼 옴) + BUZZ, 첫 소식 뒤 장부에 지금 길이 보임', () => {
    const st = selected();
    const p = st.alumni!.people[0]!;
    const posts = st.feed?.posts.length ?? 0, buzz = st.feed?.buzz.length ?? 0;
    alumniNews(st, R, p);
    expect(st.inbox.some((m) => m.channel === 'news' && m.text.includes(p.name))).toBe(true);
    expect(st.feed!.posts.length).toBeGreaterThan(posts);
    expect(st.feed!.posts.at(-1)!.kind).toBe('fan');
    expect(st.feed!.buzz.length).toBeGreaterThanOrEqual(buzz);
    const row = alumniView(st).rows.find((r) => r.id === p.id)!;
    expect(row.seen).toBe(true);
    expect(row.now).not.toBe(ALUMNI_TEXT.none);
  });
});

describe('숨김 값이 새지 않음 · 실제 이름 없음', () => {
  it('장부 · 기사 · PULSE · BUZZ · 톡 글에 숨김 값 이름 · 갈 길 id가 없음', () => {
    const RR = withAlumni((a) => { a.link.chance = 1; a.link.globalGap = 0; a.link.minGap = 0; });
    for (const seed of [1, 2, 5, 9]) {
      const st = selected(seed);
      nights(st, 400, RR);
      const texts = [
        JSON.stringify(alumniView(st).rows.map((r) => [r.name, r.left, r.now])),
        ...st.inbox.filter((m) => m.id.startsWith('alumni:')).map((m) => m.text),
        ...pulseView(st, RR, 200).map((p) => [p.text, p.photo ?? '', ...p.lines].join(' ')),
        ...st.feed!.buzz.map((b) => b.title),
        ...st.chat!.threads.filter((t) => t.room.startsWith('alumni:')).flatMap((t) => [...t.lines.map((l) => l.text), ...threadOptions(st, t).map((o) => o.label)]),
      ];
      for (const t of texts) {
        expect(t, t).not.toMatch(HIDDEN);
        expect(t, t).not.toMatch(REAL);
        expect(t, t).not.toMatch(/\{[^}]*\}/); // 빈 칸이 남지 않음
      }
    }
  });
});

describe('LINK 톡(바깥 인물)', () => {
  it('다음 날 도착 · 답 셋(그리움 · 자극 · 읽기만) · 자극은 함께 지낸 멤버 의욕 +', () => {
    const RR = withAlumni((a) => { a.link.chance = 1; });
    const st = selected();
    const p = st.alumni!.people[0]!;
    alumniNews(st, RR, p);
    const t = st.chat!.threads.find((x) => x.room === `alumni:${p.id}`)!;
    expect(t).toBeTruthy();
    expect(t.kind).toBe('outsider');
    expect(Math.floor(t.at / 1440)).toBe(st.day + 1);
    expect(roomName(st, t.room)).toBe(p.name);
    expect(replyChat(st, t.id, 'spur', RR)).toBe(false); // 아직 안 옴
    st.day += 1; st.minute = 900;
    const opts = threadOptions(st, t).map((o) => o.id);
    expect(opts).toEqual(['miss', 'spur', 'line']);
    const before = st.members.map((m) => m.state.motivation);
    expect(replyChat(st, t.id, 'spur', RR)).toBe(true);
    st.members.forEach((m, i) => expect(m.state.motivation).toBeGreaterThan(before[i]!));
    expect(t.status).toBe('done');
    expect(t.lines.filter((l) => l.kind !== 'result').at(-1)!.from).toBe(t.room);
  });

  it('간격: 같은 사람 minGap · 전체 globalGap 안에는 다시 안 옴, 함께 지낸 멤버가 없으면 안 옴', () => {
    const RR = withAlumni((a) => { a.link.chance = 1; });
    const st = selected();
    const [p, q] = st.alumni!.people;
    alumniNews(st, RR, p!);
    alumniNews(st, RR, q!); // 같은 날: 전체 간격 안
    alumniNews(st, RR, p!);
    expect(st.chat!.threads.filter((t) => t.room.startsWith('alumni:'))).toHaveLength(1);
    st.day += RR.alumni.link.globalGap;
    q!.met = [];
    alumniNews(st, RR, q!);
    expect(st.chat!.threads.filter((t) => t.room.startsWith('alumni:'))).toHaveLength(1);
  });

  it('보통 값(가안)에서는 드묾: 1년에 사람마다 한두 통 이하', () => {
    const st = selected(13);
    nights(st, 364);
    const n = st.chat?.threads.filter((t) => t.room.startsWith('alumni:')).length ?? 0;
    expect(n).toBeLessThanOrEqual(st.alumni!.people.length * 2);
  });
});

describe('라이벌 회사와 이어짐', () => {
  it('라이벌 그룹 명단에 있으면 라이벌 길 · 데뷔 뒤엔 그 그룹 이름이 장부에', () => {
    const st = selected();
    const p = st.alumni!.people[0]!;
    ensureFeed(st, R).rival = { name: '유리온실', members: [p.name], debuted: st.day, last: st.day };
    alumniNews(st, R, p);
    expect(p.path).toBe('rival');
    expect(p.group).toBe('유리온실');
    expect(alumniView(st).rows.find((r) => r.id === p.id)!.now).toContain('유리온실');
    expect(st.inbox.at(-1)!.text).toContain('유리온실');
  });
});

describe('저장', () => {
  it('저장 · 불러오기 뒤에도 같은 소식 날짜 · 판 번호 7', () => {
    const st = selected();
    nights(st, 70);
    const back = deserialize(serialize(st));
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.alumni).toEqual(st.alumni);
    nights(st, 200); nights(back, 200);
    expect(back.inbox.filter((m) => m.id.startsWith('alumni:')).map((m) => m.id)).toEqual(st.inbox.filter((m) => m.id.startsWith('alumni:')).map((m) => m.id));
  });

  it('옛 저장(근황 칸 없음)도 다른 회사로 간 사람을 이어 받아 소식이 남', () => {
    const st = selected();
    delete st.alumni;
    const back = deserialize(serialize(st));
    nights(back, 130);
    expect(back.alumni!.people).toHaveLength(3);
    expect(back.inbox.some((m) => m.id.startsWith('alumni:'))).toBe(true);
  });

  it('개발자 시험: 떠난 사람이 없어도 한 명 만들고 소식 + 톡을 지금', () => {
    const st = newGame(7, F.memberIds, R, F);
    st.company.debutDay = 0;
    devAlumni(st, R);
    const a = ensureAlumni(st);
    expect(a.people).toHaveLength(1);
    expect(st.inbox.some((m) => m.id.startsWith('alumni:'))).toBe(true);
    const t = st.chat?.threads.find((x) => x.room.startsWith('alumni:'));
    expect(t && t.at <= st.day * 1440 + st.minute).toBe(true);
    noteAlumni(st, R, [{ id: a.people[0]!.id, name: 'x' }], 'miss', []); // 같은 id는 한 번만
    expect(a.people).toHaveLength(1);
  });
});
