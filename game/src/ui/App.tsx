// 화면 층: 엔진 상태를 읽어 그리기만 한다. 숨김 값(관계 숫자 · 기질 · 화법 · 포텐 · 로열 · 양심)은 여기서 쓰지 않음.
import { useEffect, useRef, useState } from 'preact/hooks';
import { queueMinutes } from '../core/day';
import { incidentDef, optionOpen } from '../core/incidents';
import { optionHint } from '../core/hint';
import { Fx } from './Fx';
import { GRADE_NAME, chance, chanceWord } from '../core/judge';
import { SKILL_LABEL, STATE_LABEL } from '../core/labels';
import { COMPETENCES, SKILL_NAME, competenceLevel, needText, skillLevel } from '../core/manager';
import { idolBadge } from '../core/idol';
import { SKILL_GROUPS, type Change, type GameState, type Incident, type ResultCard, type Roll } from '../core/model';
import { band3 } from '../core/relations';
import { deserialize, serialize } from '../core/save';
import { AREAS, TASKS, approachOpen, taskChance, taskDef, taskMinutes, type TaskDef } from '../core/tasks';
import { DevPanel } from '../dev/DevPanel';
import { act, newStoryGame, newTestGame, R, subjects } from '../game';
import { castStage, featureOpen, inOpening, openWeekReport } from '../core/opening';
import { Casting, FirstDayTeam, Prologue, Selection, WeekBook } from './Opening';
import { FirstWeek } from './FirstWeek';
import { fwPick, type FwTarget } from '../core/firstweek';
import { MemberFace } from './Face';
import { pickOneLiner } from '../text/oneliners';
import { Week } from './Week';
import { MonthBook } from './MonthBook';
import { ActivityOverlay, MemberLayers } from './Activity';
import { pendingActivity } from '../core/activity';
import { openReport } from '../core/notebook';
import { DayHand, useHandMode } from './DayHand';
import { gainDays, rankChanges, recentGain } from '../core/today';
import { StatusBar } from './StatusBar';
import { SaveBox } from './SaveBox';
import { ThemeSwitch } from './ThemeSwitch';
import { PlayLogBox } from './PlayLogBox';
import { logScreen, playLogLoaded, playLogNewGame, screenOf, startPlayLog } from './playlog-store';
import { CompanyPanel, CompanyScene, companyOffer } from './Company';
import { FeedNotes, NewsPane } from './Feed';
import { mailMeta } from '../core/feed';
import { feedBadge } from '../core/feed';
import { Chat, HeardNotes, IncomingCall, chatBadge } from './Chat';
import { KnownLine, ProfileCard } from './Profile';
import { GroupVoteScene } from './Naming';
import { groupVoteOpen } from '../core/naming';
import { LifeOverlay, PressNote } from './Life';
import { pendingLife } from '../core/life-night';
import { ConceptMeeting, RoleMeeting } from './Team';
import { roleMeetingOpen } from '../core/team';
import { conceptMeetingOpen } from '../core/concept';

const KEY = 'debut-save';
// 개발자 도구: 주소 끝 ?dev 또는 #dev (Claude 아티팩트에서는 #dev만 전달됨). 출시 빌드(--mode release)에서는 통째로 빠짐
const DEV = import.meta.env.MODE !== 'release' && (new URLSearchParams(location.search).has('dev') || location.hash === '#dev');
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

export const fmtTime = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const fmtDay = (d: number) => `DAY ${d + 1} (${WEEK[(d + 4) % 7]})`;
const fmtWon = (v: number) => `${Math.round(v).toLocaleString('ko-KR')}원`;
/** 잔고를 만원 단위로 짧게: 1,234만원 · +18만원 · +3.5만원 · 만원 아래는 원. */
export const fmtMan = (v: number, sign = false) => {
  const pre = sign && v > 0 ? '+' : '';
  const a = Math.abs(v);
  if (a < 10000) return `${pre}${Math.round(v).toLocaleString('ko-KR')}원`;
  const man = a >= 100000 ? Math.round(v / 10000) : Math.round(v / 1000) / 10;
  return `${pre}${man.toLocaleString('ko-KR')}만원`;
};
/** 움직임 줄이기 설정이면 연출 없이 바로. */
const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 이미 보여 준 결과 카드(새로 생긴 카드만 주사위 연출). */
const seen = new Set<string>();
// 아래 탭 다섯(DEC-080): 오늘(장면) · 채팅(LINK) · 소식 · 수첩 · 나. 휴대폰 · PC 같은 구조.
type Tab = 'today' | 'chat' | 'news' | 'note' | 'me';
const TABS: [Tab, string][] = [['today', '오늘'], ['chat', '채팅'], ['news', '소식'], ['note', '수첩'], ['me', '나']];
const CHAT_CH = ['dm', 'group'] as const;
const NEWS_CH = ['mail', 'news', 'system'] as const;
const fmtHours = (min: number) => (min < 60 ? `${min}분` : min % 60 ? `${Math.floor(min / 60)}시간 ${min % 60}분` : `${min / 60}시간`);
type Run = (f: (s: GameState) => unknown) => void;
type Choose = (inc: Incident, opt: string) => void;

/** 불러오기 실패 알림(한 번만 보여 줌). */
let loadNote: string | null = null;
let loadedFresh = false; // 저장이 없어 새 판으로 시작(플레이 기록도 새로)
function load(): GameState {
  try {
    const t = localStorage.getItem(KEY);
    if (t) return deserialize(t);
  } catch (e) {
    console.warn('저장 불러오기 실패, 새로 시작', e);
    loadNote = '예전 저장을 이어 쓸 수 없어 새 판을 시작했다.';
  }
  loadedFresh = true;
  return newStoryGame();
}

export function App() {
  const st = useRef<GameState>(load());
  useState(() => startPlayLog(st.current, DEV, loadedFresh)); // 시험 플레이 기록(한 번)
  const [, setN] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [tab, setTab] = useState<Tab>('today');
  const [chatWant, setChatWant] = useState<{ room: string; n: number } | null>(null); // 첫 7일 대화 버튼이 열 채팅 방
  const [reveal, setReveal] = useState<{ id: string; urgent: boolean } | null>(null); // 방금 고른 사건의 결과 카드
  const revealRef = useRef<typeof reveal>(null);
  revealRef.current = reveal;
  const redraw = () => {
    st.current.lastReal = Date.now();
    try { localStorage.setItem(KEY, serialize(st.current)); } catch { /* 저장 못 하는 환경이면 이번 창에서만 진행 */ }
    setN((n) => n + 1);
  };
  const run: Run = (f) => { f(st.current); redraw(); };
  /** 사건 선택: 판정은 엔진(act.choose)이 끝냄. 화면은 그 결과 카드를 주사위 연출로 보여 줄 뿐. */
  const choose: Choose = (inc, opt) => run((x) => {
    const r = act.choose(x, inc.uid, opt);
    const c = r ? x.results[x.results.length - 1] : undefined;
    if (c) { seen.add(c.id); setReveal({ id: c.id, urgent: inc.blocking }); }
  });

  // 실제 시계: 시험판은 게임 1시간 = 실제 3초(DEC-073). 창을 닫았다 열면 지난 만큼 따라잡음.
  useEffect(() => {
    const s = st.current;
    if (seen.size === 0) for (const c of s.results) seen.add(c.id); // 불러온 카드는 다시 굴리지 않음
    if (s.phase === 'running' && s.lastReal) {
      const gameMin = Math.floor((Date.now() - s.lastReal) / (R.realMsPerGameHour / 60));
      if (gameMin > 0) act.tick(s, gameMin);
    }
    redraw();
    let acc = 0;
    const id = setInterval(() => {
      if (st.current.phase !== 'running' || revealRef.current) return; // 결과를 보는 동안은 시계를 멈춤
      acc += (250 * speed) / (R.realMsPerGameHour / 60);
      const whole = Math.floor(acc);
      if (whole > 0) { acc -= whole; act.tick(st.current, whole); redraw(); }
    }, 250);
    return () => clearInterval(id);
  }, [speed]);

  const s = st.current;
  /** 첫 7일 대화 버튼: 조건은 누를 때 다시 확인된 목적지(core/firstweek.fwResolve). 이동만 함. */
  const goFw = (t: FwTarget) => {
    if (t.room) setChatWant({ room: t.room, n: (chatWant?.n ?? 0) + 1 });
    setTab(t.tab);
    scrollTo(0, 0);
    if (t.focus) setTimeout(() => document.querySelector(t.focus === 'casting' ? '.casting' : '.pane-today .choices:not(.fw-acts)')?.scrollIntoView({ block: 'start' }), 60);
  };
  const screen = screenOf(s, tab);
  useEffect(() => logScreen(st.current, screen), [screen]);
  const cpLeft = s.checkpoint.day - s.day;
  const open = s.incidents.filter((i) => i.status === 'open');
  const urgent = open.find((i) => i.blocking);
  const unread = s.inbox.filter((m) => !m.read).length;
  const unreadIn = (chs: readonly string[]) => s.inbox.filter((m) => !m.read && chs.includes(m.channel)).length;
  const count: Record<Tab, number> = { today: 0, chat: chatBadge(s), news: unreadIn(NEWS_CH) + feedBadge(s), note: 0, me: 0 };
  void unread; void open; void cpLeft;
  const revealCard = reveal ? s.results.find((c) => c.id === reveal.id) : undefined;
  const resetTo = (g: GameState) => { st.current = g; seen.clear(); setReveal(null); redraw(); };
  // 개발자 도구는 화면 위에 떠 있는 서랍(한 화면 규칙 DEC-082를 깨지 않게)
  const dev = DEV && (
    <details class="devdock">
      <summary>DEV</summary>
      <DevPanel s={s} run={run} speed={speed} setSpeed={setSpeed} reset={() => { const g = newStoryGame(Date.now() % 1e9); playLogNewGame(g); resetTo(g); }} quick={() => { const g = newTestGame(Date.now() % 1e9); playLogNewGame(g); resetTo(g); }} />
    </details>
  );
  if (s.opening?.stage === 'prologue') {
    return (
      <div class="wrap app solo-wrap">
        <header class="sbar"><span class="brand">DEBUT</span> <span class="sb-note">시험판 · 값은 모두 가안</span></header>
        {loadNote && <p class="hint">{loadNote}</p>}
        <main class="solo"><Prologue run={run} /></main>
        {dev}
      </div>
    );
  }
  if (s.opening?.stage === 'select') {
    return (
      <div class="wrap app solo-wrap">
        <header class="sbar"><span class="brand">DEBUT</span> <span class="sb-note">DAY 1 · 출근 첫날</span></header>
        <main class="solo sel-main">{fwPick(s, R) ? <FirstWeek s={s} run={run} go={goFw} /> : <Selection s={s} run={run} />}</main>
        {dev}
      </div>
    );
  }
  const head = s.opening && s.company.debutDay == null ? `연습생 ${s.members.length}명` : `멤버 ${s.members.length}명`;
  const report = openReport(s); // 월말 노트북: 닫을 때까지 다른 창보다 먼저
  const week1 = openWeekReport(s); // 7일째 대표 첫 주 보고
  return (
    <div class={`wrap app tab-${tab}`}>
      <StatusBar s={s} note={`시험판 · ${head} · 값은 모두 가안`} />
      <main class="tabbed">
        <Chat s={s} run={run} choose={choose} want={chatWant} />
        <NewsPane s={s} run={run} unread={unreadIn} inbox={(chans) => <Phone s={s} run={run} choose={choose} chans={chans} title="" pane="pane-news" />} />
        {s.week ? <Week s={s} run={run} /> : <Today s={s} run={run} choose={choose} goChat={() => setTab('chat')} goFw={goFw} />}
        <aside>
          <ManagerPanel s={s} />
          <CompanyPanel s={s} run={run} />
          <SaveBox s={s} load={(g) => { playLogLoaded(g); resetTo(g); }} />
          <ThemeSwitch />
          <PlayLogBox s={s} dev={DEV} />
          <Notebook s={s} run={run} />
        </aside>
      </main>
      {dev}
      <nav class="mtabs" aria-label="화면">
        {TABS.map(([t, label]) => (
          <button key={t} class={tab === t ? 'on' : ''} aria-current={tab === t ? 'page' : undefined} onClick={() => { setTab(t); scrollTo(0, 0); }}>
            {label}{count[t] ? <i aria-label={`${count[t]}건`}>{count[t]}</i> : null}
          </button>
        ))}
      </nav>
      {report
        ? <Modal wide>
            <MonthBook s={s} rep={report} run={run} />
          </Modal>
        : week1
        ? <Modal wide>
            {fwPick(s, R)?.modal ? <FirstWeek s={s} run={run} go={goFw} modal /> : <WeekBook s={s} rep={week1} run={run} />}
          </Modal>
        : roleMeetingOpen(s)
        ? <RoleMeeting s={s} run={run} />
        : groupVoteOpen(s)
        ? <GroupVoteScene s={s} run={run} />
        : conceptMeetingOpen(s)
        ? <ConceptMeeting s={s} run={run} />
        : companyOffer(s)
        ? <CompanyScene s={s} run={run} />
        : revealCard
        ? <Modal urgent={reveal!.urgent} onClose={() => setReveal(null)}>
            <Reveal c={revealCard} s={s} onClose={() => setReveal(null)} />
          </Modal>
        : urgent
        ? <Modal urgent>
            <IncidentCard s={s} inc={urgent} choose={choose} modal />
          </Modal>
        : pendingLife(s) ? <LifeOverlay s={s} run={run} />
        : pendingActivity(s) ? <ActivityOverlay s={s} run={run} /> : <IncomingCall s={s} run={run} />}
    </div>
  );
}

const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? '시스템';

/** plain: 낮아도 빨갛게 하지 않음(실력처럼 낮은 게 위험 신호가 아닌 값). */
function Bar({ v, max = 100, plain }: { v: number; max?: number; plain?: boolean }) {
  const p = Math.max(0, Math.min(100, (v / max) * 100));
  return <span class={`bar ${p < 30 && !plain ? 'low' : ''}`}><span class="track"><span class="fill" style={{ width: `${p}%` }} /></span><em>{Math.round(v)}</em></span>;
}

function Modal({ urgent, wide, onClose, children }: { urgent?: boolean; wide?: boolean; onClose?: () => void; children: preact.ComponentChildren }) {
  useEffect(() => {
    if (!onClose) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div class={`modal ${urgent ? 'urgent' : ''} ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true">
      <div class="modal-card">{children}</div>
    </div>
  );
}

// ── 업무폰 ─────────────────────────────────────────
const CH = [['dm', '개인'], ['group', '단톡'], ['mail', '메일'], ['news', '기사'], ['system', '알림']] as const;
type Ch = (typeof CH)[number][0];

function Phone({ s, run, choose, chans, title, pane }: { s: GameState; run: Run; choose: Choose; chans: readonly Ch[]; title: string; pane: string }) {
  const [tab, setTab] = useState<Ch>(chans[0]!);
  const chs = CH.filter(([c]) => chans.includes(c) && (c !== 'group' || featureOpen(s, 'social', R))); // 첫 주: 단톡은 넷째 날부터
  // 받은 편지함: 답할 일이 먼저, 그다음 새 것부터(W04)
  const list = s.inbox.filter((m) => m.channel === tab).slice(-40).reverse()
    .map((m) => ({ m, meta: mailMeta(s, m) })).sort((a, b) => Number(b.meta.answer === 'need') - Number(a.meta.answer === 'need'));
  const unread = (c: string) => s.inbox.filter((m) => m.channel === c && !m.read).length;
  return (
    <section class={`phone pane ${pane}`}>
      <h2>{title}</h2>
      <div class="tabs">
        {chs.map(([c, label]) => (
          <button key={c} class={tab === c ? 'on' : ''} onClick={() => setTab(c)}>{label}{unread(c) ? <i>{unread(c)}</i> : null}</button>
        ))}
        <button class="ghost" onClick={() => run((x) => x.inbox.forEach((m) => { if (!m.incident && chans.includes(m.channel as Ch)) m.read = true; }))}>모두 읽음</button>
      </div>
      <ul class="msgs">
        {list.length === 0 && <li class="muted">아직 연락이 없다.</li>}
        {list.map(({ m, meta }) => {
          const inc = m.incident ? s.incidents.find((i) => i.uid === m.incident) : undefined;
          return (
            <li key={m.id} class={m.read ? '' : 'new'}>
              <div class="who">{nameOf(s, m.from)} <span class="muted">{fmtDay(m.day)} {fmtTime(m.minute)}</span></div>
              <div class="bubble">{m.text}</div>
              {(meta.record || meta.answer || meta.src) && (
                <div class="rel">
                  {meta.record && <span class="chip">사내 기록</span>}
                  {meta.src && <span class="chip src">업무 · {meta.src.label} · DAY {meta.src.day + 1}</span>}
                  {meta.answer === 'need' && <span class="chip need">답 필요</span>}
                  {meta.answer === 'done' && <span class="chip">답함</span>}
                  {meta.answer === 'expired' && <span class="chip">시한 지남</span>}
                  {meta.deadline !== null && <span class="chip">기한 {fmtDay(Math.floor(meta.deadline / 1440))} {fmtTime(meta.deadline % 1440)}</span>}
                </div>
              )}
              {inc && inc.status === 'open' && <Options s={s} inc={inc} choose={choose} compact />}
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

function Options({ s, inc, choose, compact }: { s: GameState; inc: Incident; choose: Choose; compact?: boolean }) {
  const def = incidentDef(inc.id)!;
  return (
    <div class={`opts ${compact ? 'compact' : ''}`}>
      {def.options.map((o) => {
        const open = optionOpen(s, o, R);
        const p = o.check ? chance(s, { ...o.check, members: inc.members }, R) : null;
        return (
          <button key={o.id} class="opt" disabled={!open} onClick={() => choose(inc, o.id)}>
            <span class="opt-main"><span>{o.label}</span><Fx text={optionHint(s, o, inc.members, R)} /></span>
            {open && p !== null && <span class="pct">{SKILL_NAME[o.check!.skill]} 판정 {p}%</span>}
            {!open && <span class="lock">{needText(o.need)}</span>}
          </button>
        );
      })}
    </div>
  );
}

// ── 오늘 ───────────────────────────────────────────
function Today({ s, run, choose, goChat, goFw }: { s: GameState; run: Run; choose: Choose; goChat: () => void; goFw: (t: FwTarget) => void }) {
  const open = s.incidents.filter((i) => i.status === 'open');
  const light = open.filter((i) => !i.blocking); // 급한 사건은 화면 가운데 모달로
  const today = s.results.filter((c) => c.day === s.day).slice().reverse();
  const showResults = (s.phase !== 'morning' && s.phase !== 'queue') || today.length > 0;
  // 하루 업무 카드(DEC-078) · 장면 화면(DEC-080): 업무 큐가 열린 뒤 활동기 하루는 글 + 선택지 장면
  // 창업 첫날(DEC-081): 셀렉을 마친 날은 인사만 하고 마침
  if (inOpening(s) && s.opening.stage === 'play' && !featureOpen(s, 'queue', R) && (s.phase === 'morning' || s.phase === 'queue')) {
    return <section class="today pane pane-today is-scene"><FirstWeek s={s} run={run} go={goFw} /><FirstDayTeam s={s} run={run} /></section>; // 팀 소개 카드(DEC-100 P0-1)
  }
  if (useHandMode(s)) {
    return (
      <section class="today pane pane-today is-scene">
        <FirstWeek s={s} run={run} go={goFw} />
        <DayHand s={s} run={run} goChat={goChat} />
        {castStage(s, R) && s.phase !== 'running' && <Casting s={s} run={run} />}
        {today.length > 0 && (
          <>
            <h2>오늘 있었던 일</h2>
            {today.map((c) => <Card key={c.id} c={c} s={s} />)}
          </>
        )}
      </section>
    );
  }
  return (
    <section class="today pane pane-today">
      {light.length > 0 && (
        <div class="incidents">
          {light.map((inc) => <IncidentCard key={inc.uid} s={s} inc={inc} choose={choose} />)}
        </div>
      )}
      {(s.phase === 'morning' || s.phase === 'queue') && <Planner s={s} run={run} />}
      {castStage(s, R) && s.phase !== 'running' && <Casting s={s} run={run} />}
      {s.phase === 'running' && s.running && <Running s={s} />}
      {s.phase === 'night' && (
        <>
          <h2>밤 정산</h2>
          {open.length > 0 && <p class="hint">답하지 않은 연락은 밤에 멤버가 알아서 정한다.</p>}
          <button class="primary" onClick={() => run((x) => act.endDay(x))}>하루 마치기</button>
        </>
      )}
      {showResults && (
        <>
          <h2>오늘 결과 <span class="muted">{today.length}건</span></h2>
          {today.length === 0 ? <p class="muted">아직 끝난 업무가 없다.</p> : today.map((c) => <Card key={c.id} c={c} s={s} />)}
        </>
      )}
    </section>
  );
}

function IncidentCard({ s, inc, choose, modal }: { s: GameState; inc: Incident; choose: Choose; modal?: boolean }) {
  const def = incidentDef(inc.id)!;
  const msg = s.inbox.find((m) => m.incident === inc.uid);
  const dl = inc.deadline - s.day * 1440;
  return (
    <div class={`inc ${inc.blocking ? 'urgent' : ''} ${modal ? 'in-modal' : ''}`}>
      {inc.blocking && <p class="stop">급한 연락 — 시계가 멈췄다. 답해야 다시 흐른다.</p>}
      <div class="inc-head"><b>{def.title}</b>{inc.members.length > 0 && <span class="muted"> — {inc.members.map((id) => nameOf(s, id)).join(' · ')}</span>}
        <span class="muted small"> · {dl >= 1440 ? '내일' : fmtTime(dl)}까지</span></div>
      <p class="inc-text">{msg?.text}</p>
      <PressNote s={s} inc={inc} />
      <Options s={s} inc={inc} choose={choose} />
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
  const apprOpen = featureOpen(s, 'approach', R); // 첫 주: 방식 고르기는 셋째 날부터, 그 전엔 기본 방식
  const effAppr = apprOpen ? apprId : (t.approaches.find((a) => approachOpen(s, a, R))?.id ?? null);
  const appr = t.approaches.find((a) => a.id === effAppr) ?? null;
  const used = queueMinutes(s) + (s.minute - R.dayStartMinute); // 캐스팅에 쓴 시간 포함
  const toggle = (id: string) => { setErr(null); setPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-Math.max(1, t.arity)))); };
  const chooseTask = (x: TaskDef) => { setTaskId(x.id); setApprId(null); setPick((p) => (x.arity ? p.slice(-x.arity) : [])); setErr(null); };
  const ready = appr && pick.length === t.arity;
  const add = () => run((x) => { const e = act.enqueue(x, taskId, effAppr!, pick); setErr(e); if (!e) setApprId(null); });
  const tips = s.opening && !s.opening.skipTips && s.opening.stage !== 'done' && Object.values(R.opening.unlocks).some((d) => d > s.day);
  const brief = (
    <>
      <h2>아침 브리핑</h2>
      <ul class="brief">{s.briefing.map((b, i) => <li key={i}>{b}</li>)}</ul>
      {tips && <button class="ghost" onClick={() => run((x) => act.skipTips(x))}>안내 건너뛰기(모든 기능 열기)</button>}
    </>
  );
  if (!featureOpen(s, 'queue', R)) {
    return (
      <>
        {brief}
        <p class="hint">업무 큐는 내일 열린다. 오늘은 사람을 구하는 날.</p>
      </>
    );
  }

  return (
    <>
      {brief}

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

      {apprOpen && <h3>어떻게</h3>}
      {apprOpen && <div class="approaches">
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
      </div>}
      <p class="hint">
        {!appr ? '방식을 고르세요. 성공 가능성은 내 기술 단계 · 자질 · 기력 · 멤버와의 사이로 정해진다.'
          : pick.length < t.arity ? `멤버를 ${t.arity - pick.length}명 더 고르세요.`
            : `${t.name}${apprOpen ? ' · ' + appr.label : ''}${pick.length ? ' — ' + pick.map((id) => nameOf(s, id)).join(' · ') : ''}. 「큐에 넣기」를 누르세요.`}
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
              <span class="muted small"> {apprOpen ? `${taskChance(s, o, R)}% · ` : ''}{fmtHours(taskMinutes(o))}</span>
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

const ERR_TEXT: Record<string, string> = {
  시간: '오늘 업무 시간(14시간)을 넘어요. 큐에서 하나를 빼세요.',
  인원: '이 업무의 인원 수와 고른 멤버 수가 달라요.',
  '중복 인원': '같은 멤버를 두 번 골랐어요.',
  단계: '업무가 이미 진행 중이에요.',
  잠김: '이 방식은 기술 단계가 모자라요.',
};


// ── 결과 카드 · 주사위 연출 ─────────────────────────
// 주사위 값은 엔진이 이미 굴린 것(c.roll). 화면은 숫자를 빠르게 바꾸다 그 값에 멈출 뿐, 난수를 만들지 않는다.
const DICE_MS = 900; // 사건 선택
const DICE_SHORT_MS = 450; // 업무 결과

function Dice({ roll, ms, onDone }: { roll: Roll; ms: number; onDone?: () => void }) {
  const instant = REDUCED || ms <= 0;
  const [shown, setShown] = useState(instant ? roll.roll : 1);
  const [done, setDone] = useState(instant);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    if (instant) { doneRef.current?.(); return; }
    let alive = true, i = 0, timer = 0;
    const t0 = performance.now();
    const step = () => {
      if (!alive) return;
      const el = performance.now() - t0;
      if (el >= ms) { setShown(roll.roll); setDone(true); doneRef.current?.(); return; }
      i++;
      setShown(((roll.roll * 37 + i * 53) % 100) + 1); // 보여 주기용 숫자(정해진 순서)
      const p = el / ms;
      timer = window.setTimeout(step, 28 + 150 * p * p); // 점점 느려지다 멈춤
    };
    step();
    return () => { alive = false; clearTimeout(timer); };
  }, []);
  const ok = roll.roll <= roll.target;
  return (
    <div class={`dice ${done ? `done g-${roll.grade}` : 'rolling'}`}>
      <span class="die" aria-hidden={!done}>{shown}</span>
      <div class="dice-body">
        <div class="dice-track" aria-hidden="true">
          <span class="zone" style={{ width: `${roll.target}%` }} />
          <span class="mark" style={{ left: `${Math.min(100, Math.max(0, shown))}%` }} />
        </div>
        <div class="dice-text">
          {/* 순서(DEC-100 P0-4): 기준 → 굴림 → 단계 → (본문) 결과 */}
          <span class="d-step d-target">{roll.skill ? `${SKILL_NAME[roll.skill] ?? roll.skill} 판정 · ` : ''}기준 <b>{roll.target}</b> 이하면 성공</span>
          <span class="d-step d-roll"> · 굴림 <b>{done ? roll.roll : '…'}</b>{done && <> {ok ? '≤' : '>'} {roll.target}</>}</span>
          {done && <span class="d-step d-grade"> · 단계 <b class="grade">{GRADE_NAME[roll.grade]}</b></span>}
        </div>
      </div>
    </div>
  );
}

/** 결과 카드. 처음 보는 카드면 짧은 주사위 연출 뒤 본문이 열림. */
function Card({ c, s }: { c: ResultCard; s: GameState }) {
  const [fresh] = useState(() => !seen.has(c.id));
  const [open, setOpen] = useState(!fresh || !c.roll || REDUCED);
  useEffect(() => { seen.add(c.id); }, []);
  return (
    <div class={`rcard ${fresh && !REDUCED ? 'enter' : ''} ${c.strong ? 'strong' : ''} ${open ? `g-${c.roll?.grade ?? 'none'}` : 'g-none'}`}>
      <div class="rc-head"><b>{c.title}</b>{c.approach && <span class="chip">{c.approach}</span>}<span class="muted small">{fmtTime(c.minute)}</span></div>
      {c.roll && <Dice roll={c.roll} ms={fresh ? (c.strong ? DICE_MS : DICE_SHORT_MS) : 0} onDone={() => setOpen(true)} />}
      {open && <CardBody c={c} s={s} />}
    </div>
  );
}

/** 결과 본문: 글 → 변화 위 2~3개(실력은 이전 → 이후 · 최근 누적) → 나머지는 펼침(DEC-100 P0-4). */
function CardBody({ c, s }: { c: ResultCard; s: GameState }) {
  const { top, rest } = rankChanges(s, c.changes, R.hand.view?.topChanges ?? 3);
  return (
    <div class="rc-body">
      <p>{c.text}</p>
      <ChangeRows changes={top} s={s} />
      {rest.length > 0 && <details class="ch-more"><summary>변화 {rest.length}개 더</summary><ChangeRows changes={rest} s={s} /></details>}
      {c.relationNotes.map((n) => <p key={n} class="rel-note">{n}</p>)}
    </div>
  );
}

/** 사건 선택 결과: 주사위(길게) → 등급 → 결과 카드. */
function Reveal({ c, s, onClose }: { c: ResultCard; s: GameState; onClose: () => void }) {
  const [open, setOpen] = useState(!c.roll || REDUCED);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (open) btn.current?.focus(); }, [open]);
  return (
    <div class={`rcard reveal ${open ? `g-${c.roll?.grade ?? 'none'}` : 'g-none'}`}>
      <div class="rc-head"><b>{c.title}</b>{c.approach && <span class="chip">{c.approach}</span>}</div>
      {c.roll && <Dice roll={c.roll} ms={DICE_MS} onDone={() => setOpen(true)} />}
      {open && (
        <>
          <CardBody c={c} s={s} />
          <button ref={btn} class="primary wide" onClick={onClose}>확인</button>
        </>
      )}
    </div>
  );
}

const MGR_LABEL = /^(기력|.+ 경험|.+ 단계)$/;
const sgn = (v: number) => `${v > 0 ? '+' : ''}${v}`;
const r1 = (v: number) => Math.round(v * 10) / 10;
/** 실력(from 있음)은 「보컬 41.2 → 41.7 · 7일 +1.3」 — 소수 성장이 정수 막대에서 사라지지 않게. 나머지는 「체력 −6」. */
const chipText = (x: Change, label: string, s?: GameState) => {
  if (x.from === undefined) return `${label} ${x.unit === '원' ? fmtMan(x.by, true) : sgn(x.by)}`;
  const g = s ? recentGain(s, x.label, R) : 0;
  return `${label} ${x.from} → ${r1(x.from + x.by)}${g && g !== x.by ? ` · ${gainDays(R)}일 ${sgn(g)}` : ''}`;
};

/** 변화 칩을 멤버별 한 줄로 묶음: 멤버 → 나(매니저) → 그룹 · 회사. */
function ChangeRows({ changes, s }: { changes: Change[]; s: GameState }) {
  if (changes.length === 0) return null;
  const rows: { who: string; id?: string; items: { x: Change; label: string }[] }[] = [];
  const put = (who: string, x: Change, label: string, id?: string) => {
    let r = rows.find((y) => y.who === who);
    if (!r) rows.push((r = { who, id, items: [] }));
    r.items.push({ x, label });
  };
  for (const m of s.members) for (const x of changes) if (x.label.startsWith(m.name + ' ')) put(m.name, x, x.label.slice(m.name.length + 1), m.id);
  const used = new Set(rows.flatMap((r) => r.items.map((i) => i.x)));
  for (const x of changes) if (!used.has(x) && MGR_LABEL.test(x.label)) put('나', x, x.label);
  for (const x of changes) if (!used.has(x) && !MGR_LABEL.test(x.label)) put('그룹 · 회사', x, x.label);
  return (
    <div class="chrows">
      {rows.map((r) => (
        <div key={r.who} class="chrow">
          <span class="chwho">{r.id && <MemberFace id={r.id} size={16} />}{r.who}</span>
          <span class="chips">{r.items.map(({ x, label }) => <span key={label} class={`ch ${x.by > 0 ? 'up' : 'down'}`}>{chipText(x, label, s)}</span>)}</span>
        </div>
      ))}
    </div>
  );
}


// ── 나: 저장 파일 내보내기 · 불러오기(데이터 손실 대비, con-05-uxui §0-4) ──
// ── 나 · 멤버 수첩 ─────────────────────────────────
function ManagerPanel({ s }: { s: GameState }) {
  return (
    <section class="mgr pane pane-me">
      <h2>나 · 매니저 <span class="muted small">역량 이름 · 단계는 가안</span></h2>
      {COMPETENCES.map((c) => {
        const lv = competenceLevel(s, c.id, R);
        return (
          <div key={c.id} class="comp">
            <div><b>{c.name}</b> <span class="lv" aria-label={`${lv}단계`}>{'●'.repeat(lv)}{'○'.repeat(5 - lv)}</span></div>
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
      <div class="small">잔고 {fmtMan(s.company.balance)} <span class="muted">({fmtWon(s.company.balance)})</span></div>
      <div class="small">신임(가안) <Bar v={s.company.trust} /></div>
      <div class="small">인기 <Bar v={s.group.popularity} /> 팬덤 <Bar v={s.group.fandom} /> 여론 <Bar v={s.group.opinion} /></div>
      {s.checkpoint.result && <p class="small"><b>{s.checkpoint.name}</b>: {s.checkpoint.result}</p>}
    </section>
  );
}

const WORD = { 낮음: '지침', 보통: '보통', 높음: '좋음' } as const;

function Notebook({ s, run }: { s: GameState; run: Run }) {
  const [prof, setProf] = useState<string | null>(null); // 명단 프로필 카드(DEC-092)
  return (
    <section class="notebook pane pane-note">
      {prof && s.members.some((m) => m.id === prof) && <ProfileCard s={s} id={prof} run={run} onClose={() => setProf(null)} />}
      <h2>{s.opening && s.company.debutDay == null ? '연습생 수첩' : '멤버 수첩'}</h2>
      {s.members.map((m) => (
        <div class="card member" key={m.id}>
          <div class="mhead"><MemberFace id={m.id} size={32} /><button class="m-name" aria-label={`${m.name} 프로필 보기`} onClick={() => setProf(m.id)}>{m.name}</button>{m.position && <span class="muted small">{m.position}</span>}</div>
          <Badges s={s} id={m.id} />
          <div class="axes">
            {SKILL_GROUPS.map((g) => (
              <div key={g.name} class="axg">
                <span class="axg-name">{g.name}</span>
                <span class="axg-list">
                  {g.skills.map((k) => (
                    <span key={k} class="ax"><span class="ax-l">{SKILL_LABEL[k]}</span><Bar v={m.skills[k]} plain /></span>
                  ))}
                </span>
              </div>
            ))}
          </div>
          <div class="small state">
            {(Object.keys(STATE_LABEL) as (keyof typeof STATE_LABEL)[]).map((k) => `${STATE_LABEL[k]} ${WORD[band3(m.state[k], R.bandEdges)]}`).join(' · ')}
          </div>
          <KnownLine s={s} id={m.id} />
          <MemberLayers s={s} id={m.id} />
        </div>
      ))}
      {s.members.length === 0 && <p class="muted">아직 연습생이 없다.</p>}
      <HeardNotes s={s} />
      {featureOpen(s, 'social', R) && <h2>관계 한줄평</h2>}
      {featureOpen(s, 'social', R) && <ul class="oneliners">
        {subjects(s).map(({ label, s: sub }) => (
          <li key={label}><span class="muted small">{label}</span><br />{pickOneLiner(s, sub, R, false)?.text}</li>
        ))}
      </ul>}
      <FeedNotes s={s} />
    </section>
  );
}

/** 아이돌 유형 배지(DEC-074): 대표 · 보조 · 성장. 대표가 없으면 '성장 중'만. 문턱 숫자는 보이지 않음. */
function Badges({ s, id }: { s: GameState; id: string }) {
  const p = s.idol[id]?.profile;
  const main = p?.main ? idolBadge(p.main) : undefined;
  if (!main) return <div class="badges"><span class="badge none">성장 중</span></div>;
  const list = [['대표', main], ['보조', p?.sub ? idolBadge(p.sub) : undefined], ['성장', p?.growth ? idolBadge(p.growth) : undefined]] as const;
  return (
    <div class="badges">
      {list.map(([role, b]) => b && (
        <span key={role} class={`badge ${b.top ? 'top' : ''}`} title={`${role} · ${b.family}`}>
          <span class="b-role">{role}</span>
          {b.top && <svg class="star" viewBox="0 0 24 24" role="img" aria-label="최고 유형"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" /></svg>}
          <b>{b.name}</b>
          <span class="b-fam">{b.family}</span>
        </span>
      ))}
    </div>
  );
}
