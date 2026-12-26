// 남긴 사진과 월말 평가의 마지막 장면(DEC-343). 있는 그림(배경 · 네 사람 반신 · 소품)을 한 화면에 세우고 카메라만 움직인다.
// 여기서는 그리기만 한다. 어떤 사진이 있는지 · 무엇을 골랐는지는 core/album.ts · month-eval.ts.
import './snap.css';
import type { AlbumPhoto } from '../core/album';
import { LIGHTS } from '../core/first-week-lights';
import { TEAM } from '../core/seen';
import { geomOf, halfFile } from './member-art';
import { portraitUrl } from './Face';
import { PRACTICE_BG } from './new-art';
import { sceneArt } from './scene-art';

const FIRST = sceneArt(LIGHTS.photo);
const STAGE = 'scene/portrait/monthly-stage.webp', BOOTH = 'scene/portrait/recording-booth.webp', BACK = 'scene/portrait/backstage.webp';
const SHOES = 'art/story/prop-shoes.webp';
const place = (key: string) => (key.startsWith('t20.') ? BOOTH : key === 't01.cut' || key === 'shoot' ? BACK : PRACTICE_BG);

/** 한 사람 자리. x = 얼굴 가운데, head = 머리끝, f = 머리끝~턱 */
interface At { x: number; head: number; f: number }
interface Man extends At { id: string; /** 움직이기 전 자리(없으면 그대로) */ from?: Partial<At>; bow?: boolean; wait?: number }
type Cam = [cx: number, cy: number, zoom: number];
interface Shot { men: Man[]; from: Cam; to: Cam; intro?: string }

const box = (id: string, a: At) => {
  const g = geomOf(id, 'base', 'A0'), k = a.f / (g.chin - g.top);
  return { x: a.x - g.cx * k, y: a.head - g.top * k, w: g.w * k, h: g.h * k };
};
/** 자리 a의 그림을 자리 b로 옮기는 변환 */
const shift = (id: string, a: At, b: At) => {
  const p = box(id, a), q = box(id, b);
  return `translate(${q.x}px,${q.y}px) scale(${b.f / a.f}) translate(${-p.x}px,${-p.y}px)`;
};
function Person({ m }: { m: Man }) {
  const b = box(m.id, m);
  return <g class={`snap-man${m.from ? ' is-move' : ''}${m.bow ? ' is-bow' : ''}`} data-man={m.id}
    style={{ ...(m.from ? { '--from': shift(m.id, m, { ...m, ...m.from }) } : {}), '--wait': `${m.wait ?? 0}ms` } as never}>
    <image href={portraitUrl(halfFile(m.id, 'base', 'A0'))} x={b.x} y={b.y} width={b.w} height={b.h} />
  </g>;
}

// ── 마지막 장면: 1000×462 무대 ──────────────────────────────
const W = 1000, H = 462, X = [155, 385, 615, 845], ROW = { head: 88, f: 112 };
const WIDE: Cam = [W / 2, H / 2, 1];
const near = (x: number, zoom: number, cy = 190): Cam => [x, cy, zoom];

/** 고른 사진이 약속하는 동작. 다른 사람의 자리 · 점수는 바꾸지 않는다 */
function cutShot(p: AlbumPhoto, ids: string[], first: string): Shot {
  const men: Man[] = ids.map((id, i) => ({ id, x: X[i]! + (4 - ids.length) * 115, ...ROW }));
  const of = (id?: string) => men.find((m) => m.id === id) ?? men[0]!;
  const who = of(p.who), mate = p.with && p.with !== p.who ? men.find((m) => m.id === p.with) : undefined;
  const wide = { men, to: WIDE };
  switch (p.key) {
    case 'first': return { ...wide, men: men.map((m) => ({ ...m, bow: true })), from: WIDE, intro: FIRST };
    case 't01.after': return { men, from: WIDE, to: near(who.x, 1.75) };
    case 't01.cut': return { men, from: near(who.x, 1.75), to: near(mate ? (who.x + mate.x) / 2 : who.x, mate ? 1.3 : 1.55) };
    case 't20.look': return { men, from: near(who.x, 2.1, 160), to: near((mate ?? who).x, 2.1, 160) };
    case 't02.eraser': who.from = { f: 82, head: 128 }; who.f = 126; who.head = 70; return { ...wide, from: WIDE };
    case 't02.timer':
      if (mate) { const x = who.x; who.from = { x }; who.x = mate.x; mate.from = { x: mate.x }; mate.x = x; }
      return { ...wide, from: WIDE };
    case 't03.side': return { ...wide, from: near(who.x, 2.1, 160) };
    case 't03.shoes': return { ...wide, from: [W / 2, 300, 1.25], intro: SHOES };
    case 'team': return { ...wide, from: WIDE, men: men.map((m) => ({ ...m, from: { f: 98, head: 112 }, wait: m.id === first ? 0 : 700 })) };
    case 'shoot': return { ...wide, from: near(who.x, 3.2, 150) };
    case 'solo': case 't20.first': return { ...wide, from: near(who.x, 1.9) };
    default: return { ...wide, from: [W / 2, H - H / 2 / .88, .88] }; // 처음부터 끝까지 넷이 화면 안에
  }
}
const move = ([cx, cy, z]: Cam) => `translate(${W / 2}px,${H / 2}px) scale(${z}) translate(${-cx}px,${-cy}px)`;

/** 월말 평가의 마지막 장면. play = 움직임, 아니면 끝 모습 그대로. before = 움직이기 전 모습 */
export function StageCut({ p, ids, first, mode, cls }: { p: AlbumPhoto; ids: string[]; first: string; mode: 'play' | 'still' | 'before'; cls?: string }) {
  const c = cutShot(p, ids, first);
  // 뒤에 선 사람을 가리지 않게 앞으로 나오는 사람을 마지막에 그림
  const men = [...c.men].sort((a, b) => a.f - b.f);
  // meet: 세로로 긴 화면(4:3)에서도 넷이 잘리지 않게. 남는 위쪽은 무대 배경이 이어짐
  return <><svg class={`snap is-${mode} ${cls ?? ''}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax meet" data-cut={p.key} aria-hidden="true">
    <g class="snap-cam" style={{ '--from': move(c.from), '--to': move(c.to) } as never}>
      <image href={portraitUrl(STAGE)} x={-W * .7} y={-H * 1.25} width={W * 2.4} height={H * 2.4} preserveAspectRatio="xMidYMid slice" />
      {men.map((m) => <Person key={m.id} m={m} />)}
    </g>
  </svg>
    {c.intro && mode !== 'still' ? <img class={`snap-intro is-${mode}`} src={portraitUrl(c.intro)} alt="" aria-hidden="true" style={{ objectPosition: c.intro === FIRST ? '50% 0' : '50% 50%' }} /> : null}</>;
}

// ── 사진 한 장: 500×300 ─────────────────────────────────────
const ONE: At[] = [{ x: 250, head: 34, f: 118 }];
const TWO: At[] = [{ x: 160, head: 42, f: 100 }, { x: 345, head: 42, f: 100 }];
const FOUR: At[] = [68, 189, 311, 432].map((x) => ({ x, head: 78, f: 72 }));
export function photoMen(p: AlbumPhoto): string[] {
  if (!p.who || p.key.startsWith('t03.')) return [...TEAM];
  return p.with && ['t20.look', 't01.cut', 't02.timer'].includes(p.key) ? [p.who, p.with] : [p.who];
}
/** 정사각에 가까운 칸: 가운데 300만 보이므로 넷이 그 안에 붙어 선다 */
const NEAR: At[] = [139, 213, 287, 361].map((x) => ({ x, head: 96, f: 54 }));
export function Snap({ p, cls, square }: { p: AlbumPhoto; cls?: string; square?: boolean }) {
  const ids = photoMen(p), at = ids.length === 1 ? ONE : ids.length === 2 ? TWO : square ? NEAR : FOUR;
  return <svg class={`snap ${cls ?? ''}`} viewBox="0 0 500 300" preserveAspectRatio="xMidYMid slice" data-photo={p.key} aria-hidden="true">
    {p.key === 'first'
      ? <image href={portraitUrl(FIRST)} width="500" height="300" preserveAspectRatio="xMidYMin slice" />
      : <><image href={portraitUrl(place(p.key))} width="500" height="300" preserveAspectRatio="xMidYMid slice" />
        {ids.map((id, i) => <Person key={id} m={{ id, ...at[i]! }} />)}</>}
  </svg>;
}
