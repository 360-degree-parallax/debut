// 음악방송 1위 화면(07-ideation/first-win): 어떤 그림을 쓰고 어떤 차례로 켜는지. 화면 · DOM 없음(시험 대상).
import ART from '../../data/win-art.json';

export interface WinCard { src: string; w: number; h: number; face: number[]; zoom: number }
export interface WinArt {
  /** 표의 네 사람 그대로인 팀인가(네 사람이 한 장에 든 그림은 이때만) */
  full: boolean;
  /** 4인 그림 파일이 있으면 그 경로 */
  four: string | null;
  /** 왼쪽부터. art가 null이면 화면이 지금 쓰는 반신으로 대신 */
  panels: { id: string; art: WinCard | null }[];
}

const TABLE = ART.members as Record<string, WinCard | undefined>;
const ORDER = Object.keys(ART.members);

export function winArt(ids: string[], has: (path: string) => boolean): WinArt {
  const at = (id: string) => (ORDER.includes(id) ? ORDER.indexOf(id) : ORDER.length);
  const full = ids.length === ORDER.length && ORDER.every((id) => ids.includes(id));
  return {
    full,
    four: full && has(ART.four.src) ? ART.four.src : null,
    panels: [...ids].sort((a, b) => at(a) - at(b)).map((id) => {
      const art = TABLE[id];
      return { id, art: art && has(art.src) ? art : null };
    }),
  };
}

/** 한 박자. ms = 다음 박자까지(마지막은 0), lit = 켜진 칸 수 */
export interface WinBeat { ms: number; dark: boolean; lit: number; word: boolean; done: boolean }
export const WIN_MS = { dark: 400, face: 450, word: 600, guard: 300 } as const;

/** 어둠 → 얼굴(첫 1위는 한 명씩, 다음부터는 한꺼번에) → 글자 → 나머지. */
export function winBeats(first: boolean, n: number): WinBeat[] {
  const beat = (ms: number, lit: number, more: Partial<WinBeat> = {}): WinBeat => ({ ms, lit, dark: false, word: false, done: false, ...more });
  const lits = first ? Array.from({ length: n }, (_, i) => i + 1) : [n];
  return [
    beat(WIN_MS.dark, 0, { dark: true }),
    ...lits.map((lit) => beat(WIN_MS.face, lit)),
    beat(WIN_MS.word, n, { word: true }),
    beat(0, n, { word: true, done: true }),
  ];
}
