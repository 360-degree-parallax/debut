import { stock as products } from '../core/studio-catalog';
import { debutTitle, trackLabel } from '../core/track-names';
// 컬렉션 「넷의 색이 섞인 판」(DEC-229, 시안 WC1x~WC4x · 테두리 WB). 가로 전체 화면. 좌표는 시안 993×459, 1시안px = --k.
// 모양은 DEC-298 「손에 든 앨범」(그림 DEBUT-rc-pt-2). 재킷 · 사진은 새 멤버 그림 + 멤버 색 · 장소 배경(data art 표).
// 읽기: albumShelf · 트로피 · 의상 · 공연. 쓰는 것은 「본 판 · 오른 테두리」와, 예매 중인 공연의 의상(「다음 무대에도 입기」)뿐.
import { geomOf, halfFile } from './member-art';
import { TILES } from './pixel';
import { createPortal } from 'preact/compat';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import text from '../../data/record-shop.json';
import activity from '../../data/activity.json';
import type { GameState } from '../core/model';
import { shelfInOrder, type AlbumEntry, type AlbumEntryTrack } from '../core/album-shelf';
import { AIM_TEXT, recentLooks, shortName } from '../core/album-aim';
import { SPOTS_TEXT } from '../core/album-spots';
import { TAKE_TEXT, takeRows } from '../core/album-take';
import {
  albumDays, albumKey, albumShares, borderNeeds, daysToNextRelease, markBorn, markRise, nextAlbumDay, pickDays, shopMoment, tierOf,
  type Moment, type ShopDay, type Tier,
} from '../core/record-shop';
import { completedSets, eligibleProducts, ownsCostume, wearCount, type CostumeProduct } from '../core/costumes';
import { replayOf, trophiesOf, type Trophy as TrophyRow, type TrophyKind } from '../core/trophies';
import { tutScene, tutView } from '../core/tutscene';
import { R } from '../game';
import { portraitUrl, cssUrl } from './Face';
import { ROOM_ART } from './new-art';
import { memberColor } from './vn-logic';
import { Ticket } from './ShowDesk';
import { ConcertDoor } from './big/ConcertDoor';
import { TutScene } from './TutScene';
import { useBack } from './navigation';
import { FOUR } from './desk/four';
import './record-shop.css';

type Style = Record<string, string | number>;
type Run = (f: (s: GameState) => unknown) => void;
const T = text.ui;
const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{([^{}]+)\}/g, (_, k) => String(v[k] ?? ''));
const num = (n: number) => n.toLocaleString('ko-KR');
const who = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? T.gone;
const color = (id: string) => memberColor(id)?.bg ?? '#b794ff';
const ART = text.art as { jackets: string[]; days: Record<ShopDay['kind'], string>; practice: string[] };
/** 시안 좌표 → CSS */
const px = (n: number) => `calc(var(--k) * ${n})`;
const at = (x: number, y: number, w?: number, h?: number): Style => ({ left: px(x), top: px(y), ...(w !== undefined ? { width: px(w) } : {}), ...(h !== undefined ? { height: px(h) } : {}) });
const showName = (id: string | undefined) => activity.shows.find((x) => x.id === id)?.name ?? '';
const dayTitle = (d: ShopDay) => (d.kind === 'win' ? (d.first ? text.days.first : text.days.win) : fill(text.days[d.kind], { 쇼: showName(d.show), 시상식: d.award ?? '' }));
const PRIZES: Record<TrophyKind, string> = { first_win: '첫 음악방송 1위', show_win: '음악방송 1위', rookie: '신인상', main: '본상', popular: '인기상', concert: '콘서트' };
const STAGES = { show: '방송', concert: '콘서트', shoot: '촬영' } as const;
const tile = (id: string): [string, string] => TILES[id] ?? [color(id), '#1d1440'];
const grad = (id: string) => `linear-gradient(150deg, ${tile(id)[0]}, ${tile(id)[1]})`;

/** 앨범 재킷에 서는 멤버(진짜 재킷이 오면 data 표만 갈아 끼움): 팀 앨범은 차례로, 개인 작업물은 주인 */
export function jacketOf(albums: AlbumEntry[], e: AlbumEntry): string {
  if (e.kind === 'member') return e.credit ?? ART.jackets[0]!;
  const i = albums.filter((x) => x.kind !== 'member').findIndex((x) => albumKey(x) === albumKey(e));
  return ART.jackets[Math.max(0, i) % ART.jackets.length]!;
}

/** 새 멤버 그림 하나: 얼굴 가운데를 (cx, cy)에, 그림 너비 w(모두 시안 좌표, 칸의 왼위 기준) */
function Bust({ id, w, cx, cy }: { id: string; w: number; cx: number; cy: number }) {
  if (!FOUR.includes(id)) return null;
  const g = geomOf(id, 'base', 'A0');
  return <img class="rk-art" data-member={id} src={portraitUrl(halfFile(id, 'base', 'A0'))} alt="" aria-hidden="true" draggable={false}
    style={{ left: px(cx - (g.cx / g.w) * w), top: px(cy - ((g.top + g.chin) / 2 / g.w) * w), width: px(w) }} />;
}
const XS: number[][] = [[], [0.5], [0.34, 0.66], [0.22, 0.5, 0.78], [0.17, 0.39, 0.61, 0.83]];
/** 겹쳐 그리는 순서: 도하 팔이 태건 얼굴을 가리지 않게 */
const ORDER = ['T01', 'T03', 'T02', 'T20'];
/** 사진 한 장: 장소 배경 + 새 멤버 */
function Scene({ place, ids, w, h }: { place: string; ids: string[]; w: number; h: number }) {
  const list = ids.filter((id) => FOUR.includes(id)).slice(0, 4);
  return <span class="rk-scene" style={{ backgroundImage: cssUrl(place) }} aria-hidden="true">
    {list.map((id, i) => ({ id, x: XS[list.length]![i]! })).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
      .map(({ id, x }) => <Bust key={id} id={id} w={h * 1.08} cx={w * x} cy={h * 0.4} />)}
  </span>;
}

/** 파트 몫대로 섞인 색(시안 mix) */
export function mixColors(shares: [string, number][], from = -20): string {
  if (shares.length < 2) return color(shares[0]?.[0] ?? '');
  const last = color(shares.at(-1)![0]);
  let p = 0;
  const stops = shares.map(([id, v]) => { const s = `${color(id)} ${(p + v * 0.28).toFixed(1)}% ${(p + v * 0.72).toFixed(1)}%`; p += v; return s; });
  return `conic-gradient(from ${from}deg, ${last} 0, ${stops.join(', ')}, ${last} 100%)`;
}

/** 판 하나: 색 · 얇은 홈 · 빛 · 가운데 멤버 · 테두리(은 · 금 · 백금) */
export function Disc({ x, y, r, shares, face, tier = 0, cls = '', label = true }: {
  x: number; y: number; r: number; shares: [string, number][]; face?: string; tier?: Tier; cls?: string; label?: boolean;
}) {
  const d = r * 2 * 0.3;
  return <div class={'rk-disc ' + cls} data-tier={tier} style={at(x - r, y - r, 2 * r, 2 * r)} aria-hidden="true">
    {tier > 0 && <i class={'rk-rim t' + tier} />}
    <i class="rk-color" style={{ background: shares.length ? mixColors(shares) : '#1b1235' }} />
    <i class="rk-groove" />
    <i class="rk-sheen" />
    {label && <i class="rk-label" style={face ? { background: grad(face) } : undefined}>{face && <Bust id={face} w={d * 1.5} cx={d / 2} cy={d * 0.42} />}</i>}
    {label && <i class="rk-hole" />}
  </div>;
}

// ── 목록(지금까지 컬렉션이 보여 주던 것 그대로) ─────────────────
export function Shares({ s, track }: { s: GameState; track: AlbumEntryTrack }) {
  return <div class="rk-shares">{Object.entries(track.parts).map(([id, n]) => <span key={id}>{who(s, id)}{track.center === id ? ' ' + T.center : ''} <b>{n}%</b></span>)}</div>;
}
function TrackSpots({ s, a, id: track }: { s: GameState; a: AlbumEntry; id: string }) {
  const sp = a.spots?.[track];
  return sp ? <p class="rk-spots" data-rk-spots={track}>
    <span>{SPOTS_TEXT.first}　{who(s, sp.first)}</span><span>{SPOTS_TEXT.pre}　{sp.pre.map((id) => who(s, id)).join(' → ')}</span>
  </p> : null;
}
export function AlbumDetail({ s, a, go }: { s: GameState; a: AlbumEntry; /** 근거 앨범으로 */ go?: (key: string) => void }) {
  const looks = go ? recentLooks(s) : [];
  return <div class="rk-card">
    <p class="rk-meta">{fill(T.released, { n: a.day + 1 })}{a.win ? ' · 1위' : a.bestRank != null ? ' · ' + fill(T.rank, { n: a.bestRank }) : ''}</p>
    <h3>{a.name}</h3>
    <p>{[a.theme, a.visual, a.sound].filter(Boolean).join(' · ')}</p>
    {a.sales != null && <p>{fill(T.sales2, { n: num(a.sales) })}</p>}
    {a.shown && <p data-rk-teaser>{AIM_TEXT.teaser.label}　{shortName(a.shown)}</p>}
    {!!looks.length && <div class="rk-looks" data-rk-looks>
      <h4>{AIM_TEXT.looks.head}</h4>
      {looks.map((l) => <div class="rk-look" key={l.kind} data-look={l.kind}>
        <span>{l.label}</span>
        {l.albums.map((e) => <button type="button" class="rk-chip" key={albumKey(e)} data-look-album={albumKey(e)} aria-current={albumKey(e) === albumKey(a)} onClick={() => go!(albumKey(e))}>{e.name} · DAY {e.day + 1}</button>)}
      </div>)}
    </div>}
    {a.tracks?.length ? a.tracks.map((t, i) => <div class="rk-track" key={t.id}><b>{trackLabel(a,t.id,i,debutTitle(s,a.day))}</b><TrackSpots s={s} a={a} id={t.id} />{t.kind === 'title' && takeRows(a.takes, a.shown).map((x) => <p class="rk-spots" key={x.kind} data-rk-take={x.kind}><span>{x.label}　{x.text}</span>{x.used && <span>{TAKE_TEXT.ui.used}</span>}</p>)}<Shares s={s} track={t} /></div>)
      : <p>{a.members?.map((id) => who(s, id)).join(' · ')}</p>}
  </div>;
}
function ReplayBody({ s, t }: { s: GameState; t: TrophyRow }) {
  const r = replayOf(s, R, t.id);
  return <>
    {r?.kind === 'rank' && <p>{r.rank.cycle}번째 활동 · {r.rank.week}주차 · {r.rank.rank}위</p>}
    {r?.kind === 'cycle' && <p>{r.record.cycle}번째 활동 · 무대 {r.record.shows}회</p>}
    {r?.kind === 'award' && <><p>{r.award.year}년 차 · {r.award.award}</p>{r.award.lines?.map((l, i) => <p key={i}>{l}</p>)}</>}
    {r?.kind === 'concert' && <p>DAY {r.result.day + 1} 공연</p>}
  </>;
}
export function CostumeList({ s, catalog }: { s: GameState; catalog: readonly CostumeProduct[] }) {
  const owned = eligibleProducts(catalog).filter((p) => ownsCostume(s, p.id));
  const sets = completedSets(s, R, catalog);
  const available = eligibleProducts(catalog).filter(p => p.art && !ownsCostume(s, p.id) && s.members.some(m => m.id === p.member));
  const picture = (p: CostumeProduct) => p.art && <img src={import.meta.env.BASE_URL + p.art} alt={p.name || p.id} style={{maxWidth:'100%',maxHeight:'38vh',objectFit:'contain'}} />;
  return <>{!owned.length && <p>{text.lists.noCostume}</p>}{owned.map((item) => {
    const history = s.costumes?.worn.filter((w) => w.costume === item.id && w.member === item.member).slice().reverse();
    return <details class="rk-card" key={item.id}><summary><small>{who(s, item.member)} · {fill(text.lists.wornN, { n: wearCount(s, item.member, item.id) })}</small>
      {item.name || item.id}{item.setId && sets.includes(item.setId) ? ' · ' + text.lists.set : ''}</summary>
      {picture(item)}
      {history?.length ? history.map((w) => <p key={w.day + w.stage}>DAY {w.day + 1} · {STAGES[w.stage]}</p>) : <p>{text.lists.noWear}</p>}
    </details>;
  })}{available.map(item => <details class="rk-card" key={item.id} data-rk-preview={item.id}>
    <summary><small>{who(s, item.member)} · 미보유</small>{item.name || item.id}</summary>
    {picture(item)}
    {typeof item.price === 'number' && <p>{item.price.toLocaleString('ko-KR')}원</p>}
  </details>)}</>;
}
export function TrophyList({ s, open }: { s: GameState; open?: string }) {
  const awards = trophiesOf(s, R).slice().sort((a, b) => b.day - a.day);
  if (!awards.length) return <p>{text.lists.noTrophy}</p>;
  return <>{awards.map((t) => <details class="rk-card" key={t.id} data-trophy={t.id} open={t.id === open}>
    <summary><small>DAY {t.day + 1} {t.award}</small>{PRIZES[t.kind]}</summary><ReplayBody s={s} t={t} />
  </details>)}</>;
}
export function ShowList({ s }: { s: GameState }) {
  const tickets = (s.concert?.history ?? []).filter((r) => !r.cancelled).reverse();
  if (!tickets.length) return <p>{text.lists.noShow}</p>;
  return <>{tickets.map((r) => <Ticket key={r.day} s={s} r={r} />)}</>;
}
export function shopCounts(s: GameState, catalog: readonly CostumeProduct[]) {
  return {
    albums: shelfInOrder(s).length,
    costumes: eligibleProducts(catalog).filter((p) => ownsCostume(s, p.id)).length,
    trophies: trophiesOf(s, R).length,
    shows: (s.concert?.history ?? []).filter((r) => !r.cancelled).length,
  };
}

type Panel = { kind: 'tracks' } | { kind: 'costume' } | { kind: 'trophy'; open?: string } | { kind: 'show' };
function Sheet({ title, close, children }: { title: string; close: () => void; children: ComponentChildren }) {
  return <div class="rk-sheet" role="dialog" aria-label={title} data-rk-panel>
    <div class="rk-sheethead"><h2>{title}</h2><button type="button" class="rk-chip" onClick={close}>{T.close}</button></div>
    <div class="rk-scroll">{children}</div>
  </div>;
}

const Back = ({ title, go }: { title: string; go: () => void }) => <button type="button" class="rk-back" style={at(22, 20)} onClick={go} data-rk-back>
  <b aria-hidden="true">‹</b><span>{title}</span><i class="rk-sr">{T.back}</i></button>;

// ── 새 판이 되는 순간 ─────────────────────────────────
/** 네 멤버(부른 사람만) 칸에서 색 띠가 흘러내려 판이 됨. 칸 순서 = 판의 색 순서 */
function Born({ s, e, face, done }: { s: GameState; e: AlbumEntry; face: string; done: () => void }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [skip, set] = useState(still);
  const shares = albumShares(s, e).slice(0, 4);
  const solo = e.kind === 'member';
  const title = solo ? fill(text.born.solo, { name: who(s, shares[0]![0]) }) : fill(text.born.title, { 대상: text.born.who[shares.length] ?? '' });
  const col = 993 / Math.max(1, shares.length);
  // 마지막 글이 다 나온 뒤의 누름은 「닫기」
  return <button type="button" class={'rk-born' + (skip ? ' is-done' : '')} data-born={albumKey(e)} aria-label={skip ? text.born.done : text.born.skip}
    onClick={() => (skip ? done() : set(true))} onAnimationEnd={(ev) => { if (ev.animationName === 'rk-fade' && (ev.target as HTMLElement).classList.contains('rk-bornsub')) set(true); }}>
    <span class="rk-cv">
      {shares.map(([id], i) => <span class="rk-col" key={id} style={{ ...at(col * i, 0, col, 459), '--c': tile(id)[0], '--d': tile(id)[1] } as never}>
        <Bust id={id} w={382} cx={col / 2} cy={126} /></span>)}
      <svg class="rk-arms" viewBox="0 0 993 459" aria-hidden="true">{shares.map(([id], i) => { const x = col * (i + 0.5); return <path key={id} d={`M${x} 240Q${x} 370 497 378`} stroke={color(id)} pathLength="100" />; })}</svg>
      {shares.map(([id, v], i) => <span class="rk-share" key={id} style={at(col * i, 208, col)}>{who(s, id)} <b style={{ color: `color-mix(in srgb, ${color(id)} 45%, #fff)` }}>{Math.round(v)}%</b></span>)}
      <Disc x={497} y={382} r={143} shares={shares} face={face} cls="rk-borndisc" />
      <span class="rk-borntitle" style={at(31, 368, 320)}>{title}</span>
      <span class="rk-bornsub" style={at(31, 402, 320)}>{solo ? '' : text.born.sub}</span>
      <span class="rk-borngo" style={at(781, 394, 181, 48)} aria-hidden="true">{text.born.done}</span>
    </span>
  </button>;
}

// ── 테두리가 바뀌는 순간(WB3x) ────────────────────────
function Rise({ s, e, face, from, to, done }: { s: GameState; e: AlbumEntry; face: string; from: Tier; to: Tier; done: () => void }) {
  const shares = albumShares(s, e);
  const lead = [...shares].sort((a, b) => b[1] - a[1])[0]![0];
  return <div class="rk-rise" data-rise={to} style={{ '--rk-wall': cssUrl(ROOM_ART.record!) } as never}>
    <div class="rk-cv">
      <Disc x={300} y={232} r={190} shares={shares} face={face} tier={from} />
      <div class="rk-wipe"><Disc x={300} y={232} r={190} shares={shares} face={face} tier={to} /></div>
      <i class="rk-slash" style={at(292, -10, 6, 480)} aria-hidden="true" />
      <span class="rk-bust" style={at(670, 196, 300, 263)}><Bust id={lead} w={330} cx={160} cy={84} /></span>
      <h2 class="rk-risetitle" style={at(540, 54, 440)}>{fill(text.rise.title, { 대상: text.rise.color[to]! })}</h2>
      <p class="rk-lab" style={at(542, 128, 430)}>{fill(text.rise.sales, { name: e.name })}</p>
      <p class={'rk-risenum t' + to} style={at(540, 150)}><b>{num(borderNeeds(R)[to - 1]!)}</b> <span>{text.rise.over}</span></p>
      <p class="rk-bubble" style={{ ...at(540, 244, 226), '--c': color(lead) } as never}><b>{who(s, lead)}</b>{text.rise.line[to]}</p>
      <button type="button" class="rk-main rk-risego" style={at(756, 390, 212, 56)} onClick={done}>{text.rise.go}</button>
    </div>
  </div>;
}

// ── 화면 ────────────────────────────────────────
const WORDS = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
/** 손에 든 앨범: 고른 것에서 -2 ~ +2 자리 [x, y, 한 변, 기울기] */
const HAND: [number, number, number, number][] = [[27, 157, 181, -11], [149, 126, 197, -6], [296, 67, 279, -1.5], [684, 134, 176, 5], [831, 187, 139, 9]];
/** 지나온 날 점: 판 가운데에서 [각도(도, 오른쪽 0), 반지름]. 다섯을 넘으면 안쪽에 한 줄 더 */
function beadAt(n: number, total: number): [number, number] {
  const inner = n >= 5, m = inner ? total - 5 : Math.min(total, 5), k = inner ? n - 5 : n;
  return [-((m - 1) * 31) / 2 + k * 31, inner ? 160 : 218];
}

export function RecordShop({ s, run, close, prepare, catalog, hidden, replayScene }: {
  s: GameState; run: Run; close: () => void; /** 「공연 준비」 열기 */ prepare?: () => void; catalog: readonly CostumeProduct[]; hidden?: boolean; replayScene: (id: string) => void;
}) {
  const albums = shelfInOrder(s);
  const [sel, move] = useState(() => albums.length - 1);
  const [view, show] = useState<'spin' | 'disc' | 'open'>('spin');
  const [panel, open] = useState<Panel | null>(null);
  const [bead, pickBead] = useState<number | null>(null);
  const [member, pickMember] = useState(0);
  const [moment, setMoment] = useState<Moment | null>(() => shopMoment(s, R));
  // 처음 한 번: 보이는 순간 「봤다」를 적음(다시 열거나 새로고침해도 다시 안 나옴)
  useLayoutEffect(() => {
    if (moment?.kind === 'born') run((x) => markBorn(x));
    else if (moment?.kind === 'rise') run((x) => markRise(x, R));
  }, [moment?.kind, moment?.key]);
  const i = Math.max(0, Math.min(albums.length - 1, sel));
  const e = albums[i];
  const shares = e ? albumShares(s, e) : [];
  const face = e ? jacketOf(albums, e) : undefined;
  const tier = e ? tierOf(s, R, e) : 0;
  const days = useMemo(() => (e ? albumDays(s, R, e) : []), [e && albumKey(e), s.day, e?.sales]);
  const beads = pickDays(days, 10);
  const winAt = beads.findIndex((d) => d.kind === 'win');
  const on = Math.max(0, Math.min(beads.length - 1, bead ?? winAt));
  const next = daysToNextRelease(s);
  const counts = shopCounts(s, catalog);
  const turnTo = (n: number) => { move(Math.max(0, Math.min(albums.length - 1, n))); pickBead(null); pickMember(0); };
  const back = () => {
    if (panel) open(null);
    else if (view === 'open') show('disc');
    else if (view === 'disc') show('spin');
    else close();
  };
  const endMoment = () => {
    // 새 판을 본 뒤 테두리가 올랐으면 이어서 한 번
    const key = moment?.key;
    const n = albums.findIndex((a) => albumKey(a) === key);
    if (n >= 0) move(n);
    setMoment(moment?.kind === 'born' ? shopMoment(s, R) : null);
  };
  useBack('me', hidden ? undefined : moment ? endMoment : back, 3);
  // 방향키로 앨범 넘기기
  useEffect(() => {
    if (hidden || moment || panel || view !== 'spin') return;
    const key = (ev: KeyboardEvent) => {
      if (ev.key === 'ArrowLeft') turnTo(i - 1); else if (ev.key === 'ArrowRight') turnTo(i + 1); else return;
      ev.preventDefault();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  const drag = useRef<{ x: number; step: number } | null>(null);
  const dragged = useRef(false);
  const mAlbum = moment ? albums.find((a) => albumKey(a) === moment.key) : undefined;

  const tracks = <button type="button" class="rk-chip" data-rk-open="tracks" onClick={() => open({ kind: 'tracks' })}>{T.tracksChip}</button>;
  const chips = <div class="rk-chips" style={{ right: px(24), top: px(16) }}>
    {e && tracks}
    <button type="button" class="rk-chip" data-rk-open="costume" onClick={() => open({ kind: 'costume' })}>{fill(T.costumeChip, { n: counts.costumes })}</button>
    <button type="button" class="rk-chip" data-rk-open="trophy" onClick={() => open({ kind: 'trophy' })}>{fill(T.trophyChip, { n: counts.trophies })}</button>
    <button type="button" class="rk-chip" data-rk-open="show" onClick={() => open({ kind: 'show' })}>{fill(T.showChip, { n: counts.shows })}</button>
  </div>;

  let body: ComponentChildren;
  if (!e) {
    const owned = eligibleProducts(catalog).filter((p) => ownsCostume(s, p.id));
    body = <div class="rk-cv" data-rk-view="empty">
      <Back title={T.title} go={back} />{chips}
      <Disc x={230} y={254} r={164} shares={[]} label={false} cls="rk-blank" />
      <div class="rk-first" style={at(70, 206, 320)}>
        {next !== null ? <><span>{T.firstAlbum}</span><b>{fill(T.daysLater, { n: next })}</b></> : <span>{T.noAlbum}</span>}
      </div>
      <div class="rk-practice" style={at(468, 110, 500)}>
        {next !== null && <p>{T.noAlbum}</p>}
        <h3>{T.practice}</h3>
        <div>{ART.practice.map((a, n) => <i key={a} style={{ backgroundImage: cssUrl(a), rotate: `${(n - 1) * 3}deg` }} />)}</div>
        {!!owned.length && <p>{owned.map((p) => `${who(s, p.member)} · ${p.name || p.id}`).join(' / ')}</p>}
      </div>
    </div>;
  } else if (view === 'spin') {
    const slots = albums.length + (next !== null ? 1 : 0);
    body = <div class="rk-cv" data-rk-view="spin"
      onPointerDown={(ev) => { drag.current = { x: ev.clientX, step: 0 }; dragged.current = false; }}
      onPointerMove={(ev) => {
        const d = drag.current;
        if (!d) return;
        const step = Math.trunc((d.x - ev.clientX) / 70);
        if (step !== d.step) { turnTo(i + step - d.step); d.step = step; dragged.current = true; }
      }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}>
      <Disc key={'d' + albumKey(e)} x={550} y={209} r={135} shares={shares} tier={tier} cls="rk-slide" />
      {Array.from({ length: slots }, (_, n) => n).filter((n) => Math.abs(n - i) <= 2).map((n) => {
        const [x, y, size, turn] = HAND[n - i + 2]!;
        const style = { ...at(x, y, size, size), rotate: `${turn}deg`, '--s': px(size) };
        const album = albums[n];
        if (!album) return <div key="next" class="rk-nextslot" style={style as never} data-rk-next><span>{T.nextAlbum}<br /><b>{fill(T.daysLater, { n: next! })}</b></span></div>;
        const id = jacketOf(albums, album);
        return <button key={albumKey(album)} type="button" class={'rk-cover' + (n === i ? ' on' : '') + (Math.abs(n - i) > 1 ? ' far' : '')} data-album={albumKey(album)} aria-pressed={n === i} aria-label={album.name}
          style={{ ...style, background: grad(id) } as never}
          onClick={() => { if (dragged.current) return; if (n === i) show('disc'); else turnTo(n); }}>
          <Bust id={id} w={size * 1.55} cx={size * 0.56} cy={size * 0.42} />
          <b>{album.name}</b>
        </button>;
      })}
      <Back title={T.title} go={back} />{chips}
      <h2 class="rk-name" style={at(31, 380, 600)}>{e.name}</h2>
      <p class="rk-stats" style={at(31, 418, 600)} data-rk-stats>{[
        e.kind === 'member' ? fill(T.solo, { name: who(s, e.credit ?? '') }) : e.win ? fill(T.rank, { n: 1 }) : e.bestRank != null ? fill(T.rank, { n: e.bestRank }) : fill(T.released, { n: e.day + 1 }),
        e.sales != null ? fill(T.sales, { n: num(e.sales) }) : '',
      ].filter(Boolean).join(' · ')}</p>
      <button type="button" class="rk-main" style={at(781, 390, 181, 52)} data-rk-take onClick={() => show('disc')}>{T.takeOut}</button>
    </div>;
  } else if (view === 'disc') {
    const d = beads[on]!;
    const scene = d.trophy ? undefined : s.book?.seen.find((x) => x.day === d.day && tutScene(x.id))?.id;
    const cast = e.kind === 'member' ? [e.credit ?? ''] : shares.map(([id]) => id);
    body = <div class="rk-cv" data-rk-view="disc">
      <Disc x={153} y={229} r={296} shares={shares} face={face} tier={tier} />
      <Back title={e.name} go={back} />
      {beads.map((day, n) => {
        const [ang, rad] = beadAt(n, beads.length);
        const x = 153 + rad * Math.cos((ang * Math.PI) / 180), y = 229 + rad * Math.sin((ang * Math.PI) / 180);
        return <button key={day.day + day.kind} type="button" class={'rk-bead' + (n === on ? ' on' : '')} style={{ left: px(x), top: px(y) }} data-day={day.day} data-kind={day.kind}
          aria-pressed={n === on} aria-label={`DAY ${day.day + 1} · ${dayTitle(day)}`} onClick={() => pickBead(n)}><i /></button>;
      })}
      <div class={'rk-photo k-' + d.kind} style={at(478, 56, 420, 244)} data-rk-photo={d.kind}>
        <Scene place={ART.days[d.kind]} ids={cast} w={420} h={244} />
        <p><small>DAY {d.day + 1}</small><b>{dayTitle(d)}</b></p>
      </div>
      <div class="rk-chips" style={{ right: px(24), top: px(2) }}>{tracks}</div>
      <h3 class="rk-lights" style={at(497, 322, 460)}>{T.lights}</h3>
      <p class="rk-lab" style={at(497, 352, 460)}>{beads.length > 1 ? fill(T.pickMany, { n: WORDS[beads.length] ?? beads.length }) : T.pickOne}</p>
      {(d.trophy || scene) && <button type="button" class="rk-main" style={at(781, 390, 181, 52)} data-rk-goday
        onClick={() => (d.trophy ? open({ kind: 'trophy', open: d.trophy }) : replayScene(scene!))}>{T.goDay}</button>}
      <button type="button" class="rk-sub" style={at(d.trophy || scene ? 660 : 862, 392, 100, 48)} data-rk-opendisc onClick={() => show('open')}>{T.openDisc}</button>
    </div>;
  } else {
    const end = nextAlbumDay(s, e);
    const ids = shares.slice(0, 4).map(([id]) => id);
    const who4 = Math.min(member, ids.length - 1);
    const id = ids[who4]!;
    const wears = (s.costumes?.worn ?? []).filter((w) => w.member === id && w.day >= e.day && w.day < end);
    const worn = wears.at(-1);
    const item = worn ? eligibleProducts(catalog).find((p) => p.id === worn.costume) : undefined;
    const stages = e.shows ?? days.filter((d) => d.kind === 'show').length;
    const got = trophiesOf(s, R).filter((t) => days.some((d) => d.trophy === t.id));
    const signs = e.fansigns ?? days.filter((d) => d.kind === 'fansign').length;
    const plan = s.concert?.plan;
    const canWear = item && plan && ownsCostume(s, item.id);
    // 고른 멤버가 앞(오른쪽 큰 자리). 나머지는 왼쪽에 차례로
    const rest = ids.filter((m) => m !== id);
    const slots: [number, number, number, number, number][] = [[55, 92, 174, 273, -7], [185, 76, 174, 273, -3], [315, 76, 174, 273, 2]];
    const played = e.kind === 'member' ? '' : fill(text.open.sub, { name: who(s, id), n: stages + wears.filter((w) => w.stage === 'concert').length });
    body = <div class="rk-cv" data-rk-view="open">
      <Disc x={-33} y={234} r={205} shares={shares} tier={tier} label={false} />
      <Back title={e.name} go={back} />
      {ids.map((m) => {
        const n = ids.indexOf(m), sel4 = m === id;
        const [x, y, w, h, turn] = sel4 ? [441, 48, 208, 340, -1] as const : slots[rest.indexOf(m) + 3 - rest.length]!;
        return <button key={m} type="button" class={`rk-quad q${n}` + (sel4 ? ' on' : '')} data-quad={m} aria-pressed={sel4} aria-label={who(s, m)}
          style={{ ...at(x, y, w, h), rotate: `${turn}deg`, background: grad(m) } as never} onClick={() => pickMember(n)}>
          <Bust id={m} w={w * 1.75} cx={w / 2} cy={h * 0.36} />
          <b>{sel4 && played ? played : who(s, m)}</b>
        </button>;
      })}
      <p class="rk-lab" style={at(692, 62, 270)}>{fill(text.open.wore, { name: e.name })}</p>
      <h2 class="rk-costume" style={at(692, 86, 276)} data-rk-costume>{item ? item.name || item.id : text.open.basic}</h2>
      {signs > 0 && <div class="rk-fact" style={at(692, 158, 270)}><small>{text.open.sign}</small><b>{fill(text.open.signCount, { n: signs })}</b></div>}
      {!!got.length && <button type="button" class="rk-fact rk-got" style={at(692, signs > 0 ? 228 : 158, 270)} data-rk-got onClick={() => open({ kind: 'trophy', open: got[0]!.id })}>
        <small>{text.open.got}</small><b>{PRIZES[got[0]!.kind]}{got.length > 1 ? ` +${got.length - 1}` : ''}</b></button>}
      {canWear && <button type="button" class="rk-main" style={at(692, 390, 270, 52)} data-rk-wear disabled={plan.costume === item.id}
        onClick={() => run((x) => { if (x.concert?.plan && ownsCostume(x, item.id)) x.concert.plan.costume = item.id; })}>{plan.costume === item.id ? text.open.wearing : text.open.wearNext}</button>}
      <div class="rk-chips" style={{ right: px(24), top: px(2) }}>{tracks}</div>
    </div>;
  }

  return createPortal(
    <div class={'rk' + (hidden ? ' rk-off' : '')} role="dialog" aria-modal="true" aria-label={T.title}>
      <div class="rk-in">
        {moment?.kind === 'born' && mAlbum ? <Born key={moment.key} s={s} e={mAlbum} face={jacketOf(albums, mAlbum)} done={endMoment} />
          : moment?.kind === 'rise' && mAlbum ? <Rise s={s} e={mAlbum} face={jacketOf(albums, mAlbum)} from={moment.from} to={moment.to} done={endMoment} />
            : body}
        {panel && <Sheet title={panel.kind === 'tracks' ? e?.name ?? '' : panel.kind === 'costume' ? text.lists.costumeTitle : panel.kind === 'trophy' ? text.lists.trophyTitle : text.lists.showTitle} close={() => open(null)}>
          {panel.kind === 'tracks' && e && <AlbumDetail s={s} a={e} go={(key) => turnTo(albums.findIndex((x) => albumKey(x) === key))} />}
          {panel.kind === 'costume' && <CostumeList s={s} catalog={catalog} />}
          {panel.kind === 'trophy' && <TrophyList s={s} open={panel.open} />}
          {panel.kind === 'show' && <>{prepare && <ConcertDoor s={s} onOpen={prepare} />}<ShowList s={s} /></>}
        </Sheet>}
      </div>
    </div>, document.body);
}

/** 컬렉션 전체 화면(지나온 길에서 엶). 장면 다시 보기는 판 위에 겹치지 않게 판을 잠깐 감춤 */
export function RecordBoard({ s, run, close, prepare }: { s: GameState; run: Run; close: () => void; prepare: () => void }) {
  const [scene, replay] = useState<string | null>(null);
  const sc = scene ? tutScene(scene) : undefined;
  return <>
    <RecordShop s={s} run={run} catalog={products.products} close={close} prepare={prepare} hidden={!!sc} replayScene={replay} />
    {sc && <TutScene s={s} v={tutView(s, R, sc)} run={() => {}} replay={() => replay(null)} modal />}
  </>;
}
