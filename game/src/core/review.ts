import stories from '../../data/settlement-scenes.json';
import { firstPaid } from './personal-settlement';
import type { GameState, MonthReport } from './model';
import scenes from '../../data/review.json';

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
/** 정산 뒤 이야기를 보는 순서대로 한 장씩: 회사 일 → 멤버 첫 입금 · 오래 기다린 일 → 함께 받은 이야기. */
export interface SettleStory { kind:'company'|'member'|'team'; key:string; members:string[]; lines:string[];
  /** member: 이름 · 첫 입금액 · 이번이 첫 입금인지 */ name?:string; amount?:number; first?:boolean;
  /** team: 둘이 받은 이야기면 'T01+T02' */ pair?:string }

export function settleStories(s: GameState, rep: MonthReport): SettleStory[] {
  const rows = rep.sheets;
  if (!rows?.length) return [];
  const all = rows.map(r=>r.member);
  const out: SettleStory[] = reviewScenes(s, rep.month).filter(x=>x.key!=='paid' && !teamKeys.has(x.key))
    .map(({key,lines})=>({kind:'company', key, members:all, lines}));
  for (const row of rows) {
    const name = s.members.find(m=>m.id===row.member)?.name;
    if (!name) continue;
    const first = row.done && row.paid>0 && firstPaid(s,rep,row.member);
    if (!first && !s.processed.includes(`review:longWait:${rep.month}:${row.member}`)) continue;
    out.push({kind:'member', key:row.member, members:[row.member], name, amount:row.paid>0?row.paid:undefined, first,
      lines: first ? personalLines(row.member) : longWaitLines});
  }
  for (const {names,lines} of depositStories(s,rep)) {
    const list = names.split(' · ');
    const ids = all.filter(id=>list.includes(s.members.find(m=>m.id===id)?.name??id));
    const pair = Object.entries(stories.together).find(([key,v])=>v===lines && key.split('+').length===2)?.[0];
    out.push({kind:'team', key:lines[0]!, members:ids.length?ids:all, lines, name:names, pair});
  }
  return out;
}
export const teamKeys = new Set(['ahead','two','three','together','last']);
