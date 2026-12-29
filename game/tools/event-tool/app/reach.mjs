import { closest } from '../../../src/core/nearest.mjs';
import table from '../../../src/core/reach.json' with { type: 'json' };
import { grades, metrics } from '../grades.mjs';
import { h } from './dom.mjs';

export const supportsGrade = stat => metrics.includes(stat);
const weeks = c => table[c.who + '.' + c.stat];
export const gradeCell = (c, week) => weeks(c)?.[week]?.[grades.indexOf(c.grade)+1];

export function gradeHint(c, week) {
  const row = weeks(c)?.[week], cell = gradeCell(c,week);
  if (c.who === 'me') return '멤버마다 그 주의 기준을 써요. 멤버 탭에서 값을 확인하세요.';
  return cell ? `${cell[0]} 이상 · ${cell[1]}/${row[0]}판 (${(100*cell[1]/row[0]).toFixed(1)}%)` : '이 주에는 정해 둔 값을 써요.';
}

export function reachTable(who, stat) {
  const rows = weeks({who,stat});
  if (!rows) return false;
  return h('details.mbday', {}, h('summary', {}, '주차별 난이도 기준 · S~D'),
    h('small', {}, '8가지 플레이 방식으로 96판을 진행했어요. 매주 마지막에 팀에 남은 멤버만 세요. 기준이 없거나 25주부터는 정해 둔 값을 써요.'),
    rows.map((row,i) => h('div.cmd', {}, h('b', {}, (i+1)+'주'),
      grades.map((grade,j) => h('span', {}, grade+' '+(row[j+1] ? row[j+1][0]+' 이상 · '+(row[j+1][1]*100/row[0]).toFixed(1)+'%' : '—'))))));
}

// 같은 브라우저에서 직전에 본 기준을 보관한다. 페이지 새로 고침으로 차이가 지워지지 않는다.
function lastTable() {
  try {
    const key = 'debut.reach.v1', now = JSON.stringify(table);
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    if (saved.now === now) return saved.before;
    const before = saved.now && JSON.parse(saved.now);
    localStorage.setItem(key, JSON.stringify({ now, before }));
    return before;
  } catch { return null; }
}
const previous = lastTable();

export function weeklyChanges(c,rule) {
  const key=c.who+'.'+c.stat, notes=[];
  for (const [week,base] of Object.entries(rule.weeks)) {
    const cell=closest(table[key]?.[week-1],rule.min);
    const old=closest(previous?.[key]?.[week-1],rule.min);
    if (!cell) notes.push(week+'주 대체값 '+rule.min);
    else if (cell.grade!==(old?.grade ?? base) || (old && cell.value!==old.value))
      notes.push(week+'주 '+(old?.grade ?? base)+' → '+cell.grade+' '+cell.value);
  }
  return notes.join(' · ');
}

export function gradeChanges(c, t, before = previous) {
  const rows = weeks(c);
  if (!rows || !c.grade) return [];
  const first = Math.floor((t?.day ?? 0)/7);
  const last = Math.floor((t?.until ?? (t?.how === 'main' ? t.day : null) ?? 755)/7);
  const prior = before?.[c.who+'.'+c.stat], i = grades.indexOf(c.grade)+1;
  const changes = [], missing = [];
  for (let w = first; w <= Math.min(last,23); w++) {
    const cell = rows[w]?.[i], old = prior?.[w]?.[i];
    if (!cell) missing.push((w+1)+'주');
    if (prior && cell?.[0] !== old?.[0])
      changes.push(`${w+1}주 ${old?.[0] ?? '대체값'} → ${cell?.[0] ?? '대체값'}`);
  }
  if (last >= 24) missing.push(Math.max(25,first+1)+'주부터');
  return [changes.length && '이전 기준과 달라요. '+changes.join(', '),
    missing.length && `${missing.join(', ')} 대체값 ${c.fallback} 이상을 써요.`].filter(Boolean);
}
