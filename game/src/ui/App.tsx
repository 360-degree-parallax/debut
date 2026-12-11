// 화면 층: 엔진 상태를 읽어 그리기만 한다. 숨김 값(관계 숫자 · 기질 · 화법 · 포텐 · 로열 · 양심)은 여기서 쓰지 않음.
import { useEffect, useRef, useState } from 'preact/hooks';
import { queueMinutes } from '../core/day';
import { incidentDef, optionOpen } from '../core/incidents';
import { GRADE_NAME, chance, chanceWord } from '../core/judge';
import { SKILL_LABEL, STATE_LABEL } from '../core/labels';
import { COMPETENCES, SKILL_NAME, competenceLevel, needText, skillLevel } from '../core/manager';
import type { Change, GameState, Incident, ResultCard } from '../core/model';
import { band3 } from '../core/relations';
import { deserialize, serialize } from '../core/save';
import { AREAS, TASKS, approachOpen, taskChance, taskDef, taskMinutes, type TaskDef } from '../core/tasks';
import { DevPanel } from '../dev/DevPanel';
import { act, newTestGame, R, subjects } from '../game';
import { pickOneLiner } from '../text/oneliners';
import { Week } from './Week';

const KEY = 'debut-save';
// 개발자 도구: 주소 끝 ?dev 또는 #dev (Claude 아티팩트에서는 #dev만 전달됨)
const DEV = new URLSearchParams(location.search).has('dev') || location.hash === '#dev';
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

export const fmtTime = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const fmtDay = (d: number) => `DAY ${d + 1} (${WEEK[(d + 4) % 7]})`;
const fmtWon = (v: number) => `${Math.round(v).toLocaleString('ko-KR')}원`;
const fmtHours = (min: number) => (min < 60 ? `${min}분` : min % 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분` : `${min / 60}시간`);
type Run = (f: (s: GameState) => unknown) => void;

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
  const run: Run = (f) => { f(st.current); redraw(); };

  // 실제 시계: 시험판은 게임 1시간 = 실제 3초(DEC-073). 창을 닫았다 열면 지난 만큼 따라잡음.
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
  const cpLeft = s.checkpoint.day - s.day;
  return (
    <div class="wrap">
      <header>
        <b>DEBUT</b> <span class="muted">시험판 · 시험 멤버 3명 · 값은 모두 가안</span>
        <span class="hdr-stat">기력 <Bar v={s.manager.energy} /></span>
        <span class="hdr-stat">잔고 {fmtWon(s.company.balance)}</span>
        <span class="hdr-stat">{s.checkpoint.done ? s.checkpoint.name + ' 끝' : `${s.checkpoint.name} D-${cpLeft}`}</span>
        <span class="clock">{fmtDay(s.day)} {fmtTime(s.minute)}</span>
      </header>
      <main>
        <Phone s={s} run={run} />
        {s.week ? <Week s={s} run={run} /> : <Today s={s} run={run} />}
        <aside>
          <ManagerPanel s={s} />
          <Notebook s={s} />
        </aside>
      </main>
      {DEV && <DevPanel s={s} run={run} speed={speed} setSpeed={setSpeed} reset={() => { st.current = newTestGame(Date.now() % 1e9); redraw(); }} />}
    </div>
  );
}

const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? '시스템';

function Bar({ v, max = 100 }: { v: number; max?: number }) {
  const p = Math.max(0, Math.min(100, (v / max) * 100));
  return <span class={`bar ${p < 30 ? 'low' : ''}`}><span class="track"><span class="fill" style={{ width: `${p}%` }} /></span><em>{Math.round(v)}</em></span>;
}

// ── 업무폰 ─────────────────────────────────────────
const CH = [['dm', '개인'], ['group', '단톡'], ['mail', '메일'], ['news', '뉴스']] as const;

function Phone({ s, run }: { s: GameState; run: Run }) {
  const [tab, setTab] = useState<(typeof CH)[number][0]>('dm');
  const list = s.inbox.filter((m) => m.channel === tab).slice(-40).reverse();
  const unread = (c: string) => s.inbox.filter((m) => m.channel === c && !m.read).length;
  return (
    <section class="phone">
      <h2>업무폰 · LINK</h2>
      <div class="tabs">
        {CH.map(([c, label]) => (
          <button key={c} class={tab === c ? 'on' : ''} onClick={() => setTab(c)}>{label}{unread(c) ? <i>{unread(c)}</i> : null}</button>
        ))}
        <button class="ghost" onClick={() => run((x) => x.inbox.forEach((m) => { if (!m.incident) m.read = true; }))}>모두 읽음</button>
      </div>
      <ul class="msgs">
        {list.length === 0 && <li class="muted">아직 연락이 없다.</li>}
        {list.map((m) => {
          const inc = m.incident ? s.incidents.find((i) => i.uid === m.incident) : undefined;
          return (
            <li key={m.id} class={m.read ? '' : 'new'}>
              <div class="who">{nameOf(s, m.from)} <span class="muted">{fmtDay(m.day)} {fmtTime(m.minute)}</span></div>
              <div class="bubble">{m.text}</div>
              {inc && inc.status === 'open' && <Options s={s} inc={inc} run={run} compact />}
              {inc && inc.status !== 'open' && (
                <div class="small muted">→ {incidentDef(inc.id)?.options.find((o) => o.id === inc.chosen)?.label}{inc.status === 'expired' ? ' (시한 지나 멤버가 정함)' : ''}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Options({ s, inc, run, compact }: { s: GameState; inc: Incident; run: Run; compact?: boolean }) {
  const def = incidentDef(inc.id)!;
  return (
    <div class={`opts ${compact ? 'compact' : ''}`}>
      {def.options.map((o) => {
        const open = optionOpen(s, o, R);
        const p = o.check ? chance(s, { ...o.check, members: inc.members }, R) : null;
        return (
          <button key={o.id} disabled={!open} onClick={() => run((x) => act.choose(x, inc.uid, o.id))}>
            {o.label}
            {open && p !== null && <span class="pct"> {SKILL_NAME[o.check!.skill]} 판정 {p}%</span>}
            {!open && <span class="lock"> {needText(o.need)}</span>}
          </button>
        );
      })}
    </div>
  );
}

// ── 오늘 ───────────────────────────────────────────
function Today({ s, run }: { s: GameState; run: Run }) {
  const open = s.incidents.filter((i) => i.status === 'open');
  const blocking = open.filter((i) => i.blocking);
  const today = s.results.filter((c) => c.day === s.day).slice().reverse();
  return (
    <section class="today">
      {open.length > 0 && (
        <div class="incidents">
          {blocking.length > 0 && s.phase === 'running' && <p class="stop">급한 연락이 와서 시계가 멈췄다. 답해야 다시 흐른다.</p>}
          {open.map((inc) => <IncidentCard key={inc.uid} s={s} inc={inc} run={run} />)}
        </div>
      )}
      {(s.phase === 'morning' || s.phase === 'queue') && <Planner s={s} run={run} />}
      {s.phase === 'running' && s.running && <Running s={s} />}
      {s.phase === 'night' && (
        <>
          <h2>밤 정산</h2>
          {open.length > 0 && <p class="hint">답하지 않은 연락은 밤에 멤버가 알아서 정한다.</p>}
          <button class="primary" onClick={() => run((x) => act.endDay(x))}>하루 마치기</button>
        </>
      )}
      {s.phase !== 'morning' && s.phase !== 'queue' && (
        <>
          <h2>오늘 결과 <span class="muted">{today.length}건</span></h2>
          {today.length === 0 ? <p class="muted">아직 끝난 업무가 없다.</p> : today.map((c) => <Card key={c.id} c={c} />)}
        </>
      )}
    </section>
  );
}

function IncidentCard({ s, inc, run }: { s: GameState; inc: Incident; run: Run }) {
  const def = incidentDef(inc.id)!;
  const msg = s.inbox.find((m) => m.incident === inc.uid);
  const dl = inc.deadline - s.day * 1440;
  return (
    <div class={`inc ${inc.blocking ? 'urgent' : ''}`}>
      <div class="inc-head"><b>{def.title}</b>{inc.members.length > 0 && <span class="muted"> — {inc.members.map((id) => nameOf(s, id)).join(' · ')}</span>}
        <span class="muted small"> · {dl >= 1440 ? '내일' : fmtTime(dl)}까지</span></div>
      <p class="inc-text">{msg?.text}</p>
      <Options s={s} inc={inc} run={run} />
    </div>
  );
}

function Planner({ s, run }: { s: GameState; run: Run }) {
  const [area, setArea] = useState(AREAS[0]!);
  const [taskId, setTaskId] = useState<string>(TASKS.find((t) => t.area === AREAS[0])!.id);
  const [apprId, setApprId] = useState<string | null>(null);
  const [pick, setPick] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const t = taskDef(taskId)!;
  const appr = t.approaches.find((a) => a.id === apprId) ?? null;
  const used = queueMinutes(s);
  const toggle = (id: string) => { setErr(null); setPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-Math.max(1, t.arity)))); };
  const chooseTask = (x: TaskDef) => { setTaskId(x.id); setApprId(null); setPick((p) => (x.arity ? p.slice(-x.arity) : [])); setErr(null); };
  const ready = appr && pick.length === t.arity;
  const add = () => run((x) => { const e = act.enqueue(x, taskId, apprId!, pick); setErr(e); if (!e) setApprId(null); });

  return (
    <>
      <h2>아침 브리핑</h2>
      <ul class="brief">{s.briefing.map((b, i) => <li key={i}>{b}</li>)}</ul>

      <h2>업무 고르기 <span class="muted">오늘 {fmtHours(used)} / {R.workdayMinutes / 60}시간</span></h2>
      <div class="tabs areas">
        {AREAS.map((a) => <button key={a} class={a === area ? 'on' : ''} onClick={() => { setArea(a); chooseTask(TASKS.find((x) => x.area === a)!); }}>{a}</button>)}
      </div>
      <div class="tasks">
        {TASKS.filter((x) => x.area === area).map((x) => (
          <button key={x.id} class={`task ${x.id === taskId ? 'on' : ''}`} onClick={() => chooseTask(x)}>
            <b>{x.name}</b>
            <span class="muted small">{fmtHours(x.minutes)} · {x.arity ? `멤버 ${x.arity}명` : '멤버 없이'} · {SKILL_NAME[x.skill]} {skillLevel(s, x.skill, R)}단계 · 기력 {x.energy}</span>
          </button>
        ))}
      </div>

      {t.arity > 0 && (
        <>
          <h3>누구와</h3>
          <div class="row">
            {s.members.map((m) => <button key={m.id} class={pick.includes(m.id) ? 'on' : ''} onClick={() => toggle(m.id)}>{m.name}</button>)}
          </div>
        </>
      )}

      <h3>어떻게</h3>
      <div class="approaches">
        {t.approaches.map((a) => {
          const openA = approachOpen(s, a, R);
          const p = taskChance(s, { task: t.id, approach: a.id, members: pick.length === t.arity ? pick : [] }, R);
          const min = taskMinutes({ task: t.id, approach: a.id });
          return (
            <button key={a.id} class={`appr ${a.id === apprId ? 'on' : ''}`} disabled={!openA} onClick={() => { setApprId(a.id); setErr(null); }}>
              <span>{a.label}</span>
              {openA
                ? <span class="pct">{p}% <em>{chanceWord(p)}</em> · {fmtHours(min)}</span>
                : <span class="lock">{needText(a.need)}</span>}
            </button>
          );
        })}
      </div>
      <p class="hint">
        {!appr ? '방식을 고르세요. 성공 가능성은 내 기술 단계 · 자질 · 기력 · 멤버와의 사이로 정해진다.'
          : pick.length < t.arity ? `멤버를 ${t.arity - pick.length}명 더 고르세요.`
            : `${t.name} · ${appr.label}${pick.length ? ' — ' + pick.map((id) => nameOf(s, id)).join(' · ') : ''}. 「큐에 넣기」를 누르세요.`}
      </p>
      <button class="primary" disabled={!ready} onClick={add}>큐에 넣기</button>
      {err && <p class="err">못 넣음: {ERR_TEXT[err] ?? err}</p>}

      <h2>오늘 큐 <span class="muted">{s.queue.length}건</span></h2>
      <ol class="queue">
        {s.queue.map((o) => {
          const d = taskDef(o.task)!;
          return (
            <li key={o.uid}>
              <b>{d.name}</b> · {d.approaches.find((a) => a.id === o.approach)?.label}
              {o.members.length > 0 && <> — {o.members.map((id) => nameOf(s, id)).join(' · ')}</>}
              <span class="muted small"> {taskChance(s, o, R)}% · {fmtHours(taskMinutes(o))}</span>
              <button class="ghost" onClick={() => run((x) => act.dequeue(x, o.uid))}>빼기</button>
            </li>
          );
        })}
      </ol>
      <div class="row">
        <button class="primary" disabled={s.queue.length === 0} onClick={() => run((x) => act.start(x))}>업무 시작</button>
        {s.queue.length === 0 && <button class="ghost" onClick={() => run((x) => { act.start(x); act.endDay(x); })}>업무 없이 하루 쉬기</button>}
      </div>
    </>
  );
}

function Running({ s }: { s: GameState }) {
  const r = s.running!;
  const d = taskDef(r.order.task)!;
  const p = ((s.minute - r.startedAt) / Math.max(1, r.endsAt - r.startedAt)) * 100;
  return (
    <>
      <h2>진행 중</h2>
      <p>
        <b>{d.name}</b> · {d.approaches.find((a) => a.id === r.order.approach)?.label}
        {r.order.members.length > 0 && <> — {r.order.members.map((id) => nameOf(s, id)).join(' · ')}</>}
        <span class="muted"> · {fmtTime(r.endsAt)} 끝</span>
      </p>
      <div class="progress"><span style={{ width: `${Math.min(100, p)}%` }} /></div>
      <p class="muted small">남은 큐 {s.queue.length}건 · 기다리는 동안 업무폰에 연락이 온다.</p>
    </>
  );
}

function Card({ c }: { c: ResultCard }) {
  return (
    <div class={`rcard g-${c.roll?.grade ?? 'none'}`}>
      <div class="rc-head"><b>{c.title}</b>{c.approach && <span class="chip">{c.approach}</span>}<span class="muted small">{fmtTime(c.minute)}</span></div>
      {c.roll && (
        <div class="dice">
          {c.roll.skill ? `${SKILL_NAME[c.roll.skill]} 판정 · ` : ''}주사위 <b>{c.roll.roll}</b> / 기준 {c.roll.target} → <b class="grade">{GRADE_NAME[c.roll.grade]}</b>
        </div>
      )}
      <p>{c.text}</p>
      {c.changes.length > 0 && <div class="chips">{c.changes.map((x) => <ChangeChip key={x.label} x={x} />)}</div>}
      {c.relationNotes.map((n) => <p key={n} class="rel-note">{n}</p>)}
    </div>
  );
}

function ChangeChip({ x }: { x: Change }) {
  const v = x.unit === '원' ? `${x.by > 0 ? '+' : ''}${Math.round(x.by).toLocaleString('ko-KR')}원` : `${x.by > 0 ? '+' : ''}${x.by}`;
  return <span class={`ch ${x.by > 0 ? 'up' : 'down'}`}>{x.label} {v}</span>;
}

const ERR_TEXT: Record<string, string> = {
  시간: '오늘 업무 시간(14시간)을 넘어요. 큐에서 하나를 빼세요.',
  인원: '이 업무의 인원 수와 고른 멤버 수가 달라요.',
  '중복 인원': '같은 멤버를 두 번 골랐어요.',
  단계: '업무가 이미 진행 중이에요.',
  잠김: '이 방식은 기술 단계가 모자라요.',
};

// ── 오른쪽: 매니저 · 멤버 ─────────────────────────
function ManagerPanel({ s }: { s: GameState }) {
  return (
    <section class="mgr">
      <h2>나 · 매니저 <span class="muted small">역량 이름 · 단계는 가안</span></h2>
      {COMPETENCES.map((c) => {
        const lv = competenceLevel(s, c.id, R);
        return (
          <div key={c.id} class="comp">
            <div><b>{c.name}</b> <span class="lv">{'●'.repeat(lv)}{'○'.repeat(5 - lv)}</span></div>
            <div class="small">
              {c.skills.map(([id, n]) => {
                const sl = skillLevel(s, id, R);
                const next = R.skillLevels[sl];
                return <span key={id} class="sk">{n} {sl}{next !== undefined && <span class="muted"> ({s.manager.xp[id] ?? 0}/{next})</span>}</span>;
              })}
            </div>
          </div>
        );
      })}
      <h2>회사 · 그룹</h2>
      <div class="small">잔고 {fmtWon(s.company.balance)} · 신임(가안) <Bar v={s.company.trust} /></div>
      <div class="small">인기 <Bar v={s.group.popularity} /> 팬덤 <Bar v={s.group.fandom} /> 여론 <Bar v={s.group.opinion} /></div>
      {s.checkpoint.result && <p class="small"><b>{s.checkpoint.name}</b>: {s.checkpoint.result}</p>}
    </section>
  );
}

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
