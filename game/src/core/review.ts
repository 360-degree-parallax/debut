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

type Scene = Exclude<keyof typeof scenes,'members'>;
const prefix = (key: Scene) => 'review:' + key + ':';
const personal = (member:string) => Object.hasOwn(scenes.members,member)
  ? scenes.members[member as keyof typeof scenes.members] : undefined;
export const personalChat = (id:string) => personal(id)?.chat;
export const personalLines = (id:string) => personal(id)?.lines ?? scenes.paid;

export function recordReview(s: Pick<GameState,'processed'|'settle'>, rep: Pick<MonthReport,'month'|'sheets'>) {
  const rows = rep.sheets;
  if (!rows?.length) return;
  function once(key: Scene) {
    if (!s.processed.some(id => id.startsWith(prefix(key)))) s.processed.push(prefix(key) + rep.month);
  }
  once('first');
  const closed = rows.filter(r=>r.done);
  if (closed.some(r=>r.choice==='fix')) once('fix');
  if (closed.some(r=>r.result<0)) once('minus');
  if (closed.some(r=>r.paid>0)) once('paid');
  if (closed.length!==rows.length) return;
  if (rows.length<2) return;
  const paid = rows.filter(r=>r.paid>0 || s.settle?.[r.member]?.black);
  if (paid.length===rows.length) {
    if (rows.length!==4 || s.processed.some(id=>id.startsWith(prefix('together')))) return;
    once(s.processed.includes(prefix('paid')+rep.month) ? 'together' : 'last');
  } else if (paid.length===1) once('ahead');
  else if (rows.length===4 && paid.length===2) once('two');
  else if (rows.length===4 && paid.length===3) once('three');
}

export function reviewScenes(s: Pick<GameState,'processed'>, month: number) {
  return (Object.keys(scenes) as Scene[]).filter(key=>key!=='long' && s.processed.includes(prefix(key)+month))
    .map(key=>({key,lines:scenes[key]}));
}
export const longWaitLines = scenes.long;
