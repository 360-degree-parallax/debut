import { activityBg, light, locationArt } from './backgrounds';
// 회사 일정이 있는 날의 HOME · 진행 · 출발 · 밤(DEC-228 「해가 지나가는 두 장면」, 확정 시안 YA1~YA6).
// 위는 하늘, 가운데 아치 길에 지금 시각의 해(저녁엔 달), 길 아래는 비스듬한 선으로 나눈 오전 · 오후 그림.
// 화면은 받은 상태를 보여 주고 있는 동작을 부를 뿐이다(규칙 · 값 · 난수 · 저장 형식은 그대로). 숨김 값은 받지도 내지도 않는다.
import { MemberScreen, standing, type Standing } from './member-art';
import { People } from './People';
import { sides as sidesClip, stand, type Stand } from './day-arc-stand';
import { PxCells, TILES } from './pixel';
import { StaminaRing } from './stamina-ring';
import { RunFaces } from './day-grow';
import { HAND_DATA } from '../core/hand';
import { slotGain } from './sun-home-view';
import type { ComponentChildren } from 'preact';
import { useContext, useRef, useState } from 'preact/hooks';
import { activityArtFile, activityArt } from '../core/activity-art';
import { bigGain } from '../core/cardboard';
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
import { raisingText } from '../core/raising';
import { hasArt } from '../art';
import { act, R } from '../game';
import RUN from '../../data/day-running.json';
import { cssUrl } from './Face';
import { PRACTICE_BG } from './new-art';
import { bgOf, bustsOf, peopleOf, pickArt } from './day-arc-art';
import { FaceCrop, PickHead } from './DayParts';
import { useHomeChips, urgentLine, type HomeChip } from './home-chips';
import { UrgentChip, urgentSay } from './urgent-say';
import URGENT from '../../data/home-a.json';
import { HT, homeNews, nextIncident, incidentMsg, type NewsItem } from './home-view';
import { Detail, MailBody } from './Home';
import { GroupLevel } from './GroupLevel';
import { AlertNote, AlertWall } from './AlertWall';
import { alertCards, type AlertCard } from './alert-view';
import { PostBody } from './post-body';
import { WordReview } from './pulse/WordReview';
import { requestPulsePost, requestShell } from './shell-nav';
import { WeekPost } from './WeekBlocks';
import { colorOf } from './WeekBlocks';
import { AsksBand } from './AsksBand';
import { DayPick, useDayPick } from './DayPick';
import { putPlan } from './day-pick-view';
import {
  ARC_TEXT as T, H, W, askSlots, ay, clockOf, dome, hourOf, px, py, runHour, showOf, skyOf, slotTime, topLine, tx, cutPath, roadPath, type Sky,
} from './day-arc-view';
import './day-arc.css';
import './day-px.css';

import { DialStage, type DialSlot } from './DayDial';
import { DIAL, eveArt, eveText } from './day-dial-view';
type Run = (f: (x: GameState) => unknown) => void;
const fill = (t: string, v: Record<string, string>): string => t.replace(/\{(\S+?)\}/g, (all, k) => v[k] ?? all);
const art = T.art as unknown as Record<string, string>;
const ways = (task: string): number => taskDef(task)?.approaches.length ?? 0;

/** 그림 한 장: 주소와 배경 위치. */
export interface Art { img: string; pos: string; size: string; card: { pos: string; size: string }; /** DEC-266 새 그림: 배경(img) 위에 따로 세우는 멤버 */ people?: Standing[] }
/** 3:2 그림이 어느 폭에서도 칸을 다 덮게(높이 기준 161.6cqh = 캔버스의 96%). */
const slotBg = (s: GameState, id: SlotId, task?: string, approach?: string | null) => {
  const minute = Math.round(hourOf(slotTime(s, R, id)) * 60);
  const slot = s.hand?.slots[id];
  const period = slot?.type === 'fixed' && /^\d{2}:\d{2}/.test(slot.time) ? undefined : id;
  return (task && activityBg(task, approach, minute, period)) ||
    (task ? locationArt(bgOf(task, approach), minute) : light('BG07', minute, period));
};
const COVER = 'max(100%, 161.6cqh) auto';
export const roomArt = (path = PRACTICE_BG): Art => ({ img: cssUrl(path), pos: art.room!, size: 'cover', card: { pos: '50% 0', size: 'cover' } });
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

/** 그 일의 장소 그림(사람 없음). */
export const placeArt = (task: string | undefined, approach?: string | null, minute = 840, slot?: SlotId): Art => {
  const bg = task ? activityBg(task, approach, minute, slot) ?? locationArt(bgOf(task, approach), minute) : light('BG07',minute,slot);
  return bg === PRACTICE_BG ? roomArt() : { img: cssUrl(bg), pos: '50% 40%', size: 'cover', card: { pos: '50% 0', size: 'cover' } };
};
/** DEC-272: 장소 위에 그 일정의 멤버(새 그림)를 세움. 활동 그림은 네 명 무대(음악방송)와 새 그림이 없는 멤버만. */
function taskArt(s: GameState, task: string | undefined, approach: string | null | undefined, members: string[] = [], fixed = false, slot?: SlotId): Art {
  const path = slot ? slotBg(s,slot,task,approach) : activityBg(task ?? '',approach,s.minute) ?? locationArt(task ? bgOf(task,approach) : PRACTICE_BG,s.minute);
  if (!task) return roomArt(path);
  const ids = members.length ? members : participants(s, { task, members } as never);
  if (ART_STAGE[task] && (!ids.length || ids.length === s.members.length)) {
    // DEC-420 옛 얼굴 그림(A09) 대신 무대 앞에 지금 멤버를 세움
    const four = bustsOf(s.members.map((m) => m.id)), b = four && bustArt(four, path);
    return b?.people ? b : codeArt(ART_STAGE[task]!);
  }
  const busts = bustsOf(ids);
  if (busts) { const b = bustArt(busts, path); if (b.people) return b; }
  if (!ids.length) return roomArt(path);
  if (fixed && (!members.length || members.length === s.members.length)) {
    const p = activityArt(task, approach, hasArt);
    return p ? codeArt(p.split('/').at(-1)!.replace(/\.webp$/, '')) : roomArt();
  }
  const pick = pickArt(task, approach, ids, s.members.length, hasArt);
  return pick.code ? codeArt(pick.code) : bustArt(pick.busts, path);
}

// ── 바탕 그림 ────────────────────────────────────────────
/** 옅은 구름 셋: [x, y, 폭, 높이, 색] */
const CLOUDS = [[330, 14, 46, 15, '#ffcdbb'], [560, 34, 54, 16, '#d9b9ff'], [850, 64, 44, 13, '#a99bff']] as const;
/** 별은 모양만 흩뜨림(게임 난수와 무관). */
const STARS = Array.from({ length: 56 }, (_, i) => ({ x: 200 + (i * 263) % 700, y: 6 + (i * 71) % 114, r: .8 + (i * 7 % 15) / 10, o: .4 + (i * 11 % 6) / 10 }));

/** 길 위(하늘)만 남기는 자르기 */
const SKY_CLIP = `polygon(0% 0%,100% 0%,${Array.from({ length: 81 }, (_, i) => { const x = W * (80 - i) / 80; return `${px(x)} ${py(ay(x))}`; }).join(',')})`;
export function Panel({ a, b, slant, src, shade, cls }: { a: number; b: number; slant: number; src: Art; shade: 'bot' | 'room' | 'side' | 'lead' | 'night' | 'night2'; cls?: string }) {
  const d = dome(a, b, slant);
  return <div class={`arc-dome sh-${shade} ${cls ?? ''}`} style={{ left: d.left, width: d.width, clipPath: d.clip, '--arc-art': src.img, '--arc-pos': src.pos, '--arc-size': src.size }} />;
}
export function Back({ sky, stars, orb, moon, ray, white, mint, node, cuts, slant = 96, children, men }: {
  sky: Sky; stars?: boolean; orb: number; moon?: boolean; ray?: boolean; white: number; mint?: [number, number]; node?: { x: number; on: boolean }; cuts: number[]; slant?: number; children: ComponentChildren; men?: ComponentChildren;
}) {
  const at = { left: px(orb), top: py(ay(orb)) };
  return <div class={`arc-back sky-${sky}`} aria-hidden="true">
    {CLOUDS.map(([x, y, w, h, c]) => <i key={x} class="arc-cloud" style={{ left: px(x), top: py(y), width: px(w * 2), height: py(h * 2), '--cl': c } as Record<string, string>} />)}
    {stars && STARS.map((p, i) => <i key={i} class="arc-star" style={{ left: px(p.x), top: py(p.y), opacity: p.o }} />)}
    {children}
    {ray && <><div class="arc-skyclip" style={{ clipPath: SKY_CLIP }}><div class="arc-ray" style={{ '--x': px(orb), '--y': py(ay(orb)) }} /></div>
      <svg class="arc-svg arc-beam" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">{[[90, 46], [230, 62], [390, 70]].map(([d, w]) => <path key={d} d={`M${orb} ${ay(orb)}L${orb + d! - w!} 470H${orb + d! + w!}Z`} />)}</svg></>}
    <svg class="arc-svg arc-lines" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      {cuts.map((x) => <path key={x} class="arc-cut" d={cutPath(x, slant)} />)}
      <path class="arc-road ahead" d={roadPath(Math.max(white, mint?.[1] ?? 0), W)} />
      {mint && mint[1] > mint[0] && <path class="arc-road mint" d={roadPath(mint[0], mint[1])} />}
      <path class="arc-road past" d={roadPath(0, white)} />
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
const Title = ({ x, y, time, name, sub, gain, long }: { x: number; y: number; time: string; name: string; sub?: ComponentChildren; /** 오르는 것 한 줄 */ gain?: ComponentChildren; long?: boolean }) =>
  <div class="arc-seq" style={at(x, y)}>
    <time>{time}</time>
    <b class={long || name.length > 6 ? 'long' : ''}>{name}</b>
    {sub && <span>{sub}</span>}
    {gain}
  </div>;
function Stamina({ s }: { s: GameState }) {
  return <ul class="arc-stamina" aria-label="멤버 체력">{s.members.map((m) => { const v = Math.round(m.state.stamina); return <li key={m.id} class={v < R.studio.lowStamina ? 'low' : ''} aria-label={`${m.name} 체력 ${v}`}>
    <StaminaRing id={m.id} v={v} low={v < R.studio.lowStamina} />
  </li>; })}</ul>;
}

const who = (s: GameState, task: string, members: string[]): string => {
  const ids = members.length ? members : [];
  if (!ids.length || ids.length === s.members.length) return T.count[String(s.members.length) as '4'] ?? '';
  return ids.map((id) => s.members.find((m) => m.id === id)?.name.slice(1) ?? '').join(' · ');
};
/** 지금 공개된 말 · 값만: 오르는 것 한 줄. */
export function gainOf(s: GameState, pv: TaskPreview | null, task: string, members: string[]): { text: string; /** 사람을 뺀 이름(의욕 · 보컬) */ word: string; value: string; rest: boolean } | null {
  const g = bigGain(pv, R, { skill: '' }, FX, s);
  if (!g || !pv) return null;
  const word = g.label || pv.grows.map((k) => SKILL_LABEL[k]).join(' · ');
  const personal = !!g.label && pv.effects.some((e) => (FX[e.key] ?? e.key) === g.label && e.who === 'group');
  return { word, text: [personal ? '' : who(s, task, members), word].filter(Boolean).join(' '), value: g.value.replace(/^\+0~(?=\d)/, `${T.upTo} +`), rest: task.startsWith('rest') };
}
const FX: Record<string, string> = { stamina: '체력', mental: '멘탈', motivation: '의욕', fandom: '팬덤', popularity: '인기', balance: '자금', trust: '신임' };

export interface ArcHomeProps {
  s: GameState; run: Run; plans: SlotPlan[];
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
  const [alerts, setAlerts] = useState<null | 'wall' | 'note'>(null); // DEC-425 알림 네 장 · 오늘 정리
  const openPost = useContext(WeekPost); // POST가 잠긴 때는 없음
  const [asking, setAsking] = useState<SlotId[] | null>(null);
  const [grown, setGrown] = useState<SlotId | null>(null);
  const started = useRef(false);

  const slot = (id: SlotId) => plans.find((x) => x.slot === id)!;
  const empties = SLOTS.filter((id) => slot(id).kind === 'empty'&&!slot(id).locked);
  const choosing: SlotId | null = picked && empties.includes(picked) ? picked : empties.find(id=>id!=='eve') ?? null;
  const v = useDayPick(s, choosing); // DEC-425 카드와 직접 잡는 일을 HOME에서 바로
  const freeSlots = SLOTS.filter((id) => !slot(id).locked);
  const mirrored = choosing === 'pm'||choosing==='eve';
  const split = freeSlots.length === 0 ? 650 : choosing ? (mirrored ? W - 690 : 690) : !freeSlots.includes('am') ? W - 572 : 572;

  const go = () => { if (started.current) return; started.current = true; if (choosing && v.on) run((x) => { putPlan(x, choosing, v.on!); }); p.onStart(); setTimeout(() => { started.current = false; }, 500); };
  const press = () => { const q = askSlots(s, ways); if (q.length) setAsking(q); else go(); };
  const put = () => { if (!choosing || !v.on) return; const at0 = choosing, row = v.on; setGrown(at0); v.reset(); run((x) => { putPlan(x, at0, row); }); };

  // ── 연락 · 알림 ──
  const inc = nextIncident(s);
  const im = inc ? incidentMsg(s, inc.uid) : undefined;
  const news = homeNews(s, R, { msg: im?.id, room: im?.channel === 'group' ? 'group' : im?.channel === 'dm' ? im.from : undefined }, p.todo, 30);
  const urgent = useHomeChips(s, p.goRoom, run); // DEC-227
  const openNews = (n: NewsItem) => {
    setAlerts(null);
    if (n.kind === 'todo' && n.todo) p.todo.find((t) => t.key === n.todo)?.on();
    else if (n.kind === 'link' && n.room) p.goRoom(n.room);
    else if (n.kind === 'mail' && n.msg) setView({ t: 'mail', id: n.msg });
    else if (n.kind === 'pulse' && n.post) setView({ t: 'pulse', id: n.post });
  };
  const openIncident = () => {
    if (!inc) return;
    const m = incidentMsg(s, inc.uid);
    setAlerts(null);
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
  const cards0 = alertCards(s, R, { chips: urgent, news, inc: inc?.uid });
  const count = cards0.length;
  const openAlert = ({ go: g }: AlertCard) => {
    setAlerts(null);
    if (g.t === 'room') p.goRoom(g.room);
    else if (g.t === 'todo') p.todo.find((t) => t.key === g.key)?.on();
    else if (g.t === 'chip') urgent.find((c) => c.key === g.key)?.open();
    else if (g.t === 'pulse') requestPulsePost(g.id);
    else if (openPost) openPost(g.id);
    else if (g.msg) setView({ t: 'mail', id: g.msg });
  };

  if (view) {
    const back = () => setView(null);
    const m = view.t === 'mail' ? s.inbox.find((x) => x.id === view.id) : undefined;
    const review = m && reviewMail(s, m);
    const post = view.t === 'pulse' ? pulseView(s, R, 30).find((x) => x.id === view.id) : undefined;
    return <div class="home-a" data-home="a">{review ? <WordReview s={s} run={run} uid={review.uid} origin="HOME" back={back} />
      : view.t === 'mail' ? <Detail title={HT.detail.mail} onBack={back}><MailBody s={s} run={run} m={m} render={p.mailItem} /></Detail>
        : <Detail title={HT.detail.pulse} onBack={back}>{post ? <article class="hm-post bf"><PostBody p={post} setAlbum={() => undefined} /></article> : <p class="hm-empty">{HT.news.empty}</p>}</Detail>}</div>;
  }

  // DEC-425: 창 대신 화면. 알림 네 장 → 누르면 그 화면으로, 숫자와 안내는 「오늘 정리」
  if (alerts === 'wall') return <AlertWall cards={cards0} back={() => setAlerts(null)} open={openAlert} note={() => setAlerts('note')} />;
  if (alerts === 'note') return <AlertNote back={() => setAlerts(null)}>
      <GroupLevel s={s} />
      <AsksBand s={s} run={run} />
      <button type="button" class="hm-brief" data-arc-res onClick={() => { setAlerts(null); requestShell('resources'); }}>{T.resources} ₩{Math.round(s.company.balance).toLocaleString('ko-KR')}　›</button>
      {risks.length > 0 && <ul class="arc-risks">{risks.map((r) => <li key={r.kind} class={`r-${r.kind}`}>{r.text}</li>)}</ul>}
      <button type="button" class="hm-brief" onClick={() => { setAlerts(null); p.goNote(); }}>{HT.news.more}　›</button>
      {p.briefing.map((l, i) => <p key={i} class="arc-brief">{l}</p>)}
      {p.guide.map((g) => <p key={g} class="guide"><span class="guide-tag">새로 열림</span>{g}</p>)}
      {p.links.length > 0 && <p class="scene-links">{p.links.map((l) => <button key={l.key} class="link" onClick={() => { setAlerts(null); l.on(); }}>{l.label}</button>)}</p>}
      {p.more}
  </AlertNote>;

  const hour = (id: SlotId) => hourOf(slotTime(s, R, id));
  const amHour = hour('am'), now = Math.max(4.8, Math.min(8, amHour - .1));
  const orbX = tx(now), full = empties.length === 0;
  const end = tx(Math.min(21, hour('eve') + 4));
  const showSlot = SLOTS.find((id) => showOf(s, id));
  const startLabel = showSlot ? (amHour < 8 && slot('am').locked ? T.dawn : T.go) : T.start;
  const sides = [{ id: (choosing==='eve'?'pm':'am') as SlotId, a: 0, b: split, x: 30 }, { id: (choosing==='eve'?'eve':'pm') as SlotId, a: split, b: W, x: split + 40 }];

  const panelArt = (id: SlotId): { src: Art; shade: 'bot' | 'room' } => {
    const x = slot(id);
    if (x.kind === 'empty') return { src: roomArt(slotBg(s,id)), shade: 'room' };
    return { src: taskArt(s, x.order?.task, x.order?.approach, x.order?.members, s.hand?.slots[id]?.type === 'fixed', id), shade: 'bot' };
  };
  /** DEC-308: 카드를 고르는 중 = 카드는 한쪽, 질문 · 까닭 · 단추는 가르는 선의 다른 쪽 */
  const asking0 = !!choosing;
  const qx = mirrored ? 28 : 730;
  /** 그 칸 글의 첫 줄 높이(아래 side와 같은 값) */
  const textY = (id: SlotId): number => {
    if (showOf(s, id)) return 166;
    return id === 'pm' && !mirrored ? 196 : 236;
  };
  const arts = new Map(sides.map((v) => [v.id, panelArt(v.id)] as const));
  const stands = new Map(sides.flatMap((v) => {
    const list = arts.get(v.id)!.src.people;
    if (!list || asking0) return []; // 고르는 중에는 카드 그림이 주인공
    const n = list.length;
    const at =
      // 혼자면 칸 오른쪽에 서고 글은 그대로 왼쪽(칩이 좁아지지 않게)
      stand(n, v.a, v.b, textY(v.id), n === 1 || v.id === 'pm');
    return [[v.id, { list, at }] as const];
  }));
  const again = (id: SlotId) => { v.reset(); run((z) => { const h = z.hand?.slots[id]; if (h) p.onClearSlot(z, id); }); setPicked(id); setGrown(null); };
  const side = ({ id, x: x0, a, b }: { id: SlotId; x: number; a: number; b: number }) => {
    const pl = slot(id), time = slotTime(s, R, id);
    const x = asking0 ? qx : stands.get(id)?.at.textX ?? x0;
    const narrow = b - (x === x0 ? a : x) < 430;
    if (pl.kind === 'empty') {
      if (choosing === id||pl.locked) return null;
      return <div class="arc-side" key={id}>
        <button type="button" class={'arc-empty tile empty' + (asking0 ? ' small' : '')} data-slot={id} style={at(asking0 ? qx : x, 210)} onClick={() => setPicked(id)}><time>{time}</time><b>{fill(T.pick, { 칸: SLOT_NAME[id] })}</b></button>
      </div>;
    }
    const o = pl.order!, fixed = s.hand!.slots[id];
    const isFixed = fixed?.type === 'fixed';
    const show = showOf(s, id);
    const card = fixed?.type === 'card' ? s.hand!.cards.find((c) => c.uid === fixed.card) : undefined;
    const name = show?.name ?? (isFixed ? fixed.label : card ? cardTitle(card) : taskDef(o.task)?.name ?? o.task);
    const gain = gainOf(s, previewOrder(s, { task: o.task, approach: o.approach, members: o.members }, R, id), o.task, o.members);
    const canWay = isFixed ? ways(o.task) > 1 : !!p.links.find((l) => l.key === `ap-${id}`);
    const right = id === 'pm' && !mirrored; // 오른쪽 아래는 시작 버튼 자리
    const y = asking0 ? 190 : show ? 166 : right ? 205 : 236;
    const chipY = asking0 ? 282 : right ? 302 : 342;
    const combo = id === 'pm' && pl.combo ? raisingText(pl.combo.labelKey) : undefined;
    return <div class={`arc-side ${grown === id ? 'grow' : ''} ${right ? 'r' : ''}`} key={id} onClick={() => setGrown(null)}>
      <button type="button" class={`arc-hit tile filled ${pl.locked ? 'locked' : ''}`} data-slot={id} style={{ left: px(x), top: py(y), width: px(Math.min(b - x, 360)), height: py(chipY - y - 6) }}
        aria-label={`${SLOT_NAME[id]} ${time} ${name}`} onClick={() => { if (!pl.locked) again(id); else if (canWay) p.onWay(id); }} />
      <Title x={x} y={y} time={time} name={name} long={narrow && name.length > 5}
        sub={show?.lastRank ? fill(T.lastRank, { n: String(show.lastRank) }) : (fixed && 'drill' in fixed && fixed.drill ? p.drillLock : combo)}
        gain={!show && !choosing && gain ? <span class="gain">{gain.text} <b class={gain.rest ? 'pink' : ''}>{gain.value}</b></span> : undefined} />
      {show && !asking0 && <div class="arc-faces" style={at(x + 6, chipY - 14)}><Stamina s={s} /></div>}
      {!show && <div class="arc-chips" style={{ left: px(x + 2), top: py(chipY), maxWidth: px(b - x - 12) }}>
        {!pl.locked && <button type="button" class="arc-chip" onClick={() => again(id)}>{T.again}</button>}
        {canWay && <button type="button" class="arc-chip" onClick={() => p.onWay(id)}>{T.way}</button>}
      </div>}
    </div>;
  };

  const addEvening=choosing&&choosing!=='eve'&&empties.length===2&&empties.includes('eve');
  const moreEmpty = empties.length > 1&&!addEvening; // 빈 칸이 더 있으면 넣고 다음 칸, 마지막이면 바로 시작
  return <MemberScreen.Provider value="home"><div class={'arc wf-home' + (asking0 ? ' picking' : '')} data-arc="home" data-home="a">
    <div class="arc-canvas">
      <Back sky={skyOf(showSlot && amHour < 8 ? 6 : now)} stars={amHour < 7} orb={orbX} ray white={orbX}
        men={sides.map((v) => { const m = stands.get(v.id); return m && <Men key={v.id} a={v.a} b={v.b} slant={96} {...m} />; })}
        mint={full && plans.length === 2 ? [orbX, end] : undefined} node={{ x: split, on: true }} cuts={[split]}>
        {sides.map((v) => <Panel key={v.id} a={v.a} b={v.b} slant={96} {...arts.get(v.id)!} cls={grown === v.id ? 'grow' : ''} />)}
      </Back>
      <Top s={s} />
      <div class="arc-news">
        {!!urgentLine(s) && <span class="arc-half" data-half-line role="status">{urgentLine(s)}</span>}
        {chips.map((c) => <button type="button" key={c.key} class={`arc-note k-${c.kind}`} data-chip={c.kind} onClick={c.open}>{c.label}</button>)}
        {risks.length > 0 && <button type="button" class="arc-note k-risk" data-chip="risk" aria-label={`${T.risks} ${risks.map((r) => r.text).join(' ')}`} onClick={() => setAlerts('note')}>
          {[...new Set(risks.flatMap((r) => r.members))].slice(0, 4).map((id) => <FaceCrop key={id} id={id} size={26} round />)}<span>{T.risks}</span></button>}
        <button type="button" class="arc-note k-all" data-chip="all" onClick={() => setAlerts('wall')}>{T.alerts}{count > 0 && <b>{count}</b>}</button>
      </div>
      <Menu />
      {p.tutorial && <div class="arc-tut">{p.tutorial}</div>}
      {sides.map(side)}
      {!choosing&&<button type="button" class="arc-note" style={{position:'absolute',left:'36%',maxWidth:'22%',top:py(350),zIndex:12}} disabled={slot('eve').locked} onClick={()=>again('eve')}>저녁 · {slot('eve').order?taskDef(slot('eve').order!.task)?.name:'추가'}{slot('eve').order?' ×':''}</button>}
      {asking0 && <DayPick s={s} slot={choosing!} v={v} left={mirrored ? W - 634 : 30} time={slotTime(s, R, choosing!)} reroll={() => { v.reset(); run((x) => { act.hand.reroll(x); }); }} />}
      {addEvening&&<button type="button" class="arc-note" data-add-evening disabled={!v.on} style={{position:'absolute',right:'calc(40 * var(--u) + max(130px, 172 * var(--u)))',top:py(354),zIndex:12}} onClick={()=>{put();setPicked('eve')}}>저녁 추가</button>}
      {asking0 && moreEmpty ? <button type="button" class="arc-go dp-go" style={{ top: py(354) }} data-arc-put disabled={!v.on} onClick={put}>{fill(HAND_DATA.home.putIn, { 칸: SLOT_NAME[choosing!] })}</button>
        : <button type="button" class={'arc-go' + (asking0 ? ' dp-go' : '')} style={asking0 ? { top: py(354) } : mirrored ? at(25, 350) : { top: py(350), right: px(25) }} data-arc-start onClick={press}>{startLabel}</button>}
    </div>
    {asking && <Departure s={s} run={run} slot={asking[0]!} back={() => setAsking(null)} pick={(id) => {
      const at0 = asking[0]!;
      run((z) => p.onApproach(z, at0, id));
      if (asking.length > 1) setAsking(asking.slice(1)); else { setAsking(null); go(); }
    }} />}
  </div></MemberScreen.Provider>;
}

/** 고르기 그림(DEC-308): 혼자면 멤버 색 바탕, 여럿이면 장소 위에 새 그림. */
export function PickPic({ s, r, code, w, h, spots }: { s: GameState; r: { task: string; approach: string | null; ids: string[] }; /** 활동 그림 번호. 없으면 지금 멤버를 세움 */ code: string | null; w: number; h: number; spots: (n: number, w: number) => { x: number; head: number; face: number }[] }) {
  if (code) return <span class="pick-pic" aria-hidden="true" style={{ backgroundImage: cssUrl(activityArtFile(code)), backgroundPosition: `${w < h && peopleOf(code).length === 2 ? 14 : 50}% 20%`, backgroundSize: 'cover' }} />;
  const src = taskArt(s, r.task, r.approach, r.ids);
  const one = src.people?.length === 1 ? TILES[r.ids[0]!] : undefined;
  return <span class="pick-pic" aria-hidden="true" style={one ? { background: `linear-gradient(${one[0]},${one[1]})` } : { backgroundImage: src.img, backgroundPosition: src.card.pos, backgroundSize: src.card.size }}>
    {src.people && <People list={src.people} spots={spots(src.people.length, w)} w={w} h={h} />}
  </span>;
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
  // 장소 그림 + 그 일정의 새 그림(진행 화면과 같은 방식). 옛 활동 그림은 쓰지 않음
  const who = p.members?.length ? p.members : s.members.map((m) => m.id);
  const busts = bustsOf(who);
  const arts = list.map((a) => busts ? bustArt(busts, slotBg(s,slot,p.task,a.id)) : roomArt(slotBg(s,slot,p.task,a.id)));
  // 여럿이 같이 가는 일정은 칸마다 되풀이하지 않고 화면 너비에 한 번만 나란히 섬
  const team = arts[0]?.people, all = team && team.length > 1 && arts.every((x) => x.people?.length === team.length) ? team : null;
  const show = showOf(s, slot), time = slotTime(s, R, slot), now = Math.max(4.8, hourOf(time) - .4);
  const situation = (T.situation as Record<string, string>)[p.task] ?? T.situation._;
  return <MemberScreen.Provider value="home"><div class="arc arc-over" data-arc="depart" role="dialog" aria-label={T.asking}>
    <div class="arc-canvas">
      <Back sky={skyOf(now)} stars={now < 7} orb={tx(now)} ray white={tx(now)} cuts={cuts} slant={70}
        men={all ? <Men a={0} b={W} slant={70} list={all} at={stand(all.length, 0, W, 158, false, false)} /> : list.map((a, i) => { const men = arts[i]!.people; return men && <Men key={a.id} a={edges[i]!} b={edges[i + 1]!} slant={70} list={men} at={stand(men.length, edges[i]!, edges[i + 1]!, 150, false, false)} />; })}>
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
  const hour = runHour(s, R, slot, progress);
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
  const otherName = nameOfSlot(other) || (otherPlan?.type === 'card' ? cardTitle(s.hand!.cards.find((c) => c.uid === otherPlan.card) ?? { task: s.queue[0]?.task ?? '' } as never) : done.find((c) => c.slot === other)?.title.replace(/^[^·]+· /, '') ?? '') || (slot === 'am' && s.queue[0] ? jobName(s.queue[0]) : '');
  const left = s.minute < r.startedAt ? `${clockOf(r.startedAt / 60)} 시작` : `${durationText(Math.max(0, r.endsAt - s.minute))} 남음`;
  // 앞 칸 결과를 지금 일정의 설명처럼 붙이지 않음(DEC-418: 팬사인회에 음악방송 글이 붙었음)
  const doneText = s.results.filter((c) => c.day === s.day && (c.slot ? c.slot === slot : c.work) && c.text).at(-1)?.text;
  const line = studio?.line ?? (doneText ? doneText.trim().split(/(?<=[.!?])\s/)[0]! : RUN.now);
  // 시계 판(DEC-486): 지금 칸이 늘 왼쪽에 크게 서고, 칸이 끝나면 판이 저절로 돌아간다
  const activeX = 30, cut = 704, j = slot === 'am' ? 0 : slot === 'pm' ? 1 : 2, eve = eveText(s, R);
  const artOf = (id: SlotId): Art => { const f = s.hand?.slots[id]; return id === slot ? taskArt(s, r.order.task, r.order.approach, r.order.members, f?.type === 'fixed', id) : roomArt(slotBg(s, id, f?.type === 'fixed' ? f.task : undefined, f?.type === 'fixed' ? f.approach : undefined)); };
  const src = artOf(slot), n = src.people?.length ?? 0; // 글 · 얼굴 줄은 왼쪽이라 사람은 오른쪽에 섬
  const spot = n ? (n === 1 ? stand(1, activeX + 340, cut, 250, true) : stand(n, activeX + 370, cut - 50, 285, false, false)) : undefined;
  const dial: DialSlot[] = [
    { j: 0, key: 'am', label: DIAL.slot.am, sky: 'morn', art: artOf('am').img, bare: true, name: '' },
    { j: 1, key: 'pm', label: DIAL.slot.pm, sky: 'noon', art: artOf('pm').img, bare: j === 1 || !otherName, time: slotTime(s, R, 'pm'), name: otherName },
    { j: 2, key: 'eve', label: DIAL.slot.eve, sky: 'night', night: true, ...(j === 2 ? { art: artOf('eve').img, bare: true, name: '' } : nameOfSlot('eve') ? { art: artOf('eve').img, time: slotTime(s, R, 'eve'), name: nameOfSlot('eve') } : { art: cssUrl(eveArt()), time: DIAL.time, name: eve.name, sub: eve.sub }) },
  ];
  // 글 묶음은 길 아래에서 시작
  const textY = Math.round(Math.max(172, ay(activeX) + 20));
  const finished = done.some((c) => c.slot === other);
  const got = finished ? slotGain(s, R, other) : null;
  const rn = head ? ' df df-running' + (pending ? ' is-asking' : '') : '';
  return <MemberScreen.Provider value="home"><div class={'arc sun arc-running' + rn} data-arc="run" data-home="a" data-day={s.day % 7}>
    <div class="arc-canvas">
      <DialStage slots={dial} now={j} max={2} fixed extra={progress * (j ? .3 : .5) * (j === 2 ? 0 : 1)} men={spot && <Men key={slot} a={0} b={cut} slant={96} list={src.people!} at={spot} />} />
      {head ?? <Top s={s} />}
      {(urgent.length > 0 || !!half || !!asking) && <div class="arc-news">{!!half && <span class="arc-half" data-half-line role="status">{half}</span>}{asking && <UrgentChip say={asking} open={goRoom} answer={URGENT.urgent.answer} />}{urgent.map((c) => <button type="button" key={c.key} class={`arc-note k-${c.kind}`} data-chip={c.kind} onClick={c.open}>{c.label}</button>)}</div>}
      {!head && <Menu />}
      <div class="arc-now" style={at(activeX, textY)}>
        <Title x={0} y={0} time={clockOf(hour)} name={name} sub={line} />
        <div class="arc-time">
          <div class="arc-progress" role="progressbar" aria-label={v?.name} aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}><PxCells v={progress} n={16} w={4} /></div>
          <p class="arc-left" role="status">{left}</p>
        </div>
        {got && <p class="run-got"><span>{DIAL.slot[other]}</span> {got.label} <em>{got.value}</em></p>}
      </div>
      <div class="run-row" style={{ '--x': px(activeX) }}><RunFaces s={s} on={ids} ups={ups} onPick={onPick} /></div>
      {after && <details class="arc-after" style={head ? { right: px(W - 780), top: py(350) } : undefined}><summary class="arc-chip">{T.alerts}</summary><div>{after}</div></details>}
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
