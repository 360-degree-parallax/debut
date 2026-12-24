// 데뷔 전 HOME(DEC-247 「해가 지나가는 하루 + 앞에 선 한 사람」, 확정 시안 HC1 · HC2).
// 아침(SunHome)과 하루가 끝난 밤(SunNight)이 같은 장면(SunScene)을 쓴다. 하늘 · 길 · 비스듬한 칸은 회사 일정 HOME(DayArc)의 것.
// 보여 주고 있는 동작을 부를 뿐이다(규칙 · 값 · 난수는 그대로). 숨김 값은 받지도 내지도 않는다.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { dayJobs, jobName } from '../core/week-grid';
import { participants, type Job, type StudioState } from '../core/studio';
import type { GameState, SlotId } from '../core/model';
import { wornOutfit } from '../core/wardrobe';
import { ACT_DATA, activityView } from '../core/activity';
import { calOf, weekday } from '../core/calendar';
import { hasArt } from '../art';
import { F, R } from '../game';
import { PersonalSchedule, currentDays, personalRows } from './PersonalSchedule';
import { WeekBoardButton } from './StageDay';
import { cssUrl, portraitUrl } from './Face';
import { FaceCrop } from './DayParts';
import { PRACTICE_BG } from './new-art';
import { Back, Panel, codeArt, roomArt, type Art } from './DayArc';
import { W, ay, px, py, skyOf, topLine, tx, dome } from './day-arc-view';
import { peopleOf, pickArt } from './day-arc-art';
import { outfitArt } from './wear';
import { colorOf } from './WeekBlocks';
import { GiftIcon } from './GiftIcon';
import { Sheet } from './kit';
import { requestShell, rewardAlertsOn } from './shell-nav';
import { attendBadge, useWallet } from './wallet-store';
import { urgentLine } from './home-chips';
import { weekTitle } from './week-header';
import type { SchedSlot } from './home-view';
import { SUN_TEXT as T, frontMember, frontSpeech, growLine, setFront, slotGain } from './sun-home-view';
import './day-arc.css';
import './sun-home.css';

type Run = (f: (x: GameState) => unknown) => void;
const CUT = 560;
const DAY = ['월', '화', '수', '목', '금', '토', '일'];
const DORM = 'art/story/dorm-night.webp';

const flat = (src: string, pos = '50% 60%'): Art => ({ img: cssUrl(src), pos, size: 'cover', card: { pos, size: 'cover' } });
/**
 * 칸 그림. place = 장소만. 업무 그림에 앞에 선 사람이 있거나(같은 사람이 크게 두 번) 맞는 그림이 없으면 장소 그림.
 */
function slotArt(s: GameState, job: Job | undefined, front: string, place = false): Art {
  if (!job) return roomArt();
  const ids = job.members.length ? job.members : participants(s, job);
  const pick = pickArt(job.task, job.approach, ids, s.members.length, hasArt);
  const me = peopleOf(pick.code ?? '');
  const shown = pick.code && !place && !me.includes(castOf(front));
  return shown ? codeArt(pick.code!) : pick.bg === PRACTICE_BG ? roomArt() : flat(pick.bg);
}
/** 그림 표의 사람 이름(sj · tg · dh · jh)은 그 멤버의 상반신 파일 이름에서 읽는다. */
const castOf = (id: string): string => outfitArt(id, 'base').split('/').at(-1)!.split('-')[0]!;

/** 앞에 설 멤버: 이 화면에서 누른 얼굴이 먼저, 아니면 저장된 고름 · 자동. */
function useFront(s: GameState, jobIds: string[]) {
  const [pick, setPick] = useState('');
  const front = s.members.some((m) => m.id === pick) ? pick : frontMember(s, R, jobIds);
  return { front, setPick };
}

function Bust({ s, id, night }: { s: GameState; id: string; night?: boolean }) {
  const art = outfitArt(id, wornOutfit(s, id));
  return <div key={id} class={`sun-bust ${night ? 'night' : ''}`} data-front={id} aria-hidden="true">
    <img src={portraitUrl(art)} alt="" /><i style={{ '--m': cssUrl(art) }} />
  </div>;
}

function Bubble({ s, id, goRoom }: { s: GameState; id: string; goRoom: (room: string) => void }) {
  const say = frontSpeech(s, R, id);
  if (!say) return null;
  const name = s.members.find((m) => m.id === id)?.name ?? '';
  const body = <><span>{say.text}</span>{say.wait && <i class="sun-dot" role="img" aria-label="답을 기다려요" />}</>;
  return say.room
    ? <button type="button" class="sun-bubble" data-sun-say aria-label={`${name}: ${say.text} · 대화 열기`} onClick={() => goRoom(say.room!)}>{body}</button>
    : <p class="sun-bubble" data-sun-say aria-label={`${name}: ${say.text}`}>{body}</p>;
}

function Faces({ s, front, onPick }: { s: GameState; front: string; onPick: (id: string) => void }) {
  return <ul class="sun-faces" aria-label={`멤버 ${T.stamina}`}>{s.members.map((m) => {
    const v = Math.round(m.state.stamina);
    return <li key={m.id}><button type="button" data-face={m.id} class={[m.id === front ? 'on' : '', v < R.studio.lowStamina ? 'low' : ''].join(' ')}
      style={{ '--c': colorOf(m.id), '--v': `${v * 3.6}deg` }} aria-pressed={m.id === front} aria-label={`${m.name} ${T.stamina} ${v}`} onClick={() => onPick(m.id)}>
      <span><FaceCrop id={m.id} size={44} round /></span></button></li>;
  })}</ul>;
}

export function MenuButton({ s }: { s: GameState }) {
  const wallet = useWallet();
  const reward = rewardAlertsOn(s) && !!attendBadge(wallet);
  return <button type="button" class="arc-menu" data-home-menu aria-label="전체 메뉴" onClick={() => requestShell('menu')}>
    <i /><i /><i />{reward && <span class="sun-reward"><GiftIcon /></span>}</button>;
}
/** 오른쪽 위: 회사 자금 · 가까운 평가까지 · 메뉴. */
function TopRight({ s, month, children }: { s: GameState; month?: () => void; children?: ComponentChildren }) {
  const t = topLine(s, R);
  const day = <><span>{t.head.replace(/까지$/, '')}</span>{t.n && <b>{t.n}</b>}{t.unit && <small>{t.unit}</small>}</>;
  return <div class="sun-top">
    {children}
    <button type="button" class="sun-money" data-sun-money aria-label="회사 자금과 자원" onClick={() => requestShell('resources')}>₩{Math.round(s.company.balance).toLocaleString('ko-KR')}</button>
    {month ? <button type="button" class="sun-dday" data-sun-dday aria-label={`${t.head} ${t.n}${t.unit} · 월간 목표`} onClick={month}>{day}</button> : <p class="sun-dday">{day}</p>}
    <MenuButton s={s} />
  </div>;
}

function FrontSheet({ s, run, close, done }: { s: GameState; run: Run; close: () => void; done: () => void }) {
  const rows = [{ id: '', name: T.auto }, ...s.members.map((m) => ({ id: m.id, name: m.name }))];
  return <Sheet class="sun-sheet" label={T.front} onDismiss={close}>
    <header><b>{T.front}</b><button type="button" onClick={close}>닫기</button></header>
    <div>{rows.map((r) => <button type="button" key={r.id} data-front-pick={r.id || 'auto'} aria-pressed={(s.homeFront ?? '') === r.id}
      onClick={() => { run((x) => setFront(x, r.id)); done(); close(); }}>
      {r.id ? <FaceCrop id={r.id} size={52} round /> : <span class="sun-auto" aria-hidden="true">A</span>}<b>{r.name}</b></button>)}</div>
  </Sheet>;
}

const PHASE = { gap: '공백기', prep: '컴백 준비', live: '활동기' } as const;
/**
 * 왼쪽 위: 요일 줄(데뷔 뒤에는 옛 머리 띠의 단계 글 · 고정 일정 · 프로듀서 · 팬) · 개인 일정 · 앞에 설 멤버.
 * info = 아침 HOME만(밤에는 지금까지처럼 내지 않음).
 */
function Day({ s, run, done, info, tools }: { s: GameState; run: Run; done: () => void; info?: boolean;
  /** 날짜 줄 아래의 작은 글 단추(밤: 오늘 기록 · 주간표) */ tools?: ComponentChildren }) {
  const [open, setOpen] = useState<'' | 'front' | 'personal'>('');
  const v = info ? activityView(s, R, F) : null;
  const rows = info ? personalRows(s, currentDays(s)) : [];
  const line = v ? (v.line.includes(PHASE[v.phase]) ? v.line : `${PHASE[v.phase]} · ${v.line}`) : weekTitle(s);
  const sched = v?.today.map((t) => t.time).join(' · ') || (v && v.phase === 'live' && v.rest && !rows.length ? ACT_DATA.lines.restDay : '');
  return <div class="sun-head">
    <p class="sun-day"><b>{DAY[weekday(s.day, calOf(s, F))]}요일</b><small data-sun-phase={v?.phase}>{line}</small></p>
    {v && <p class="sun-act">{sched && <span>{sched}</span>}{v.producer && <span>{v.producer}</span>}<span>팬 {(v.fans.core + v.fans.light).toLocaleString('ko-KR')}명</span></p>}
    {tools && <div class="sun-head-tools">{tools}</div>}
    <div class="sun-head-acts">
      <button type="button" class="sun-front-open" data-front-open onClick={() => setOpen('front')}>{T.front}　›</button>
      {v?.phase === 'live' && <WeekBoardButton s={s} />}
      {rows.length > 0 && <button type="button" class="sun-front-open" data-sun-personal onClick={() => setOpen('personal')}>{rows[0]}{rows.length > 1 ? ` 외 ${rows.length - 1}` : ''}　›</button>}
    </div>
    {open === 'front' && <FrontSheet s={s} run={run} close={() => setOpen('')} done={done} />}
    {open === 'personal' && <Sheet class="sun-sheet" label="개인 일정" onDismiss={() => setOpen('')}>
      <header><b>개인 일정</b><button type="button" onClick={() => setOpen('')}>닫기</button></header>
      <PersonalSchedule s={s} days={currentDays(s)} />
    </Sheet>}
  </div>;
}

interface Cell { time?: string; name: string; sub?: ComponentChildren; job?: Job }
function Seq({ cell, side, onClick }: { cell: Cell; side: 'am' | 'pm'; onClick?: () => void }) {
  const body = <>{cell.time && <time>{cell.time}</time>}<b class={cell.name.length > 6 ? 'long' : ''}>{cell.name}</b>{cell.sub && <span>{cell.sub}</span>}</>;
  return onClick
    ? <button type="button" class={`sun-seq ${side}`} data-home-weekly={side === 'am' ? '' : undefined} data-slot={side} onClick={onClick}>{body}</button>
    : <div class={`sun-seq ${side}`} data-slot={side}>{body}</div>;
}

export interface SunChip { key: string; kind?: string; label: string; open: () => void }
export interface SunHomeProps {
  s: GameState; run: Run; slots: SchedSlot[];
  weekly: () => void; month: () => void; goRoom: (room: string) => void;
  chips: SunChip[]; proceed: () => void; label: string; disabled?: boolean;
}

export function SunHome({ s, run, slots, weekly, month, goRoom, chips, proceed, label, disabled }: SunHomeProps) {
  const [all, setAll] = useState(false);
  const am = slots.find((x) => x.slot === 'am'), pm = slots.find((x) => x.slot === 'pm');
  const ids = slots.flatMap((x) => x.ids);
  const { front, setPick } = useFront(s, ids);
  const hour = s.minute / 60, sun = tx(hour);
  const cell = (x: SchedSlot | undefined, slot: SlotId): Cell => x?.title
    ? { time: x.time, name: x.title, job: x.job, sub: x.job ? growLine(s, R, x.job, slot) : x.focus }
    : { time: x?.time, name: T.empty, sub: T.open };
  const a = cell(am, 'am'), p = cell(pm, 'pm');
  const half = urgentLine(s);
  const line = !!half || chips.length > 0;
  return <section class={`arc sun sun-home ${line ? 'has-line' : ''}`} data-sun="home">
    <div class="arc-canvas">
      <Back sky={skyOf(hour)} stars={skyOf(hour) === 'night'} moon={skyOf(hour) === 'night'} orb={sun} ray white={sun} mint={[sun, 900]} node={{ x: CUT, on: true }} cuts={[CUT]}>
        {/* 왼쪽은 상반신 바로 뒤라 장소 그림만 */}
        <Panel a={0} b={CUT} slant={96} src={slotArt(s, a.job, front, true)} shade="bot" />
        <Panel a={CUT} b={W} slant={96} src={slotArt(s, p.job, front)} shade="bot" />
      </Back>
      <button type="button" class="sun-hit" style={hit(0, CUT)} tabIndex={-1} aria-hidden="true" onClick={weekly} />
      <button type="button" class="sun-hit" style={hit(CUT, W)} tabIndex={-1} aria-hidden="true" onClick={weekly} />
      <Bust s={s} id={front} />
      <i class={`arc-orb sun-orb o-${skyOf(hour)} ${skyOf(hour) === 'night' ? 'moon' : ''}`} style={{ left: px(sun), top: py(ay(sun)) }} aria-hidden="true" />
      <Day s={s} run={run} done={() => setPick('')} info />
      <TopRight s={s} month={month} />
      <Bubble s={s} id={front} goRoom={goRoom} />
      <Seq side="am" cell={a} onClick={weekly} />
      <Seq side="pm" cell={p} onClick={weekly} />
      {line && <div class="sun-line">
        {half && <p class="sun-half" data-half-line role="status">{half}</p>}
        {chips.length > 0 && <div class="sun-chips">
          <button type="button" data-chip={chips[0]!.kind} onClick={chips[0]!.open}>{chips[0]!.label}　›</button>
          {chips.length > 1 && <button type="button" class="more" data-chip-more onClick={() => setAll(true)}>+{chips.length - 1}</button>}
        </div>}
      </div>}
      <Faces s={s} front={front} onPick={setPick} />
      <button type="button" class="arc-go sun-go" data-sun-go disabled={disabled} onClick={proceed}>{label}</button>
    </div>
    {all && <Sheet class="sun-sheet list" label="지금 답할 일" onDismiss={() => setAll(false)}>
      <header><b>지금 답할 일</b><button type="button" onClick={() => setAll(false)}>닫기</button></header>
      <ul>{chips.map((c) => <li key={c.key}><button type="button" data-chip={c.kind} onClick={() => { setAll(false); c.open(); }}>{c.label}　›</button></li>)}</ul>
    </Sheet>}
  </section>;
}
const hit = (a: number, b: number): Record<string, string> => { const d = dome(a, b, 96); return { left: d.left, width: d.width, clipPath: d.clip }; };

/** 하루가 끝난 밤의 장면(DayScreen 안). 단추 · 알림 · 대화는 하루 화면이 그린다. */
export function SunNight({ s, run, w, goRoom, tools }: { s: GameState; run: Run; w: StudioState; goRoom: (room: string) => void;
  /** 날짜 줄 아래의 작은 글 단추 */ tools?: ComponentChildren }) {
  const d = s.day % 7;
  const jobs = w.actual?.[d] ?? dayJobs(w, d);
  const cards = s.results.filter((c) => c.day === s.day && (c.work || c.slot));
  const halfOf = (c: (typeof cards)[number]): SlotId => c.slot ?? (c.minute <= R.dayStartMinute + R.hand.slotMinutes.am ? 'am' : 'pm');
  const cell = (slot: SlotId, i: number): Cell => {
    const card = cards.find((c) => halfOf(c) === slot);
    const title = card?.title.replace(/^(오전|오후) · /, '').split(' — ')[0];
    const job = jobs.find((j) => card?.work?.task === j.task) ?? jobs[i];
    const name = title ?? (job ? jobName(job) : '');
    const g = name ? slotGain(s, R, slot) : null;
    return { name, job, sub: g ? <>{g.label}<em>{g.value}</em></> : undefined };
  };
  const a = cell('am', 0), p = cell('pm', 1);
  const { front, setPick } = useFront(s, jobs.flatMap((j) => participants(s, j)));
  const moon = tx(20.4);
  return <>
    <div class="arc-canvas">
      <Back sky="night" stars orb={moon} moon ray white={moon} node={{ x: CUT, on: true }} cuts={[CUT]}>
        <Panel a={0} b={CUT} slant={96} src={flat(DORM, '50% 40%')} shade="night" cls="sun-n1" />
        <Panel a={CUT} b={W} slant={96} src={slotArt(s, p.job ?? a.job, front)} shade="night2" cls="sun-n2" />
      </Back>
      <Bust s={s} id={front} night />
      <Day s={s} run={run} done={() => setPick('')} tools={tools} />
      <TopRight s={s} />
      <Bubble s={s} id={front} goRoom={goRoom} />
      {a.name && <Seq side="am" cell={a} />}
      {p.name && <Seq side="pm" cell={p} />}
      <Faces s={s} front={front} onPick={setPick} />
    </div>
  </>;
}

