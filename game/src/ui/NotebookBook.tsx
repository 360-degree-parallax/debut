import {WeeklyAgenda} from './WeeklyAgenda';
import {Dash,ScriptIndex,padDay} from './BookPages';
import {dayTitle} from './chapter';
import { availableSources, recorded } from '../core/wordReview';
// 수첩 업무 · 대본 탭과 장면 속 장 카드(DEC-153 N2). 글은 data/notebook-pages.json, 값은 core/book.ts.
import type { GameState } from '../core/model';
import { BOOK_UI } from '../core/book';
import { scheduleRows } from '../core/book-schedule';
import { R } from '../game';
import { tutCond, tutScene, tutView } from '../core/tutscene';
import { seenByDay } from '../core/replay';
import { useState } from 'preact/hooks';
import { TutScene } from './TutScene';
import { todoViews } from '../core/todo';
import { NOTES, memberClues, noteViews } from '../core/notes';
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
export function TaskTab({ s, scene, pick, open }: { pick:(id:string)=>void;open?:(id:string)=>void;s: GameState; scene?: SceneBook }) {
  const records = availableSources(s).filter(c => recorded(s, c.id));
  const lead = scene ? leadFirst(scene.tasks, scene.active) : [];
  const today = !lead.some((l) => l.key === 'schedule');
  return (
    <div class="nb-task">
      {!scene&&<Dash s={s} pick={pick} open={open}/>}
      {scene&&today && (
        <article class="nb-leaf" data-leaf="today" style={{ '--ink': BOOK_UI.defaultColor } as never}>
          <small>{BOOK_UI.todayTitle}</small>
          {scheduleRows(s).map((r) => <div key={r.slot}><time>{r.label}</time> {r.name}</div>)}
        </article>
      )}
      {lead.map((l) => <LeafCard key={l.key} leaf={l} />)}
      {!scene&&s.day>=7&&<WeeklyAgenda s={s}/>}
      <TodoLedger s={s} />
      {records.length > 0 && <details class="nb-leaf" style={{ '--ink': BOOK_UI.defaultColor } as never}>
        <summary>PULSE 검토 기록　{records.length}</summary>
        {records.map(c => <div key={c.id}><small>{c.title} · {c.from}</small>{c.memo}</div>)}
      </details>}
    </div>
  );
}

/** 업무 장부(DEC-153 N3): 안 끝난 일(넘어온 일 표시) → 오늘 끝낸 일. 벌칙 없음 */
export function TodoLedger({ s }: { s: GameState }) {
  const rows = todoViews(s, (e) => tutCond(s, R, e));
  const T = BOOK_UI.todo;
  if (!rows.length) return <p class="muted nb-todo-empty">{T.empty}</p>;
  return (
    <article class="nb-leaf nb-todo" data-leaf="todo" style={{ '--ink': BOOK_UI.defaultColor } as never}>
      <small>{T.head}</small>
      {rows.map((t) => (
        <div key={t.id} class={t.done ? 'done' : ''} data-todo={t.id}>
          <i class={`sl-check ${t.done ? '' : 'empty'}`}>{t.done ? '✓' : ''}</i>{t.text}
          {t.carried && <small class="nb-carried">{T.carried}</small>}
        </div>
      ))}
    </article>
  );
}

/** 대본 탭: 지금 장면의 줄(누르면 그 줄로) + 지난 장면 다시 읽기(DEC-153 N6, 날짜별 · 값 변화 없음) */
export function ScriptTab({ s, scene }: { s: GameState; scene?: SceneBook }) {
  const [replay, setReplay] = useState<string | null>(null);
  const days = seenByDay(s);
  const sc = replay ? tutScene(replay) : undefined;
  const U = BOOK_UI.replay;
  return (
    <div class="nb-script">
      {scene && <>
        <h3 class="nb-sh">{U.now}</h3>
        {scene.quotes.map((q, i) => (q.text || q.name) && (
          <button class={`sl-quote ${q.note ? 'note' : ''}`} key={i} aria-current={scene.idx === i} onClick={() => scene.jump(i)}>
            {q.name && <b>{q.name}</b>}{q.text}{q.results.map((r) => <small key={r}>{r}</small>)}
          </button>
        ))}
      </>}
      {!scene&&<ScriptIndex s={s} select={setReplay}/>}
      <h3 class="nb-sh">{U.head}</h3>
      {days.length ? [...days].reverse().map((d) => (
        <section key={d.day} class="nb-seen" data-day={d.day}>
          <h4><em>{padDay(d.day)}</em>　{dayTitle(d.day+1)}</h4>
          <ul>
            {d.ids.map((id) => (
              <li key={id}><button class="nb-replay-btn" data-replay={id} onClick={() => setReplay(id)}>{tutScene(id)?.chapter || id}</button></li>
            ))}
          </ul>
        </section>
      )) : <p class="muted">{U.empty}</p>}
      {sc && <TutScene s={s} v={tutView(s, R, sc)} run={noop} replay={() => setReplay(null)} modal />}
    </div>
  );
}

const noop = () => {};

/** 멤버 관찰 노트(DEC-153 N4): 장면에서 보고 들은 것 한 줄씩. 단서(N7)는 꼬리표 */
export function NoteList({ s, id }: { s: GameState; id: string }) {
  const rows = noteViews(s, id);
  return (
    <section class="nb-notes" aria-label={NOTES.ui.head}>
      <h3>{NOTES.ui.head}</h3>
      {rows.length ? (
        <ul class="nb-list small">{rows.map((n) => <li key={n.key} data-note={n.key}>{n.text}{n.clue && <span class="chip nb-clue">{NOTES.ui.clue}</span>}</li>)}</ul>
      ) : <p class="muted small">{NOTES.ui.empty}</p>}
      {memberClues(s, id).map((c) => (
        <p key={c.id} class={`small nb-clues ${c.ready ? 'ready' : ''}`} data-clue={c.id}>
          <b>{c.label}</b> {NOTES.ui.clueCount} {c.have}/{c.need}{c.ready && ` · ${NOTES.ui.clueReady}`}
        </p>
      ))}
    </section>
  );
}
