// 두 진행 기록(rows)을 견준다. 'story' 칸은 새 코드의 선택 칸이라 따로 센다.
export function diff(a, b) {
  const story = { a: 0, b: 0, first: null };
  for (const [i, r] of b.rows.entries()) {
    if (a.rows[i]?.cells.story) story.a++;
    if (r.cells.story) { story.b++; story.first ??= r.day; }
  }
  const n = Math.max(a.rows.length, b.rows.length);
  for (let i = 0; i < n; i++) {
    const x = a.rows[i], y = b.rows[i];
    if (!x || !y) return { story, at: { day: (x ?? y).day, why: `한쪽 기록이 먼저 끝남(${a.rows.length} / ${b.rows.length}줄)` } };
    const cells = [...new Set([...Object.keys(x.cells), ...Object.keys(y.cells)])].filter((k) => k !== 'story' && x.cells[k] !== y.cells[k]).sort();
    let j = 0;
    while (j < Math.max(x.acts.length, y.acts.length) && x.acts[j] === y.acts[j]) j++;
    const act = j < Math.max(x.acts.length, y.acts.length);
    if (x.day !== y.day || x.phase !== y.phase || cells.length || act)
      return { story, at: { day: x.day, dayB: y.day, phase: x.phase, cells, act: act ? { n: j, a: x.acts[j], b: y.acts[j], before: x.acts.slice(Math.max(0, j - 3), j) } : null } };
  }
  const p = (r) => JSON.stringify([r.end, r.problems.map((t) => t.replace(/file:\S+/g, ''))]);
  if (p(a) !== p(b)) return { story, at: { day: a.end, why: '끝난 날이나 멈춤 · 오류가 다름', a: a.problems, b: b.problems } };
  return { story, at: null };
}

export function show(name, r) {
  const s = r.story.b || r.story.a ? ` · story 칸 있는 줄: 기준 ${r.story.a} · 견줄 쪽 ${r.story.b}(처음 day ${r.story.first})` : ' · story 칸 없음';
  if (!r.at) return `같음   ${name}${s}`;
  const t = r.at;
  return [`다름   ${name}${s}`, `  처음 갈라진 날 ${t.day}${t.dayB !== undefined && t.dayB !== t.day ? ` / ${t.dayB}` : ''} ${t.phase ?? ''} ${t.why ?? ''}`,
    t.cells?.length ? `  다른 칸 ${t.cells.length}: ${t.cells.slice(0, 20).join(', ')}` : '',
    t.act ? `  그날 ${t.act.n}번째 일부터\n    앞: ${t.act.before.join(' / ')}\n    A: ${t.act.a}\n    B: ${t.act.b}` : '',
    t.a ? `  A: ${t.a}\n  B: ${t.b}` : ''].filter(Boolean).join('\n');
}
