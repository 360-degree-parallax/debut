import { WeekendRoomEvidence } from './WeekendRoomEvidence';
import { dailyFrom } from '../core/day-flow';
import { planOf, question, questionId, workLine, workAction } from '../core/call-work';
import { WeeklyAgenda } from './WeeklyAgenda';
import { watchLines } from '../core/fan-watch';
import { FanWatchNotes } from './FanWatch';
import { availableSources, recorded } from '../core/wordReview';
// 할 일 · 업무 장부 · 관찰 노트 조각. 글은 data/notebook-pages.json, 값은 core/book.ts.
import type { GameState } from '../core/model';
import { BOOK_UI } from '../core/book';
import { R } from '../game';
import { tutCond } from '../core/tutscene';
import { todoViews } from '../core/todo';
import { NOTES, memberClues, noteViews } from '../core/notes';

/** 「할 일과 기록」에 할 일 칸을 둘지: 다른 화면에서 볼 수 없는 것이 하나라도 있을 때 */
export const hasTasks = (s: GameState): boolean => !!question(s) || s.day >= 5 || !!dailyFrom(s) || !!watchLines(s, R).length
  || !!todoViews(s, (e) => tutCond(s, R, e)).length || availableSources(s).some((c) => recorded(s, c.id));
/** 할 일(DEC-381 · 403: 「할 일과 기록」의 할 일 칸). 목표는 왼쪽, 오늘 마감은 미해결, 체력은 TEAM, 한 주는 주간표에 있다 */
export function TaskTab({ s, open, run }: { run?:(f:(x:GameState)=>unknown)=>void; open?:(id:string)=>void;s: GameState }) {
  const w=question(s);
  const call=w&&<section class="op-book"><article>
    <small>DAY {Math.floor(w.at/1440)+1}　/　남도하 · 전화</small><h3>{workLine(s,w)}</h3>
    {w.prop&&w.plan!=='prop'&&<p>촬영 소품 · 수영 고글</p>}
    {w.rehearsed!=null?<p>DAY {w.rehearsed+1} · 그룹 연습에서 확인 완료</p>:
     w.plan==='prop'?<><p>질문지 맨 뒷장 · 팀 소개 순서</p>
       {run&&<button onClick={()=>run(x=>workAction(x,'draft'))}>순서 변경 요청 초안 만들기</button>}</>:
     ['relay','first'].includes(planOf(s,w))?<p>다음 그룹 연습에서 인사 순서 확인</p>:
     open&&<button onClick={()=>open(questionId)}>POST에서 확인　›</button>}
  </article></section>;
  const records = availableSources(s).filter(c => recorded(s, c.id));
  return (
    <div class="nb-task">
      {w?.rehearsed==null&&call}
      <FanWatchNotes s={s}/>
      {dailyFrom(s)&&<WeeklyAgenda s={s}/>}
      <TodoLedger s={s} />
      {records.length > 0 && <details class="nb-leaf" style={{ '--ink': BOOK_UI.defaultColor } as never}>
        <summary>PULSE 검토 기록　{records.length}</summary>
        {records.map(c => <div key={c.id}><small>{c.title} · {c.from}</small>{c.memo}</div>)}
      </details>}
      {/* DEC-203: 자료 찾기는 평일에도. 첫 주말(DAY 6 · 7)의 조사 탭도 여기로 옮김 */}
      {run&&s.day>=5&&<WeekendRoomEvidence s={s} run={run}/>}
    </div>
  );
}

/** 업무 장부(DEC-153 N3): 안 끝난 일(넘어온 일 표시) → 오늘 끝낸 일. 벌칙 없음 */
export function TodoLedger({ s }: { s: GameState }) {
  const rows = todoViews(s, (e) => tutCond(s, R, e));
  const T = BOOK_UI.todo;
  if (!rows.length) return null;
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
