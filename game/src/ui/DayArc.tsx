// 회사 일정이 있는 날의 HOME · 진행 · 출발 · 밤(DEC-228 「해가 지나가는 두 장면」, 확정 시안 YA1~YA6).
// 위는 하늘, 가운데 아치 길에 지금 시각의 해(저녁엔 달), 길 아래는 비스듬한 선으로 나눈 오전 · 오후 그림.
// 화면은 받은 상태를 보여 주고 있는 동작을 부를 뿐이다(규칙 · 값 · 난수 · 저장 형식은 그대로). 숨김 값은 받지도 내지도 않는다.
import { MemberScreen, standing, type Standing } from './member-art';
import { People } from './People';
import { sides as sidesClip, stand, type Stand } from './day-arc-stand';
import { PxCells, PxFace, dotTile } from './pixel';
import { RunFaces, growToday } from './day-grow';
import { slotGain } from './sun-home-view';
import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { activityArtFile, activityArt } from '../core/activity-art';
import { bigGain } from '../core/cardboard';
import { tiredMembers } from '../core/day-flow';
import { pulseView, reviewMail } from '../core/feed';
import { SLOTS, SLOT_NAME, cardTitle, previewOrder, type SlotPlan } from '../core/hand';
import { incidentDef, openIncidents, dayStop } from '../core/incidents';
import { SKILL_LABEL } from '../core/labels';
import type { GameState, Message, SlotId } from '../core/model';
import { displayChange } from '../core/points';
import { pendingCheckIn, participants } from '../core/studio';
import { approachLock, approachOpen, taskDef, type TaskPreview } from '../core/tasks';
import { runView, todayRisks } from '../core/today';
import { durationText } from '../core/offer-card';
import { jobName } from '../core/week-grid';
import type { ActMeta } from '../core/activity';
import { raisingText } from '../core/raising';
import { hasArt } from '../art';
import { R } from '../game';
import RUN from '../../data/day-running.json';
import { cssUrl } from './Face';
import { PRACTICE_BG } from './new-art';
import { pickArt } from './day-arc-art';
import { FaceCrop, PickHead } from './DayParts';
import { useHomeChips, urgentLine, type HomeChip } from './home-chips';
import { UrgentChip, urgentSay } from './urgent-say';
import URGENT from '../../data/home-a.json';
import { HT, homeNews, nextIncident, incidentMsg, type NewsItem } from './home-view';
import { Detail, MailBody } from './Home';
import { GroupLevel } from './GroupLevel';
import { NewsList } from './Home';
import { PostBody } from './post-body';
import { WordReview } from './pulse/WordReview';
import { Sheet } from './kit';
import { requestShell } from './shell-nav';
import { colorOf } from './WeekBlocks';
import type { CardRow } from './CardBoard';
import {
  ARC_TEXT as T, H, W, askSlots, ay, clockOf, dome, hourOf, px, py, rankToday, runHour, showOf, skyOf, slotTime, topLine, tx, pxCut, pxRoad, type Sky,
} from './day-arc-view';
import './day-arc.css';
import './day-px.css';

type Run = (f: (x: GameState) => unknown) => void;
const fill = (t: string, v: Record<string, string>): string => t.replace(/\{(\S+?)\}/g, (all, k) => v[k] ?? all);
const art = T.art as unknown as Record<string, string>;
const ways = (task: string): number => taskDef(task)?.approaches.length ?? 0;

/** 그림 한 장: 주소와 배경 위치. */
export interface Art { img: string; pos: string; size: string; card: { pos: string; size: string }; /** DEC-266 새 그림: 배경(img) 위에 따로 세우는 멤버 */ people?: Standing[] }
/** 3:2 그림이 어느 폭에서도 칸을 다 덮게(높이 기준 161.6cqh = 캔버스의 96%). */
const COVER = 'max(100%, 161.6cqh) auto';
export const roomArt = (): Art => ({ img: cssUrl(PRACTICE_BG), pos: art.room!, size: 'cover', card: { pos: '50% 0', size: 'cover' } });
export const codeArt = (code: string): Art => ({ img: cssUrl(activityArtFile(code)), pos: art[code] ?? art.default!, size: COVER, card: { pos: '50% 0', size: 'auto 50%' } });
/** 상반신(맞는 활동 그림이 없는 멤버) + 배경. 자리 · 크기는 사람 수마다. */
const BUSTS = [
  { x: [] as number[], h: 0, ch: 0 }, { x: [50], h: 80, ch: 58 }, { x: [20, 80], h: 68, ch: 46 }, { x: [8, 50, 92], h: 58, ch: 40 }, { x: [2, 34, 66, 98], h: 50, ch: 34 },
];
export function bustArt(busts: string[], bg: string): Art {
  const n = BUSTS[Math.min(busts.length, 4)]!;
  // DEC-266 새 그림이 한 명이라도 있으면 배경만 깔고 사람은 따로 세움(다른 옷은 지금 그림으로 같은 자리에).
  const men = busts.slice(0, 4).map((b) => standing(b, 'home'));
  if (men.every((m) => m) && men.some((m) => m!.fresh)) return { img: cssUrl(bg), pos: '50% 40%', size: 'cover', card: { pos: '50% 0', size: 'cover' }, people: men as Standing[] };
  const img = [...busts.slice(0, 4), bg].map(cssUrl).join(',');
  const join = (list: string[], last: string) => [...list, last].join(',');
  return { img, pos: join(n.x.map((x) => `${x}% 22%`), '50% 40%'), size: join(n.x.map(() => `auto ${n.h}%`), 'cover'),
    card: { pos: join(n.x.map((x) => `${x}% 4%`), '50% 0'), size: join(n.x.map(() => `auto ${n.ch}%`), 'cover') } };
}
const ART_STAGE = (T.cards as unknown as { stage: Record<string, string> }).stage;
/** 그림 속 사람 = 그 일정의 멤버(day-arc-art). 회사가 잡은 팀 전체 일정은 업무 그림 그대로(음악방송은 네 명 무대). */
function taskArt(s: GameState, task: string | undefined, approach: string | null | undefined, members: string[] = [], fixed = false): Art {
  if (!task) return roomArt();
  if (fixed && (!members.length || members.length === s.members.length) && !ART_STAGE[task]) {
    const p = activityArt(task, approach, hasArt);
    return p ? codeArt(p.split('/').at(-1)!.replace(/\.webp$/, '')) : roomArt();
  }
  const ids = members.length ? members : participants(s, { task, members } as never);
  const pick = pickArt(task, approach, ids, s.members.length, hasArt);
  return pick.code ? codeArt(pick.code) : bustArt(pick.busts, pick.bg);
}

// ── 바탕 그림 ────────────────────────────────────────────
/** 점 구름 셋: [x, y, 폭(점), 높이(점), 색] */
const CLOUDS = [[330, 14, 46, 15, '#ffcdbb'], [560, 34, 54, 16, '#d9b9ff'], [850, 64, 44, 13, '#a99bff']] as const;
/** 해 둘레의 점 빛 · 칸 그림 아래의 점 띠(CSS 변수로 한 번만 넘김) */
const PX_VARS = {
  '--px-ray': dotTile(132, 132, '#ffd9a0', (x, y) => (1 - Math.hypot(x - 65.5, y - 65.5) / 66) * .7),
  '--px-band': dotTile(8, 72, '#120c24', (_, y) => .5 * Math.sin(Math.PI * y / 72)),
};
const cloudCache = new Map<string, string>();
function cloudArt(w: number, h: number, c: string): string {
  const key = `${w}:${c}`;
  return cloudCache.get(key) ?? cloudCache.set(key, dotTile(w, h, c, (x, y) => {
    if (y > h * .82) return 0;
    let d = 0;
    for (const [a, b, r] of [[.3, .62, .26], [.52, .42, .3], [.74, .64, .22]]) d = Math.max(d, 1 - Math.hypot((x / w - a!) / r!, (y / h - b!) / (r! * 2.1)));
    return d * 2.2;
  })).get(key)!;
}
/** 별은 모양만 흩뜨림(게임 난수와 무관). */
const STARS = Array.from({ length: 56 }, (_, i) => ({ x: 200 + (i * 263) % 700, y: 6 + (i * 71) % 114, r: .8 + (i * 7 % 15) / 10, o: .4 + (i * 11 % 6) / 10 }));

export function Panel({ a, b, slant, src, shade, cls }: { a: number; b: number; slant: number; src: Art; shade: 'bot' | 'room' | 'side' | 'lead' | 'night' | 'night2'; cls?: string }) {
  const d = dome(a, b, slant);
  return <div class={`arc-dome sh-${shade} ${cls ?? ''}`} style={{ left: d.left, width: d.width, clipPath: d.clip, '--arc-art': src.img, '--arc-pos': src.pos, '--arc-size': src.size }} />;
}
export function Back({ sky, stars, orb, moon, ray, white, mint, node, cuts, slant = 96, children, men }: {
  sky: Sky; stars?: boolean; orb: number; moon?: boolean; ray?: boolean; white: number; mint?: [number, number]; node?: { x: number; on: boolean }; cuts: number[]; slant?: number; children: ComponentChildren; men?: ComponentChildren;
}) {
  const at = { left: px(orb), top: py(ay(orb)) };
  return <div class={`arc-back sky-${sky}`} style={PX_VARS} aria-hidden="true">
    {CLOUDS.map(([x, y, w, h, c]) => <i key={x} class="arc-cloud" style={{ left: px(x), top: py(y), width: px(w * 2), height: py(h * 2), backgroundImage: cloudArt(w, h, c) }} />)}
    {stars && STARS.map((p, i) => <i key={i} class="arc-star" style={{ left: px(p.x), top: py(p.y), opacity: p.o }} />)}
    {children}
    {ray && <><div class="arc-ray" style={{ '--x': px(orb), '--y': py(ay(orb)) }} />
      <svg class="arc-svg arc-beam" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">{[[90, 46], [230, 62], [390, 70]].map(([d, w]) => <path key={d} d={`M${orb} ${ay(orb)}L${orb + d! - w!} 470H${orb + d! + w!}Z`} />)}</svg></>}
    <svg class="arc-svg arc-lines" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" shape-rendering="crispEdges">
      {cuts.map((x) => <g key={x}><path class="arc-shade" d={pxCut(x, slant)} transform="translate(2 0)" /><path class="arc-cut" d={pxCut(x, slant)} /></g>)}
      <path class="arc-road dots" d={pxRoad(0, W, 4, [4, 8])} />
      <path class="arc-shade" d={pxRoad(0, mint ? Math.max(white, mint[1]) : white, 4)} transform="translate(0 3)" />
      {mint && mint[1] > mint[0] && <path class="arc-road mint" d={pxRoad(mint[0], mint[1], 4)} />}
      <path class="arc-road past" d={pxRoad(0, white, 4)} />
    </svg>
    {node && <i class={`arc-node ${node.on ? 'on' : ''}`} style={{ left: px(node.x), top: py(ay(node.x)) }} />}
    <i class={`arc-orb ${moon ? 'moon' : ''} o-${sky}`} style={at} />
    {men}
  </div>;
}
/** 칸 하나의 멤버들. 길 · 해 위에 그려야 해서 Back의 people로 넘김. */
export function Men({ a, b, slant, list, at }: { a: number; b: number; slant: number; list: Standing[]; at: Stand }) {
  return <div class={`arc-men ${list.length > 1 ? 'many' : ''}`} style={{ clipPath: sidesClip(a, b, slant) }}><People list={list} spots={at.spots} w={W} h={H} /></div>;
}
/** 시안 좌표(993×459)의 자리. */
const at = (x: number, y: number, more?: Record<string, string>): Record<string, string> => ({ left: px(x), top: py(y), ...more });
const Menu = () => <button type="button" class="arc-menu" data-home-menu aria-label="전체 메뉴" onClick={() => requestShell('menu')}><i /><i /><i /></button>;
const Top = ({ s }: { s: GameState }) => {
  const t = topLine(s, R);
  return <p class="arc-dday"><span>{t.head}</span>{t.n && <b>{t.n}</b>}{t.unit && <small>{t.unit}</small>}</p>;
};
const Title = ({ x, y, time, name, sub, long }: { x: number; y: number; time: string; name: string; sub?: ComponentChildren; long?: boolean }) =>
  <div class="arc-seq" style={at(x, y)}>
    <time>{time}</time>
    <b class={long || name.length > 6 ? 'long' : ''}>{name}</b>
    {sub && <span>{sub}</span>}
  </div>;
function Stamina({ s }: { s: GameState }) {
  return <ul class="arc-stamina" aria-label="멤버 체력">{s.members.map((m) => { const v = Math.round(m.state.stamina); return <li key={m.id} class={v < R.studio.lowStamina ? 'low' : ''} aria-label={`${m.name} 체력 ${v}`}>
    <PxFace id={m.id} /><PxCells v={v / 100} low={v < R.studio.lowStamina} /><b>{v}</b>
  </li>; })}</ul>;
}

const who = (s: GameState, task: string, members: string[]): string => {
  const ids = members.length ? members : [];
  if (!ids.length || ids.length === s.members.length) return T.count[String(s.members.length) as '4'] ?? '';
  return ids.map((id) => s.members.find((m) => m.id === id)?.name.slice(1) ?? '').join(' · ');
};
/** 지금 공개된 말 · 값만: 오르는 것 한 줄. */
function gainOf(s: GameState, pv: TaskPreview | null, task: string, members: string[]): { text: string; value: string; rest: boolean } | null {
  const g = bigGain(pv, R, { skill: '' }, FX);
  if (!g || !pv) return null;
  const word = g.label || pv.grows.map((k) => SKILL_LABEL[k]).join(' · ');
  const personal = !!g.label && pv.effects.some((e) => (FX[e.key] ?? e.key) === g.label && e.who === 'group');
  return { text: [personal ? '' : who(s, task, members), word].filter(Boolean).join(' '), value: g.value.replace(/^\+0~(?=\d)/, `${T.upTo} +`), rest: task.startsWith('rest') };
}
const FX: Record<string, string> = { stamina: '체력', mental: '멘탈', motivation: '의욕', fandom: '팬덤', popularity: '인기', balance: '자금', trust: '신임' };

export interface ArcHomeProps {
  s: GameState; run: Run; plans: SlotPlan[];
  /** 그 칸에 지금 넣을 수 있는 손패(고르기 화면과 같은 줄 · 같은 순서). */
  rowsOf: (slot: SlotId) => CardRow[];
  onPlace: (slot: SlotId, uid: string) => void;
  onMore: (slot: SlotId) => void;
  onWay: (slot: SlotId) => void;
  onStart: () => void;
  onApproach: (s: GameState, slot: SlotId, id: string) => void;
  onClearSlot: (s: GameState, slot: SlotId) => void;
  todo: { key: string; text: string; on: () => void }[];
  goNote: (month?: boolean) => void; goRoom: (room: string) => void;
  mailItem: (m: Message) => ComponentChildren;
  /** 알림 창 안: 첫 이틀 안내 · 작은 링크 · 빈 손패 · 결과 · 활동 줄 */
  tutorial?: ComponentChildren; links: { key: string; label: string; on: () => void }[]; more?: ComponentChildren;
  briefing: string[]; guide: string[]; drillLock: string;
}

const urgentChips = (list: HomeChip[]): ArcChip[] => list.map((c) => ({ key: c.key, kind: c.kind, label: c.short, room: c.room, open: c.open }));

/** 위 칩 한 개. 급한 톡 · 제안 칩(ui/home-chips.ts)을 앞에 붙임. */
export interface ArcChip { key: string; kind: 'talk' | 'post' | 'todo' | 'card'; label: string; room?: string; open: () => void }

export function ArcHome(p: ArcHomeProps) {
  const { s, run, plans } = p;
  const [picked, setPicked] = useState<SlotId | null>(null);
  const [view, setView] = useState<null | { t: 'mail' | 'pulse'; id: string }>(null);
  const [alerts, setAlerts] = useState(false);
  const [asking, setAsking] = useState<SlotId[] | null>(null);
  const [grown, setGrown] = useState<SlotId | null>(null);
  const started = useRef(false);

  const slot = (id: SlotId) => plans.find((x) => x.slot === id)!;
  const empties = SLOTS.filter((id) => slot(id).kind === 'empty');
  const choosing: SlotId | null = picked && empties.includes(picked) ? picked : empties[0] ?? null;
  const rows = choosing ? p.rowsOf(choosing) : [];
  const freeSlots = SLOTS.filter((id) => !slot(id).locked);
  const solo = empties.length === 1 && !rows.length && plans.length - empties.length === 1;
  const mirrored = choosing === 'pm';
  const split = freeSlots.length === 0 ? 650 : choosing === 'pm' || (!choosing && !freeSlots.includes('am')) ? W - 572 : 572;

  const go = () => { if (started.current) return; started.current = true; p.onStart(); setTimeout(() => { started.current = false; }, 500); };
  const press = () => { const q = askSlots(s, ways); if (q.length) setAsking(q); else go(); };

  // ── 연락 · 알림 ──
  const inc = nextIncident(s);
  const im = inc ? incidentMsg(s, inc.uid) : undefined;
  const news = homeNews(s, R, { msg: im?.id, room: im?.channel === 'group' ? 'group' : im?.channel === 'dm' ? im.from : undefined }, p.todo, 30);
  const urgent = useHomeChips(s, p.goRoom, run); // DEC-227
  const openNews = (n: NewsItem) => {
    setAlerts(false);
    if (n.kind === 'todo' && n.todo) p.todo.find((t) => t.key === n.todo)?.on();
    else if (n.kind === 'link' && n.room) p.goRoom(n.room);
    else if (n.kind === 'mail' && n.msg) setView({ t: 'mail', id: n.msg });
    else if (n.kind === 'pulse' && n.post) setView({ t: 'pulse', id: n.post });
  };
  const openIncident = () => {
    if (!inc) return;
    const m = incidentMsg(s, inc.uid);
    setAlerts(false);
    if (m?.channel === 'dm' || m?.channel === 'group') p.goRoom(m.channel === 'group' ? 'group' : m.from!);
    else if (m) setView({ t: 'mail', id: m.id });
  };
  const chips: ArcChip[] = [
    ...urgentChips(urgent),
    ...(inc && incidentDef(inc.id) ? [{ key: `inc:${inc.uid}`, kind: 'talk' as const, label: incidentDef(inc.id)!.title, open: openIncident }] : []),
    ...news.filter((n) => n.kind === 'todo' || n.kind === 'link' || n.kind === 'mail').slice(0, urgent.length ? 0 : inc ? 1 : 2)
      .map((n) => ({ key: n.key, kind: n.kind === 'link' ? 'talk' as const : n.kind === 'todo' ? 'todo' as const : 'post' as const, label: n.kind === 'todo' ? n.preview : `${n.label} · ${n.who}`, open: () => openNews(n) })),
  ];
  const risks = todayRisks(s, R);
  const count = news.length + (inc ? 1 : 0) + p.guide.length;

  if (view) {
    const back = () => setView(null);
    const m = view.t === 'mail' ? s.inbox.find((x) => x.id === view.id) : undefined;
    const review = m && reviewMail(s, m);
    const post = view.t === 'pulse' ? pulseView(s, R, 30).find((x) => x.id === view.id) : undefined;
    return <div class="home-a" data-home="a">{review ? <WordReview s={s} run={run} uid={review.uid} origin="HOME" back={back} />
      : view.t === 'mail' ? <Detail title={HT.detail.mail} onBack={back}><MailBody s={s} run={run} m={m} render={p.mailItem} /></Detail>
        : <Detail title={HT.detail.pulse} onBack={back}>{post ? <article class="hm-post bf"><PostBody p={post} setAlbum={() => undefined} /></article> : <p class="hm-empty">{HT.news.empty}</p>}</Detail>}</div>;
  }

  const hour = (id: SlotId) => hourOf(slotTime(s, R, id));
  const amHour = hour('am'), now = Math.max(4.8, Math.min(8, amHour - .1));
  const orbX = tx(now), full = empties.length === 0;
  const end = tx(Math.min(21, hour('pm') + 4));
  const showSlot = SLOTS.find((id) => showOf(s, id));
  const startLabel = showSlot ? (amHour < 8 && slot('am').locked ? T.dawn : T.go) : T.start;
  const sides = solo
    ? [{ id: SLOTS.find((id) => slot(id).kind !== 'empty')!, a: 0, b: W, x: 30 }]
    : [{ id: 'am' as SlotId, a: 0, b: split, x: 30 }, { id: 'pm' as SlotId, a: split, b: W, x: split + 40 }];

  const panelArt = (id: SlotId): { src: Art; shade: 'bot' | 'room' } => {
    const x = slot(id);
    if (x.kind === 'empty') return { src: roomArt(), shade: 'room' };
    return { src: taskArt(s, x.order?.task, x.order?.approach, x.order?.members, s.hand?.slots[id]?.type === 'fixed'), shade: 'bot' };
  };
  /** 그 칸 글의 첫 줄 높이(아래 side와 같은 값) */
  const textY = (id: SlotId): number => {
    const show = !!showOf(s, id), o = slot(id).order;
    if (mirrored && id === 'am') return 180;
    if (show) return 166;
    const canWay = !!o && (s.hand!.slots[id]?.type === 'fixed' ? ways(o.task) > 1 : !!p.links.find((l) => l.key === `ap-${id}`));
    return id === 'pm' && !mirrored && !solo && (split === 650 || canWay) ? 196 : 236;
  };
  const arts = new Map(sides.map((v) => [v.id, panelArt(v.id)]));
  const stands = new Map(sides.flatMap((v) => {
    const list = arts.get(v.id)!.src.people;
    return list ? [[v.id, { list, at: stand(list.length, v.a, v.b, textY(v.id), v.id === 'pm' && !solo) }] as const] : [];
  }));
  const side = ({ id, x: x0, a, b }: { id: SlotId; x: number; a: number; b: number }) => {
    const pl = slot(id), time = slotTime(s, R, id);
    const x = stands.get(id)?.at.textX ?? x0;
    const narrow = b - (x === x0 ? a : x) < 430;
    if (pl.kind === 'empty') {
      if (choosing === id) return null;
      return <div class="arc-side" key={id}>
        <button type="button" class="arc-empty tile empty" data-slot={id} style={at(x, 236)} onClick={() => setPicked(id)}><time>{time}</time><b>{fill(T.pick, { 칸: SLOT_NAME[id] })}</b></button>
      </div>;
    }
    const o = pl.order!, fixed = s.hand!.slots[id];
    const isFixed = fixed?.type === 'fixed';
    const show = showOf(s, id);
    const card = fixed?.type === 'card' ? s.hand!.cards.find((c) => c.uid === fixed.card) : undefined;
    const name = show?.name ?? (isFixed ? fixed.label : card ? cardTitle(card) : taskDef(o.task)?.name ?? o.task);
    const gain = gainOf(s, previewOrder(s, { task: o.task, approach: o.approach, members: o.members }, R, id), o.task, o.members);
    const canWay = isFixed ? ways(o.task) > 1 : !!p.links.find((l) => l.key === `ap-${id}`);
    const right = id === 'pm' && !mirrored && !solo; // 오른쪽 아래는 시작 버튼 자리
    const high = right && (split === 650 || canWay);
    const y = mirrored && id === 'am' ? 180 : show ? 166 : high ? 196 : 236;
    const chipY = mirrored && id === 'am' ? 290 : high ? 298 : 342;
    const combo = id === 'pm' && pl.combo ? raisingText(pl.combo.labelKey) : undefined;
    return <div class={`arc-side ${grown === id ? 'grow' : ''} ${right ? 'r' : ''}`} key={id} onClick={() => setGrown(null)}>
      <button type="button" class={`arc-hit tile filled ${pl.locked ? 'locked' : ''}`} data-slot={id} style={{ left: px(x), top: py(y), width: px(Math.min(b - x, 360)), height: py(chipY - y - 6) }}
        aria-label={`${SLOT_NAME[id]} ${time} ${name}`} onClick={() => { if (!pl.locked) p.onMore(id); else if (canWay) p.onWay(id); }} />
      <Title x={x} y={y} time={time} name={name} long={narrow && name.length > 5}
        sub={show?.lastRank ? fill(T.lastRank, { n: String(show.lastRank) }) : (fixed && 'drill' in fixed && fixed.drill ? p.drillLock : combo)} />
      {show && <div class="arc-faces" style={at(x + 6, chipY - 14)}><Stamina s={s} /></div>}
      {!show && <div class="arc-chips" style={{ left: px(x + 2), top: py(chipY), maxWidth: px((right && !high ? 796 : b) - x - 12) }}>
        {gain && !choosing && <span class="arc-chip">{gain.text} <b class={gain.rest ? 'pink' : ''}>{gain.value}</b></span>}
        {!pl.locked && <button type="button" class="arc-chip" onClick={() => { run((z) => { const h = z.hand?.slots[id]; if (h) p.onClearSlot(z, id); }); setPicked(id); setGrown(null); }}>{T.again}</button>}
        {canWay && <button type="button" class="arc-chip" onClick={() => p.onWay(id)}>{T.way}</button>}
      </div>}
    </div>;
  };

  const cards = choosing && !solo ? rows.slice(0, 3) : [];
  const off = mirrored ? W - 572 : 0;
  const POS = [[26, 136, -4, 164], [192, 126, 0, 156], [358, 136, 4, 164]] as const;
  const others = choosing ? Math.max(0, rows.length - cards.length) : 0;

  return <MemberScreen.Provider value="home"><div class="arc wf-home" data-arc="home" data-home="a">
    <div class="arc-canvas">
      <Back sky={skyOf(showSlot && amHour < 8 ? 6 : now)} stars={amHour < 7} orb={orbX} ray white={orbX}
        men={sides.map((v) => { const m = stands.get(v.id); return m && <Men key={v.id} a={v.a} b={v.b} slant={96} {...m} />; })}
        mint={full && plans.length === 2 ? [orbX, end] : undefined} node={solo ? undefined : { x: split, on: true }} cuts={solo ? [] : [split]}>
        {sides.map((v) => <Panel key={v.id} a={v.a} b={v.b} slant={96} {...arts.get(v.id)!} cls={grown === v.id ? 'grow' : ''} />)}
      </Back>
      <Top s={s} />
      <div class="arc-news">
        {!!urgentLine(s) && <span class="arc-half" data-half-line role="status">{urgentLine(s)}</span>}
        {chips.map((c) => <button type="button" key={c.key} class={`arc-note k-${c.kind}`} data-chip={c.kind} onClick={c.open}>{c.label}</button>)}
        {risks.length > 0 && <button type="button" class="arc-note k-risk" data-chip="risk" aria-label={`${T.risks} ${risks.map((r) => r.text).join(' ')}`} onClick={() => setAlerts(true)}>
          {[...new Set(risks.flatMap((r) => r.members))].slice(0, 4).map((id) => <FaceCrop key={id} id={id} size={26} round />)}<span>{T.risks}</span></button>}
        <button type="button" class="arc-note k-all" data-chip="all" onClick={() => setAlerts(true)}>{T.alerts}{count > 0 && <b>{count}</b>}</button>
      </div>
      <Menu />
      {p.tutorial && <div class="arc-tut">{p.tutorial}</div>}
      {sides.map(side)}
      {cards.length > 0 && !p.tutorial && <h2 class="arc-ask" style={at(off + 278, 86)}>{fill(T.choose, { 칸: SLOT_NAME[choosing!] })}</h2>}
      {cards.map((r, i) => {
        const [x, y, rot, w] = POS[i]!;
        const src = taskArt(s, r.task, r.approach, r.ids);
        const gain = gainOf(s, r.pv, r.task, r.members);
        const why = whyOf(s, r, choosing!);
        return <button type="button" key={r.uid} class="arc-card tile empty" data-slot={choosing!} data-card={r.uid} data-task={r.task}
          style={{ left: px(off + x), top: py(y), width: px(w), height: py(266), '--rot': `${rot}deg`, '--arc-art': src.img, '--arc-pos': src.card.pos, '--arc-size': src.card.size, zIndex: i === 1 ? 9 : 8 }}
          onClick={() => { setGrown(choosing); p.onPlace(choosing!, r.uid); }}>
          {src.people && <span class="arc-card-men" aria-hidden="true"><People list={src.people} spots={cardSpots(src.people.length, w)} w={w} h={266} /></span>}
          <span class="t">
            <b class="n">{r.title}</b>
            {gain ? <b class={`g ${gain.rest ? 'pink' : ''}`}>{gain.text} {gain.value}</b> : <b class="g">{r.who}</b>}
            <span class="w">{why}</span>
          </span>
        </button>;
      })}
      {choosing && !solo && !rows.length && <p class="arc-none" style={at(off + 120, 210)}>{T.moreNone}</p>}
      {choosing && <button type="button" class="arc-chip arc-more" style={at(off + (solo ? 30 : 40), solo ? 140 : 82)} data-more onClick={() => p.onMore(choosing)}>
        {others > 0 ? fill(T.more, { n: String(others) }) : T.moreNone}</button>}
      <button type="button" class="arc-go" style={mirrored ? at(25, 350) : { top: py(350), right: px(25) }} data-arc-start onClick={press}>{startLabel}</button>
    </div>
    {asking && <Departure s={s} run={run} slot={asking[0]!} back={() => setAsking(null)} pick={(id) => {
      const at0 = asking[0]!;
      run((z) => p.onApproach(z, at0, id));
      if (asking.length > 1) setAsking(asking.slice(1)); else { setAsking(null); go(); }
    }} />}
    {alerts && <Sheet class="hm-sheet arc-sheet" label={T.alerts} onDismiss={() => setAlerts(false)}>
      <header class="hm-sheet-head"><b>{T.alerts}</b><button type="button" class="hm-x" aria-label={HT.res.close} onClick={() => setAlerts(false)}>×</button></header>
      <div class="hm-sheet-body home-a">
        <GroupLevel s={s} />
        {/* 윗줄에 있던 재화 · 능력치(머리 띠를 숨기므로 여기서 엶) */}
        <button type="button" class="hm-brief" data-arc-res onClick={() => { setAlerts(false); requestShell('resources'); }}>{T.resources} ₩{Math.round(s.company.balance).toLocaleString('ko-KR')}　›</button>
        {risks.length > 0 && <ul class="arc-risks">{risks.map((r) => <li key={r.kind} class={`r-${r.kind}`}>{r.text}</li>)}</ul>}
        {inc && incidentDef(inc.id) && <button type="button" class="hm-brief" data-hero="incident" onClick={openIncident}>{incidentDef(inc.id)!.title}　›</button>}
        <NewsList items={news} onOpen={openNews} onMore={p.goNote} />
        {p.briefing.map((l, i) => <p key={i} class="arc-brief">{l}</p>)}
        {p.guide.map((g) => <p key={g} class="guide"><span class="guide-tag">새로 열림</span>{g}</p>)}
        {p.links.length > 0 && <p class="scene-links">{p.links.map((l) => <button key={l.key} class="link" onClick={() => { setAlerts(false); l.on(); }}>{l.label}</button>)}</p>}
        {p.more}
      </div>
    </Sheet>}
  </div></MemberScreen.Provider>;
}

/** 손패 카드(w×266) 위쪽 그림 자리에 n명 */
const cardSpots = (n: number, w: number) => Array.from({ length: n }, (_, i) => {
  const face = [96, 64, 46, 40][Math.min(n, 4) - 1]!;
  return { x: w * (i + .5) / n, head: 112 - face, face };
});

/** 카드의 까닭 한 줄: 오늘 회사 일정에서 쓰는 실력이면 그 말, 아니면 카드의 까닭. */
function whyOf(s: GameState, r: CardRow, slot: SlotId): string {
  const other = s.hand?.slots[slot === 'am' ? 'pm' : 'am'];
  if (other?.type === 'fixed' && r.pv?.grows.length) {
    const skill = (taskDef(other.task)?.act as ActMeta | undefined)?.albumBy;
    if (skill && r.pv.grows.includes(skill)) return fill(T.before, { 일정: other.label });
  }
  return r.reason || r.fx || r.who;
}

// ── 출발: 방식 고르기(YA5) ───────────────────────────────
type Way = { diff: string; line: string };
const wayKey = (task: string, id: string): string => (task === 'train_drill' && id === 'free' ? 'free_drill' : id);
function Departure({ s, slot, pick, back }: { s: GameState; run: Run; slot: SlotId; pick: (id: string) => void; back: () => void }) {
  const opened = useRef(0); // 시작 버튼을 빠르게 두 번 누른 손이 같은 자리의 선택지를 바로 누르지 않게
  if (!opened.current) opened.current = Date.now();
  const p = s.hand!.slots[slot];
  if (p?.type !== 'fixed') return null;
  const def = taskDef(p.task)!;
  const list = def.approaches;
  const cuts = list.length === 2 ? [520] : list.map((_, i) => Math.round(372 + (i - 1) * 320)).slice(1);
  const edges = [0, ...cuts, W];
  const arts = list.map((a) => { const code = (T.wayArt as Record<string, string>)[wayKey(p.task, a.id)]; return code ? codeArt(code) : taskArt(s, p.task, a.id, p.members, true); });
  const show = showOf(s, slot), time = slotTime(s, R, slot), now = Math.max(4.8, hourOf(time) - .4);
  const situation = (T.situation as Record<string, string>)[p.task] ?? T.situation._;
  return <MemberScreen.Provider value="home"><div class="arc arc-over" data-arc="depart" role="dialog" aria-label={T.asking}>
    <div class="arc-canvas">
      <Back sky={skyOf(now)} stars={now < 7} orb={tx(now)} ray white={tx(now)} cuts={cuts} slant={70}
        men={list.map((a, i) => { const men = arts[i]!.people; return men && <Men key={a.id} a={edges[i]!} b={edges[i + 1]!} slant={70} list={men} at={stand(men.length, edges[i]!, edges[i + 1]!, 150, false, false)} />; })}>
        {list.map((a, i) => <Panel key={a.id} a={edges[i]!} b={edges[i + 1]!} slant={70} src={arts[i]!} shade={i ? 'side' : 'lead'} />)}
      </Back>
      <button type="button" class="arc-chip arc-back-btn" style={at(20, 14)} onClick={back}>‹ {T.back}</button>
      <p class="arc-when" style={at(300, 16)}><time>{time}</time><span>{show ? `${show.name} · ` : ''}{situation}</span></p>
      <Menu />
      {list.map((a, i) => {
        const open = approachOpen(s, a, R), w = (T.ways as Record<string, Way>)[wayKey(p.task, a.id)];
        return <button type="button" key={a.id} class="arc-way" data-way={a.id} disabled={!open} style={{ left: px(edges[i]!), width: px(edges[i + 1]! - edges[i]!), top: py(150), height: py(255), paddingLeft: px(i ? 8 : 26) }} onClick={() => { if (Date.now() - opened.current > 400) pick(a.id); }}>
          <b>{a.label}</b>
          <em class={i ? '' : 'pink'}>{open ? w?.diff : approachLock(s, a, R)}</em>
          <span>{w?.line}</span>
        </button>;
      })}
    </div>
  </div></MemberScreen.Provider>;
}

// ── 진행(YA3) ────────────────────────────────────────────
export function ArcRunning({ s, run, onPick, mailItem, goRoom, skip, after, checkIn, studio, head }: {
  s: GameState; run: Run; onPick: (id: string) => void; mailItem: (m: Message) => ComponentChildren; goRoom: (room: string) => void;
  skip?: { label: string; on: () => void }; after?: ComponentChildren; checkIn?: ComponentChildren; studio?: { paused: boolean; resume: () => void; line?: string };
  /** 회사 일정이 없는 날의 윗줄(요일 · 자금 · D-day). 없으면 회사 일정 날의 윗줄 */ head?: ComponentChildren;
}) {
  const [answer, setAnswer] = useState('');
  const say = urgentSay(s), asking = say?.ask ? say : null; // DEC-274
  const urgent = urgentChips(useHomeChips(s, goRoom, run)).filter((c) => !asking || !c.key.startsWith('talk:')), half = urgentLine(s);
  const r = s.running!, v = runView(s, R);
  const slot: SlotId = r.order.slot ?? (s.minute >= 720 ? 'pm' : 'am');
  const progress = v?.progress ?? 0;
  const hour = runHour(s, R, slot, progress), x = tx(hour);
  const split = slot === 'am' ? 820 : W - 820;
  const end = tx(Math.min(22, hourOf(slotTime(s, R, 'pm')) + 4));
  const pending = !!pendingCheckIn(s);
  const blocking = openIncidents(s).find((i) => i.blocking) ?? dayStop(s);
  const message = blocking && s.inbox.find((m) => m.incident === blocking.uid);
  const answering = answer ? s.inbox.find((m) => m.id === answer && !!blocking && m.incident === blocking.uid) : undefined;
  const ids = participants(s, r.order);
  const members = s.members.filter((m) => ids.includes(m.id));
  const other: SlotId = slot === 'am' ? 'pm' : 'am';
  const otherPlan = s.hand?.day === s.day ? s.hand.slots[other] : null;
  const done = s.results.filter((c) => c.day === s.day && c.slot);
  const ups = (name: string) => done.reduce((n, c) => n + c.changes.reduce((k, ch) => {
    const m = ch.label.startsWith(name + ' ') && Object.values(SKILL_LABEL).some((w) => ch.label.endsWith(w)) ? true : false;
    return k + Math.max(0, m ? displayChange(ch, R) : 0);
  }, 0), 0);
  const nameOfSlot = (id: SlotId) => { const p = s.hand?.slots[id]; return showOf(s, id)?.name ?? (p?.type === 'fixed' ? p.label : ''); };
  const name = nameOfSlot(slot) || jobName(r.order);
  const otherName = nameOfSlot(other) || (otherPlan?.type === 'card' ? cardTitle(s.hand!.cards.find((c) => c.uid === otherPlan.card) ?? { task: s.queue[0]?.task ?? '' } as never) : done.find((c) => c.slot === other)?.title.replace(/^[^·]+· /, '') ?? '');
  const left = s.minute < r.startedAt ? `${clockOf(r.startedAt / 60)} 시작` : `${durationText(Math.max(0, r.endsAt - s.minute))} 남음`;
  const doneText = s.results.filter((c) => c.day === s.day && (c.work || c.slot) && c.text).at(-1)?.text;
  const line = studio?.line ?? (doneText ? doneText.trim().split(/(?<=[.!?])\s/)[0]! : RUN.now);
  const activeX = slot === 'am' ? 30 : split + 40;
  const run2 = (['am', 'pm'] as SlotId[]).map((id) => {
    const q = id === slot ? r.order : null;
    const f = s.hand?.slots[id];
    const src = q ? taskArt(s, q.task, q.approach, q.members, f?.type === 'fixed') : f?.type === 'fixed' ? taskArt(s, f.task, f.approach, f.members, true) : roomArt();
    const a = id === 'am' ? 0 : split, b = id === 'am' ? split : W;
    // 진행 중인 칸의 글 · 얼굴 줄은 왼쪽이라 사람은 오른쪽에 섬
    return { id, a, b, src, at: src.people && stand(src.people.length, id === slot ? a + 340 : a, b, id === slot ? 250 : 232, true, id === slot) };
  });
  const finished = done.some((c) => c.slot === other);
  const got = finished ? slotGain(s, R, other) : null;
  const rn = head ? ' df df-running' + (pending ? ' is-asking' : '') : '';
  return <MemberScreen.Provider value="home"><div class={'arc sun arc-running' + rn} data-arc="run" data-home="a" data-day={s.day % 7}>
    <div class="arc-canvas">
      <Back sky={skyOf(hour)} orb={x} ray white={x} mint={[x, end]} cuts={[split]}
        men={run2.map((v) => v.at && <Men key={v.id} a={v.a} b={v.b} slant={96} list={v.src.people!} at={v.at} />)}>
        {run2.map((v) => <Panel key={v.id} a={v.a} b={v.b} slant={96} src={v.src} shade={v.id === slot ? 'bot' : 'side'} cls="slide" />)}
      </Back>
      {head ?? <Top s={s} />}
      {(urgent.length > 0 || !!half || !!asking) && <div class="arc-news">{!!half && <span class="arc-half" data-half-line role="status">{half}</span>}{asking && <UrgentChip say={asking} open={goRoom} answer={URGENT.urgent.answer} />}{urgent.map((c) => <button type="button" key={c.key} class={`arc-note k-${c.kind}`} data-chip={c.kind} onClick={c.open}>{c.label}</button>)}</div>}
      {!head && <Menu />}
      <Title x={activeX} y={146} time={clockOf(hour)} name={name} sub={line} />
      {otherName && <p class={`arc-next ${other}`} style={at(slot === 'am' ? 846 : 30, finished ? 200 : 232)}><time>{slotTime(s, R, other)}</time><b>{otherName}</b>
        {got && <span class="got">{got.label} <em>{got.value}</em></span>}</p>}
      <div class="arc-time" style={at(activeX, 280)}>
        <div class="arc-progress" role="progressbar" aria-label={v?.name} aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}><PxCells v={progress} n={16} w={4} /></div>
        <p class="arc-left" role="status">{left}</p>
      </div>
      <div class="run-row" style={{ '--x': px(activeX) }}><RunFaces s={s} on={ids} ups={ups} onPick={onPick} /></div>
      {after && <details class="arc-after"><summary class="arc-chip">{T.alerts}</summary><div>{after}</div></details>}
      <div class="arc-acts" style={{ right: px(W - 968), top: py(350) }}>
        {blocking && <button type="button" class="arc-go" onClick={() => message ? setAnswer(message.id) : goRoom('')}>{RUN.answer}</button>}
        {studio?.paused && !pending && <button type="button" class="arc-go" onClick={studio.resume}>{RUN.resume}</button>}
        {skip && !pending && !blocking && <button type="button" class="arc-go ghost" onClick={skip.on}>{skip.label}</button>}
      </div>
      {pending && <div class="arc-call">{checkIn}</div>}
    </div>
    {answering && <aside class="arc-talk" aria-label="답할 일">
      <div><section class="se-card">{mailItem(answering)}</section></div>
      <button type="button" class="arc-chip" onClick={() => setAnswer('')}>닫기</button>
    </aside>}
  </div></MemberScreen.Provider>;
}

/** 오늘 업무 결과에 실제로 적힌 오른 값(실력은 멤버별, 팬덤 · 인기). 큰 것부터. */
function gainsToday(s: GameState): [string, number][] {
  const skills = Object.values(SKILL_LABEL) as string[], group = new Map<string, number>(), member = new Map<string, number>();
  for (const c of s.results) {
    if (c.day !== s.day) continue;
    for (const ch of c.changes) {
      if (ch.by <= 0) continue;
      const m = s.members.find((x) => ch.label.startsWith(`${x.name} `));
      if (m && skills.some((w) => ch.label.endsWith(w))) { const k = `${m.name.slice(1)} ${ch.label.slice(m.name.length + 1)}`; member.set(k, (member.get(k) ?? 0) + displayChange(ch, R)); }
      else if (!m && (ch.label.endsWith(T.fandom) || ch.label.endsWith(T.popularity))) group.set(ch.label, (group.get(ch.label) ?? 0) + displayChange(ch, R));
    }
  }
  const sorted = (x: Map<string, number>) => [...x].filter(([, v]) => Math.round(v * 10)).sort((a, b) => b[1] - a[1]);
  return [...sorted(member), ...sorted(group)];
}

// ── 밤(YA6): 하루 화면(DayFlow)의 바탕과 오늘 얻은 것 ─────
export function ArcNight({ s, onPick }: { s: GameState; onPick: (id: string) => void }) {
  const rank = rankToday(s);
  const tired = tiredMembers(s, R);
  const x = tx(20.4);
  const done = s.results.filter((c) => c.day === s.day && (c.work || c.slot));
  const of = (id: SlotId) => {
    const show = showOf(s, id), c = done.find((d) => d.slot === id), sch = s.activity?.sched[s.day]?.[id], p = s.hand?.day === s.day ? s.hand.slots[id] : null;
    const task = sch?.task ?? (p?.type === 'fixed' ? p.task : c?.work?.task);
    const picked = p?.type === 'card' ? s.hand!.cards.find((x) => x.uid === p.card) : undefined; // 넣었던 손패(방식 · 멤버)
    return { name: show?.name ?? sch?.label ?? (p?.type === 'fixed' ? p.label : c?.title.replace(/^[^·]+· /, '') ?? ''), src: task ? taskArt(s, task, sch?.approach ?? (p?.type === 'fixed' || p?.type === 'card' ? p.approach : null), p?.type === 'fixed' ? p.members : picked?.members, !!sch || p?.type === 'fixed') : roomArt(), line: c?.text?.trim().split(/(?<=[.!?])\s/)[0] };
  };
  const am = of('am'), pm = of('pm');
  const num = (n: number) => `${n > 0 ? '+' : ''}${(Math.round(n * 10) / 10).toLocaleString('ko-KR')}`;
  const gains = gainsToday(s);
  const big = rank ? `${rank.rank}${T.rankUnit}` : gains[0] ? num(gains[0][1]) : '';
  const bigName = rank ? rank.show : gains[0]?.[0] ?? '';
  const grows = growToday(s);
  // 멤버 실력은 얼굴 위에서 보이므로 글 줄에는 팀 값(팬덤 · 인기)만
  const own = (k: string) => s.members.some((m) => k.startsWith(`${m.name.slice(1)} `));
  const rest = gains.slice(rank ? 0 : 1).filter(([k]) => !own(k)).slice(0, 2);
  const left = am.name ? am.src : pm.src, right = pm.name ? pm.src : am.src;
  // 글이 왼쪽 끝(얻은 것)과 오른쪽 칸 위(오후 일정)에 있어 사람은 그 사이에
  return <>
    <Back sky="night" stars orb={x} moon ray white={x} node={{ x: 650, on: true }} cuts={[650]}
      men={<>{left.people && <Men a={0} b={650} slant={96} list={left.people} at={stand(left.people.length, 250, 650, 230, true, left.people.length === 1)} />}
        {right.people && <Men a={650} b={W} slant={96} list={right.people} at={stand(right.people.length, 650, W - 20, 170, false, false)} />}</>}>
      <Panel a={0} b={650} slant={96} src={left} shade="night" />
      <Panel a={650} b={W} slant={96} src={right} shade="night2" />
    </Back>
    <Top s={s} />
    {am.name && <p class="arc-got-name" style={at(30, grows.size ? 128 : 196)}>{am.name}</p>}
    <div class="arc-got" style={at(28, grows.size ? 152 : 226)}>
      {big ? <b>{big}</b> : null}
      {rank?.diff != null && <em>{rank.diff > 0 ? fill(T.rankUp, { n: String(rank.diff) }) : rank.diff < 0 ? fill(T.rankDown, { n: String(-rank.diff) }) : T.rankSame}</em>}
      {!rank && bigName && <small>{bigName}</small>}
    </div>
    <div class="run-row night" style={{ '--x': px(30) }}><RunFaces s={s} grows={grows} lines={2} onPick={onPick} /></div>
    <ul class="arc-gains" style={at(330, 372)}>{rest.map(([k, v]) => <li key={k}>{k} <b>{num(v)}</b></li>)}{tired.map((m) => <li key={m.id} class="warn">{m.name.slice(1)} 체력 {m.stamina}</li>)}</ul>
    {pm.name && <p class="arc-got-pm" style={at(690, 176)}><b>{pm.name}</b>{pm.line && <span>{pm.line}</span>}</p>}
  </>;
}
