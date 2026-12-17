// 효과음 지도: 클릭 규칙의 소리가 모두 있는 이름인지, 상태 변화 → 소리, 숨김 값은 소리를 내지 않는지.
import { describe, expect, it } from 'vitest';
import { newTestGame } from '../src/game';
import { SFX_NAMES } from '../src/ui/sfx';
import { CLICK_RULES, TEXT_RULES, sfxForClick } from '../src/ui/sfx-map';
import { sfxForChange, snapOf, type SfxSnap } from '../src/ui/sfx-watch';
import { momentSnapOf, momentsForChange } from '../src/ui/moment-watch';

/** 선택자 하나만 맞는 가짜 요소 */
const fake = (match: string, text = '') => ({ closest: (sel: string) => (sel === match ? ({ textContent: text, closest: () => null } as unknown as Element) : null), textContent: text }) as unknown as Element;

describe('클릭 규칙', () => {
  it('모든 규칙의 소리가 SFX_NAMES에 있음', () => {
    const names = SFX_NAMES as readonly string[];
    for (const [sel, n] of CLICK_RULES) { expect(sel.length).toBeGreaterThan(0); expect(names).toContain(n); }
    for (const [sel, re, n] of TEXT_RULES) { expect(sel.length).toBeGreaterThan(0); expect(re).toBeInstanceOf(RegExp); expect(names).toContain(n); }
  });
  it('잠김이 맨 위', () => {
    expect(CLICK_RULES[0]![1]).toBe('locked');
  });
  it('규칙마다 자기 선택자로 자기 소리를 냄(앞 규칙이 같은 선택자를 가로채지 않음)', () => {
    for (const [sel, n] of CLICK_RULES) {
      const got = sfxForClick(fake(sel));
      const first = CLICK_RULES.find(([s2]) => s2 === sel)![1];
      expect(got).toBe(first);
      expect(SFX_NAMES as readonly string[]).toContain(n);
    }
  });
  it('일정 칸 버튼: 넣기 · 빼기는 글자로 나눔', () => {
    expect(sfxForClick(fake('.wg-cta', '시간표에 넣기'))).toBe('slotPut');
    expect(sfxForClick(fake('.wg-cta', '일정 빼기'))).toBe('slotRemove');
  });
  it('이어 쓰기 · 기본: 일반 버튼은 tap, 버튼이 아니면 소리 없음, 이상한 값에도 안 던짐', () => {
    expect(sfxForClick(fake('button, [role="button"], summary'))).toBe('tap');
    expect(sfxForClick(fake('nothing'))).toBeNull();
    expect(sfxForClick(null)).toBeNull();
    expect(sfxForClick({} as Element)).toBeNull();
  });
  it('비주얼노벨 조작: 이전 = back · 건너뛰기 = whoosh · 기록 · 수첩 = open', () => {
    const rule = (sel: string) => CLICK_RULES.find(([s2]) => s2 === sel)?.[1];
    expect(rule('.vn-prev')).toBe('back');
    expect(rule('.vn-skip')).toBe('whoosh');
    expect(rule('.vn-log, .vn-book, .sl-leaf')).toBe('open');
  });
  it('결과 · 이야기 전용 소리는 일반 클릭에 매기지 않음', () => {
    const used = new Set<string>([...CLICK_RULES.map((r) => r[1]), ...TEXT_RULES.map((r) => r[2]), 'tap']);
    for (const n of ['heartbeat', 'moment', 'great', 'fail', 'success']) expect(used.has(n)).toBe(false);
  });
});

describe('상태 변화 → 소리', () => {
  const base = (): SfxSnap => snapOf(newTestGame());
  const clone = (x: SfxSnap): SfxSnap => JSON.parse(JSON.stringify(x));
  const firstId = (x: SfxSnap) => Object.keys(x.members)[0]!;

  it('첫 모습은 소리 없음 · 같으면 없음 · 날이 거꾸로 가면(불러오기) 없음', () => {
    const a = base();
    expect(sfxForChange(null, a)).toBeNull();
    expect(sfxForChange(undefined, a)).toBeNull();
    expect(sfxForChange(a, clone(a))).toBeNull();
    const b = clone(a); b.day = a.day + 5;
    expect(sfxForChange(b, a)).toBeNull();
  });
  it('하루 · 주 · 밤', () => {
    const a = base();
    const d = clone(a); d.day += 1; d.weekday = 3;
    expect(sfxForChange(a, d)).toBe('dayStart');
    const w = clone(a); w.day += 1; w.weekday = 0;
    expect(sfxForChange(a, w)).toBe('weekStart');
    const n = clone(a); n.phase = 'night';
    expect(sfxForChange({ ...a, phase: 'queue' }, n)).toBe('dayEnd');
    expect(sfxForChange(n, clone(n))).toBeNull();
  });
  it('등급 · 데뷔 · 단계 · 열림 · 목표', () => {
    const a = clone(base()); a.tier = 0; a.debuted = false; a.levels = 3; a.linkOpen = false; a.goals = 0;
    expect(sfxForChange(a, { ...a, tier: 1 })).toBe('rankUp');
    expect(sfxForChange(a, { ...a, tier: -1 })).toBeNull();
    expect(sfxForChange(a, { ...a, debuted: true })).toBe('trophy');
    expect(sfxForChange(a, { ...a, levels: 4 })).toBe('levelUp');
    expect(sfxForChange(a, { ...a, linkOpen: true })).toBe('unlock');
    expect(sfxForChange(a, { ...a, goals: 1 })).toBe('reward');
  });
  it('실력 · 컨디션', () => {
    const a = clone(base()); const id = firstId(a);
    const up = clone(a); up.members[id]!.skill += 2;
    expect(sfxForChange(a, up)).toBe('statUp');
    const small = clone(a); small.members[id]!.skill += 0.1;
    expect(sfxForChange(a, small)).toBeNull();
    const down = clone(a); down.members[id]!.skill -= 2;
    expect(sfxForChange(a, down)).toBe('statDown');
    const vit = clone(a); vit.members[id]!.vit[1] += 10;
    expect(sfxForChange(a, vit)).toBe('statUp');
  });
  it('관계: 호감도 · 신뢰도 오름 = relUp, 경계심 오름 = relDown, 경계심 내림 = relUp', () => {
    const a = clone(base()); const id = firstId(a);
    a.rel[id] = [50, 50, 50];
    expect(sfxForChange(a, { ...a, rel: { [id]: [55, 50, 50] } })).toBe('relUp');
    expect(sfxForChange(a, { ...a, rel: { [id]: [50, 56, 50] } })).toBe('relUp');
    expect(sfxForChange(a, { ...a, rel: { [id]: [50, 50, 45] } })).toBe('relUp');
    expect(sfxForChange(a, { ...a, rel: { [id]: [50, 50, 56] } })).toBe('relDown');
    expect(sfxForChange(a, { ...a, rel: { [id]: [44, 50, 50] } })).toBe('relDown');
    expect(sfxForChange(a, { ...a, rel: { [id]: [51, 50, 50] } })).toBeNull(); // 작은 변화
  });
  it('돈 · 주의 · 전화 · 톡', () => {
    const a = clone(base()); a.balance = 3_000_000; a.reportDay = 10;
    expect(sfxForChange(a, { ...a, balance: a.balance + 300_000 })).toBe('coin');
    expect(sfxForChange(a, { ...a, balance: a.balance + 2_000_000 })).toBe('reward');
    expect(sfxForChange(a, { ...a, balance: a.balance - 500_000 })).toBeNull(); // 줄어듦은 소리 없음
    expect(sfxForChange(a, { ...a, balance: a.balance + 300_000, reportDay: 40 })).toBeNull(); // 월말 정산은 노트가 소리
    expect(sfxForChange(a, { ...a, balance: -1 })).toBe('warn'); // 잔고가 처음 마이너스가 되면 주의
    expect(sfxForChange({ ...a, balance: -1 }, { ...a, balance: -5 })).toBeNull(); // 이미 낮은 뒤엔 반복 안 함
    expect(sfxForChange(a, { ...a, ringing: true })).toBe('ring');
    expect(sfxForChange(a, { ...a, alerts: { ...a.alerts, receive: ['chat:test'] } })).toBe('receive');
  });
  it('한 번에 소리 하나: 새 날과 실력이 같이 바뀌면 새 날', () => {
    const a = clone(base()); const id = firstId(a);
    const n = clone(a); n.day += 1; n.weekday = 2; n.members[id]!.skill += 5;
    expect(sfxForChange(a, n)).toBe('dayStart');
  });
  it('숨김 값이 바뀌어도 소리 없음(기질 · 포텐 · 충성 · 신임 · 콤비 · 크랙 · 센스)', () => {
    const g = newTestGame();
    const a = snapOf(g);
    const ma = momentSnapOf(g);
    const m = g.members[0]!;
    for (const k of Object.keys(m.temper)) (m.temper as Record<string, number>)[k] = 99;
    for (const k of Object.keys(m.speech)) (m.speech as Record<string, number>)[k] = 99;
    m.potential.size = 'large' as never;
    for (const k of Object.keys(m.potential.ceiling)) (m.potential.ceiling as Record<string, number>)[k] = 99;
    m.sense += 30;
    g.company.trust += 40;
    g.company.ceoStyle = 'changed';
    for (const k of Object.keys(g.rel.loyal)) g.rel.loyal[k] = 99;
    for (const p of Object.values(g.rel.pairs)) { p.combi += 30; p.crack += 30; p.battle += 30; }
    g.manager.conscience += 40;
    const b = snapOf(g);
    expect(b).toEqual(a);
    expect(sfxForChange(a, b)).toBeNull();
    // 연출 · 진동 감시(moment-watch)도 같은 숨김 값에 반응하지 않음
    expect(momentsForChange(ma, momentSnapOf(g))).toEqual({ fx: [], haptic: null });
  });
  it('실제 상태: 새 날로 넘기면 dayStart 또는 weekStart', () => {
    const g = newTestGame();
    const a = snapOf(g);
    g.day += 1;
    expect(['dayStart', 'weekStart']).toContain(sfxForChange(a, snapOf(g)));
  });
});
