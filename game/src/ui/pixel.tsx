// 픽셀 재질 공통 부품(DEC-259 · DEC-262). 색 · 모서리 · 글꼴은 pixel.css, 점 무늬(4×4 Bayer)와 도트 아이콘은 여기.
// LINK · HOME · TEAM도 이 파일을 다시 씀.

import { memberColor } from './vn-logic';
import { FaceCrop } from './DayParts';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** 4×4 Bayer 문턱값(0~1) */
export const bayer = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;

/** 점 무늬 그림 한 장. 칸 하나 = 점 하나(2px). density(x, y)가 문턱값보다 크면 칠함. 한 번만 만들어 CSS background로 씀. */
export function dotTile(w: number, h: number, color: string, density: (x: number, y: number) => number): string {
  let d = '';
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (density(x, y) <= bayer(x, y)) continue;
      let n = 1;
      while (x + n < w && density(x + n, y) > bayer(x + n, y)) n++;
      d += `M${x} ${y}h${n}v1h-${n}z`;
      x += n - 1;
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w * 2}' height='${h * 2}' viewBox='0 0 ${w} ${h}' shape-rendering='crispEdges'><path fill='${color}' d='${d}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** 도트 아이콘 그림(# = 칠함) */
export const PIXEL_ICONS = {
  note: ['..########.', '.##......#.', '..#.####.#.', '.##......#.', '..#.####.#.', '.##......#.', '..#.###..#.', '.##......#.', '..########.'],
  eye: ['...#####...', '.##.....##.', '#...###...#', '#..##.##..#', '#...###...#', '.##.....##.', '...#####...'],
  menu: ['###########', '...........', '...........', '###########', '...........', '...........', '###########'],
  prev: ['....##', '...##.', '..##..', '.##...', '..##..', '...##.', '....##'],
  log: ['##########', '#........#', '#.######.#', '#........#', '#.######.#', '#........#', '#.####...#', '#........#', '##########'],
  play: ['##.....', '####...', '######.', '#######', '######.', '####...', '##.....'],
  pause: ['##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##'],
  skip: ['#...#....', '##..##...', '###.###..', '########.', '###.###..', '##..##...', '#...#....'],
  home: ['......##....', '.....####...', '....##..##..', '...##....##.', '..##......##', '.##........#', '..#........#', '..#..###...#', '..#..#.#...#', '..#..#.#...#', '..#..#.#...#', '..##########'],
  chat: ['.##########.', '##........##', '#..........#', '#..........#', '#.##.##.##.#', '#.##.##.##.#', '#..........#', '##........##', '.###..#####.', '...#.##.....', '...###......', '...#........'],
  pulse: ['............', '....##......', '....##......', '...####.....', '...#..#.....', '...#..#..##.', '...#..#..##.', '..##..#.####', '###....##..#', '##.....##...', '.......##...', '............'],
  mail: ['............', '############', '##........##', '#.#......#.#', '#..#....#..#', '#...#..#...#', '#....##....#', '#..........#', '#..........#', '#..........#', '############', '............'],
  team: ['...###......', '..#...#.##..', '..#...#...#.', '..#...#...#.', '..#...#...#.', '...###..##..', '............', '.######..##.', '##....##..##', '#......#...#', '#......#...#', '########.###'],
  shop: ['...####...', '..#....#..', '##########', '#........#', '#..#..#..#', '#...##...#', '#........#', '##########'],
  sliders: ['.....##......', '#############', '.....##......', '.............', '..........##.', '#############', '..........##.', '.............', '.##..........', '#############', '.##..........'],
} as const;

export function PixelIcon(p: { name: keyof typeof PIXEL_ICONS; class?: string }) {
  const rows = PIXEL_ICONS[p.name];
  const w = rows[0]!.length, h = rows.length;
  const d = rows.map((row, y) => [...row].map((c, x) => (c === '#' ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('');
  return <svg class={`px-ico ${p.class ?? ''}`} width={w * 2} height={h * 2} viewBox={`0 0 ${w} ${h}`} shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d={d}/></svg>;
}

/** 대사 판의 말하는 이 구분(DEC-262). none = 지문(이름 판 없음, 라일락 테두리) · me = 매니저(라일락 테두리) · person = 멤버 · 이름 있는 사람(민트 테두리). */
export const vnVoice = (line?: { who?: string; name?: string; inner?: boolean }): 'none' | 'me' | 'person' =>
  !line?.name ? 'none' : line.inner || line.who === 'manager' ? 'me' : 'person';

/** 색 번짐 그림이 있는 사람. 그 밖의 사람(대표 · 트레이너…)은 other */
export const GLOWS = ['T01', 'T02', 'T03', 'T20', 'other'] as const;
type Speaker = { who: string; inner?: boolean };
const glowKey = (l: Speaker | undefined) => !l?.who || l.who === 'manager' || l.inner ? null
  : (GLOWS as readonly string[]).includes(l.who) ? l.who : 'other';

/** 지금 줄의 색(DEC-270). 지문 · 매니저는 없음. 같은 사람의 두 대사 사이에 낀 지문 한 줄은 반만 남김 */
export function glowOf(now: Speaker | undefined, before: Speaker[], after: () => Speaker[]): { who: string | null; half?: boolean } {
  const key = glowKey(now);
  if (key || !now || now.who) return { who: key };
  const prev = glowKey(before.at(-1));
  return prev && glowKey(after()[0]) === prev ? { who: prev, half: true } : { who: null };
}

/** 왼쪽 아래에서 번지는 색 다섯 겹. 모두 붙여 둔 채 투명도만 바꿔 겹쳐 넘김(그림도 미리 받음). 다른 화면도 씀 */
export function PxGlow({ who, half, hidden }: { who: string | null; half?: boolean; hidden?: boolean }) {
  return <>{GLOWS.map((id) => <i key={id} class="px-glow" data-who={id} data-on={!hidden && who === id ? (half ? 'half' : 'full') : undefined} aria-hidden="true"/>)}</>;
}

/** SD 얼굴 4인(사용자 확정 도장). 그 밖의 멤버는 그림 얼굴을 같은 칸에 담음 */
const PX_FACES = ['T01', 'T02', 'T03', 'T20'];
/** 칸 바탕: [밝은 쪽, 짙은 쪽]. 태건 칸은 어디서나 녹색 */
const TILES: Record<string, [string, string]> = { T01: ['#5a3bb5', '#33207a'], T02: ['#3fae63', '#14472c'], T03: ['#4c8df0', '#2550a8'], T20: ['#f5a524', '#a8620f'] };
const tileDots = new Map<string, string>();
const tileArt = (dark: string) => tileDots.get(dark) ?? tileDots.set(dark, dotTile(24, 24, dark, (_, y) => (y / 24) * 1.1 - .1)).get(dark)!;

/** 멤버 색 네모 칸에 SD 얼굴. 모든 화면이 같이 씀 */
export function PxFace({ id, on }: { id: string; on?: boolean }) {
  const [c, dk] = TILES[id] ?? [memberColor(id)?.bg ?? '#9b7bf0', '#33207a'];
  return <span class={`px-face${on ? ' on' : ''}`} data-face-of={id} aria-hidden="true">
    <i style={{ backgroundColor: c, backgroundImage: tileArt(dk) }}>{!PX_FACES.includes(id) && <FaceCrop id={id} size={40} />}</i>
    {PX_FACES.includes(id) && <img src={`${import.meta.env.BASE_URL}ui/px-face-${id}.webp`} alt="" />}
  </span>;
}

/** 0~1 값을 칸으로. 걸친 칸은 점으로 섞음 */
export function PxCells({ v, n = 5, w = 5, h = 4, low, tone = 'mint' }: { v: number; n?: number; w?: number; h?: number; low?: boolean; tone?: 'mint' | 'white' }) {
  const vw = n * (w + 1) + 3, vh = h + 4;
  const [fill, hi, lo] = low ? ['#ffb3b3', '#fff', '#d98a8a'] : tone === 'white' ? ['#fff', '#fff', '#c9b8f5'] : ['#bafffc', '#fff', '#7fd6d8'];
  const rect = (x: number, y: number, rw: number, rh: number, c: string) => <rect x={x} y={y} width={rw} height={rh} fill={c} />;
  return <svg class="px-cells" width={vw * 2} height={vh * 2} viewBox={`0 0 ${vw} ${vh}`} shape-rendering="crispEdges" aria-hidden="true">
    {rect(1, 0, vw - 2, vh, '#0d0819')}{rect(0, 1, vw, vh - 2, '#0d0819')}
    {Array.from({ length: n }, (_, k) => {
      const f = Math.max(0, Math.min(1, v * n - k)), x = 2 + k * (w + 1);
      let dots = '';
      if (f > .05 && f < .95) for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) if (f > bayer(a, b)) dots += `M${x + a} ${2 + b}h1v1h-1z`;
      return <g key={k}>{rect(x, 2, w, h, '#463a68')}{f >= .95 ? <>{rect(x, 2, w, h, fill)}{rect(x, 2, w, 1, hi)}{rect(x, h + 1, w, 1, lo)}</> : dots && <path d={dots} fill={fill} />}</g>;
    })}
  </svg>;
}

const GLYPH: Record<string, string[]> = {
  A: ['01110', '11011', '11011', '11111', '11011', '11011', '11011'], B: ['11110', '01011', '01011', '01110', '01011', '01011', '11110'],
  C: ['01111', '11001', '11000', '11000', '11000', '11001', '01111'], D: ['11110', '01011', '01011', '01011', '01011', '01011', '11110'],
  E: ['11111', '01001', '01100', '01110', '01100', '01001', '11111'], F: ['11111', '01001', '01100', '01110', '01100', '01000', '11100'],
  S: ['01111', '11000', '11000', '01110', '00011', '00011', '11110'],
};
const GRADE_C: Record<string, string> = { S: '#ffd66b', A: '#ffc4f0', B: '#dbb6ff', C: '#bafffc', D: '#ffffff', E: '#d5c9ea', F: '#a99cc4' };
/** 점 테두리 칸(13×13 점). c = 테두리, bg = 속 */
const boxPath = (w: number, h: number) => `M2 0h${w - 4}v1h-${w - 4}zM2 ${h - 1}h${w - 4}v1h-${w - 4}zM0 2h1v${h - 4}h-1zM${w - 1} 2h1v${h - 4}h-1zM1 1h1v1h-1zM${w - 2} 1h1v1h-1zM1 ${h - 2}h1v1h-1zM${w - 2} ${h - 2}h1v1h-1z`;
export function PxGrade({ g }: { g: string }) {
  const rows = GLYPH[g[0] ?? ''];
  if (!rows) return <>{g}</>;
  const c = GRADE_C[g[0]!]!;
  const d = rows.map((r, y) => [...r].map((v, x) => (v === '1' ? `M${x + 4} ${y + 3}h1v1h-1z` : '')).join('')).join('');
  return <svg class="px-grade" width="26" height="26" viewBox="0 0 13 13" shape-rendering="crispEdges" role="img" aria-label={g}>
    <path d="M1 0h11v13H1zM0 1h13v11H0z" fill="#0d0819" /><path d="M2 2h9v9H2z" fill="#1b1235" /><path d={boxPath(13, 13) + d} fill={c} />
  </svg>;
}

/** 값 하나를 점 테두리 칸에 쓰고 아래에 다섯 칸 */
export function PxStat({ v, low }: { v: number; low?: boolean }) {
  return <span class={`px-stat${low ? ' low' : ''}`}><em>{v}</em><PxCells v={v / 100} w={3} low={low} /></span>;
}
