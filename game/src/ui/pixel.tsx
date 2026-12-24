// 픽셀 재질 공통 부품(DEC-259 · DEC-262). 색 · 모서리 · 글꼴은 pixel.css, 점 무늬(4×4 Bayer)와 도트 아이콘은 여기.
// LINK · HOME · TEAM도 이 파일을 다시 씀.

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
