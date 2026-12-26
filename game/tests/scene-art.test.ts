import { expect, it } from 'vitest';
import { STILLS, sceneArt } from '../src/ui/scene-art';
import { dialogueCut, evaluationCut, storyPath } from '../src/ui/StoryArt';
import { weekTwoCut } from '../src/ui/WeekTwoArt';
import { Still } from '../src/ui/StoryStill';
import { galleryDef } from '../src/ui/gallery-defs';

// 두 명 이상 장면 원화 25장(DEC-306). 새 그림이 들어온 장은 data/scene-stand.json의 stills와 여기에서 함께 지운다.
const story = (names: string) => names.split(' ').map(storyPath);
const GROUP = [
  'art/bond/B17-T20.webp',
  ...story('monthly-close-pass monthly-great monthly-pass'),
  ...story('dorm/H04-2 dorm/H17-0 dorm/H17-1 dorm/H19-1 dorm/W16-1'),
  ...story('pair-01-03 pair-01-20 pair-02-20 pair-03-20'),
  ...story('w1-01 w1-02 w1-10-vn w1-10 w1-11 w1-16 w104 w108 w13 weekly-great weekly-pass weekly-retry'),
];
const files = import.meta.glob('../public/art/**/*.webp', { query: '?url' });
const team = ['T01', 'T02', 'T03', 'T20'];

it('여러 명 장면 25장은 모두 새 멤버 그림과 짝이고 원본도 남아 있음', () => {
  expect(GROUP).toHaveLength(25);
  expect(Object.keys(STILLS).sort()).toEqual([...GROUP].sort());
  for (const p of GROUP) for (const q of [p, sceneArt(p)]) expect(files['../public/' + q], q).toBeDefined();
  expect(sceneArt(storyPath('pair-01-03'))).toBe('art/stand/sq-01-03.webp');
});

it('여러 명 장면의 큐는 새 멤버 그림으로 풀림', () => {
  const call = dialogueCut('d1.call-b', '진태건이 옆으로 비켜서자 그 뒤에 서 있던 세 사람이 한눈에 들어왔다.')!;
  const two = weekTwoCut('group-video', '나머지 셋은 아직 춤을 추고 있었다.', team)!;
  for (const key of [call, evaluationCut(team, false, true, true)!])
    expect(sceneArt(storyPath(key)), key).toMatch(/^art\/stand\//);
  expect((Still({ src: storyPath('w1-02') }) as { props: { src: string } }).props.src).toContain('art/stand/');
  // 새로 그린 장면(2026-12-24 · DEC-366)은 원래 경로의 새 그림
  expect(two).toBe('week2/video-2');
  const late = evaluationCut(team, true, false, false)!; // 데뷔 연기: 한 사람 그림(DEC-374)
  expect(late).toBe('delay');
  for (const k of [two, late, 'debut', 'monthly-retry', 'extend', 'w10', 'w1-09', 'w88', 'dorm/H04-0', 'dorm/H19-0', 'dorm/W16-0', 'pair-01-02', 'pair-02-03']) expect(sceneArt(storyPath(k))).toBe(storyPath(k));
});

it('한 명 장면은 원본 그대로', () => {
  const one = weekTwoCut('group-video', '방금 찍은 걸 보던 안준희가 내 쪽으로 휴대폰을 기울였다.', team)!;
  for (const p of [storyPath(one), storyPath('bday-T01'), storyPath('dorm/H04-1'), storyPath('dorm/H07-2'), 'art/bond/B17-T01.webp', 'first-takes/T20.webp'])
    expect(sceneArt(p), p).toBe(p);
});

it('갤러리 같은 조작 화면은 원본을 씀', () => {
  expect(galleryDef('firstweek:photo')!.image).toBe('art/story/monthly-great.webp');
  expect(galleryDef('bond:B17-T20')!.image).toBe('art/bond/B17-T20.webp');
});
