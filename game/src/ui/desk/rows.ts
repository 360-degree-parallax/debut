// DEC-352 「본 이야기」 1주차 목록의 줄 묶기(화면 없음 · 시험 대상)
export interface NoteRow { ids: string[]; label: string; day: number; when?: string }

/** group이면 같은 날의 같은 제목을 한 줄로 묶고(ids 차례대로 이어 읽음), 다른 날에 또 나오는 제목에는 when을 붙임 */
export function noteRows(ids: string[], dayOf: (id: string) => number, labelOf: (id: string) => string, when: (day: number) => string, group: boolean): NoteRow[] {
  const rows: NoteRow[] = [];
  for (const id of ids) {
    const day = dayOf(id), label = labelOf(id);
    const same = group ? rows.find((r) => r.day === day && r.label === label) : undefined;
    if (same) same.ids.push(id);
    else rows.push({ ids: [id], label, day });
  }
  if (group) for (const r of rows) if (rows.some((x) => x !== r && x.label === r.label)) r.when = when(r.day);
  return rows;
}

/** 뒷 주에 다시 적힌 첫 주 장면(첫날 이야기의 나머지를 다음 주에 본 경우)은 첫 주의 같은 제목 날짜로 당김: 같은 제목이 두 주에 나오지 않게 */
export function foldIntoFirstWeek(seen: { id: string; day: number }[], labelOf: (id: string) => string): { id: string; day: number }[] {
  const first = new Map<string, number>();
  for (const x of seen) if (x.day < 7 && !first.has(labelOf(x.id))) first.set(labelOf(x.id), x.day);
  return seen.map((x) => (x.day < 7 ? x : { id: x.id, day: first.get(labelOf(x.id)) ?? x.day }));
}
