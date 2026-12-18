// 연출 · 진동: 순수 부분 시험(상태 변화 → 연출 · 진동, 진동 표, 움직임 줄이기, 자동화 브라우저, 색종이).
import { describe, expect, it } from 'vitest';
import colors from '../data/member-colors.json';
import fxUi from '../data/fx-ui.json';
import { newTestGame } from '../src/game';
import { CONFETTI_MS, MAX_MS, cardColors, confettiPieces, fxEnabled, fxPlan, stepPiece, type FxEvent } from '../src/ui/fx-core';
import { HAPTIC_NAMES, HAPTIC_PATTERN, canVibrate, haptic } from '../src/ui/haptic';
import { momentSnapOf, momentsForChange, type MomentSnap } from '../src/ui/moment-watch';

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const base = (): MomentSnap => { const m = momentSnapOf(newTestGame()); m.base.phase = 'queue'; return m; };
const kinds = (m: MomentSnap | null, n: MomentSnap) => momentsForChange(m, n).fx.map((e) => (e.kind === 'transition' ? e.t : e.kind === 'card' ? `card:${e.card}` : e.kind));

describe('상태 변화 → 연출 · 진동', () => {
  it('첫 모습 · 같은 모습 · 날이 거꾸로(불러오기)는 아무것도 없음', () => {
    const a = base();
    expect(momentsForChange(null, a)).toEqual({ fx: [], haptic: null });
    expect(momentsForChange(undefined, a)).toEqual({ fx: [], haptic: null });
    expect(momentsForChange(a, clone(a))).toEqual({ fx: [], haptic: null });
    const later = clone(a); later.base.day += 5; later.base.debuted = !a.base.debuted; later.wins = 3;
    expect(momentsForChange(later, a)).toEqual({ fx: [], haptic: null }); // 날이 거꾸로면 데뷔 · 1위가 달라도 없음
  });
  it('아침 · 새 주 · 밤 · 사건 전환', () => {
    const a = base();
    const d = clone(a); d.base.day += 1; d.base.weekday = 3;
    expect(kinds(a, d)).toEqual(['morning']);
    const w = clone(a); w.base.day += 1; w.base.weekday = 0;
    expect(kinds(a, w)).toEqual(['week']);
    const n = clone(a); n.base.phase = 'night';
    expect(kinds(a, n)).toEqual(['night']);
    expect(kinds(n, clone(n))).toEqual([]);
    const i = clone(a); i.incs = ['x:1'];
    const r = momentsForChange(a, i);
    expect(r.fx).toEqual([{ kind: 'transition', t: 'incident' }]);
    expect(r.haptic).toBe('long');
    expect(kinds(i, clone(i))).toEqual([]); // 이미 열린 사건은 다시 안 울림
    const both = clone(a); both.base.day += 1; both.base.weekday = 2; both.incs = ['y'];
    expect(kinds(a, both)).toEqual(['incident']); // 사건이 먼저
  });
  it('S 카드: 데뷔 > 첫 1위 > 탈퇴(탈퇴는 진동 없음), 혼자 나옴', () => {
    const a = base(); a.base.debuted = false; a.wins = 0; a.exits = 0;
    const deb = clone(a); deb.base.debuted = true; deb.group = '그룹';
    const r = momentsForChange(a, deb);
    expect(r.fx).toEqual([{ kind: 'card', card: 'debut', ids: a.ids, title: '그룹', day: a.base.day }]);
    expect(r.haptic).toBe('celebrate');
    const win = clone(a); win.wins = 1;
    expect(kinds(a, win)).toEqual(['card:win']);
    const win2 = clone(win); win2.wins = 2;
    expect(kinds(win, win2)).toEqual([]); // 첫 1위만
    const ex = clone(a); ex.exits = 1; ex.exitName = '이름';
    const e = momentsForChange(a, ex);
    expect(e.fx[0]).toMatchObject({ kind: 'card', card: 'exit', ids: [], title: '이름' });
    expect(e.haptic).toBeNull();
    const all = clone(a); all.base.debuted = true; all.wins = 1; all.exits = 1; all.base.day += 1; all.base.weekday = 2;
    expect(kinds(a, all)).toEqual(['card:debut']);
  });
  it('A 도장: 등급 오름 · 월말 장부 · 대성공 결과', () => {
    const a = base(); a.base.tier = 0; a.base.reportDay = 10; a.resultId = 'r1';
    const up = clone(a); up.base.tier = 1;
    expect(kinds(a, up)).toEqual(['stamp']);
    expect(momentsForChange(a, up).haptic).toBe('tokTok');
    const rep = clone(a); rep.base.reportDay = 40;
    expect(kinds(a, rep)).toEqual(['stamp']);
    const great = clone(a); great.resultId = 'r2'; great.grade = 'great'; great.floats = [{ text: '+3', up: true }];
    expect(kinds(a, great)).toEqual(['stamp', 'float']);
    const oldGreat = clone(great); // 같은 카드가 그대로면 다시 안 울림
    expect(kinds(great, oldGreat)).toEqual([]);
  });
  it('B 숫자 떠오름 · 결과별 진동', () => {
    const a = base(); a.resultId = 'r1';
    const ok = clone(a); ok.resultId = 'r2'; ok.grade = 'success'; ok.floats = [{ text: '+2', up: true }, { text: '-1', up: false }];
    const r = momentsForChange(a, ok);
    expect(r.fx).toEqual([{ kind: 'float', items: ok.floats }]);
    expect(r.haptic).toBe('tokTok');
    const bad = clone(ok); bad.grade = 'fail';
    expect(momentsForChange(a, bad).haptic).toBe('long');
    const none = clone(ok); none.floats = [];
    expect(momentsForChange(a, none).fx).toEqual([]); // 보일 숫자가 없으면 연출 없음
    const first = clone(a); first.resultId = null; // 첫 결과 카드
    expect(kinds(first, ok)).toEqual(['float']);
  });
  it('전화는 진동 phone, 주의는 long', () => {
    const a = base();
    expect(momentsForChange(a, { ...clone(a), base: { ...clone(a.base), ringing: true } }).haptic).toBe('phone');
    const w = clone(a); w.base.balance = -1; a.base.balance = 100;
    expect(momentsForChange(a, w).haptic).toBe('long');
  });
  it('숨김 값이 바뀌어도 연출 · 진동 없음(기질 · 화법 · 포텐 · 센스 · 콤비 · 크랙 · 충성 · 대표 신임 · 대표 성향 · 양심)', () => {
    const g = newTestGame();
    const a = momentSnapOf(g);
    const m = g.members[0]!;
    for (const k of Object.keys(m.temper)) (m.temper as Record<string, number>)[k] = 99;
    for (const k of Object.keys(m.speech)) (m.speech as Record<string, number>)[k] = 99;
    m.potential.size = 'large' as never;
    for (const k of Object.keys(m.potential.ceiling)) (m.potential.ceiling as Record<string, number>)[k] = 99;
    m.sense += 30; g.company.trust += 40; g.company.ceoStyle = 'changed';
    for (const k of Object.keys(g.rel.loyal)) g.rel.loyal[k] = 99;
    for (const p of Object.values(g.rel.pairs)) { p.combi += 30; p.crack += 30; p.battle += 30; }
    g.manager.conscience += 40;
    const b = momentSnapOf(g);
    expect(b).toEqual(a);
    expect(momentsForChange(a, b)).toEqual({ fx: [], haptic: null });
  });
  it('실제 상태: 새 날로 넘기면 아침 또는 새 주 전환', () => {
    const g = newTestGame();
    const a = momentSnapOf(g);
    g.day += 1;
    expect(['morning', 'week']).toContain(kinds(a, momentSnapOf(g))[0]);
  });
});

describe('진동 표', () => {
  it('모든 이름에 패턴이 있고, 숫자는 양의 정수, 한 번에 1초 안', () => {
    for (const n of HAPTIC_NAMES) {
      const p = HAPTIC_PATTERN[n];
      expect(p.length).toBeGreaterThan(0);
      for (const v of p) { expect(Number.isInteger(v)).toBe(true); expect(v).toBeGreaterThan(0); }
      expect(p.reduce((x, y) => x + y, 0)).toBeLessThanOrEqual(1000);
    }
    expect(Object.keys(HAPTIC_PATTERN).sort()).toEqual([...HAPTIC_NAMES].sort());
  });
  it('기획안 패턴 그대로', () => {
    expect(HAPTIC_PATTERN.tok).toEqual([10]);
    expect(HAPTIC_PATTERN.tokTok).toEqual([12, 60, 12]);
    expect(HAPTIC_PATTERN.long).toEqual([40]);
    expect(HAPTIC_PATTERN.heartbeat).toEqual([30, 120, 30, 400, 30, 120, 30]);
    expect(HAPTIC_PATTERN.celebrate).toEqual([15, 40, 15, 40, 80]);
    expect(HAPTIC_PATTERN.phone).toEqual([200, 100, 200]);
  });
  it('지원 안 함 · 자동화 · 숨은 탭이면 못 울리고, 어떤 호출도 안 던짐', () => {
    expect(canVibrate(undefined)).toBe(false);
    expect(canVibrate({})).toBe(false);
    expect(canVibrate({ vibrate: () => true, webdriver: true })).toBe(false);
    expect(canVibrate({ vibrate: () => true }, true)).toBe(false);
    expect(canVibrate({ vibrate: () => true })).toBe(true);
    expect(() => haptic('tok')).not.toThrow();
    expect(haptic('tok')).toBe(false); // 시험 환경(node)에는 진동 없음
  });
});

describe('연출 계획 · 움직임 줄이기', () => {
  const evs: FxEvent[] = [
    { kind: 'float', items: [{ text: '+1', up: true }] }, { kind: 'stamp' },
    ...(['morning', 'night', 'week', 'incident', 'memory'] as const).map((t) => ({ kind: 'transition', t }) as FxEvent),
    ...(['debut', 'win', 'exit'] as const).map((card) => ({ kind: 'card', card, ids: [], title: '', day: 0 }) as FxEvent),
  ];
  it('어떤 연출도 2.5초를 넘지 않음', () => {
    for (const e of evs) for (const r of [false, true]) { const p = fxPlan(e, r); if (p) { expect(p.ms).toBeGreaterThan(0); expect(p.ms).toBeLessThanOrEqual(MAX_MS); } }
  });
  it('장면 전환은 0.5~0.6초', () => {
    for (const t of ['morning', 'night', 'week', 'incident', 'memory'] as const) { const p = fxPlan({ kind: 'transition', t }, false)!; expect(p.ms).toBeGreaterThanOrEqual(500); expect(p.ms).toBeLessThanOrEqual(600); }
  });
  it('움직임 줄이기: 장면 전환은 건너뛰고, 나머지는 움직임 · 색종이 없이 끝 모습만', () => {
    for (const t of ['morning', 'night', 'week', 'incident', 'memory'] as const) expect(fxPlan({ kind: 'transition', t }, true)).toBeNull();
    for (const e of evs.filter((x) => x.kind !== 'transition')) { const p = fxPlan(e, true)!; expect(p.animate).toBe(false); expect(p.confetti).toBe(false); }
  });
  it('색종이는 데뷔 · 1위 카드에만(탈퇴 무광은 없음), S 카드만 화면을 가림', () => {
    expect(fxPlan({ kind: 'card', card: 'debut', ids: [], title: '', day: 0 }, false)).toMatchObject({ confetti: true, blocking: true, animate: true });
    expect(fxPlan({ kind: 'card', card: 'win', ids: [], title: '', day: 0 }, false)!.confetti).toBe(true);
    expect(fxPlan({ kind: 'card', card: 'exit', ids: [], title: '', day: 0 }, false)!.confetti).toBe(false);
    for (const e of evs.filter((x) => x.kind !== 'card')) expect(fxPlan(e, false)?.blocking ?? false).toBe(false);
  });
  it('자동화 브라우저(webdriver) · 문서 없음이면 그리지 않음', () => {
    expect(fxEnabled({ webdriver: true }, true)).toBe(false);
    expect(fxEnabled({ webdriver: false }, false)).toBe(false);
    expect(fxEnabled(null, true)).toBe(false);
    expect(fxEnabled({ webdriver: false }, true)).toBe(true);
  });
});

describe('색종이', () => {
  it('색 = 멤버 컬러(최대 4색), 없으면 중립', () => {
    const cs = cardColors(['T01', 'T02', 'T03', 'T20']);
    expect(cs).toEqual([colors.colors.T01, colors.colors.T02, colors.colors.T03, colors.colors.T20]);
    expect(cardColors([])).toEqual([colors.neutral]);
    expect(cardColors(['T01', 'T01'])).toEqual([colors.colors.T01]);
    expect(cardColors(['a', 'b', 'c', 'd', 'e', 'f', 'g']).length).toBeLessThanOrEqual(4);
  });
  it('알갱이는 정해진 난수로 같은 모양, 1.2초 동안 움직이고 색이 돌아가며 붙음', () => {
    let k = 0; const rnd = () => ((k = (k * 7 + 3) % 11) / 11);
    const ps = confettiPieces(['#111', '#222'], 6, rnd);
    expect(ps.map((p) => p.color)).toEqual(['#111', '#222', '#111', '#222', '#111', '#222']);
    const y0 = ps[0]!.y; stepPiece(ps[0]!, 0.05);
    expect(ps[0]!.y).not.toBe(y0);
    expect(CONFETTI_MS).toBe(1200);
  });
});

describe('연출 글(자리글)', () => {
  it('맨 위 _todo는 지우고, 데뷔 뒤에만 나오는 card에만 _todo: codex가 남음', () => { expect((fxUi as Record<string, unknown>)._todo).toBeUndefined(); expect((fxUi.card as Record<string, unknown>)._todo).toBe('codex'); });
});
