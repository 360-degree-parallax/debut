// 컬렉션 「넷의 색이 섞인 판」(DEC-229, 시안 WC1x~WC4x · 테두리 WB). 가로 전체 화면. 좌표는 시안 993×459, 1시안px = --k.
// 읽기: albumShelf · 트로피 · 의상 · 공연. 쓰는 것은 「본 판 · 오른 테두리」와, 예매 중인 공연의 의상(「다음 무대에도 입기」)뿐.
import { memberImg, FILL } from './member-art';
import { createPortal } from 'preact/compat';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import text from '../../data/record-shop.json';
import activity from '../../data/activity.json';
import products from '../../data/costume-products.json';
import type { GameState } from '../core/model';
import { shelfInOrder, type AlbumEntry, type AlbumEntryTrack } from '../core/album-shelf';
import { AIM_TEXT, recentLooks, shortName } from '../core/album-aim';
import { SPOTS_TEXT } from '../core/album-spots';
import {
  albumDays, albumKey, albumShares, borderNeeds, daysToNextRelease, markBorn, markRise, nextAlbumDay, pickDays, shopMoment, tierOf,
  type Moment, type ShopDay, type Tier,
} from '../core/record-shop';
import { completedSets, eligibleProducts, ownsCostume, wearCount, type CostumeProduct } from '../core/costumes';
import { replayOf, trophiesOf, type Trophy as TrophyRow, type TrophyKind } from '../core/trophies';
import { tutScene, tutView } from '../core/tutscene';
import { R } from '../game';
import { portraitUrl, cssUrl } from './Face';
import { bustArt, ROOM_ART } from './new-art';
import { memberColor } from './vn-logic';
import { Ticket } from './ShowDesk';
import { ConcertDoor } from './big/ConcertDoor';
import { TutScene } from './TutScene';
import { useBack } from './navigation';
import './record-shop.css';

type Style = Record<string, string | number>;
type Run = (f: (s: GameState) => unknown) => void;
const T = text.ui;
const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{([^{}]+)\}/g, (_, k) => String(v[k] ?? ''));
const num = (n: number) => n.toLocaleString('ko-KR');
const who = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? T.gone;
const color = (id: string) => memberColor(id)?.bg ?? '#b794ff';
type Art = [string, string];
const card = (code: string, small = false) => cssUrl('activity-cards/' + code + (small ? '.sm' : '') + '.webp');
const bg = (a: Art, small = false, size = 'cover'): Style => ({ backgroundImage: card(a[0], small), backgroundPosition: a[1], backgroundSize: size });
const ART = text.art as unknown as { jackets: Art[]; solo: Record<string, Art>; stage: Record<string, Art>; show: Art[]; fansign: Art; win: Art; award: Art; practice: Art[] };
/** 시안 좌표 → CSS */
const px = (n: number) => `calc(var(--k) * ${n})`;
const at = (x: number, y: number, w?: number, h?: number): Style => ({ left: px(x), top: px(y), ...(w !== undefined ? { width: px(w) } : {}), ...(h !== undefined ? { height: px(h) } : {}) });
const showName = (id: string | undefined) => activity.shows.find((x) => x.id === id)?.name ?? '';
const dayTitle = (d: ShopDay) => (d.kind === 'win' ? (d.first ? text.days.first : text.days.win) : fill(text.days[d.kind], { 쇼: showName(d.show), 시상식: d.award ?? '' }));
const dayArt = (d: ShopDay, jacket: Art, i: number): Art => (d.kind === 'release' ? jacket : d.kind === 'show' ? ART.show[i % ART.show.length]! : d.kind === 'win' ? ART.win : d.kind === 'fansign' ? ART.fansign : ART.award);
const PRIZES: Record<TrophyKind, string> = { first_win: '첫 음악방송 1위', show_win: '음악방송 1위', rookie: '신인상', main: '본상', popular: '인기상', concert: '콘서트' };
const STAGES = { show: '방송', concert: '콘서트', shoot: '촬영' } as const;

/** 앨범 재킷(지금은 activity-cards): 팀 앨범은 차례로, 개인 작업물은 주인 그림 */
export function jacketOf(albums: AlbumEntry[], e: AlbumEntry): Art {
  if (e.kind === 'member') return ART.solo[e.credit ?? ''] ?? ART.solo._!;
  const i = albums.filter((x) => x.kind !== 'member').findIndex((x) => albumKey(x) === albumKey(e));
  return ART.jackets[Math.max(0, i) % ART.jackets.length]!;
}

/** 파트 몫대로 섞인 색(시안 mix) */
export function mixColors(shares: [string, number][], from = -20): string {
  if (shares.length < 2) return color(shares[0]?.[0] ?? '');
  const last = color(shares.at(-1)![0]);
  let p = 0;
  const stops = shares.map(([id, v]) => { const s = `${color(id)} ${(p + v * 0.28).toFixed(1)}% ${(p + v * 0.72).toFixed(1)}%`; p += v; return s; });
  return `conic-gradient(from ${from}deg, ${last} 0, ${stops.join(', ')}, ${last} 100%)`;
}

function splash(seed: string, colors: string[], n: number) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => { h = (Math.imul(h, 1664525) + 1013904223) | 0; return (h >>> 0) / 4294967296; };
  const all = [...colors, '#ffffff'];
  return Array.from({ length: n }, (_, i) => {
    const a = rnd() * Math.PI * 2, d = 43 + rnd() * 50, l = 2 + rnd() * 12, w = 0.6 + rnd() * 2;
    const c = all[Math.floor(rnd() * all.length)]!;
    const d2 = Math.min(95, d + l);
    return <path key={i} d={`M${(d * Math.cos(a)).toFixed(1)} ${(d * Math.sin(a)).toFixed(1)}L${(d2 * Math.cos(a + 0.05)).toFixed(1)} ${(d2 * Math.sin(a + 0.05)).toFixed(1)}`} stroke={c} stroke-width={w.toFixed(1)} stroke-linecap="round" opacity={(0.5 + rnd() * 0.45).toFixed(2)} />;
  });
}

/** 판 하나: 색 · 홈 · 반짝임 · 가운데 재킷 · 테두리(은 · 금 · 백금) */
export function Disc({ x, y, r, shares, seed, jacket, tier = 0, turn = 0, n = 90, cls = '', children, label = true }: {
  x: number; y: number; r: number; shares: [string, number][]; seed: string; jacket?: Art; tier?: Tier; turn?: number; n?: number; cls?: string; children?: ComponentChildren; label?: boolean;
}) {
  const colors = shares.map(([id]) => color(id));
  return <div class={'rk-disc ' + cls} data-tier={tier} style={at(x - r, y - r, 2 * r, 2 * r)} aria-hidden="true">
    {tier > 0 && <i class={'rk-rim t' + tier} />}
    <i class="rk-color" style={{ background: shares.length ? `radial-gradient(circle, #120c2400 30%, #120c2430 100%), ${mixColors(shares)}` : '#1b1235' }} />
    <i class="rk-groove" />
    <i class="rk-rings" />
    <svg class="rk-splash" viewBox="-100 -100 200 200" style={{ transform: `rotate(${turn}deg)` }}>{splash(seed, colors, n)}</svg>
    <i class="rk-sheen" />
    {children}
    {label && jacket && <i class="rk-label" style={bg(jacket, true, 'auto 112%')} />}
    {label && <i class="rk-hole" />}
  </div>;
}

export function Trophy({ h }: { h: number }) {
  return <svg class="rk-cup" viewBox="0 0 120 192" style={{ width: px(h * 0.625), height: px(h) }} aria-hidden="true">
    <defs><linearGradient id="rk-gold" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#fff7da" /><stop offset=".48" stop-color="#ffd27a" /><stop offset="1" stop-color="#b06a1e" /></linearGradient></defs>
    <ellipse cx="60" cy="182" rx="52" ry="8" fill="#000" opacity=".5" />
    <path d="M52 90L45 152H75L68 90Z" fill="url(#rk-gold)" />
    <path d="M60 8L74 44 112 47 83 71 92 108 60 88 28 108 37 71 8 47 46 44Z" fill="url(#rk-gold)" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" />
    <path d="M60 8L46 44 60 58Z M8 47L37 71 60 58Z" fill="#fff" opacity=".45" />
    <path d="M36 150H84L90 180H30Z" fill="#2b1a58" stroke="#ffffff80" stroke-width="1.4" /><rect x="42" y="160" width="36" height="11" rx="2" fill="#ffd27a" />
  </svg>;
}

function Face({ id, x, y, size }: { id: string; x: number; y: number; size: number }) {
  return <span class="rk-face" data-face={id} style={{ ...at(x, y, size, size), '--c': color(id) } as never} aria-hidden="true"><img {...memberImg(portraitUrl(bustArt(id, 'concert')), 'face', { style: FILL })} alt="" /></span>;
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
    {a.tracks?.length ? a.tracks.map((t, i) => <div class="rk-track" key={t.id}><b>{t.kind === 'title' ? T.title_track : fill(T.b_track, { n: i })}</b><TrackSpots s={s} a={a} id={t.id} /><Shares s={s} track={t} /></div>)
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
  if (!owned.length) return <p>{text.lists.noCostume}</p>;
  return <>{owned.map((item) => {
    const history = s.costumes?.worn.filter((w) => w.costume === item.id && w.member === item.member).slice().reverse();
    return <details class="rk-card" key={item.id}><summary><small>{who(s, item.member)} · {fill(text.lists.wornN, { n: wearCount(s, item.member, item.id) })}</small>
      {item.name || item.id}{item.setId && sets.includes(item.setId) ? ' · ' + text.lists.set : ''}</summary>
      {history?.length ? history.map((w) => <p key={w.day + w.stage}>DAY {w.day + 1} · {STAGES[w.stage]}</p>) : <p>{text.lists.noWear}</p>}
    </details>;
  })}</>;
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

// ── 새 판이 되는 순간(WC3x) ───────────────────────────
const ARMS = [['M150 60C230 60 270 110 330 150', 96, 30, 0], ['M842 60C760 60 720 110 660 150', 800, 30, 1], ['M150 380C230 380 280 340 350 280', 96, 316, 0], ['M842 380C760 380 710 340 640 280', 800, 316, 1]] as const;
/** 시안 자리: 승재 왼위 · 태건 오른위 · 준희 왼아래 · 도하 오른아래 */
const bornSlots = (n: number) => (n === 4 ? [0, 1, 3, 2] : n === 1 ? [0] : n === 2 ? [0, 1] : [0, 1, 2]);
function Born({ s, e, jacket, done }: { s: GameState; e: AlbumEntry; jacket: Art; done: () => void }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [skip, set] = useState(still);
  const shares = albumShares(s, e).slice(0, 4);
  const slots = bornSlots(shares.length);
  const solo = e.kind === 'member';
  const title = solo ? fill(text.born.solo, { name: who(s, shares[0]![0]) }) : fill(text.born.title, { 대상: text.born.who[shares.length] ?? '' });
  // 마지막 글이 다 나온 뒤의 누름은 「닫기」
  return <button type="button" class={'rk-born' + (skip ? ' is-done' : '')} data-born={albumKey(e)} aria-label={skip ? text.born.done : text.born.skip}
    onClick={() => (skip ? done() : set(true))} onAnimationEnd={(ev) => { if (ev.animationName === 'rk-fade' && (ev.target as HTMLElement).classList.contains('rk-bornsub')) set(true); }}>
    <span class="rk-cv">
      <span class="rk-confetti" aria-hidden="true">{Array.from({ length: 44 }, (_, i) => <i key={i} style={{ ...at((i * 227) % 980, 20 + ((i * 139) % 410)), '--c': color(shares[i % shares.length]![0]), '--r': `${(i * 47) % 180}deg` } as never} />)}</span>
      <svg class="rk-arms" viewBox="0 0 993 459" aria-hidden="true">{shares.map(([id], i) => <path key={id} d={ARMS[slots[i]!]![0]} stroke={color(id)} pathLength="100" />)}</svg>
      <Disc x={496} y={192} r={170} shares={shares} seed={albumKey(e)} jacket={jacket} cls="rk-borndisc" />
      {shares.map(([id, v], i) => {
        const [, x, y, right] = ARMS[slots[i]!]!;
        return <span class="rk-one" key={id}><Face id={id} x={x} y={y} size={96} />
          <span class={'rk-share' + (right ? ' right' : '')} style={right ? { right: px(993 - x + 8), top: px(y + 34) } : at(x + 104, y + 34)}>{who(s, id)} <b>{Math.round(v)}%</b></span></span>;
      })}
      <span class="rk-borntitle" style={at(96, 366, 800)}>{title}</span>
      <span class="rk-bornsub" style={at(96, 418, 800)}>{solo ? '' : text.born.sub}</span>
    </span>
  </button>;
}

// ── 테두리가 바뀌는 순간(WB3x) ────────────────────────
function Rise({ s, e, jacket, from, to, done }: { s: GameState; e: AlbumEntry; jacket: Art; from: Tier; to: Tier; done: () => void }) {
  const shares = albumShares(s, e);
  const lead = [...shares].sort((a, b) => b[1] - a[1])[0]![0];
  return <div class="rk-rise" data-rise={to} style={{ '--rk-wall': cssUrl(ROOM_ART.record!) } as never}>
    <div class="rk-cv">
      <span class="rk-confetti" aria-hidden="true">{Array.from({ length: 40 }, (_, i) => <i key={i} style={{ ...at((i * 263) % 980, 40 + ((i * 101) % 390)), '--c': color(shares[i % shares.length]![0]), '--r': `${(i * 53) % 180}deg` } as never} />)}</span>
      <Disc x={300} y={232} r={190} shares={shares} seed={albumKey(e)} jacket={jacket} tier={from} />
      <div class="rk-wipe"><Disc x={300} y={232} r={190} shares={shares} seed={albumKey(e)} jacket={jacket} tier={to} /></div>
      <i class="rk-slash" style={at(292, -10, 6, 480)} aria-hidden="true" />
      <img class="rk-bust" src={memberImg(portraitUrl(bustArt(lead, 'concert')), 'arms').src} style={{ ...at(670, 196, 300, 300), ...memberImg(portraitUrl(bustArt(lead, 'concert')), 'arms').style }} alt="" aria-hidden="true" />
      <h2 class="rk-risetitle" style={at(540, 54, 440)}>{fill(text.rise.title, { 대상: text.rise.color[to]! })}</h2>
      <p class="rk-lab" style={at(542, 128, 430)}>{fill(text.rise.sales, { name: e.name })}</p>
      <p class={'rk-risenum t' + to} style={at(540, 150)}><b>{num(borderNeeds(R)[to - 1]!)}</b> <span>{text.rise.over}</span></p>
      <p class="rk-bubble" style={{ ...at(540, 244, 226), '--c': color(lead) } as never}><b>{who(s, lead)}</b>{text.rise.line[to]}</p>
      <button type="button" class="rk-main rk-risego" style={at(756, 390, 212, 56)} onClick={done}>{text.rise.go}</button>
    </div>
  </div>;
}

// ── 화면 ────────────────────────────────────────
const BEADS = [[-36, 186], [16, 186], [62, 150], [124, 156], [-112, 160], [-24, 112], [-152, 186]] as const;
const WORDS = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
const ARC = [[-41, 124], [-22, 146], [0, 200], [22, 146], [41, 124]] as const;
/** 시안의 넷이 선 자리(판 하나) */
const CORNERS = [[462, 26], [470, 384], [70, 366], [84, 70]] as const;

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
  const jacket = e ? jacketOf(albums, e) : ART.jackets[0]!;
  const tier = e ? tierOf(s, R, e) : 0;
  const days = useMemo(() => (e ? albumDays(s, R, e) : []), [e && albumKey(e), s.day, e?.sales]);
  const beads = pickDays(days, BEADS.length);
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
  const drag = useRef<{ x: number; step: number } | null>(null);
  const dragged = useRef(false);
  const mAlbum = moment ? albums.find((a) => albumKey(a) === moment.key) : undefined;

  const chips = <div class="rk-chips" style={{ right: px(24), top: px(16) }}>
    <button type="button" class="rk-chip" data-rk-open="costume" onClick={() => open({ kind: 'costume' })}>{fill(T.costumeChip, { n: counts.costumes })}</button>
    <button type="button" class="rk-chip" data-rk-open="trophy" onClick={() => open({ kind: 'trophy' })}>{fill(T.trophyChip, { n: counts.trophies })}</button>
    <button type="button" class="rk-chip" data-rk-open="show" onClick={() => open({ kind: 'show' })}>{fill(T.showChip, { n: counts.shows })}</button>
  </div>;

  let body: ComponentChildren;
  if (!e) {
    const owned = eligibleProducts(catalog).filter((p) => ownsCostume(s, p.id));
    body = <div class="rk-cv" data-rk-view="empty">
      <Back title={T.title} go={back} />{chips}
      <Disc x={260} y={262} r={170} shares={[]} seed="empty" label={false} cls="rk-blank" />
      <div class="rk-first" style={at(100, 214, 320)}>
        {next !== null ? <><span>{T.firstAlbum}</span><b>{fill(T.daysLater, { n: next })}</b></> : <span>{T.noAlbum}</span>}
      </div>
      <div class="rk-practice" style={at(480, 100, 480)}>
        {next !== null && <p>{T.noAlbum}</p>}
        <h3>{T.practice}</h3>
        <div>{ART.practice.map((a) => <i key={a[0]} style={bg(a, true)} />)}</div>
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
      <Disc x={496} y={610} r={420} shares={shares} seed={albumKey(e)} tier={tier} turn={i * 24} n={150} label={false} cls="rk-big" />
      {Array.from({ length: slots }, (_, n) => n).filter((n) => Math.abs(n - i) <= 2).map((n) => {
        const [a, size] = ARC[n - i + 2]!;
        const x = 496 + 470 * Math.sin((a * Math.PI) / 180) - size / 2, y = 610 - 470 * Math.cos((a * Math.PI) / 180) - size / 2;
        const style = { ...at(x, y, size, size), transform: `rotate(${a}deg)`, '--s': px(size) } as never;
        const album = albums[n];
        if (!album) return <div key="next" class="rk-nextslot" style={style} data-rk-next><span>{T.nextAlbum}<br /><b>{fill(T.daysLater, { n: next! })}</b></span></div>;
        const m = album.kind === 'member';
        const art = jacketOf(albums, album);
        return <button key={albumKey(album)} type="button" class={'rk-cover' + (n === i ? ' on' : '') + (m ? ' solo' : '')} data-album={albumKey(album)} aria-pressed={n === i} aria-label={album.name}
          style={{ ...(style as object), ...bg(art, n !== i, 'auto 114%'), '--c': color(albumShares(s, album)[0]![0]) } as never}
          onClick={() => { if (dragged.current) return; if (n === i) show('disc'); else turnTo(n); }}>
          <b>{album.name}</b>
        </button>;
      })}
      <Back title={T.title} go={back} />{chips}
      <div class="rk-dome" style={at(256, 262, 480, 260)} />
      <h2 class="rk-name" style={at(266, 278, 460)}>{e.name}</h2>
      <p class="rk-stats" style={at(266, 326, 460)} data-rk-stats>{[
        e.kind === 'member' ? fill(T.solo, { name: who(s, e.credit ?? '') }) : e.win ? fill(T.rank, { n: 1 }) : e.bestRank != null ? fill(T.rank, { n: e.bestRank }) : fill(T.released, { n: e.day + 1 }),
        e.sales != null ? fill(T.sales, { n: num(e.sales) }) : '',
      ].filter(Boolean).join(' · ')}</p>
      <button type="button" class="rk-main" style={at(396, 374, 200, 56)} data-rk-take onClick={() => show('disc')}>{T.takeOut}</button>
      {albums.length > 1 && <>
        <button type="button" class="rk-arrow" style={at(148, 366)} aria-label={T.prev} disabled={i === 0} onClick={() => turnTo(i - 1)}>
          <svg viewBox="0 0 64 70" aria-hidden="true"><path d="M56 6A90 90 0 0 0 20 58M20 58l-4-19M20 58l18-9" /></svg></button>
        <button type="button" class="rk-arrow" style={at(780, 366)} aria-label={T.next} disabled={i === albums.length - 1} onClick={() => turnTo(i + 1)}>
          <svg viewBox="0 0 64 70" aria-hidden="true"><path d="M8 6A90 90 0 0 1 44 58M44 58l4-19M44 58l-18-9" /></svg></button>
      </>}
    </div>;
  } else if (view === 'disc') {
    const d = beads[on]!;
    const scene = d.trophy ? undefined : s.book?.seen.find((x) => x.day === d.day && tutScene(x.id))?.id;
    const [a, rr] = BEADS[on]!;
    const bx = 300 + rr * Math.sin((a * Math.PI) / 180), by = 238 - rr * Math.cos((a * Math.PI) / 180);
    body = <div class="rk-cv" data-rk-view="disc">
      <Disc x={300} y={238} r={220} shares={shares} seed={albumKey(e)} jacket={jacket} tier={tier} />
      <Back title={e.name} go={back} />
      {shares.slice(0, 4).map(([id], n) => <Face key={id} id={id} x={CORNERS[n]![0]} y={CORNERS[n]![1]} size={50} />)}
      <svg class="rk-line" viewBox="0 0 993 459" aria-hidden="true"><path d={`M${bx} ${by}L566 ${Math.max(70, Math.min(270, by))}`} /></svg>
      {beads.map((day, n) => {
        const [ang, rad] = BEADS[n]!;
        const x = 300 + rad * Math.sin((ang * Math.PI) / 180), y = 238 - rad * Math.cos((ang * Math.PI) / 180);
        return <button key={day.day + day.kind} type="button" class={'rk-bead' + (n === on ? ' on' : '')} style={{ left: px(x), top: px(y) }} data-day={day.day} data-kind={day.kind}
          aria-pressed={n === on} aria-label={`DAY ${day.day + 1} · ${dayTitle(day)}`} onClick={() => pickBead(n)}><i style={bg(dayArt(day, jacket, n), true)} /></button>;
      })}
      <div class="rk-photo" style={{ ...at(566, 62, 386, 216), ...bg(dayArt(d, jacket, on)) }} data-rk-photo={d.kind}>
        <p><small>DAY {d.day + 1}</small><b>{dayTitle(d)}</b></p>
      </div>
      {(d.kind === 'win' || d.kind === 'award') && <span class="rk-cupat" style={at(858, 150)}><Trophy h={120} /></span>}
      <button type="button" class="rk-chip rk-tracks" style={{ right: px(40), top: px(6) }} data-rk-open="tracks" onClick={() => open({ kind: 'tracks' })}>{T.tracksChip}</button>
      <h3 class="rk-lights" style={at(560, 292, 420)}>{T.lights}</h3>
      <p class="rk-lab" style={at(560, 328, 400)}>{beads.length > 1 ? fill(T.pickMany, { n: WORDS[beads.length] ?? beads.length }) : T.pickOne}</p>
      {(d.trophy || scene) && <button type="button" class="rk-main" style={at(560, 372, 200, 56)} data-rk-goday
        onClick={() => (d.trophy ? open({ kind: 'trophy', open: d.trophy }) : replayScene(scene!))}>{T.goDay}</button>}
      <button type="button" class="rk-chip" style={at(d.trophy || scene ? 776 : 560, 378)} data-rk-opendisc onClick={() => show('open')}>{T.openDisc}</button>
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
    const sign = days.find((d) => d.kind === 'fansign');
    const thumbs = [...days.filter((d) => d.kind !== 'release' && d.kind !== 'fansign').slice(-3)];
    if (!thumbs.length) thumbs.push(days[0]!);
    const plan = s.concert?.plan;
    const canWear = item && plan && ownsCostume(s, item.id);
    // 시안 자리: 왼위 · 오른위 · 오른아래 · 왼아래
    const corner = [0, 1, 3, 2];
    body = <div class="rk-cv" data-rk-view="open">
      <Disc x={300} y={232} r={220} shares={shares} seed={albumKey(e)} tier={tier} label={ids.length < 2} jacket={jacket} n={0} />
      {ids.length > 1 && ids.map((m, n) => {
        const q = corner[n]!;
        return <button key={m} type="button" class={`rk-quad q${q}` + (n === who4 ? ' on' : '')} data-quad={m} aria-pressed={n === who4} aria-label={who(s, m)}
          style={{ ...at(q % 2 ? 304 : 94, q < 2 ? 26 : 236, 202, 202), ...bg(ART.stage[m] ?? ART.stage._!, false, 'auto 150%'), '--c': color(m) } as never} onClick={() => pickMember(n)} />;
      })}
      {!!got.length && <button type="button" class="rk-center" style={at(246, 178, 108, 108)} aria-label={text.open.got} onClick={() => open({ kind: 'trophy', open: got[0]!.id })}><Trophy h={92} /></button>}
      <Back title="" go={back} />
      <p class="rk-lab" style={at(574, 40, 290)}>{fill(text.open.wore, { name: e.name })}</p>
      <h2 class="rk-costume" style={at(572, 68, 400)} data-rk-costume>{item ? item.name || item.id : text.open.basic}</h2>
      {e.kind !== 'member' && <p class="rk-lab" style={at(574, 128, 390)}>{fill(text.open.sub, { name: who(s, id), n: stages + wears.filter((w) => w.stage === 'concert').length })}</p>}
      {thumbs.map((d, n) => <button key={d.day + d.kind} type="button" class="rk-thumb" style={{ ...at(574 + n * 124, 176, 114, 84), ...bg(dayArt(d, jacket, days.indexOf(d)), true) }}
        aria-label={`DAY ${d.day + 1} · ${dayTitle(d)}`} onClick={() => { pickBead(Math.max(0, beads.findIndex((b) => b.day === d.day && b.kind === d.kind))); show('disc'); }} />)}
      {signs > 0 && <div class="rk-ticket" style={at(574, 276, 190, 90)}><small>{text.open.sign}</small><b>{fill(text.open.signCount, { n: signs })}</b>{sign && <em>D+{sign.day - e.day}</em>}</div>}
      {!!got.length && <button type="button" class="rk-memo" style={at(signs > 0 ? 782 : 574, 278, 190, 90)} data-rk-got onClick={() => open({ kind: 'trophy', open: got[0]!.id })}>
        <small>{text.open.got}</small><b>{PRIZES[got[0]!.kind]}{got.length > 1 ? ` +${got.length - 1}` : ''}</b></button>}
      {canWear && <button type="button" class="rk-main" style={at(574, 384, 376, 52)} data-rk-wear disabled={plan.costume === item.id}
        onClick={() => run((x) => { if (x.concert?.plan && ownsCostume(x, item.id)) x.concert.plan.costume = item.id; })}>{plan.costume === item.id ? text.open.wearing : text.open.wearNext}</button>}
      <button type="button" class="rk-chip rk-tracks" style={{ right: px(24), top: px(6) }} data-rk-open="tracks" onClick={() => open({ kind: 'tracks' })}>{T.tracksChip}</button>
    </div>;
  }

  return createPortal(
    <div class={'rk' + (hidden ? ' rk-off' : '')} role="dialog" aria-modal="true" aria-label={T.title}>
      <div class="rk-in">
        {moment?.kind === 'born' && mAlbum ? <Born key={moment.key} s={s} e={mAlbum} jacket={jacketOf(albums, mAlbum)} done={endMoment} />
          : moment?.kind === 'rise' && mAlbum ? <Rise s={s} e={mAlbum} jacket={jacketOf(albums, mAlbum)} from={moment.from} to={moment.to} done={endMoment} />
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
