// DEC-217 「대표에게 보고」: 건넨 사진이 제목 · 도장 규칙 그대로 · 중간 저장 · 정산 답 · 승진 · 사진 고르기.
import { expect, it } from 'vitest';
import ui from '../data/report-ui.json';
import { CEO_HALF } from '../src/ui/ceo-art';
import { handOrder, shortLine, topicArt } from '../src/core/report-board';
import { depositStories, reviewScenes, settleStories, teamKeys } from '../src/core/review';
import { reportView, submitReport, TOPIC_KINDS } from '../src/core/month-report';
import { buildMonthReport, chooseSettle, closeNotebook, openReport, pendingSheets } from '../src/core/notebook';
import { monthEndReview, promote, raiseSalary } from '../src/core/manager-career';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { deserialize, serialize } from '../src/core/save';
import type { GameState, ReportPick } from '../src/core/model';
import monthData from '../data/month-report.json';

type Fs = { existsSync: (f: string) => boolean };
const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as Fs;

const game = (debut = false, seed = 3): GameState => {
  const s = newGame(seed, F.memberIds, R, F);
  s.day = 27; s.company.debutDay = debut ? 0 : null;
  if (debut) s.manager.xp.negotiate = 100000;
  buildMonthReport(s, R, []);
  return s;
};
const three = (s: GameState): ReportPick[] => openReport(s)!.topics!.slice(0, 3).map((t) => ({ kind: t.kind, way: 'plain' }));

it('건넨 사진이 첫 번째(제목)가 되고 나머지 순서는 보고판 그대로', () => {
  const s = game(), picks = three(s);
  const order = handOrder(picks, picks[2]!.kind);
  expect(order.map((p) => p.kind)).toEqual([picks[2]!.kind, picks[0]!.kind, picks[1]!.kind]);
  expect(submitReport(s, R, order).ok).toBe(true);
  expect(reportView(openReport(s)!, R)!.submitted!.lines[0]!.kind).toBe(picks[2]!.kind);
});

it('같은 씨앗 · 같은 순서면 옛 방식과 같은 도장 · 메모 · 신임', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const a = game(false, seed), b = game(false, seed), p = three(a);
    submitReport(a, R, handOrder(p, p[1]!.kind));
    submitReport(b, R, [p[1]!, p[0]!, p[2]!]);
    expect(openReport(a)!.submit).toEqual(openReport(b)!.submit);
    expect(a.company.trust).toBe(b.company.trust);
  }
});

it('올린 뒤 저장하고 이어 하면 도장이 남고 다시 올릴 수 없다 · 저장 모양은 그대로', () => {
  const s = game(true);
  submitReport(s, R, three(s));
  const back = deserialize(serialize(s));
  expect(openReport(back)!.submit).toEqual(openReport(s)!.submit);
  expect(submitReport(back, R, three(back))).toEqual({ ok: false, error: 'already' });
  expect(back.version).toBe(s.version);
});

it('정산 물음은 바로잡기 · 덮기로 답하고, 다 답해야 남은 것이 0', () => {
  const s = game(true), rep = openReport(s)!;
  const n = pendingSheets(rep);
  expect(n).toBeGreaterThan(0);
  rep.sheets!.filter((x) => !x.done).forEach((sh, i) => expect(chooseSettle(s, sh.member, i % 2 ? 'cover' : 'fix', R)).toBe(true));
  expect(pendingSheets(rep)).toBe(0);
  closeNotebook(s, R);
  expect(openReport(s)).toBeUndefined();
});

it('사원증 카드: 승진한 뒤 고른 인상률로 지금 규칙대로 정해진다', () => {
  const s = game();
  s.company.tier = R.company.tiers.at(-1)!; s.company.trust = 100;
  s.career = { rank: 'manager', salary: 1500000, influence: 0, history: [{ day: -999, kind: 'start', rank: 'manager', salary: 1500000 }] };
  s.activity = { stats: { wins: 9 }, awards: [] } as never;
  expect(monthEndReview(s, R, 99).ok).toBe(true);
  expect(promote(s, R)).toBe(true);
  expect(raiseSalary(s, 0, R)).toBe('accepted');
  expect(raiseSalary(s, 10, R)).toBe('closed');
});

it('사진: 모든 꼭지 · 결과에 그림 파일이 있고, 나쁨에는 웃는 장면을 쓰지 않는다', () => {
  const s = game(), rep = openReport(s)!;
  const art = ui.art as Record<string, Record<string, string[]>>;
  for (const k of TOPIC_KINDS) for (const tone of ['good', 'flat', 'bad'] as const) expect(fs.existsSync('public/' + art[k]![tone]![0])).toBe(true);
  for (const k of TOPIC_KINDS.filter((x) => x !== 'money')) expect(art[k]!.bad![0]).not.toMatch(/great|pair-|bday|paid-|activity-cards/);
  // 대표는 새 반신 하나(DEC-304). 옛 표정 그림 표가 되살아나지 않게
  expect(fs.existsSync('public/' + CEO_HALF)).toBe(true);
  expect(ui).not.toHaveProperty('ceo');
  // 이달에 실제로 한 연습이 있으면 그 활동 그림 먼저, 나쁨이면 안 씀
  s.processed.push(`d${rep.day - 1}:train_solo.dance:T01`);
  expect(topicArt(s, rep, 'practice', 'good', () => true).src).toBe('activity-cards/T02.webp');
  expect(topicArt(s, rep, 'practice', 'bad', () => true).src).toBe(art.practice!.bad![0]);
});

it('작은 사진의 한 줄은 있는 글의 한 문장', () => {
  expect(shortLine('이달 수입이 지출을 넘겼다. 통장에 여유가 생겼다.', 'good')).toBe('통장에 여유가 생겼다.');
  expect(shortLine('멤버들이 지쳐 보였다. 대화가 줄었다.', 'bad')).toBe('멤버들이 지쳐 보였다.');
  expect(JSON.stringify(monthData)).toContain('통장에 여유가 생겼다.');
});

it('정산 후 이야기는 한 장씩: 회사 일 → 첫 입금 → 함께 받은 이야기, 하나도 빠지지 않음', () => {
  const s = game(true), rep = openReport(s)!;
  const ids = rep.sheets!.map((r) => r.member);
  for (const r of rep.sheets!) { r.done = true; r.paid = 100000; s.processed.push(`m${rep.month}:settle:${r.member}:black`); }
  s.processed.push(`review:first:${rep.month}`, `review:last:${rep.month}`, `review:longWait:${rep.month}:${ids[0]}`);
  const list = settleStories(s, rep);
  expect(list.filter((x) => x.kind === 'member').map((x) => x.key)).toEqual(ids);
  const company = reviewScenes(s, rep.month).filter((x) => x.key !== 'paid' && !teamKeys.has(x.key));
  expect(list.filter((x) => x.kind === 'company').map((x) => x.lines)).toEqual(company.map((x) => x.lines));
  expect(list.filter((x) => x.kind === 'team').map((x) => x.lines)).toEqual(depositStories(s, rep).map((x) => x.lines));
  expect(list.map((x) => x.kind)).toEqual([...list.map((x) => x.kind)].sort((a, b) => ['company', 'member', 'team'].indexOf(a) - ['company', 'member', 'team'].indexOf(b)));
});
