import {WeekendRoomEvidence} from './WeekendRoomEvidence';
import {dailyFrom} from '../core/day-flow';
import {planOf,question,questionId,workLine,workAction} from '../core/call-work';
import {deskView} from '../core/operations';
import {PersonalSchedule,currentDays} from './PersonalSchedule';
import {WeeklyAgenda} from './WeeklyAgenda';
import {Dash,ScriptIndex} from './BookPages';
import {sceneName} from './chapter';
import {points} from '../core/points';
import {num} from './week-delta';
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

/** 업무 탭: 장면에서 연 수첩은 이 장면의 장이 맨 앞 → (아래 N3 장부). TEAM 「나와 회사」의 오늘 업무(0) · 약속(3)도 같은 장(DEC-201) */
export function TaskTab({ s, scene, pick, open, only, run, openWeek }: { only?:0|3;run?:(f:(x:GameState)=>unknown)=>void;openWeek?:()=>void; pick:(id:string)=>void;open?:(id:string)=>void;s: GameState; scene?: SceneBook }) {
  const page=only??0;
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
      {!scene&&(page===3||page===0&&w?.rehearsed==null)&&call}
      {page!==0&&!scene?<Operations s={s} page={page} openWeek={openWeek}/>:<>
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
      </>}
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
      {weeks.length ? [...weeks].reverse().map((d) => (
        <section key={d.week} class="nb-seen" data-week={d.week}>
          <h4><em>{d.week}주차</em></h4>
          <ul>
            {d.ids.map((id) => (
              <li key={id}><button class="nb-replay-btn" data-replay={id} onClick={() => setReplay(id)}>{sceneName(id)}</button></li>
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

import {todayGoal,evalClock} from '../core/today';
import {available} from '../core/studio';
import {missionName,missionHint} from '../core/mission-flow';
export function Operations({s,page,openWeek}:{s:GameState;page:number;openWeek?:()=>void}){
  const {month,goal,report,reportMonth,projects,promises,rows}=deskView(s,R);
  const g=todayGoal(s,R);
  const clock=evalClock(s,R,g);
  return <section class="op-book" aria-label={['','월간 목표','프로젝트','약속'][page]}>
    {page===1&&<>
      <article><small>MONTH {String(month).padStart(2,'0')}　/　DAY {s.day+1}</small>
        {g.avg!=null&&g.target!=null&&g.target>0&&!g.done?<>
          <h3>{clock.skillDebut?'데뷔 평가':g.name}　{clock.skillLeft}일 남음</h3>
          <p>본업 평균　{num(points(g.avg,R))} / {num(points(g.target,R))}　·　{g.avg>=g.target?'기준 충족':'준비 중'}</p>
          <progress aria-label="본업 평균" value={g.avg} max={g.target}/>
          {g.popTarget!=null&&g.pop!=null&&<><h3>데뷔 평가　{clock.popLeft}일 남음</h3>
            <p>인기　{g.pop.toFixed(1)} / {g.popTarget}　·　{g.pop>=g.popTarget?'기준 충족':'준비 중'}</p></>}
        </>:<><h3>{goal?.label??g.name}</h3><p>{goal?.detail??(g.done?'완료':'D−'+g.left)}</p></>}
        {s.studio?.mission?.selected&&<p>이번 주　{missionName(s.studio)}<br/>{missionHint(s.studio)}</p>}
        {openWeek&&available(s,R)&&s.day%7<5&&<button onClick={openWeek}>주간표 열기　›</button>}
      </article>
      <article><h3>월말 대표 보고</h3>
        {report?<><small>{reportMonth}개월 차 · {report.stampLabel}</small>
          {report.lines.map(l=><p key={l.kind}><b>{l.name}</b>　{l.text}</p>)}<p>{report.memo}</p></>:
          <p>첫 보고를 마치면 이곳에서 보고 내용과 대표님의 메모를 다시 볼 수 있어요.</p>}
        <details><summary>앞으로 4주　{rows.length}건</summary>{rows.map((r,i)=><p key={i}>DAY {r.day+1}　{r.title} · {r.planned?'예정':'확정'}</p>)}</details>
      </article>
    </>}
    {page===2&&<>
      {s.studio?.mission?.selected&&<article><small>이번 주 목표</small><h3>{missionName(s.studio)}</h3><p>{missionHint(s.studio)}</p></article>}
      <article><h3>개인 프로젝트</h3>{!projects.length&&<p>이번 달과 다음 달에 확정된 개인 일정이 없어요.</p>}
        {projects.map(j=>{
          const day=(j.month-1)*R.idol.monthDays+j.date-1;
          return <p key={day+'-'+j.id}><small>DAY {day+1}　{ s.processed.includes('personal:work:'+day)?'완료':day===s.day?'오늘':day>s.day?'확정':'지난 일정'}</small><br/>
            <b>{s.members.find(m=>m.id===j.member)?.name}</b>　{j.title}</p>})}</article>
    </>}
    {page===3&&<><article><h3>다가오는 약속</h3>
      {!promises.length&&<p>앞으로 4주 안에 정해진 약속이 없어요.</p>}
      {promises.map((r,i)=><p key={i}><small>DAY {r.day+1}</small>　<b>{r.title}</b><br/>{r.detail}</p>)}</article>
      <article><h3>이번 주 개인 일정</h3><PersonalSchedule s={s} days={currentDays(s)}/><p class="op-empty">이번 주에는 개인 일정이 없어요.</p></article></>}
  </section>;
}
