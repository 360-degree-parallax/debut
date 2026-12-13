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
