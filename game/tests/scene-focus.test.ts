// 가로 새 장면 그림(scene-focus.ts): 표의 파일이 모두 있고 1216×832이며, 자리 계산이 칸 모양에 맞는지.
import { describe, expect, it } from 'vitest';
import { dayArt, dayKin, dayPair, dayPart, isScene, SCENE_FOCUS, SCENE_H, SCENE_W, scenePos } from '../src/ui/scene-focus';
import { VN_FACE_UP } from '../src/ui/vn-face-up';
import { pictureRatio } from '../src/ui/vn-picture';

const files = import.meta.glob(['../public/art/{bond,story,series,practice,day}/**/*.webp', '../public/first-takes/*.webp', '../public/scene/ceo/ceo-*.webp'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
/** WebP(손실) 머리글의 너비 · 높이 */
function size(path: string): [number, number] {
  const url = files['../public/' + path]!;
  const b = atob(url.slice(url.indexOf(',') + 1, url.indexOf(',') + 41));
  expect(b.slice(12, 16)).toBe('VP8 ');
  const at = (i: number) => (b.charCodeAt(i) | (b.charCodeAt(i + 1) << 8)) & 0x3fff;
  return [at(26), at(28)];
}

describe('새 장면 그림', () => {
  it('표의 929장이 모두 있고 1216×832', () => {
    expect(Object.keys(SCENE_FOCUS)).toHaveLength(929);
    for (const p of Object.keys(SCENE_FOCUS)) expect([p, ...size(p)]).toEqual([p, SCENE_W, SCENE_H]);
  });
  it('첫 장면 그림은 작은 판도 같은 비율', () => {
    for (const id of ['T01', 'T02', 'T03']) expect(size(`first-takes/${id}.sm.webp`)).toEqual([SCENE_W / 2, SCENE_H / 2]);
  });
  it('옛 그림용 위로 올림 값이 새 그림에 남지 않음', () => {
    for (const p of Object.keys(SCENE_FOCUS)) expect(VN_FACE_UP[p.replace(/^art\/(story\/)?/, '').replace(/\.webp$/, '')]).toBeUndefined();
  });
  it('좁은 칸은 가로 자리, 넓은 칸은 위에 맞춤, 다른 그림은 그대로', () => {
    expect(scenePos('art/bond/B01.webp', 2.16)).toBe('50% 0%');
    expect(scenePos('art/story/dorm/H13-2.webp', 1)).toBe('63% 0%');
    expect(scenePos('art/story/bday-T03.webp', 1)).toBe('47% 0%'); // 새 그림은 얼굴이 가운데
    expect(scenePos('art/story/settle-T02.webp', 1.4)).toBe('0% 0%'); // 왼쪽 끝에서 멈춤
    expect(isScene('art/story/w12.webp')).toBe(false);
    expect(scenePos('art/story/w12.webp', 1, '50% 30%')).toBe('50% 30%');
  });
});

describe('월~금 카드의 그림(DEC-419)', () => {
  it('그날 나오는 멤버와 똑같을 때만 그 그림을 씀', () => {
    expect(dayArt('lesson', ['T02'])).toBe('art/day/lesson-T02.webp');
    expect(dayArt('duovideo', ['T03', 'T02'])).toBe('art/day/duovideo-T02-T03.webp'); // 순서는 상관없음
    expect(dayArt('lesson', ['T03', 'T02'])).toBe('art/day/lesson-T02-T03.webp'); // 새 그림(DEC-447)
    expect(dayArt('lesson', ['T02', 'T20'])).toBeUndefined();
    expect(dayArt('lesson', ['T20'])).toBe('art/day/lesson-T20.webp'); // 새 그림(DEC-432)
    expect(dayArt('specialty', ['T03'])).toBe('art/day/specialty-T03.webp'); // 새 그림(DEC-436)
    expect(dayArt('specialty', ['T20'])).toBe('art/day/specialty-T20.webp'); // 새 그림(DEC-442)
    expect(dayArt('dinner', ['T01'])).toBeUndefined();
    expect(dayArt('dinner', [])).toBeUndefined();
  });
  it('넷이 함께하는 날은 팀 안의 몇 사람 그림을 씀', () => {
    expect(dayPart('live', ['T20', 'T01', 'T02', 'T03'])).toBe('art/day/live-T02-T03.webp');
    expect(dayPart('trip', ['T20', 'T01', 'T04'])).toBeUndefined(); // 팀에 없는 사람의 그림은 안 씀
    expect(dayPart('live', ['T20', 'T01', 'T02'])).toBe('art/day/live-T01-T20.webp');
    expect(dayPart('live', ['T20', 'T01', 'T02'], 1)).toBe('art/day/live-T01-T02.webp'); // 그림이 두 장이 됨(DEC-430)
    expect(dayPart('choreo', ['T20', 'T01', 'T02', 'T03'])).toBe('art/day/choreo-T01-T02.webp'); // 새 그림(DEC-436)
    expect(dayPart('joint', ['T20', 'T01', 'T02', 'T03'])).toBe('art/day/joint-T02-T03.webp'); // 칸을 나눈 그림(DEC-441) 대신 둘을 그린 새 그림(DEC-447)
    expect(dayPart('joint', ['T20', 'T01', 'T02'])).toBe('art/day/joint-T01-T20.webp'); // 새 그림(DEC-450)
    expect(dayPart('joint', ['T01', 'T02'])).toBe('art/day/joint-T01-T02.webp'); // 새 그림(DEC-456)
    expect(dayPart('joint', ['T03', 'T20'])).toBe('art/day/joint-T03-T20.webp'); // 새 그림(DEC-457)
    expect(dayPart('joint', ['T02', 'T20'])).toBe('art/day/joint-T02-T20.webp'); // 새 그림(DEC-465)
    expect(dayPart('rehearsal', ['T20', 'T01', 'T02', 'T03'])).toBe('art/day/rehearsal-T01-T03.webp');
    expect(dayPart('rehearsal', ['T20', 'T01', 'T02'])).toBe('art/day/rehearsal-T01-T20.webp'); // 새 그림(DEC-450)
    expect(dayPart('rehearsal', ['T02', 'T20'])).toBe('art/day/rehearsal-T02-T20.webp'); // 새 그림(DEC-467)
    expect(dayPart('open', ['T20', 'T01', 'T02', 'T03'])).toBeUndefined();
    const four = ['T01', 'T02', 'T03', 'T20'];
    expect(dayPart('live', four, 1)).toBe('art/day/live-T01-T03.webp'); // 두 장이면 돌아가며
    expect([4, 5, 6, 7, 8].map((n) => dayPart('trip', four, n)).sort()).toEqual(['art/day/trip-T01-T02.webp', 'art/day/trip-T01-T03.webp', 'art/day/trip-T02-T03.webp', 'art/day/trip-T02-T20.webp', 'art/day/trip-T03-T20.webp']); // 그림이 다섯 장이 됨(DEC-457)
    expect(dayPart('dinner', four)).toBe('art/day/dinner-T03-T20.webp'); // 둘을 그린 그림(DEC-443)
    expect(dayPart('dinner', ['T01', 'T02', 'T03'])).toBe('art/day/dinner-T02-T03.webp'); // 새 그림(DEC-450)
    expect(dayPart('dinner', ['T01', 'T02'])).toBe('art/day/dinner-T01-T02.webp'); // 새 그림(DEC-467)
    expect(dayPart('dinner', ['T01', 'T20'])).toBeUndefined(); // 그려진 사람이 팀에 다 있어야 함
    expect(dayPair('free', four, 1)).toBe('art/day/free-T01-T03.webp');
    expect(dayPair('free', four, 2)).toBeUndefined(); // 한 사람 그림 차례
    expect(dayPair('letter', four, 1)).toBe('art/day/letter-T02-T03.webp'); // 새 그림(DEC-450)
    expect(dayPair('letter', ['T01', 'T02', 'T20'], 1)).toBe('art/day/letter-T01-T02.webp'); // 새 그림(DEC-457)
    expect(dayPair('letter', ['T01', 'T20'], 1)).toBeUndefined(); // 팀 안의 둘을 그린 그림이 없는 일
  });
  it('그림이 없는 날은 비슷한 활동에서 같은 사람들의 그림을 빌린다(DEC-444)', () => {
    const four = ['T20', 'T01', 'T02', 'T03'];
    expect(dayKin('escort', ['T20', 'T01'], four)).toBe('art/day/free-T01-T20.webp');
    expect(dayKin('lesson', ['T03', 'T20'], four)).toBe('art/day/studio-T03-T20.webp');
    expect(dayKin('leave', ['T01'], four)).toBe('art/day/free-T01.webp');
    expect(dayKin('photo', ['T03', 'T20'], four)).toBeUndefined(); // 어울리는 그림이 없으면 다른 사람 그림을 쓰지 않음
    expect(dayKin('rehearsal', four, four)).toBe('art/day/live-T02-T03.webp');
    expect(dayKin('open', ['T04', 'T05', 'T06'], ['T04', 'T05', 'T06'])).toBeUndefined(); // 팀에 없는 사람의 그림은 안 씀
    expect(dayKin('모르는 일', ['T01'], four)).toBeUndefined();
  });
  it('폴더의 그림은 모두 표에 있음', () => {
    for (const p of Object.keys(files).filter(p => p.includes('/art/day/'))) expect(isScene(p.replace('../public/', ''))).toBe(true);
  });
});

describe('VN에서 통째로 보이는 그림(DEC-348)', () => {
  it('장면 그림 · 2:1 원화 · 주말 그림은 비율이 있고, 장소 배경과 작은 사물 칸은 없음', () => {
    expect(pictureRatio('art/bond/B01.webp', 'bond/B01')).toBe(SCENE_W / SCENE_H);
    for (const k of ['w08', 'w12', 'w108', 'w1-01']) expect(pictureRatio(`art/story/${k}.webp`, k)).toBe(2);
    expect(pictureRatio('art/story/w1-09.webp', 'w1-09')).toBe(SCENE_W / SCENE_H); // 새 그림(DEC-392)
    expect(pictureRatio('scene/ceo/ceo-03-cafe.webp', undefined, '03-cafe')).toBe(SCENE_W / SCENE_H); // 새 그림(DEC-388)
    expect(pictureRatio('scene/ceo/old.webp', undefined, '03-cafe')).toBe(2);
    expect(pictureRatio('scene/ceo/ceo-01-phone.webp', undefined, '01-phone')).toBe(SCENE_W / SCENE_H); // 새 그림(DEC-387)
    expect(pictureRatio('weekend/meeting-0.webp', undefined, undefined, 'weekend/meeting-0.webp')).toBe(1.5);
    expect(pictureRatio('art/story/w1-02.webp', 'w1-02')).toBeUndefined();
    expect(pictureRatio('art/story/prop-cue.webp', 'prop-cue')).toBeUndefined();
    expect(pictureRatio('')).toBeUndefined();
  });
  it('주말의 사람 그림은 배경이 아니라 그림 자리로 넘김', () => {
    const src = import.meta.glob('../src/ui/{WeekendRoom,PersonalWeekend}.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.values(src)).toHaveLength(2);
    for (const code of Object.values(src)) expect(code).toMatch(/picture=\{/);
  });
});
