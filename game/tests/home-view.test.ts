// 홈 A 화면 값(home-view.ts): 실제 게임 상태만 읽고, 시안 예시값 · 숨김 값 이름을 내지 않는다.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { ensureHand } from '../src/core/hand';
import { draft, offerList } from '../src/core/studio';
import { taskMinutes } from '../src/core/tasks';
import type { GameState } from '../src/core/model';
import { HT, ctaLabel, homeHero, homeNews, nextIncident, resView, slotsFromJobs, slotsFromPlans, stampOf } from '../src/ui/home-view';
import type { SlotPlan } from '../src/core/hand';

function setup(day = 7, seed = 3) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
  s.incidents = []; s.inbox = [];
  return s;
}
const mail = (s: GameState, id: string, over: Record<string, unknown> = {}) => {
  s.inbox.push({ id, from: s.members[0]!.id, channel: 'mail', text: '안녕하세요. 두 번째 문장.', day: s.day, minute: 540, read: false, ...over } as never);
};

describe('stampOf: 소식 시각 글', () => {
  it('오늘은 시각, 어제는 「어제」, 그 전은 DAY n', () => {
    const s = setup(7);
    expect(stampOf(s, 7 * 1440 + 8 * 60 + 12)).toBe('08:12');
    expect(stampOf(s, 6 * 1440 + 100)).toBe(HT.news.yesterday);
    expect(stampOf(s, 3 * 1440)).toBe('DAY 4');
  });
});

describe('resView: 윗줄 재화는 실제 상태', () => {
  it('팬 · 자금이 상태 값 그대로, 기력 칸 없음', () => {
    const s = setup(7);
    s.group.fandom = 1234.6; s.company.balance = 5_000_000;
    const r = resView(s, R);
    expect(r.fans).toBe(1235);
    expect(r.balance).toBe(5_000_000);
    expect('energy' in r).toBe(false);
  });
});

describe('오늘의 일정 세 칸', () => {
  it('일정이 없으면 오전 · 오후 · 저녁 모두 비고, 버튼은 「오늘 일정 시작」', () => {
    const s = setup(7);
    const slots = slotsFromJobs(s, R, [], taskMinutes);
    expect(slots.map((x) => x.slot)).toEqual(['am', 'pm','eve']);
    expect(slots.every((x) => x.title === null)).toBe(true);
    expect(ctaLabel(slots)).toBe(HT.sched.startDay);
  });
  it('주간표의 오늘 일정이 오전 칸부터 채워지고 버튼이 「오전 일정 시작」', () => {
    const s = setup(7);
    const w = draft(s, R);
    const o = offerList(s, R)[0];
    if (!o) return; // 이 판에 들어온 제안이 없으면 건너뜀(제안 수는 판마다 다름)
    const slots = slotsFromJobs(s, R, [o.job], taskMinutes);
    expect(slots[0]!.title).not.toBeNull();
    expect(slots[0]!.ids.length).toBeGreaterThan(0);
    expect(ctaLabel(slots)).toBe(HT.sched.startAm);
    void w;
  });
});

describe('대표 사건', () => {
  it('열린 급하지 않은 사건이 있으면 마감이 가까운 것이 대표', () => {
    const s = setup(7);
    s.incidents.push({ uid: 'i1', id: 'x', status: 'open', blocking: false, deadline: s.day * 1440 + 900, members: [] } as never, { uid: 'i2', id: 'y', status: 'open', blocking: false, deadline: s.day * 1440 + 700, members: [] } as never, { uid: 'i3', id: 'z', status: 'open', blocking: true, deadline: s.day * 1440 + 100, members: [] } as never);
    expect(nextIncident(s)?.uid).toBe('i2'); // 급한(창이 따로 뜨는) 사건은 홈 대표에서 뺌
  });
  it('사건도 제안도 없고 일정도 없으면 목표를 보여 주고 가짜 알림을 만들지 않음', () => {
    const s = setup(7);
    const slots = slotsFromJobs(s, R, [], taskMinutes);
    const offers = offerList(s, R);
    const h = homeHero(s, R, offers.map((o) => o.job.card ?? ''), slots);
    expect(['goal', 'next']).toContain(h.kind);
    expect(h.net).toBeNull();
    expect(h.job).toBeUndefined();
  });
  it('이미 일정에 넣은 제안은 대표가 되지 않음(수락 중복 방지)', () => {
    const s = setup(7);
    const offers = offerList(s, R);
    const slots = slotsFromJobs(s, R, [], taskMinutes);
    const h0 = homeHero(s, R, [], slots);
    if (h0.kind === 'offer') {
      const h1 = homeHero(s, R, [h0.job!.card ?? ''], slots);
      expect(h1.key).not.toBe(h0.key);
    } else expect(offers.length).toBe(0);
  });
});

describe('도착한 소식', () => {
  it('안 읽은 메일은 올라오고 읽은 메일은 빠짐', () => {
    const s = setup(7);
    mail(s, 'm1'); mail(s, 'm2', { read: true });
    const n = homeNews(s, R, {}, []);
    expect(n.map((x) => x.msg)).toContain('m1');
    expect(n.map((x) => x.msg)).not.toContain('m2');
    expect(n.find((x) => x.msg === 'm1')!.preview.endsWith('.')).toBe(true); // 미리보기는 첫 문장
  });
  it('대표 사건과 같은 메일은 소식에서 뺌(중복 노출 없음)', () => {
    const s = setup(7);
    mail(s, 'm1'); mail(s, 'm3');
    const n = homeNews(s, R, { msg: 'm1' }, []);
    expect(n.map((x) => x.msg)).toEqual(['m3']);
  });
  it('최대 3건, 할 일 줄이 맨 위, 나머지는 최근 순', () => {
    const s = setup(7);
    mail(s, 'a', { minute: 100 }); mail(s, 'b', { minute: 300 }); mail(s, 'c', { minute: 200 }); mail(s, 'd', { minute: 50 });
    const n = homeNews(s, R, {}, [{ key: 'offer', text: '할 일' }]);
    expect(n).toHaveLength(3);
    expect(n[0]!.kind).toBe('todo');
    expect(n.slice(1).map((x) => x.msg)).toEqual(['b', 'c']);
  });
  it('소식이 없으면 빈 목록(가짜 소식 없음) · 읽음 상태를 바꾸지 않음', () => {
    const s = setup(7);
    mail(s, 'a');
    const before = JSON.stringify(s.inbox);
    homeNews(s, R, {}, []);
    expect(JSON.stringify(s.inbox)).toBe(before);
    s.inbox = [];
    expect(homeNews(s, R, {}, [])).toEqual([]);
  });
});

describe('홈 글: 숨김 값 이름이 없음', () => {
  it('data/home-a.json에 케미 · 라포 · 가드 · 기질 · 화법 · 포텐 · 콤비 · 크랙 · 충성 · 성공 확률이 없다', () => {
    expect(JSON.stringify(HT)).not.toMatch(/케미|라포|가드|기질|화법|포텐|콤비|크랙|충성|성공 ?확률/);
  });
});

describe('slotsFromPlans: 고정 일정 칸의 시각(활동기)', () => {
  const plan = (slot: 'am' | 'pm', kind: SlotPlan['kind']): SlotPlan => ({ slot, kind, locked: kind === 'fixed', order: { task: 'act_showcase', approach: 'go', members: [] }, preview: null, conflicts: [] } as unknown as SlotPlan);
  it('고정 일정은 그 일정 글의 시각(머리 띠와 같은 값), 아니면 칸 시작 시각', () => {
    const s = setup(7);
    s.hand!.slots.am = { type: 'fixed', task: 'act_showcase', approach: 'go', members: [], time: '09:00 쇼케이스 리허설', label: '쇼케이스 리허설' };
    s.hand!.slots.pm = { type: 'fixed', task: 'act_showcase', approach: 'go', members: [], time: '15:00 쇼케이스 본무대', label: '쇼케이스' };
    const rows = slotsFromPlans(s, R, [plan('am', 'fixed'), plan('pm', 'fixed')], () => '쇼케이스', () => []);
    expect(rows.map((r) => r.time)).toEqual(['09:00', '15:00']);
    s.hand!.slots.pm = null;
    const pmStart = R.dayStartMinute + R.hand.slotMinutes.am;
    const hh = `${String(Math.floor(pmStart / 60)).padStart(2, '0')}:${String(pmStart % 60).padStart(2, '0')}`;
    expect(slotsFromPlans(s, R, [plan('am', 'fixed'), plan('pm', 'card')], () => 'x', () => [])[1]!.time).toBe(hh);
  });
});
