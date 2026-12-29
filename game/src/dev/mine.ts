// 이벤트 툴의 「내 변경」을 자료에 덮는다. vite.config.ts가 fix를 글 그대로 <head>에 넣으므로 바깥 것을 쓰지 않는다.
type Rows = Record<string, unknown>;
export interface Mine {
  stats?: Rows; maps?: Rows; events?: Rows; start?: Rows; marks?: Rows; lines?: Rows; days?: Rows;
  patch?: Record<string, { v: unknown; was: unknown } | null>;
  texts?: Record<string, [from: string, to: string][]>;
  /** 원본의 값: 파일 → 자리 · 고치기 전 · 새 값. 코드에 적힌 글은 테스트 플레이에 못 덮는다 */
  src?: Record<string, { at: (string | number)[]; was: unknown; v: unknown; key?: boolean }[]>;
}
/** 툴이 localStorage의 debut-test에 넣는 것 */
export interface TestPlay {
  id: string; answers?: { ev: string; beat?: string; ans?: string }[]; mine?: Mine;
  /** 'real' = 발생 테스트: 조건 · 앞의 답을 맞춰 주지 않는다. day = 놓인 날이 없는 이벤트를 시작할 날(0 = 1주차 월요일) */
  /** 'week' = day의 아침, 'choice' = 이 이벤트의 고르기 앞, 'compare' = 답마다 비교, 'kept' = 보관한 상태(save) */
  mode?: 'real' | 'week' | 'choice' | 'compare' | 'kept'; day?: number;
  /** 보관한 저장 글과 그때 열려 있던 LINK 방 */
  save?: string; room?: string;
  /** 지난번 「답마다 비교」의 결과 { 답: { 줄: 글 } } */
  prev?: Record<string, Record<string, string>>;
  /** 툴을 묶은 버전. 상태를 보관할 때 함께 적는다 */
  sha?: string;
}

/** 자료 파일의 한 칸(배열로 된 파일은 key가 '')을 고친다. 객체는 제자리에서 바꾼다 */
export function fix(mine: Mine, file: string, key: string, value: unknown): unknown {
  const rows = file === 'event-days.json' ? key === 'scenes' && mine.days : file === 'event-db.json' && mine[key as 'events'];
  for (const [id, row] of Object.entries(rows || {})) {
    if (row === null) delete (value as Rows)[id];
    else (value as Rows)[id] = row;
  }
  // 고친 수치: 「파일#칸|칸」 자리에 고치기 전 값이 있을 때만
  for (const [seat, row] of Object.entries(mine.patch ?? {})) {
    const [f, path = ''] = seat.split('#'), keys = path.split('|');
    if (f !== file || !row || (key !== '' && keys[0] !== key)) continue;
    const make = file === 'talk-rewards.json' && keys[0] === 'overrides', box = { '': value } as Record<string, any>;
    const all = key === '' ? ['', ...keys] : ['', ...keys.slice(1)], last = all.pop()!;
    let at: any = box;
    for (const k of all) at = at && (at[k] ?? (make ? (at[k] = {}) : undefined));
    if (all.length && at && (at[last] === undefined ? make : JSON.stringify(at[last]) === JSON.stringify(row.was))) at[last] = row.v;
    else if (!all.length && box[''] === row.was) box[''] = row.v;
    value = box[''];
  }
  // 원본에서 고친 값
  const kept = mine.src?.[file.includes('/') ? file : 'data/' + file] ?? [];
  // 이름표(칸 이름)는 값을 다 넣은 뒤에. 칸의 차례는 그대로 둔다
  for (const row of [...kept.filter((r) => !r.key), ...kept.filter((r) => r.key)]) {
    if (key !== '' && row.at[0] !== key) continue;
    const keys = key === '' ? ['', ...row.at] : ['', ...row.at.slice(1)], last = keys.pop()!, box = { '': value } as Record<string, any>;
    let at: any = box;
    for (const k of keys) at = at?.[k];
    if (row.key) {
      if (at && row.at.length > (key === '' ? 0 : 1) && last in at && !((row.v as string) in at)) for (const [k, v] of Object.entries(at)) { delete at[k]; at[k === last ? row.v as string : k] = v; }
    } else if (at && at[last] === row.was) at[last] = row.v;
    value = box[''];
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
