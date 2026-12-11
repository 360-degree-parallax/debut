// 멤버 프로필 놀이(DEC-092): 달력 날짜 · 생일 사건(한 해 한 번 · 잊으면 기억) · 팬 생카 · 선물 반응 · 알아낸 좋아함/싫어함(저장 · 불러오기)
// · 채팅 힌트로 알아내기 · 취미 끼움 칸 · 프로필 화면 값에 숨김 값이 없음.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import {
  birthdayMorning, birthdaysToday, dateOf, discoverFromChat, giftBlock, giveGift, knownOf, profileView, profileVars,
} from '../src/core/bonds';
import { CHAT, ensureChat, type Tpl } from '../src/core/chat';
import type { ChatThread } from '../src/core/chat-model';
import type { GameState } from '../src/core/model';
import { PROFILES, profileOf } from '../src/core/profile';
import { deserialize, serialize } from '../src/core/save';
import { render } from '../src/text/josa';
import { act, newTestGame } from '../src/game';

/** 그 해(0) 안에서 월 · 일이 되는 게임 날. */
function dayOf(month: number, date: number, year = 0): number {
  for (let d = 0; d < R.profile.calendar.yearDays; d++) {
    const x = dateOf(d, R);
    if (x.month === month && x.date === date) return d + year * R.profile.calendar.yearDays;
  }
  throw new Error('그 날짜 없음');
}
/** 밤으로 놓고 하루를 넘김(act.endDay = 아침 브리핑 · 생일 · 손패 · 채팅). */
function toMorningOf(st: GameState, day: number) {
  st.day = day - 1;
  st.phase = 'night';
  act.endDay(st);
}

describe('달력(가안: 0일째 = 1월 1일, 한 해 364일)', () => {
  it('날짜 계산', () => {
    expect(dateOf(0, R)).toEqual({ year: 0, month: 1, date: 1 });
    expect(dateOf(72, R)).toEqual({ year: 0, month: 3, date: 14 });
    expect(dateOf(363, R)).toEqual({ year: 0, month: 12, date: 30 });
    expect(dateOf(364, R)).toEqual({ year: 1, month: 1, date: 1 });
  });
  it('24인 생일이 모두 달력에 나온다(건너뛰는 12-31 생일 없음)', () => {
    for (const p of PROFILES) {
      const [m, d] = p.birthday!.split('-').map(Number) as [number, number];
      expect(() => dayOf(m, d), p.id).not.toThrow();
    }
  });
});

describe('생일 사건', () => {
  it('생일 아침에 단톡 사건 + 브리핑 한 줄, 같은 해엔 한 번, 다음 해에 다시', () => {
    const st = newTestGame(7);
    const bday = dayOf(4, 17); // T06
    toMorningOf(st, bday);
    expect(birthdaysToday(st, R)).toEqual(['T06']);
    const open = st.incidents.filter((i) => i.id === 'birthday');
    expect(open).toHaveLength(1);
    expect(open[0]!.members).toEqual(['T06']);
    expect(st.briefing[0]).toContain('4월 17일');
    expect(st.briefing[0]).toContain(st.members.find((m) => m.id === 'T06')!.name);
    expect(st.inbox.some((m) => m.incident === open[0]!.uid && m.channel === 'group')).toBe(true);
    // 같은 날 또 불러도 다시 안 열림
    expect(birthdayMorning(st, R)).toEqual([]);
    expect(st.incidents.filter((i) => i.id === 'birthday')).toHaveLength(1);
    // 생일이 아닌 날은 안 열림
    toMorningOf(st, bday + 1);
    expect(st.incidents.filter((i) => i.id === 'birthday')).toHaveLength(1);
    // 다음 해 같은 날
    toMorningOf(st, dayOf(4, 17, 1));
    expect(st.incidents.filter((i) => i.id === 'birthday')).toHaveLength(2);
  });
  it('못 챙기면 생일_잊음 기억 · 깜짝 파티면 생일_챙김', () => {
    const st = newTestGame(8);
    toMorningOf(st, dayOf(4, 17));
    const inc = st.incidents.find((i) => i.id === 'birthday')!;
    act.choose(st, inc.uid, 'later');
    expect(st.memories.some((m) => m.owner === 'T06' && m.tag === '생일_잊음')).toBe(true);
    const st2 = newTestGame(8);
    toMorningOf(st2, dayOf(12, 24)); // T07
    const inc2 = st2.incidents.find((i) => i.id === 'birthday')!;
    const bal = st2.company.balance;
    act.choose(st2, inc2.uid, 'party');
    expect(st2.memories.some((m) => m.owner === 'T07' && m.tag === '생일_챙김')).toBe(true);
    expect(st2.company.balance).toBeLessThan(bal);
  });
  it('시한이 지나면 「바빠서 못 챙김」으로 지나가고 기억이 남음', () => {
    const st = newTestGame(9);
    toMorningOf(st, dayOf(6, 21)); // T03
    toMorningOf(st, dayOf(6, 21) + 1); // 밤 정산에서 시한 지남
    const inc = st.incidents.find((i) => i.id === 'birthday')!;
    expect(inc.status).toBe('expired');
    expect(inc.chosen).toBe('later');
    expect(st.memories.some((m) => m.owner === 'T03' && m.tag === '생일_잊음')).toBe(true);
  });
  it('데뷔 뒤면 팬 생일 카페: BUZZ 글 + 팬 PULSE 글', () => {
    const st = newTestGame(10); // 빠른 시작 = 이미 데뷔한 팀
    toMorningOf(st, dayOf(4, 17));
    const name = st.members.find((m) => m.id === 'T06')!.name;
    expect(st.feed!.signals.some((x) => x.kind === 'birthday' && x.members[0] === 'T06')).toBe(true);
    expect(st.feed!.buzz.some((b) => b.title.includes(name) && b.title.includes('생일'))).toBe(true);
    expect(st.feed!.posts.some((p) => p.kind === 'fan' && p.text.includes(name) && p.photo?.includes('생일'))).toBe(true);
  });
});

describe('선물 · 알아낸 좋아함/싫어함', () => {
  it('좋아함 +1 → 라포 ↑ · 알아냄, 싫어함 −1 → 라포 ↓ · 알아냄, 그 밖 0 → 못 알아냄', () => {
    const st = newTestGame(11);
    const r0 = st.rel.mgr['T06']!.rapport;
    const bal = st.company.balance;
    const r = giveGift(st, 'T06', '운동화', R);
    expect(typeof r).toBe('object');
    if (typeof r === 'string') return;
    expect(r.r).toBe(1);
    expect(r.learned).toContain('운동화');
    expect(st.rel.mgr['T06']!.rapport).toBeGreaterThan(r0);
    expect(st.company.balance).toBe(bal - R.profile.gift.cost);
    expect(knownOf(st, 'T06')).toEqual({ likes: ['운동화'], dislikes: [] });
    // 하루 한 번 · 같은 멤버는 며칠 뒤
    expect(giftBlock(st, 'T07', R)).toBe('오늘 다 씀');
    st.day += 1;
    expect(giftBlock(st, 'T06', R)).toBe('며칠 뒤');
    const r1 = st.rel.mgr['T07']!.rapport;
    const d = giveGift(st, 'T07', '매운 음식', R);
    if (typeof d === 'string') throw new Error(d);
    expect(d.r).toBe(-1);
    expect(st.rel.mgr['T07']!.rapport).toBeLessThan(r1);
    expect(knownOf(st, 'T07').dislikes).toEqual(['매운 음식']);
    st.day += 1;
    const n = giveGift(st, 'T03', '책', R);
    if (typeof n === 'string') throw new Error(n);
    expect(n.r).toBe(0);
    expect(knownOf(st, 'T03')).toEqual({ likes: [], dislikes: [] });
    expect(giveGift(st, 'T03', '없는 것', R)).toBe('없는 선물');
  });
  it('잔고가 모자라면 못 줌', () => {
    const st = newTestGame(12);
    st.company.balance = R.profile.gift.cost - 1;
    expect(giveGift(st, 'T06', '운동화', R)).toBe('잔고');
  });
  it('알아낸 것은 저장 · 불러오기 뒤에도 남고 프로필에 보임(판 번호 그대로)', () => {
    const st = newTestGame(13);
    act.gift(st, 'T06', '운동화');
    const back = deserialize(serialize(st));
    expect(back.version).toBe(st.version);
    expect(knownOf(back, 'T06').likes).toEqual(['운동화']);
    expect(profileView(back, 'T06')!.likes).toEqual(['운동화']);
    // 옛 저장(칸 없음)도 그대로 읽힘
    const old = JSON.parse(serialize(st));
    delete old.bonds; delete old.naming;
    const o = deserialize(JSON.stringify(old));
    expect(knownOf(o, 'T06')).toEqual({ likes: [], dislikes: [] });
    expect(profileView(o, 'T06')!.likes).toEqual([]);
  });
  it('채팅 힌트(lk_ · dk_)를 읽으면 알아냄 — 아직 모르는 것부터 힌트', () => {
    const st = newTestGame(14);
    const ch = ensureChat(st);
    const v = profileVars(st, 'T06');
    expect(v['좋아함']).toBe('운동화');
    const mk = (tpl: string, vars: Record<string, string>): ChatThread => ({
      id: `t-${tpl}`, kind: 'member', room: 'T06', tpl, members: ['T06'], at: st.day * 1440, lines: [{ at: st.day * 1440, from: 'T06', text: '…' }],
      turn: -1, status: 'read', read: false, chosen: [], vars,
    });
    ch.threads.push(mk('lk_like', { 좋아함: v['좋아함']! }), mk('dk_dislike', { 싫어함: v['싫어함']! }));
    expect(discoverFromChat(st)).toEqual([]); // 안 읽으면 모름
    const lines = act.chat.read(st, 'T06');
    expect(lines).toHaveLength(2);
    expect(knownOf(st, 'T06')).toEqual({ likes: ['운동화'], dislikes: ['인형'] });
    expect(profileVars(st, 'T06')['좋아함']).toBe('영양제'); // 다음 힌트는 아직 모르는 것
  });
});

describe('취미 · 특기 · 고향 끼움 칸(채팅 틀)', () => {
  const NEW = ['lf_hobby', 'lf_hobby_photo', 'lf_specialty', 'lf_home_food', 'lk_like', 'dk_dislike', 'mem_bday_forgot'];
  it('새 틀의 모든 말투 · 답이 24인 누구로도 빈 칸 없이 채워진다', () => {
    const tpls = NEW.map((id) => CHAT.templates.find((t) => t.id === id)) as Tpl[];
    for (const t of tpls) expect(t, 'template').toBeTruthy();
    for (const p of PROFILES) {
      const st = newTestGame(1);
      const vars = { 이름: '테스트', 그룹: '그룹', 회사: '회사', ...profileVars(st, p.id) };
      for (const t of tpls) {
        const texts = [...Object.values(t.open as Record<string, string>), ...(t.turns ?? []).flatMap((x) => x.replies.flatMap((r) => [r.label, ...Object.values((r.say ?? {}) as Record<string, string>)]))];
        for (const x of texts) {
          const out = render(x, vars);
          expect(out, `${p.id} ${t.id}: ${x}`).not.toBeNull();
          expect(out!, `${p.id} ${t.id}`).not.toMatch(/[{}0-9]/);
        }
      }
    }
  });
  it('취미 칸은 그 멤버의 취미 중 하나', () => {
    const st = newTestGame(2);
    for (const m of st.members) expect(profileOf(m.id)!.hobbies).toContain(profileVars(st, m.id)['취미']);
  });
});

describe('프로필 화면 값: 숨김 값 없음', () => {
  const HIDDEN_KEYS = ['temper', 'speech', 'potential', 'sense', 'skills', 'rel', 'rapport', 'chemi', 'guard', 'heart', 'loyal', 'state', 'ceiling'];
  const HIDDEN_WORDS = /말수|근성|기복|고집|격식|직설|표현|유희|라포|케미|가드|포텐|센스|로열|성향|undefined|NaN/;
  it('보이는 칸만 · 모르는 좋아함/싫어함은 안 나옴', () => {
    const st = newTestGame(20);
    for (const m of st.members) {
      const v = profileView(st, m.id)!;
      for (const k of Object.keys(v)) expect(HIDDEN_KEYS, k).not.toContain(k);
      const json = JSON.stringify(v);
      expect(json).not.toMatch(HIDDEN_WORDS);
      const p = profileOf(m.id)!;
      for (const t of [...p.likes, ...p.dislikes]) expect(json, `${m.id} ${t}`).not.toContain(`"${t}"`);
      expect(v.hobbies).toEqual(p.hobbies);
      expect(v.birthday).toMatch(/^\d+월 \d+일$/);
    }
    act.gift(st, 'T06', '운동화');
    const v = profileView(st, 'T06')!;
    expect(v.likes).toEqual(['운동화']);
    expect(JSON.stringify(v)).not.toContain('영양제');
    expect(profileView(st, 'T99')).toBeNull();
  });
});
