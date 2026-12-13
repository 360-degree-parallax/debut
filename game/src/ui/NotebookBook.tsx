// 수첩 업무 · 대본 탭과 장면 속 장 카드(DEC-153 N2). 글은 data/notebook-pages.json, 값은 core/book.ts.
import type { GameState } from '../core/model';
import { BOOK_UI, scheduleRows } from '../core/book';
import type { BookLeaf } from './StoryBook';

/** 장면 안에서 연 수첩이 넘겨 주는 것: 지금 장면의 장 · 대본 줄 · 되돌아가기 */
export interface SceneBook {
  tasks: BookLeaf[];
  people: BookLeaf[];
  /** 지금 화면 아래에 펼쳐진 장(목록 맨 앞에 옴) */
  active: BookLeaf;
  quotes: { name: string; text: string; note: boolean; results: string[] }[];
  idx: number;
  jump: (i: number) => void;
}

/** 지금 보이는 장을 맨 앞으로 */
export const leadFirst = (leaves: BookLeaf[], active: BookLeaf): BookLeaf[] => [...leaves.filter((l) => l.key === active.key), ...leaves.filter((l) => l.key !== active.key)];

export function LeafCard({ leaf }: { leaf: BookLeaf }) {
  return <article class="nb-leaf" data-leaf={leaf.key} style={{ '--ink': leaf.color } as never}><small>{leaf.title}</small>{leaf.content}</article>;
}

/** 업무 탭: 장면에서 연 수첩은 이 장면의 장이 맨 앞 → (아래 N3 장부). 홈에서 연 수첩은 오늘 일정 장이 맨 앞 */
export function TaskTab({ s, scene }: { s: GameState; scene?: SceneBook }) {
  const lead = scene ? leadFirst(scene.tasks, scene.active) : [];
  const today = !lead.some((l) => l.key === 'schedule');
  return (
    <div class="nb-task">
      {today && (
        <article class="nb-leaf" data-leaf="today" style={{ '--ink': BOOK_UI.defaultColor } as never}>
          <small>{BOOK_UI.todayTitle}</small>
          {scheduleRows(s).map((r) => <div key={r.slot}><time>{r.label}</time> {r.name}</div>)}
        </article>
      )}
      {lead.map((l) => <LeafCard key={l.key} leaf={l} />)}
    </div>
  );
}

/** 대본 탭: 지금 장면의 줄(누르면 그 줄로) */
export function ScriptTab({ scene }: { s: GameState; scene?: SceneBook }) {
  return (
    <div class="nb-script">
      {scene?.quotes.map((q, i) => (q.text || q.name) && (
        <button class={`sl-quote ${q.note ? 'note' : ''}`} key={i} aria-current={scene.idx === i} onClick={() => scene.jump(i)}>
          {q.name && <b>{q.name}</b>}{q.text}{q.results.map((r) => <small key={r}>{r}</small>)}
        </button>
      ))}
      {!scene?.quotes.length && <p class="muted">{BOOK_UI.empty}</p>}
    </div>
  );
}
