// 화면 층: 엔진 상태를 읽어 그리기만 한다. 숨김 값(관계 숫자 · 기질 · 화법 · 포텐)은 여기서 쓰지 않음.
import { useEffect, useRef, useState } from 'preact/hooks';
import { TASK_LABEL, SKILL_LABEL, STATE_LABEL } from '../core/labels';
import type { GameState, TaskKind } from '../core/model';
import { band3 } from '../core/relations';
import { deserialize, serialize } from '../core/save';
import { taskArity, taskMinutes } from '../core/tasks';
import { queueMinutes } from '../core/day';
import { act, F, R, newTestGame, subjects } from '../game';
import { pickOneLiner } from '../text/oneliners';
import { DevPanel } from '../dev/DevPanel';

const KEY = 'debut-save';
// 개발자 도구: 주소 끝 ?dev 또는 #dev (Claude 아티팩트에서는 #dev만 전달됨)
const DEV = new URLSearchParams(location.search).has('dev') || location.hash === '#dev';
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

export const fmtTime = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const fmtDay = (d: number) => `DAY ${d + 1} (${WEEK[(d + 4) % 7]})`;

function load(): GameState {
  try {
    const t = localStorage.getItem(KEY);
    if (t) return deserialize(t);
  } catch (e) { console.warn('저장 불러오기 실패, 새로 시작', e); }
  return newTestGame();
}

export function App() {
  const st = useRef<GameState>(load());
  const [, setN] = useState(0);
  const [speed, setSpeed] = useState(1);
  const redraw = () => {
    st.current.lastReal = Date.now();
    try { localStorage.setItem(KEY, serialize(st.current)); } catch { /* 저장 못 하는 환경이면 이번 창에서만 진행 */ }
    setN((n) => n + 1);
  };
  const run = (f: (s: GameState) => unknown) => { f(st.current); redraw(); };

  // 실제 시계: 게임 1시간 = 실제 1분(가안). 창을 닫았다 열면 지난 만큼 따라잡음(지금 큐 끝까지).
  useEffect(() => {
    const s = st.current;
    if (s.phase === 'running' && s.lastReal) {
      const gameMin = Math.floor((Date.now() - s.lastReal) / (R.realMsPerGameHour / 60));
      if (gameMin > 0) act.tick(s, gameMin);
    }
    redraw();
    let acc = 0;
    const id = setInterval(() => {
      if (st.current.phase !== 'running') return;
      acc += (250 * speed) / (R.realMsPerGameHour / 60);
      const whole = Math.floor(acc);
      if (whole > 0) { acc -= whole; act.tick(st.current, whole); redraw(); }
    }, 250);
    return () => clearInterval(id);
  }, [speed]);

  const s = st.current;
  return (
    <div class="wrap">
      <header>
        <b>DEBUT</b> <span class="muted">시험판 · 시험 멤버 3명(제품 인원 아님)</span>
        <span class="clock">{fmtDay(s.day)} {fmtTime(s.minute)}</span>
      </header>
      <main>
        <Phone s={s} onRead={() => run((x) => x.inbox.forEach((m) => (m.read = true)))} />
        <Today s={s} run={run} />
        <Notebook s={s} />
      </main>
      {DEV && <DevPanel s={s} run={run} speed={speed} setSpeed={setSpeed} reset={() => { st.current = newTestGame(Date.now() % 1e9); redraw(); }} />}
    </div>
  );
}

function nameOf(s: GameState, id: string) {
  return s.members.find((m) => m.id === id)?.name ?? '시스템';
}

function Phone({ s, onRead }: { s: GameState; onRead: () => void }) {
  const [tab, setTab] = useState<'dm' | 'group'>('dm');
  const list = s.inbox.filter((m) => m.channel === tab).slice(-40).reverse();
  const unread = (c: string) => s.inbox.filter((m) => m.channel === c && !m.read).length;
  return (
    <section class="phone">
      <h2>업무폰 · LINK</h2>
      <div class="tabs">
        <button class={tab === 'dm' ? 'on' : ''} onClick={() => setTab('dm')}>개인 {unread('dm') ? <i>{unread('dm')}</i> : null}</button>
        <button class={tab === 'group' ? 'on' : ''} onClick={() => setTab('group')}>단톡 {unread('group') ? <i>{unread('group')}</i> : null}</button>
        <button class="ghost" onClick={onRead}>모두 읽음</button>
      </div>
      <ul class="msgs">
        {list.length === 0 && <li class="muted">아직 연락이 없다.</li>}
        {list.map((m) => (
          <li key={m.id} class={m.read ? '' : 'new'}>
            <div class="who">{nameOf(s, m.from)} <span class="muted">{fmtDay(m.day)} {fmtTime(m.minute)}</span></div>
            <div class="bubble">{m.text}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Today({ s, run }: { s: GameState; run: (f: (s: GameState) => unknown) => void }) {
  const [kind, setKind] = useState<TaskKind>('schedule');
  const [pick, setPick] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const need = taskArity(kind);
  const toggle = (id: string) => { setErr(null); setPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-need))); };
  const used = queueMinutes(s, F);
  const add = () => run((x) => { const e = act.enqueue(x, kind, pick); setErr(e); if (!e) setPick([]); });
  const todayLog = s.log.filter((l) => l.day === s.day);

  return (
    <section class="today">
      {(s.phase === 'morning' || s.phase === 'queue') && (
        <>
          <h2>아침 브리핑</h2>
          <ul class="brief">{s.briefing.map((b, i) => <li key={i}>{b}</li>)}</ul>
          <h2>업무 큐 짜기 <span class="muted">{Math.round(used / 6) / 10} / {R.workdayMinutes / 60}시간</span></h2>
          <div class="row">
            {(Object.keys(TASK_LABEL) as TaskKind[]).map((k) => (
              <button class={k === kind ? 'on' : ''} onClick={() => { setKind(k); setPick((p) => p.slice(-taskArity(k))); setErr(null); }}>
                {TASK_LABEL[k]} <span class="muted">{taskMinutes(k, F) / 60}h · {taskArity(k)}명</span>
              </button>
            ))}
          </div>
          <div class="row">
            {s.members.map((m) => (
              <button class={pick.includes(m.id) ? 'on' : ''} onClick={() => toggle(m.id)}>{m.name}</button>
            ))}
            <button class="primary" disabled={pick.length !== need} onClick={add}>큐에 넣기</button>
          </div>
          <p class="hint">
            {pick.length < need
              ? `${TASK_LABEL[kind]}: 멤버를 ${need - pick.length}명 더 고르세요 (${need}명 업무).`
              : `${TASK_LABEL[kind]} — ${pick.map((id) => nameOf(s, id)).join(' · ')}. 「큐에 넣기」를 누르세요.`}
          </p>
          {err && <p class="err">못 넣음: {ERR_TEXT[err] ?? err}</p>}
          <ol class="queue">
            {s.queue.map((o) => (
              <li key={o.uid}>
                {TASK_LABEL[o.kind]} — {o.members.map((id) => nameOf(s, id)).join(' · ')}
                <button class="ghost" onClick={() => run((x) => act.dequeue(x, o.uid))}>빼기</button>
              </li>
            ))}
          </ol>
          <button class="primary" disabled={s.queue.length === 0} onClick={() => run((x) => act.start(x))}>업무 시작</button>
        </>
      )}
      {s.phase === 'running' && s.running && (
        <>
          <h2>진행 중</h2>
          <p>
            {TASK_LABEL[s.running.order.kind]} — {s.running.order.members.map((id) => nameOf(s, id)).join(' · ')}
            <span class="muted"> · {fmtTime(s.running.endsAt)} 끝</span>
          </p>
          <p class="muted">기다리는 동안 업무폰에 연락이 쌓인다. 남은 큐 {s.queue.length}건.</p>
          <ResultList items={todayLog.map((l) => l.text)} />
        </>
      )}
      {s.phase === 'night' && (
        <>
          <h2>밤 정산</h2>
          <ResultList items={todayLog.map((l) => l.text)} />
          <button class="primary" onClick={() => run((x) => act.endDay(x))}>하루 마치기</button>
        </>
      )}
    </section>
  );
}

function ResultList({ items }: { items: string[] }) {
  if (!items.length) return <p class="muted">아직 끝난 업무가 없다.</p>;
  return <ul class="results">{items.map((t, i) => <li key={i}>{t}</li>)}</ul>;
}

const ERR_TEXT: Record<string, string> = {
  시간: '오늘 업무 시간(14시간)을 넘어요. 큐에서 하나를 빼세요.',
  인원: '이 업무의 인원 수와 고른 멤버 수가 달라요.',
  '중복 인원': '같은 멤버를 두 번 골랐어요.',
  단계: '업무가 이미 진행 중이에요.',
};

const WORD = { 낮음: '지침', 보통: '보통', 높음: '좋음' } as const;

function Notebook({ s }: { s: GameState }) {
  return (
    <section class="notebook">
      <h2>멤버 수첩</h2>
      {s.members.map((m) => (
        <div class="card" key={m.id}>
          <b>{m.name}</b>
          <div class="muted small">
            {(Object.keys(SKILL_LABEL) as (keyof typeof SKILL_LABEL)[]).map((k) => `${SKILL_LABEL[k]} ${Math.round(m.skills[k])}`).join(' · ')}
          </div>
          <div class="small">
            {(Object.keys(STATE_LABEL) as (keyof typeof STATE_LABEL)[]).map((k) => `${STATE_LABEL[k]} ${WORD[band3(m.state[k], R.bandEdges)]}`).join(' · ')}
          </div>
        </div>
      ))}
      <h2>관계 한줄평</h2>
      <ul class="oneliners">
        {subjects(s).map(({ label, s: sub }) => (
          <li key={label}><span class="muted small">{label}</span><br />{pickOneLiner(s, sub, R, false)?.text}</li>
        ))}
      </ul>
    </section>
  );
}
