import stories from '../../data/settlement-scenes.json';
import { firstPaid } from './personal-settlement';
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

// 그 달에 처음 받은 사람만 고른다. 이미 입금받은 사람은 전원 달성 여부에만 쓰인다.
export function depositStories(s: GameState, rep: MonthReport) {
  const rows = rep.sheets;
  if (!rows?.length || rows.some(row=>!row.done)) return [];
  const fresh = rows.filter(row=>firstPaid(s,rep,row.member)).map(row=>row.member).sort();
  if (!fresh.length) return [];
  const cast = rows.map(row=>row.member).sort().join('+');
  const key = fresh.join('+');
  const names = fresh.map(id=>s.members.find(m=>m.id===id)?.name??id).join(' · ');
  const cohort = reviewScenes(s,rep.month).find(x=>teamKeys.has(x.key));
  if (cast!=='T01+T02+T03+T20') return cohort ? [{names,lines:cohort.lines}] : [];
  const result: {names:string; lines:string[]}[] = [];
  const lookup = (table:Record<string,string[]>) => table[key];
  if (fresh.length>1) {
    const lines = lookup(stories.together);
    if (lines) result.push({names,lines});
    if (cohort?.key==='last') result.push({names:'전원 첫 입금',lines:stories.complete});
  } else {
    const lines = cohort?.key==='last' ? lookup(stories.last)
      : cohort?.key==='ahead' ? scenes.ahead : lookup(stories.next);
    if (lines) result.push({names,lines});
  }
  return result;
}
export const teamKeys = new Set(['ahead','two','three','together','last']);
