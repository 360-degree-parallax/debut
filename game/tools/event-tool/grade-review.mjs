import { limitKey } from './grades.mjs';
// 원고를 쓰지 않고 툴의 원래 조건을 검토한다. --weekly는 주차별 후보만 출력한다.
import { DATA, events } from './build.mjs';
import { originalReader, matchingWeeks, nativePeriod } from './original.mjs';
import table from '../../src/core/reach.json' with {type:'json'};

const read = originalReader(DATA), marks = {}, weekly = process.argv.includes('--weekly');
let count=0, eligible=0;
for(const v of events) {
  const key = limitKey(v.id), previous = DATA.db.marks[key];
  for (const c of read(v)) {
    count++;
    if(previous?.limits?.[c.stat]) continue;
    const period = previous?.at ? [previous.at.day,previous.at.until ?? 755] : nativePeriod(v);
    if (!period) continue;
    const [start,end] = period;
    const weeks = matchingWeeks(c,table,start,end);
    if (!Object.keys(weeks).length) continue;
    const unique = new Set(Object.values(weeks));
    if (!weekly && (unique.size!==1 || Object.keys(weeks).length !== Math.floor(end/7)-Math.floor(start/7)+1)) continue;
    const mark = marks[key] ??= structuredClone(previous ?? {});
    (mark.limits ??= {})[c.stat] = {min:c.min,...(weekly?{weeks}:{grade:Object.values(weeks)[0]})};
    eligible++;
  }
}
console.error('원래 조건',count,'전환 가능',eligible,'이벤트',Object.keys(marks).length);
console.log(JSON.stringify({marks},null,2));
