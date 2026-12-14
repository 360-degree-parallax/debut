import type { GameState, MonthReport, ReportPick } from './model';
import scenes from '../../data/review.json';

export function movePick(picks: ReportPick[], index: number, offset: -1 | 1) {
  const to = index + offset;
  if (!picks[index] || !picks[to]) return picks;
  const next = picks.slice();
  [next[index], next[to]] = [next[to]!, next[index]!];
  return next;
}

export function cashSummary(book: MonthReport['book']) {
  const sum = (items: Record<string, number>) => Object.values(items).reduce((a,b) => a+b, 0);
  const income = sum(book.in), expense = sum(book.out);
  return { income, expense, net: income - expense, max: Math.max(income, expense, 1) };
}

type Scene = keyof typeof scenes;
const prefix = (key: Scene) => 'review:' + key + ':';

// 기존 사건 장부에 첫 발생 월만 보관한다. 월별 보고서가 밀려나도 다시 발생하지 않는다.
export function recordReview(s: Pick<GameState,'processed'|'settle'>, rep: Pick<MonthReport,'month'|'sheets'>) {
  const rows = rep.sheets;
  if (!rows?.length) return;
  function once(key: Scene) {
    if (!s.processed.some(id => id.startsWith(prefix(key)))) s.processed.push(prefix(key) + rep.month);
  }
  once('first');
  const closed = rows.filter(r => r.done);
  if (closed.some(r => r.choice === 'fix')) once('fix');
  if (closed.some(r => r.result < 0)) once('minus');
  const deposits = closed.filter(r => r.paid > 0);
  if (deposits.length) once('paid');
  if (closed.length === rows.length && deposits.length === 1 &&
      rows.some(r => !r.paid && !s.settle?.[r.member]?.black) &&
      s.processed.includes(prefix('paid') + rep.month)) once('ahead');
}

export function reviewScenes(s: Pick<GameState,'processed'>, month: number) {
  return (Object.keys(scenes) as Scene[]).filter(key => s.processed.includes(prefix(key) + month))
    .map(key => ({ key, lines: scenes[key] }));
}
