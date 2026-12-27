// 이벤트 툴의 「내 변경」을 자료에 덮는다. vite.config.ts가 fix를 글 그대로 <head>에 넣으므로 바깥 것을 쓰지 않는다.
type Rows = Record<string, unknown>;
export interface Mine {
  stats?: Rows; maps?: Rows; events?: Rows; start?: Rows; marks?: Rows; lines?: Rows; days?: Rows;
  texts?: Record<string, [from: string, to: string][]>;
}
/** 툴이 localStorage의 debut-test에 넣는 것 */
export interface TestPlay { id: string; answers?: { ev: string; beat?: string; ans?: string }[]; mine?: Mine }

/** 자료 파일의 한 칸(배열로 된 파일은 key가 '')을 고친다. 객체는 제자리에서 바꾼다 */
export function fix(mine: Mine, file: string, key: string, value: unknown): unknown {
  const rows = file === 'event-days.json' ? key === 'scenes' && mine.days : file === 'event-db.json' && mine[key as 'events'];
  for (const [id, row] of Object.entries(rows || {})) {
    if (row === null) delete (value as Rows)[id];
    else (value as Rows)[id] = row;
  }
  // 「이름　글」이나 여러 줄로 붙어 있는 자료도 그 글만 바꾼다
  const swaps = (mine.texts?.[file] ?? []).map(([from, to]) =>
    [from, to, new RegExp('(^|[\\n|\\u3000])' + from.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&') + '(?=$|[\\n|])', 'g')] as const);
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return swaps.reduce((t, [from, to, find]) => (t.includes(from) ? t.replace(find, (_, head) => head + to) : t), v);
    if (v && typeof v === 'object') for (const k of Object.keys(v)) (v as Rows)[k] = walk((v as Rows)[k]);
    return v;
  };
  return swaps.length ? walk(value) : value;
}
