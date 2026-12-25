// 데뷔 전 HOME(DEC-247 「해가 지나가는 하루 + 앞에 선 한 사람」, 확정 시안 HC1 · HC2).
// 아침(SunHome)과 하루가 끝난 밤(SunNight)이 같은 장면(SunScene)을 쓴다. 하늘 · 길 · 비스듬한 칸은 회사 일정 HOME(DayArc)의 것.
// 보여 주고 있는 동작을 부를 뿐이다(규칙 · 값 · 난수는 그대로). 숨김 값은 받지도 내지도 않는다.
import type { ComponentChildren } from 'preact';
import { DeskStay, canStay } from './DeskStay';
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
import { WeekBoard, WeekBoardButton } from './StageDay';
import { STAGE_TEXT, weekBoard } from '../core/stage-day';
import { cssUrl, portraitUrl } from './Face';
import { MemberScreen, memberBg, memberImg, standing } from './member-art';
import { FaceCrop } from './DayParts';
import { PxCells, PxFace } from './pixel';
import { GrowTag, growToday, type Grow } from './day-grow';
import { Back, Men, Panel, bustArt, placeArt, roomArt, type Art } from './DayArc';
import { stand } from './day-arc-stand';
import { showOf } from './day-arc-view';
import { H, W, ay, px, roadPath, py, skyOf, topLine, tx, dome } from './day-arc-view';
import URGENT from '../../data/home-a.json';
import { bgOf, bustsOf } from './day-arc-art';
import { outfitArt } from './wear';
import { Sheet } from './kit';
import { requestShell, useShellRequest } from './shell-nav';
import { urgentLine } from './home-chips';
import { halfAt, urgentSay, type UrgentSay } from './urgent-say';
import { ceoImg } from './ceo-art';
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
/** 칸 그림: 장소 + 그 일을 하는 멤버(새 그림). place = 장소만. 앞에 선 사람이 그 일에 있으면(같은 사람이 크게 두 번) 장소만. */
function slotArt(s: GameState, job: Job | undefined, front: string, place = false): Art {
  if (!job) return roomArt();
  const ids = job.members.length ? job.members : participants(s, job);
  const busts = place || ids.includes(front) ? null : bustsOf(ids);
  return busts ? bustArt(busts, bgOf(job.task, job.approach)) : placeArt(job.task, job.approach);
}
/** 앞에 설 멤버: 이 화면에서 누른 얼굴이 먼저, 아니면 저장된 고름 · 자동. */
function useFront(s: GameState, jobIds: string[]) {
  const [pick, setPick] = useState('');
  const say = urgentSay(s); // DEC-274
  const front = s.members.some((m) => m.id === pick) ? pick : say?.id ?? frontMember(s, R, jobIds);
  return { front, setPick, say: say && say.id === front ? say : null };
}

/** 빛 덧칠의 마스크도 그림과 같게 자름. 새 그림이 꺼져 있으면 {}. */
function shade(art: string) {
  const m = memberBg(art, 'chest', { aspect: 1, screen: 'home' });
  if (!m.backgroundImage) return {};
  const v = { Image: m.backgroundImage, Size: m.backgroundSize, Position: m.backgroundPosition };
  return Object.fromEntries(Object.entries(v).flatMap(([k, x]) => [['mask' + k, x], ['WebkitMask' + k, x]]));
}

function Bust({ s, id, night, pick }: { s: GameState; id: string; night?: boolean; pick: () => void }) {
  if (id === 'ceo') return <div key={id} class="sun-bust fresh ceo" data-front={id} aria-hidden="true"><img {...ceoImg('chest', 1)} alt="" /></div>;
  const art = outfitArt(id, wornOutfit(s, id));
  const fresh = !!standing(art, 'home')?.fresh;
  return <>
    <div key={id} class={`sun-bust ${night ? 'night' : ''} ${fresh ? 'fresh' : ''}`} data-front={id} aria-hidden="true">
      <img {...memberImg(portraitUrl(art), fresh ? 'arms' : 'chest', { screen: 'home' })} alt="" />
      {/* 새 그림은 덧칠 없이 그대로 */}
      {!fresh && <i style={{ '--m': cssUrl(art), ...shade(art) }} />}
    </div>
    {/* 앞에 선 사람의 몸을 누르면 고르기 창 */}
    <button type="button" class="sun-bust-hit" data-front-open aria-label={`${T.front} 바꾸기`} aria-haspopup="dialog" onClick={pick} />
  </>;
}

function Bubble({ s, id, goRoom, urgent }: { s: GameState; id: string; goRoom: (room: string) => void; urgent?: UrgentSay | null }) {
  if (urgent) return <div class="sun-ask">
    <p class="sun-bubble ask" data-sun-say aria-label={`${urgent.name}: ${urgent.text}`}><span>{urgent.text}</span></p>
    {urgent.ask && <button type="button" class="sun-answer" data-chip="talk" data-sun-answer aria-label={urgent.label} onClick={() => goRoom(urgent.id)}>{URGENT.urgent.answer}</button>}
  </div>;
  const say = frontSpeech(s, R, id);
  if (!say) return null;
  const name = s.members.find((m) => m.id === id)?.name ?? '';
  const body = <><span>{say.text}</span>{say.wait && <i class="sun-dot" role="img" aria-label="답을 기다려요" />}</>;
  return say.room
    ? <button type="button" class="sun-bubble" data-sun-say aria-label={`${name}: ${say.text} · 대화 열기`} onClick={() => goRoom(say.room!)}>{body}</button>
    : <p class="sun-bubble" data-sun-say aria-label={`${name}: ${say.text}`}>{body}</p>;
}

function Faces({ s, front, onPick, grows }: { s: GameState; front: string; onPick: (id: string) => void; grows?: Map<string, Grow[]> }) {
  let order = 0;
  return <ul class="sun-faces" aria-label={`멤버 ${T.stamina}`}>{s.members.map((m) => {
    const v = Math.round(m.state.stamina);
    const g = grows?.get(m.id)?.[0];
    return <li key={m.id}>{g && <span class="up"><GrowTag g={g} order={order++} /></span>}<button type="button" data-face={m.id} class={[m.id === front ? 'on' : '', v < R.studio.lowStamina ? 'low' : ''].join(' ')}
      aria-pressed={m.id === front} aria-label={`${m.name} ${T.stamina} ${v}`} onClick={() => onPick(m.id)}>
      <PxFace id={m.id} on={m.id === front} /><PxCells v={v / 100} w={4} low={v < R.studio.lowStamina} /></button></li>;
  })}</ul>;
}

/** 회사 일정이 없는 날의 진행 화면 윗줄(DEC-272): 밤 · 아침 HOME과 같은 요일 · 자금 · D-day. */
export function RunHead({ s }: { s: GameState }) {
  return <><Day s={s} /><TopRight s={s}>{s.activity?.phase === 'live' && <WeekBoardButton s={s} />}</TopRight></>;
}

export function MenuButton({ s }: { s: GameState }) {
  return <button type="button" class="arc-menu" data-home-menu aria-label="전체 메뉴" onClick={() => requestShell('menu')}>
    <i /><i /><i /></button>;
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

/** 앞에 설 멤버 창: 그림을 누르거나 ≡ 메뉴의 「앞에 설 멤버」. */
function useFrontSheet() {
  const [open, setOpen] = useState(false);
  useShellRequest(['front'], () => setOpen(true));
  return [open, setOpen] as const;
}

/**
 * 왼쪽 위: 최대 두 줄. 첫 줄 = 요일 + 단계, 둘째 줄 = 프로듀서 말(아침 HOME). 누르면 전체(안내 글 · 오늘 고정 일정 · 프로듀서).
 * D-day는 오른쪽 위에 있어 여기서는 뺌. tools = 날짜 아래 작은 글 단추(밤: 오늘 기록).
 */
function Day({ s, info, tools }: { s: GameState; info?: boolean; tools?: ComponentChildren }) {
  const [open, setOpen] = useState(false);
  const v = info ? activityView(s, R, F) : null;
  const first = v?.line.split('. ')[0]!.replace(/\.$/, '') ?? '';
  const line = !v ? weekTitle(s) : v.phase === 'gap' ? `공백기 · ${first}` : first;
  const sched = v?.today.map((t) => `${t.time} ${t.label}`).join(' · ') || (v && v.phase === 'live' && v.rest ? ACT_DATA.lines.restDay : '');
  const day = <span class="sun-day"><b>{DAY[weekday(s.day, calOf(s, F))]}요일</b><small data-sun-phase={v?.phase}>{line}</small></span>;
  return <div class="sun-head">
    {v ? <button type="button" class="sun-head-text" data-sun-detail aria-haspopup="dialog" onClick={() => setOpen(true)}>
      {day}{v.producer && <span class="sun-act">{v.producer}</span>}
    </button> : day}
    {tools && <div class="sun-head-tools">{tools}</div>}
    {open && v && <Sheet class="sun-sheet detail" label={line} onDismiss={() => setOpen(false)}>
      <header><b>{line}</b><button type="button" onClick={() => setOpen(false)}>닫기</button></header>
      <p>{v.line}</p>{sched && <p>{sched}</p>}{v.producer && <p>{v.producer}</p>}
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
  const [more, setMore] = useState<'' | 'rank' | 'personal'>('');
  const [pickOpen, setPickOpen] = useFrontSheet();
  const am = slots.find((x) => x.slot === 'am'), pm = slots.find((x) => x.slot === 'pm');
  const ids = slots.flatMap((x) => x.ids);
  const { front, setPick, say } = useFront(s, ids);
  const hour = s.minute / 60, sun = tx(hour);
  const cell = (x: SchedSlot | undefined, slot: SlotId): Cell => x?.title
    ? { time: x.time, name: x.title, job: x.job, sub: x.job ? growLine(s, R, x.job, slot) : x.focus }
    : { time: x?.time, name: T.empty, sub: T.open };
  const a = cell(am, 'am'), p = cell(pm, 'pm');
  const half = halfAt(s, am?.time);
  // 「이번 주 순위」 · 개인 일정은 알림 한 줄에 함께(왼쪽 위는 두 줄까지만)
  const right = slotArt(s, p.job, front);
  const v = activityView(s, R, F);
  const mine = v ? personalRows(s, currentDays(s)) : [];
  const board = more === 'rank' ? weekBoard(s, R) : null;
  const items: SunChip[] = [...(say?.ask ? chips.filter((c) => !c.key.startsWith('talk:')) : chips), // 앞에 선 사람이 물으면 톡 칩은 빼고 나머지 수는 LINK 숫자
    ...(v?.phase === 'live' ? [{ key: 'rank', label: STAGE_TEXT.ui.rankOpen, open: () => setMore('rank') }] : []),
    ...(mine.length ? [{ key: 'personal', label: mine[0]! + (mine.length > 1 ? ` 외 ${mine.length - 1}` : ''), open: () => setMore('personal') }] : [])];
  const desk = canStay(s);
  const line = !!half || items.length > 0 || desk;
  return <MemberScreen.Provider value="home"><section class={`arc sun sun-home ${line ? 'has-line' : ''}`} data-sun="home">
    <div class="arc-canvas">
      <Back sky={skyOf(hour)} stars={skyOf(hour) === 'night'} moon={skyOf(hour) === 'night'} orb={sun} ray white={sun} mint={[sun, 900]} node={{ x: CUT, on: true }} cuts={[CUT]}
        men={right.people && <Men a={CUT} b={W} slant={96} list={right.people} at={stand(right.people.length, CUT, W, 200, false, false)} />}>
        {/* 왼쪽은 상반신 바로 뒤라 장소 그림만 */}
        <Panel a={0} b={CUT} slant={96} src={slotArt(s, a.job, front, true)} shade="bot" />
        <Panel a={CUT} b={W} slant={96} src={right} shade="bot" />
      </Back>
      <button type="button" class="sun-hit" style={hit(0, CUT)} tabIndex={-1} aria-hidden="true" onClick={weekly} />
      <button type="button" class="sun-hit" style={hit(CUT, W)} tabIndex={-1} aria-hidden="true" onClick={weekly} />
      <Bust s={s} id={front} pick={() => setPickOpen(true)} />
      <i class={`arc-orb sun-orb o-${skyOf(hour)} ${skyOf(hour) === 'night' ? 'moon' : ''}`} style={{ left: px(sun), top: py(ay(sun)) }} aria-hidden="true" />
      <Day s={s} info />
      <TopRight s={s} month={month} />
      <Bubble s={s} id={front} goRoom={goRoom} urgent={say} />
      {say && !say.ask && <svg class="sun-half-piece" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" data-half-piece>
        <path class="fill" d={roadPath(sun + 26, Math.min(W, sun + 96))} />
      </svg>}
      <Seq side="am" cell={a} onClick={weekly} />
      <Seq side="pm" cell={p} onClick={weekly} />
      {line && <div class="sun-line">
        {half && <p class="sun-half" data-half-line role="status">{half}</p>}
        {items.length > 0 && <div class="sun-chips">
          <button type="button" data-chip={items[0]!.kind} onClick={items[0]!.open}>{items[0]!.label}　›</button>
          {items.length > 1 && <button type="button" class="more" data-chip-more onClick={() => setAll(true)}>+{items.length - 1}</button>}
        </div>}
        <DeskStay s={s} run={run} />
      </div>}
      <Faces s={s} front={front} onPick={setPick} />
      <button type="button" class={'arc-go sun-go'+(label.length>10?' is-long':'')} data-sun-go disabled={disabled} onClick={proceed}>{label}</button>
    </div>
    {all && <Sheet class="sun-sheet list" label="지금 답할 일" onDismiss={() => setAll(false)}>
      <header><b>지금 답할 일</b><button type="button" onClick={() => setAll(false)}>닫기</button></header>
      <ul>{items.map((c) => <li key={c.key}><button type="button" data-chip={c.kind} onClick={() => { setAll(false); c.open(); }}>{c.label}　›</button></li>)}</ul>
    </Sheet>}
    {board && <WeekBoard b={board} s={s} close={() => setMore('')} />}
    {more === 'personal' && <Sheet class="sun-sheet" label="개인 일정" onDismiss={() => setMore('')}>
      <header><b>개인 일정</b><button type="button" onClick={() => setMore('')}>닫기</button></header>
      <PersonalSchedule s={s} days={currentDays(s)} />
    </Sheet>}
    {pickOpen && <FrontSheet s={s} run={run} close={() => setPickOpen(false)} done={() => setPick('')} />}
  </section></MemberScreen.Provider>;
}
const hit = (a: number, b: number): Record<string, string> => { const d = dome(a, b, 96); return { left: d.left, width: d.width, clipPath: d.clip }; };

/** 하루가 끝난 밤의 장면(DayScreen 안). 단추 · 알림 · 대화는 하루 화면이 그린다. */
export function SunNight({ s, run, w, goRoom, tools }: { s: GameState; run: Run; w: StudioState; goRoom: (room: string) => void;
  /** 날짜 줄 아래의 작은 글 단추 */ tools?: ComponentChildren }) {
  // 회사 일정 밤도 같은 구성(DEC-272). 칸 이름 · 장소만 회사 일정에서 읽음
  const fixedOf = (slot: SlotId) => { const h = s.hand?.day === s.day ? s.hand.slots[slot] : null; return h?.type === 'fixed' ? h : null; };
  const d = s.day % 7;
  const jobs = w.actual?.[d] ?? dayJobs(w, d);
  const cards = s.results.filter((c) => c.day === s.day && (c.work || c.slot));
  const halfOf = (c: (typeof cards)[number]): SlotId => c.slot ?? (c.minute <= R.dayStartMinute + R.hand.slotMinutes.am ? 'am' : 'pm');
  const cell = (slot: SlotId, i: number): Cell => {
    const card = cards.find((c) => halfOf(c) === slot);
    const own = showOf(s, slot)?.name ?? s.activity?.sched[s.day]?.[slot]?.label ?? fixedOf(slot)?.label;
    const title = card?.title.replace(/^(오전|오후) · /, '').split(' — ')[0];
    const job = jobs.find((j) => card?.work?.task === j.task) ?? jobs[i];
    const name = own ?? title ?? (job ? jobName(job) : '');
    const g = name ? slotGain(s, R, slot) : null;
    return { name, job, sub: g ? <>{g.label}<em>{g.value}</em></> : undefined };
  };
  const a = cell('am', 0), p = cell('pm', 1);
  // 오른쪽은 오후 일의 장소(없으면 오전)
  const at = (slot: SlotId, c: Cell) => { const x = s.activity?.sched[s.day]?.[slot] ?? fixedOf(slot); return x ? { task: x.task, approach: 'approach' in x ? x.approach : null } : c.job; };
  const where = at('pm', p) ?? at('am', a);
  const { front, setPick, say } = useFront(s, jobs.flatMap((j) => participants(s, j)));
  const moon = tx(20.4);
  const [pickOpen, setPickOpen] = useFrontSheet();
  const grows = growToday(s);
  return <MemberScreen.Provider value="home">
    <div class="arc-canvas">
      <Back sky="night" stars orb={moon} moon ray white={moon} node={{ x: CUT, on: true }} cuts={[CUT]}>
        <Panel a={0} b={CUT} slant={96} src={flat(DORM, '50% 40%')} shade="night" cls="sun-n1" />
        <Panel a={CUT} b={W} slant={96} src={where ? placeArt(where.task, where.approach) : roomArt()} shade="night2" cls="sun-n2" />
      </Back>
      <Bust s={s} id={front} night pick={() => setPickOpen(true)} />
      <Day s={s} tools={tools} />
      <TopRight s={s} />
      <Bubble s={s} id={front} goRoom={goRoom} urgent={say} />
      {a.name && <Seq side="am" cell={a} />}
      {p.name && <Seq side="pm" cell={p} />}
      <Faces s={s} front={front} onPick={setPick} grows={grows} />
    </div>
    {pickOpen && <FrontSheet s={s} run={run} close={() => setPickOpen(false)} done={() => setPick('')} />}
  </MemberScreen.Provider>;
}

