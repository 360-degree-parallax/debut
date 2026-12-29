// TEAM 「지나온 길」 사진 벽(DEC-249)의 배치 계산. 화면 · 상태를 모르는 순수 함수.
// 크기는 993×412 벽을 기준으로 한 값(u). 화면에서는 높이에 맞춰 늘고 줄어든다.
import { isScene, SCENE_W, scenePos } from './scene-focus';
import { halfArt } from './scene-art';

export const WALL_H = 412;
/** 단마다 위 · 아래 높이를 바꿔 줄이 맞아떨어지지 않게 */
const SPLITS: [number, number][] = [[235, 177], [166, 246], [188, 224], [250, 162]];
const NARROW = [238, 188, 224];
export const WIDE_COL = 330;

/** 가로 원화(2:1) */
const WIDE = /art\/(?:stand\/(?:four|wide)-[\w-]+|story\/(?:debut|delay|extend|concept_reveal|eval1_done|first_video|home|rival_debut|header-T\d\d|w\d+|w1-(01|09|10-vn|11)|monthly-(close-pass|great|retry)))\.webp$/;
export const isWide = (image?: string) => !!image && WIDE.test(image);

/** 원본의 긴 쪽이 작은 그림: 1.3배 넘게 키우지 않는다 */
export function naturalWidth(image?: string): number {
  if (!image) return Infinity;
  if (isScene(image)) return SCENE_W;
  if (/\/prop-/.test(image)) return 320;
  if (/\/(pair-|settle-|paid-|ceo-|weekly-|monthly-pass|w1-(02|08|10|16|36)\.)/.test(image)) return 384;
  if (/\/(lf_|mem_|mo_|pr_|T01-1\.|link-live\/(bus|cat|tea))/.test(image)) return 412;
  return isWide(image) ? 552 : 621;
}

/** 얼굴(눈 · 입)이 잘리거나 위 글자에 가리지 않는 자리. 적지 않은 그림은 위에서 25% */
const POS: [RegExp, string][] = [
  [/\/stand\//, '50% 20%'],
  [/T01-1\.|\/(lf_|mem_|mo_|pr_|prop-|ceo-)/, '50% 60%'],
  [/\/w108\./, '76% 40%'], [/\/w68\./, '62% 50%'], [/\/w88\./, '45% 10%'], [/\/w34\./, '32% 30%'], [/\/w17\./, '52% 30%'],
  [/\/w1-(02|16)\./, '50% 60%'], [/\/w1-(08|36)\./, '50% 70%'], [/\/w1-11\./, '45% 35%'], [/\/w1-09\./, '55% 20%'],
  [/\/(debut|delay|extend|monthly-)/, '50% 40%'],
  [/\/T03-1\./, '55% 22%'], [/\/settle-T20\./, '65% 25%'], [/\/pair-01-02\./, '60% 25%'],
];
/** frame = 칸의 가로 / 세로. 새 장면 그림은 scene-focus.ts의 자리를 씀 */
export const artPosition = (image: string, frame = 1) => scenePos(image, frame, POS.find(([re]) => re.test(image))?.[1] ?? '50% 25%');

export interface Cell { i: number; h: number }
export interface Column { w: number; cells: Cell[] }

/** 칸이 셋 이하인 벽: 칸마다 큰 단 하나, 화면 폭 안에 모두 들어오게 줄어듦(road-wall.css .rw-few) */
export const isFew = (n: number) => n <= 3;
/** 벽 칸에 거는 그림. 큰 단이 둘 이상이면 칸이 세로로 길어 2:1 그림의 양끝 멤버가 잘리므로 넷이 모두 드는 네모 그림으로 */
export const wallArt = (image: string, n: number) => (n > 1 && isFew(n) ? halfArt(image) : image);

/** 오래된 것부터 온 칸들을 단으로. 셋 이하면 칸마다 큰 단 하나 */
export function layoutWall(items: readonly { image?: string }[]): Column[] {
  if (isFew(items.length)) return items.map((x, i) => ({ w: isWide(x.image) ? WIDE_COL * (items.length < 3 ? 1.4 : 1) : 250, cells: [{ i, h: WALL_H }] }));
  const out: Column[] = [];
  let narrow = 0;
  for (let i = 0; i < items.length; i += 2) {
    const a = items[i]!, b = items[i + 1];
    const wide = isWide(a.image) || isWide(b?.image);
    let w = wide ? WIDE_COL : NARROW[narrow++ % NARROW.length]!;
    if (!b) { out.push({ w: a.image ? w : NARROW[1]!, cells: [{ i, h: WALL_H }] }); break; }
    let [top, bottom] = SPLITS[out.length % SPLITS.length]!;
    // 가로 원화는 낮은 칸(2:1에 가깝게), 정사각은 높은 칸
    if (isWide(a.image) !== isWide(b.image) && (isWide(a.image) ? top > bottom : bottom > top)) [top, bottom] = [bottom, top];
    // 작은 원화는 좁은 칸
    w = Math.min(w, ...[a, b].map((x) => Math.floor(naturalWidth(x.image) * 1.3)));
    out.push({ w, cells: [{ i, h: top }, { i: i + 1, h: bottom }] });
  }
  return out;
}

/** 옆 칸(바로 앞 둘)과 같은 그림이면 다른 후보를 고름. 같은 넷의 2:1 · 네모 그림은 같은 것으로 봄.
 *  후보도 없으면 그림을 빼고 밑그림(spare)에 제목을 얹음 */
export function spreadImages<T extends { image?: string; others?: string[]; cover?: string }>(items: T[], spare: readonly string[] = []): T[] {
  const used: (string | undefined)[] = [];
  return items.map((x, i) => {
    const near = used.slice(-2);
    const taken = (o: string) => near.includes(halfArt(o));
    const image = x.image && taken(x.image) ? x.others?.find((o) => !taken(o)) ?? (spare.length ? undefined : x.image) : x.image;
    used.push(image && halfArt(image));
    if (x.image && !image) {
      const beside = [items[i - 1]?.cover, items[i + 1]?.cover];
      return { ...x, image, cover: spare.find((c) => !beside.includes(c)) ?? spare[0] };
    }
    return image === x.image ? x : { ...x, image };
  });
}

/** 그 주의 것을 붙일 칸의 주차: 같은 주가 있으면 그 주, 없으면 가장 가까운 앞 주(그것도 없으면 첫 칸) */
export function homeWeek(week: number, spans: readonly { from: number; to: number }[]): number | null {
  if (!spans.length) return null;
  if (spans.some((x) => x.from <= week && week <= x.to)) return week;
  const before = spans.filter((x) => x.to < week);
  return before.length ? Math.max(...before.map((x) => x.to)) : Math.min(...spans.map((x) => x.from));
}
