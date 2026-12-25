// 가로 새 장면 그림(1216×832)과, 화면 모양이 달라 잘릴 때 남길 자리. 새 장면 그림을 넣으면 여기 한 줄을 더한다.
// 값 = 잘리면 안 되는 것(얼굴 + 그 장면의 소품)의 가로 가운데(그림 너비에 대한 0~1). 세로는 머리가 위에 있어 늘 위에 맞춘다.
export const SCENE_W = 1216, SCENE_H = 832;
export const SCENE_RATIO = `${SCENE_W} / ${SCENE_H}`;

const bond = (k: string) => `art/bond/${k}.webp`, story = (k: string) => `art/story/${k}.webp`;
// 첫 장면 그림(first-takes)
const take = (id: string) => `first-takes/${id}.webp`;
export const SCENE_FOCUS: Readonly<Record<string, number>> = {
  [take('T01')]: .50, [take('T02')]: .42, [take('T03')]: .47, [take('T20')]: .50,
  [bond('B01')]: .50, [bond('B02')]: .42, [bond('B04')]: .49, [bond('B05')]: .50, [bond('B06')]: .47, [bond('B07')]: .42, [bond('B08')]: .52,
  [bond('B09')]: .55, [bond('B12')]: .50, [bond('B13')]: .55, [bond('B17-T01')]: .46, [bond('B17-T02')]: .40, [bond('B17-T03')]: .43, [bond('B18-T02')]: .52, [bond('B18-T03')]: .50,
  [story('bday-T01')]: .50, [story('bday-T03')]: .49, [story('bday-T20')]: .50,
  [story('settle-T01')]: .50, [story('settle-T02')]: .36, [story('settle-T03')]: .48,
  [story('paid-T02')]: .48, [story('paid-T03')]: .47,
  [story('T01-0')]: .48, [story('T20-0')]: .47, [story('w17')]: .45,
  [story('dorm/H04-1')]: .52, [story('dorm/H07-2')]: .50, [story('dorm/H13-0')]: .51, [story('dorm/H19-2')]: .55,
  [story('week2/song-1')]: .48, [story('week2/song-2')]: .46, [story('week2/rest-2')]: .50, [story('week2/video-1')]: .50,
  [bond('B03')]: .42, [bond('B10')]: .49, [bond('B11')]: .50, [bond('B14')]: .48, [bond('B15')]: .50, [bond('B16-drinks')]: .50, [bond('B16-water')]: .60,
  [bond('B18-T01')]: .48, [bond('B18-T20')]: .49,
  [story('bday-T02')]: .50, [story('paid-T01')]: .50, [story('paid-T20')]: .50, [story('settle-T20')]: .42,
  [story('T02-0')]: .46, [story('T02-1')]: .49, [story('T03-0')]: .50, [story('T03-1')]: .51, [story('T20-1')]: .50, [story('w34')]: .52,
  [story('dorm/H13-1')]: .43, [story('dorm/W16-2')]: .50, [story('week2/rest-1')]: .45, [story('week2/field-2')]: .45,
  [story('dorm/H13-2')]: .54, [story('week2/field-1')]: .47, [story('exit-stay-T02')]: .50, [story('exit-T01')]: .48, [story('exit-T02')]: .48, [story('exit-T03')]: .47, [story('w88')]: .44,
  [story('debut')]: .42, [story('monthly-retry')]: .55, [story('week2/video-2')]: .47, [story('w03-cover')]: .48, [story('w08-stage')]: .52,
};

export const isScene = (path: string | null | undefined): boolean => !!path && Object.prototype.hasOwnProperty.call(SCENE_FOCUS, path);

/**
 * object-position · background-position 값. frame = 그림을 담는 칸의 가로 / 세로(cover로 채울 때).
 * 새 장면 그림이 아니면 fallback을 그대로 돌려줌.
 */
export function scenePos(path: string | null | undefined, frame: number, fallback = '50% 50%'): string {
  if (!isScene(path)) return fallback;
  const seen = frame / (SCENE_W / SCENE_H); // 보이는 너비의 비율
  if (seen >= 1) return '50% 0%';
  const at = Math.min(1, Math.max(0, (SCENE_FOCUS[path!]! - seen / 2) / (1 - seen)));
  return `${Math.round(at * 100)}% 0%`;
}
