// 「다음 무대에 참고」(DEC-381: PULSE 저장한 글에서). 담아 둔 문장을 다음 방송에 연결하거나 해제.
import type { GameState } from '../core/model';
import { targets, markReference, sameAir } from '../core/ending';
import type { buzzRecords } from '../core/buzzNotes';

export function StageReference({ s, note, run }: { s: GameState; note: ReturnType<typeof buzzRecords>[number]['note']; run: (f: (x: GameState) => void) => void }) {
  const list = targets(s);
  return <div class="ep-list">{list.length ? list.map((a) => {
    const marked = !!note.air && sameAir(note.air, a);
    return <button type="button" key={a.day} class="ep-action" aria-pressed={marked} onClick={() => run((x) => markReference(x, note.id, note.line, a))}>
      {a.label} · {marked ? '참고 해제' : '다음 무대에 참고'}</button>;
  }) : <small>연결할 방송이 없어요.</small>}</div>;
}
