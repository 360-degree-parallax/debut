// 월말 노트북(con-05-opening §4 · manager-company §15-1 · §15-2).
import { moneyCategory } from '../src/core/ledger';
import { describe, expect, it } from 'vitest';
import nbJson from '../data/notebook.json';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay } from '../src/core/day';
import { applyEvent } from '../src/core/events';
import { sumOf } from '../src/core/ledger';
import type { GameState, MonthReport } from '../src/core/model';
import { SAVE_VERSION } from '../src/core/model';
import {
  CEO_STYLES, buildMonthReport, ceoTrustChange, chooseSettle, closeNotebook, openReport, pendingSheets, seedCeoStyle,
} from '../src/core/notebook';
import { clone, deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { simulate, balanced } from './sim';

/** 데뷔 전 판(시험 멤버 판은 debutDay 0 = 이미 데뷔로 시작하므로 비움). 데뷔 뒤를 보는 시험은 debutDay를 직접 넣음. */
const fresh = (seed = 7) => { const st = newGame(seed, F.memberIds, R, F); st.company.debutDay = null; return st; };
const M = R.idol.monthDays;
/** 업무 없이 날만 넘김(밤 정산 · 고정비 · 월말). */
function days(st: GameState, n: number) { for (let i = 0; i < n; i++) endDay(st, R, F); }
const toMonthEnd = (st: GameState) => { for (let i = 0; i < 60 && !openReport(st); i++) endDay(st, R, F); return openReport(st)!; };

/** 플레이어에게 보이는 글(숫자 칸 · id 제외). */
function playerText(rep: MonthReport): string[] {
  return [
    ...rep.ceo.lines.flatMap((l) => [l.title, l.text]), rep.ceo.question, rep.ceo.reply,
    ...rep.notes, ...rep.goals.map((g) => g.label), ...rep.idol.map((x) => x.note ?? ''),
    ...(rep.sheets ?? []).flatMap((s) => [...s.notes, ...s.deductions.map((d) => d.label)]),
    ...Object.keys(rep.book.out), ...Object.keys(rep.book.in),
  ];
}
const HIDDEN = ['실리', '인정', '명분', '성향', '라포', '케미', '가드', '하트', '콤비', '배틀', '크랙', '로열', '양심', '기질', '포텐', '센스', '신임'];

describe('월말 보고서', () => {
  it('월말(27일째)에 한 번 만들어지고, 장부가 잔고 변화와 맞는다', () => {
    const st = fresh();
    days(st, M - 2);
    expect(st.reports).toEqual([]);
    days(st, 1);
    expect(st.day).toBe(M - 1);
    const rep = openReport(st)!;
    expect(rep.month).toBe(1);
    expect(rep.closed).toBe(false);
    expect(rep.sheets).toBeNull(); // 데뷔 전
    expect(Object.keys(rep.book.out)).toEqual(expect.arrayContaining(['연습실', '숙소', '사무실 · 차량']));
    expect(rep.book.start - sumOf(rep.book.out) + sumOf(rep.book.in)).toBe(rep.book.end);
    expect(rep.book.end).toBe(st.company.balance);
    expect(rep.ceo.lines.map((l) => l.key)).toEqual(['money', 'people', 'face']);
    expect(rep.idol).toHaveLength(st.members.length);
    expect(rep.goals.find((g) => g.id === 'debut')).toMatchObject({ done: false, locked: false });
    expect(rep.goals.find((g) => g.id === 'music_show_win')).toMatchObject({ locked: true });
    expect(rep.goals.find((g) => g.id === 'trainees')!.label).toContain(`지금 ${st.members.length}명`);
    // 장부는 새로 시작, 같은 날 다시 불러도 그대로
    expect(st.ledger!.from).toBe(st.day);
    expect(buildMonthReport(st, R, [])).toBeNull();
    expect(st.reports).toHaveLength(1);
  });

  it('연습 업무를 한 날은 레슨비가 붙는다(자동 진행 27일)', () => {
    const { st } = simulate(balanced, 3);
    const rep = st.reports![0]!;
    expect(rep.book.out['레슨']).toBeGreaterThan(0);
    expect(rep.book.start - sumOf(rep.book.out) + sumOf(rep.book.in)).toBe(rep.book.end);
  });

  it('닫으면 다음 월말까지 열린 보고서가 없다 · 보고서는 최근 몇 달만', () => {
    const st = fresh();
    for (let k = 0; k < R.notebook.keepReports + 2; k++) { toMonthEnd(st); closeNotebook(st, R); expect(openReport(st)).toBeUndefined(); endDay(st, R, F); }
    expect(st.reports!.length).toBe(R.notebook.keepReports);
  });
});

describe('대표 성향(§15-1)', () => {
  it('예시 표: 위약금 · 멤버 회복 · 기사 없음 → 실리 − · 인정 + · 명분 0', () => {
    const s = { money: -1, people: 1, face: 0 };
    expect(ceoTrustChange('실리', s, R)).toBeLessThan(0);
    expect(ceoTrustChange('인정', s, R)).toBeGreaterThan(0);
    expect(ceoTrustChange('명분', s, R)).toBe(0);
  });
  it('예시 표: 같은데 불참 기사가 남 → 실리 − · 인정 + · 명분 −', () => {
    const s = { money: -1, people: 1, face: -1 };
    expect(ceoTrustChange('실리', s, R)).toBeLessThan(0);
    expect(ceoTrustChange('인정', s, R)).toBeGreaterThan(0);
    expect(ceoTrustChange('명분', s, R)).toBeLessThan(0);
  });
  it('성향 줄 ×2 + 다른 줄 ×0.5', () => {
    expect(ceoTrustChange('실리', { money: 2, people: 1, face: -1 }, R)).toBe(2 * 2 + 0.5 - 0.5);
  });
  it('새 게임 때 시드로 정함(세 성향 모두 나옴) · 난수 상태는 건드리지 않음', () => {
    const seen = new Set(Array.from({ length: 30 }, (_, i) => seedCeoStyle(i)));
    expect([...seen].sort()).toEqual([...CEO_STYLES].sort());
    const st = fresh(11);
    expect(st.company.ceoStyle).toBe(seedCeoStyle(11));
  });
  it('같은 달이라도 성향마다 신임 변화 · 첫 질문이 다르다', () => {
    const base = fresh(5);
    days(base, M - 2);
    base.group.popularity += 8; // 체면 줄 +
    applyEvent(base, { id: 'spend', day: base.day, minute: 0, kind: 'rel_meal', deltas: [{ kind: 'company', key: 'balance', by: -2_000_000 }], contacts: [], memories: [] }, R); // 돈 줄 −
    const out = CEO_STYLES.map((style) => {
      const st = clone(base);
      st.company.ceoStyle = style;
      const t0 = st.company.trust;
      days(st, 1);
      const rep = openReport(st)!;
      const scores = Object.fromEntries(rep.ceo.lines.map((l) => [l.key, l.score]));
      expect(st.company.trust - t0).toBeCloseTo(ceoTrustChange(style, scores, R), 5);
      return { style, by: rep.ceo.trustBy, q: rep.ceo.question };
    });
    expect(new Set(out.map((o) => o.q)).size).toBe(3);
    const face = out.find((o) => o.style === '명분')!.by, money = out.find((o) => o.style === '실리')!.by;
    expect(face).toBeGreaterThan(0); // 인기는 오르고 돈은 크게 쓴 달: 체면을 먼저 보는 대표는 좋게,
    expect(money).toBeLessThan(0); // 돈을 먼저 보는 대표는 나쁘게 봄
  });
});

describe('정산서(§15-2)', () => {
  /** 데뷔 0일째 · 협상 단계 높음 → 첫 월말 정산서 3장, 의심 항목이 보임. */
  function debutMonth(neg = 99) {
    const st = fresh(9);
    st.company.debutDay = 0;
    st.manager.xp.negotiate = neg;
    days(st, M - 1);
    return st;
  }

  it('데뷔 뒤에만 나오고, 첫 달은 데뷔 앨범으로 마이너스', () => {
    const st = debutMonth();
    const rep = openReport(st)!;
    expect(rep.sheets).toHaveLength(3);
    for (const s of rep.sheets!) {
      expect(s.deductions.some((d) => d.id === 'album')).toBe(true);
      expect(s.result).toBeLessThan(0);
      expect(s.deductions.filter((d) => d.flagged)).toHaveLength(R.notebook.suspects.length);
    }
    expect(pendingSheets(rep)).toBe(3);
  });

  it('협상 단계가 낮으면 덜 보인다(0단계 = need 0 항목만)', () => {
    const st = debutMonth(0);
    const s = openReport(st)!.sheets![0]!;
    expect(s.deductions.filter((d) => d.flagged).map((d) => d.label)).toEqual(R.notebook.suspects.filter((x) => x.need === 0).map((x) => x.label));
  });

  it('바로잡기: 손익 + · 잔고 − · 로열 + · 신임은 성향대로 / 덮기: 지금은 그대로 · 뇌관 +1', () => {
    const base = debutMonth();
    const id = base.members[0]!.id;
    const flaggedSum = openReport(base)!.sheets![0]!.deductions.filter((d) => d.flagged).reduce((a, d) => a + d.amount, 0);
    const fix = clone(base), cover = clone(base);
    expect(chooseSettle(fix, id, 'fix', R)).toBe(true);
    expect(chooseSettle(cover, id, 'cover', R)).toBe(true);
    const sf = openReport(fix)!.sheets![0]!, sc = openReport(cover)!.sheets![0]!;
    expect(sf.result - sc.result).toBe(flaggedSum);
    expect(base.company.balance - fix.company.balance).toBe(flaggedSum);
    expect(cover.company.balance).toBe(base.company.balance);
    expect(fix.rel.loyal[id]! - cover.rel.loyal[id]!).toBeCloseTo(R.notebook.settleReact.fixLoyal, 5);
    expect(fix.settle![id]!.pnl).toBe(sf.result);
    expect(cover.settle![id]!.fuse).toBe(1);
    expect(fix.settle![id]!.fuse).toBe(0);
    // 신임: 돈 −1 · 사람 +1 → 성향마다 방향
    const want = ceoTrustChange(fix.company.ceoStyle as '실리', { money: -1, people: 1, face: 0 }, R);
    expect(fix.company.trust - cover.company.trust).toBeCloseTo(want, 5);
    // 두 번 고를 수 없음
    expect(chooseSettle(fix, id, 'cover', R)).toBe(false);
  });

  it('바로잡기의 신임 방향: 실리 − · 인정 + · 명분 그대로', () => {
    const base = debutMonth();
    const id = base.members[0]!.id;
    const by = Object.fromEntries(CEO_STYLES.map((style) => {
      const st = clone(base);
      st.company.ceoStyle = style;
      const t0 = st.company.trust;
      chooseSettle(st, id, 'fix', R);
      return [style, st.company.trust - t0];
    }));
    expect(by['실리']).toBeLessThan(0);
    expect(by['인정']).toBeGreaterThan(0);
    expect(by['명분']).toBe(0);
  });

  it('닫으면 답하지 않은 정산서는 덮기로 마감 · 마이너스 달은 의욕 −', () => {
    const st = debutMonth();
    const mot = st.members.map((m) => m.state.motivation);
    closeNotebook(st, R);
    const rep = st.reports!.at(-1)!;
    expect(rep.closed).toBe(true);
    expect(rep.sheets!.every((s) => s.done && s.choice === 'cover')).toBe(true);
    st.members.forEach((m, i) => expect(m.state.motivation).toBeLessThan(mot[i]!));
    expect(Object.values(st.settle!).every((t) => t.minus === 1 && t.fuse === 1)).toBe(true);
  });

  it('마이너스가 3달 넘으면 정산_마이너스 기억 · 첫 흑자는 단톡', () => {
    const st = debutMonth(0);
    for (let k = 0; k < 4; k++) { closeNotebook(st, R); toMonthEnd(st); }
    closeNotebook(st, R);
    const id = st.members[0]!.id;
    expect(st.settle![id]!.minus).toBeGreaterThan(R.notebook.settleReact.longMinusMonths);
    expect(st.memories.filter((m) => m.owner === id && m.tag === '정산_마이너스')).toHaveLength(1);
    // 이미 확정한 매출 5천만 원으로 이월 적자를 청산한다. 업무 예상액 배율과 분리한다.
    days(st, 1);
    const beforeSale = st.company.balance;
    applyEvent(st, { id: 'big', day: st.day, minute: 0, kind: 'ext_fee', deltas: [{ kind: 'company', key: 'balance', by: 50_000_000, cat: moneyCategory('ext_fee', 50_000_000) }], contacts: [], memories: [] }, R);
    expect(st.company.balance - beforeSale).toBe(50_000_000);
    toMonthEnd(st);
    closeNotebook(st, R);
    const rep = st.reports!.at(-1)!;
    expect(rep.sheets!.every((s) => s.paid > 0)).toBe(true);
    expect(Object.values(st.settle!).every((t) => t.black && t.pnl === 0)).toBe(true);
    expect(st.inbox.some((m) => m.channel === 'group' && m.text.includes('정산'))).toBe(true);
    expect(rep.goals.find((g) => g.id === 'first_black')).toMatchObject({ done: true, fresh: true });
  });
});

describe('숨김 · 저장', () => {
  it('플레이어 글에 숨김 낱말(성향 이름 · 관계 축 · 신임 등)이 없다', () => {
    for (const style of CEO_STYLES) {
      const st = fresh(21);
      st.company.ceoStyle = style;
      st.company.debutDay = 0;
      st.manager.xp.negotiate = 99;
      toMonthEnd(st);
      chooseSettle(st, st.members[0]!.id, 'fix', R);
      chooseSettle(st, st.members[1]!.id, 'cover', R);
      const text = playerText(openReport(st)!).join('\n');
      for (const w of HIDDEN) expect(text, `${style}: ${w}`).not.toContain(w);
    }
    // 데이터 글 전체(질문 · 답 · 반응)
    const nb = nbJson as unknown as Record<string, unknown>;
    const all = JSON.stringify([nb.ceoQuestion, nb.ceoReply, nb.react, nb.lineTitle, nb.goals]);
    const values = all.replace(/"(실리|인정|명분)":/g, ''); // 키 이름은 글이 아님
    for (const w of HIDDEN) expect(values, w).not.toContain(w);
  });

  it('저장 → 불러오기 뒤에도 같은 결과(결정적)', () => {
    const st = fresh(33);
    st.company.debutDay = 3;
    st.manager.xp.negotiate = 99;
    days(st, M - 1);
    const loaded = deserialize(serialize(st));
    const go = (x: GameState) => { chooseSettle(x, x.members[0]!.id, 'fix', R); closeNotebook(x, R); days(x, M * 2); closeNotebook(x, R); return serialize(x); };
    expect(go(loaded)).toBe(go(st));
  });

  it('저장 3판(노트북 칸 없음)도 이어서 돈다', () => {
    const st = fresh(4);
    const old = JSON.parse(serialize(st));
    for (const k of ['ledger', 'reports', 'settle', 'goals']) delete old[k];
    delete old.company.debutDay;
    old.version = 3;
    const back = deserialize(JSON.stringify(old));
    expect(back.version).toBe(SAVE_VERSION); // 옛 판은 변환 사슬로 지금 판까지
    toMonthEnd(back);
    expect(openReport(back)).toBeDefined();
  });
});
