import { describe, expect, it } from 'vitest';
import { bodyIdlePath, bodySize, bodyStillPath, clampBodyScale } from '../src/ui/bodyPath';

describe('전신 도트 도우미', () => {
  it('경로', () => {
    expect(bodyStillPath('T07')).toBe('roster/pixel/fullbody/T07.webp');
    expect(bodyIdlePath('roster/pixel/fullbody/T07.webp')).toBe('roster/pixel/fullbody/T07-idle.webp');
  });
  it('배율은 1·2·3 정수만', () => {
    expect(clampBodyScale(2)).toBe(2);
    expect(clampBodyScale(1.4)).toBe(1);
    expect(clampBodyScale(2.6)).toBe(3);
    expect(clampBodyScale(0)).toBe(1);
    expect(clampBodyScale(9)).toBe(3);
    expect(clampBodyScale(NaN)).toBe(1);
    expect(bodySize(2)).toBe(128);
    expect(bodySize(3)).toBe(192);
  });
});

import { bodyMotionPath, practiceCue, studioMotion } from '../src/ui/bodyPath';
import { hasArt } from '../src/art';

describe('첫 팀 활동 모션', () => {
  it('실제 일정과 개별 활동에 맞춰 동작을 고른다', () => {
    expect(studioMotion('dance')).toBe('practice');
    expect(studioMotion('rest')).toBe('rest');
    expect(studioMotion('vocal')).toBe('vocal');
    expect(studioMotion('phone')).toBe('work');
    expect(studioMotion('rest','care_talk')).toBe('talk');
    expect(studioMotion('phone','rel_mediate')).toBe('talk');
    expect(studioMotion('phone','sched_rest')).toBe('rest');
  });
  it('촬영 선택과 응답 시점에만 해당 멤버가 반응한다', () => {
    expect(practiceCue('first',21)).toBe('T01');
    expect(practiceCue('first',38)).toBeUndefined();
    expect(practiceCue('first',62,'no')).toBeUndefined();
    expect(practiceCue('first',62,'yes')).toBe('T20');
    expect(practiceCue('second',13)).toBe('T20');
    expect(practiceCue('camera',34)).toBeUndefined();
    expect(practiceCue('camera',34,'yes')).toBe('T02');
    expect(practiceCue('camera',44,'yes')).toBeUndefined();
  });
  for (const id of ['T01','T02','T03','T20']) it(id+' 전신 정지화와 동작 6종을 빌드에서 찾는다', () => {
    expect(hasArt(bodyStillPath(id))).toBe(true);
    for (const motion of ['idle','practice','rest','work','talk','signature']) {
      expect(hasArt(bodyMotionPath(id,motion))).toBe(true);
    }
  });
});
