import { reader } from './app/db-count.mjs';
import { closest } from '../../src/core/nearest.mjs';
import { nativeStats } from './grades.mjs';

export function originalReader(data) {
  const read = reader(data.stats,data.members);
  function walk(c) {
    if (c?.t) return read.conds(c.t);
    return (c?.all ?? c?.any ?? []).flatMap(walk);
  }
  return v => {
    const allowed = nativeStats(v.id);
    if (v.old || !allowed.length) return [];
    return walk(v.originalCond ?? v.cond).filter(x=>allowed.includes(x.stat) && x.who?.length===1 && !x.sum && x.need.op==='이상')
      .map(x=>({stat:x.stat,who:x.who[0],min:x.need.n}));
  };
}

export function matchingWeeks(c, table, start=0, end=167) {
  const weeks = {};
  for (let w=Math.floor(start/7); w<=Math.min(23,Math.floor(end/7)); w++) {
    const best = closest(table[c.who+'.'+c.stat]?.[w], c.min);
    if (best) weeks[w+1]=best.grade;
  }
  return weeks;
}

// 데뷔 경과일로 열리는 연작은 절대 주차로 자동 전환하지 않는다.
export function nativePeriod(v) {
  if (v.id.startsWith('SERIES/')) return null;
  if (v.id==='DAILY/last') return [13,755];
  return [v.day?.[0] ?? 0,v.day?.[1] ?? 755];
}

// 마커가 있는 지표만 설명을 바꾼다. 날짜나 ‘또는’ 등 같은 문장의 다른 조건은 보존한다.
export function describeLimits(c,limits,stats) {
  if (!c) return c;
  if (c.all || c.any) {
    const key=c.all?'all':'any';
    return {...c,[key]:c[key].map(x=>describeLimits(x,limits,stats))};
  }
  if (!c.t) return c;
  let t=c.t;
  for (const [id,r] of Object.entries(limits)) {
    const name=stats.find(s=>s.id===id)?.name;
    const value=r.grade ? r.grade+'등급 이상' : r.weeks ? '주차별 등급 이상' : r.min+' 이상';
    t=t.replace(new RegExp(name+' [0-9]+ 이상'),name+' '+value);
  }
  return {...c,t};
}
