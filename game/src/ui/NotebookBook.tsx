import {WeekendRoomEvidence} from './WeekendRoomEvidence';
import {dailyFrom} from '../core/day-flow';
import {planOf,question,questionId,workLine,workAction} from '../core/call-work';
import {WeeklyAgenda} from './WeeklyAgenda';
import {Dash} from './BookPages';
import {pastScenes} from '../core/book-pages';
import {extras,shortIntro} from '../core/tutorial-b';
import {episode} from '../core/weekly-prologue';
import {dayTitle} from './chapter';
import {Pic} from './NotebookPic';
import {MemberFace} from './Face';
import {RosterPixel} from './RosterPixel';
import {memberColor} from './vn-logic';
import {photoOf} from './desk/Saves';
import {MeetShot,NOTE,dayLabel,meetScene} from './desk/FirstPage';
import desk from '../../data/desk.json';
import {sceneName} from './chapter';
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

/** 업무 탭: 장면에서 연 수첩은 이 장면의 장이 맨 앞 → (아래 N3 장부) */
export function TaskTab({ s, scene, pick, open, run }: { run?:(f:(x:GameState)=>unknown)=>void; pick:(id:string)=>void;open?:(id:string)=>void;s: GameState; scene?: SceneBook }) {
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
  const lead = scene ? leadFirst(scene.tasks, scene.active) : [];
  const today = !lead.some((l) => l.key === 'schedule');
  return (
    <div class="nb-task">
      {!scene&&w?.rehearsed==null&&call}
      {!scene&&<Dash s={s} pick={pick} open={open}/>}
      {scene&&today && (
        <article class="nb-leaf" data-leaf="today" style={{ '--ink': BOOK_UI.defaultColor } as never}>
          <small>{BOOK_UI.todayTitle}</small>
          {scheduleRows(s).map((r) => <div key={r.slot}><time>{r.label}</time> {r.name}</div>)}
        </article>
      )}
      {lead.map((l) => <LeafCard key={l.key} leaf={l} />)}
      {!scene&&dailyFrom(s)&&<WeeklyAgenda s={s}/>}
      <TodoLedger s={s} />
      {records.length > 0 && <details class="nb-leaf" style={{ '--ink': BOOK_UI.defaultColor } as never}>
        <summary>PULSE 검토 기록　{records.length}</summary>
        {records.map(c => <div key={c.id}><small>{c.title} · {c.from}</small>{c.memo}</div>)}
      </details>}
      {/* DEC-203: 자료 찾기는 수첩에서 평일에도. 첫 주말(DAY 6 · 7)의 조사 탭도 여기로 옮김 */}
      {!scene&&run&&s.day>=5&&<WeekendRoomEvidence s={s} run={run}/>}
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
  // 여러 장면을 한 줄로 묶은 것은 차례로 이어 읽음(닫으면 멈춤)
  const [queue, setQueue] = useState<string[]>([]);
  const replay = queue[0];
  const setReplay = (id: string) => setQueue([id]);
  // 회차 번호가 아니라 실제로 본 날의 주차로 묶음(지나온 길과 같음)
  const weeks: {week:number;ids:string[]}[]=[];
  for(const row of seenByDay(s))for(const id of row.ids){
    const week=Math.floor(row.day/7)+1;
    let group=weeks.find(d=>d.week===week);
    if(!group){group={week,ids:[]};weeks.push(group);}
    group.ids.push(id);
  }
  const sc = replay ? tutScene(replay) : undefined;
  const U = BOOK_UI.replay;
  const past = scene ? [] : pastScenes(s, R);
  const last = past[0];
  const sceneFace = (id: string) => s.members.find((m) => m.name === past.find((x) => x.id === id)?.who)?.id;
  const bonus = !scene && shortIntro(s) ? extras.filter((p) => p.id !== 'b.drama' && s.day >= p.day) : [];
  const pic = last && photoOf(s, last.day);
  // DEC-352: 1주차는 사진이 붙는 모양(첫 만남은 연습실 + 새 멤버 넷, 목록에 작은 사진)
  const week1 = !scene && s.day < 7;
  const meet = week1 ? meetScene(s) : undefined;
  const dayOf = (id: string) => seenByDay(s).find((d) => d.ids.includes(id))?.day ?? 0;
  // 1주차 목록: 같은 날의 같은 제목은 한 줄(차례로 이어 읽음). 다른 날에 또 나오는 제목은 아래에 요일을 붙임
  const rowsOf = (week: number, ids: string[]) => {
    const rows: { ids: string[]; label: string; day: number; when?: string }[] = [];
    for (const id of ids) {
      const day = dayOf(id), label = id === meet ? NOTE.meet : sceneName(id);
      const same = week === 1 && !scene ? rows.find((r) => r.day === day && r.label === label) : undefined;
      if (same) same.ids.push(id);
      else rows.push({ ids: [id], label, day });
    }
    if (week === 1 && !scene) for (const r of rows) if (rows.some((x) => x !== r && x.label === r.label)) r.when = dayLabel(r.day);
    return rows;
  };
  return (
    <div class={'nb-script' + (last ? ' nb-two' : '')}>
      {last && <div class={'nb-col nb-recent' + (week1 ? ' first' : '')}>
        <div class="nb-recent-pic">
          {meet === last.id ? <MeetShot s={s} /> : <Pic s={s} path={pic!} frame={week1 ? 5 / 3 : undefined} />}
          {!week1 && <small>최근에 읽은 장면</small>}
          <b>{meet === last.id ? NOTE.meet : dayTitle(episode(last.id)) ?? last.title}</b>
          {!week1 && last.quote && <span>{last.quote}</span>}
        </div>
        {week1 && <div class="nb-first-note"><p><small>{dayLabel(last.day)}</small></p>{last.day === s.day && <p>{NOTE.stuck}</p>}</div>}
        <button type="button" class="nb-again" data-replay={last.id} onClick={() => setReplay(last.id)}>{desk.book.again}</button>
      </div>}
      <div class="nb-col">
      {scene && <>
        <h3 class="nb-sh">{U.now}</h3>
        {scene.quotes.map((q, i) => (q.text || q.name) && (
          <button class={`sl-quote ${q.note ? 'note' : ''}`} key={i} aria-current={scene.idx === i} onClick={() => scene.jump(i)}>
            {q.name && <b>{q.name}</b>}{q.text}{q.results.map((r) => <small key={r}>{r}</small>)}
          </button>
        ))}
      </>}
      {!!bonus.length && <section class="nb-seen"><h4><em>첫 주 번외</em></h4><ul>
        {bonus.map((p) => <li key={p.id}><button class="nb-replay-btn" onClick={() => setReplay(p.id)}>{p.title}</button></li>)}
      </ul></section>}
      {scene && <h3 class="nb-sh">{U.head}</h3>}
      {weeks.length ? [...weeks].reverse().map((d) => (
        <section key={d.week} class="nb-seen" data-week={d.week}>
          <h4><em>{d.week}주차</em></h4>
          <ul>
            {rowsOf(d.week, d.ids).map(({ ids: [id = '', ...more], label, when }) => (
              <li key={id}><button class="nb-replay-btn" data-replay={id} onClick={() => setQueue([id, ...more])}>{week1 && <i class="nb-thumb">{id === meet ? <MeetShot s={s} /> : <Pic s={s} path={photoOf(s, dayOf(id))} frame={1.5} />}</i>}{!week1 && !scene && sceneFace(id) && <i class="nb-sface" style={{ '--c': memberColor(sceneFace(id)!)?.bg } as never}><RosterPixel id={sceneFace(id)!} kind="portrait" fallback={<MemberFace id={sceneFace(id)!} size={32} />} /></i>}{when ? <span>{label}<small class="nb-when">{when}</small></span> : label}</button></li>
            ))}
          </ul>
        </section>
      )) : <p class="muted">{U.empty}</p>}
      </div>
      {sc && <TutScene key={sc.id} s={s} v={tutView(s, R, sc)} run={noop} replay={() => setQueue((q) => q.slice(1))} stopReplay={() => setQueue([])} modal />}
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
