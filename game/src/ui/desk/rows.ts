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
