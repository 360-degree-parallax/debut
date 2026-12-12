import { describe, expect, it } from 'vitest';
import { skillGrade } from '../src/core/grade';

const E = { S: 90, A: 75, B: 60, C: 45 };

describe('skillGrade', () => {
  it('경계값 이상이 그 등급', () => {
    expect(skillGrade(100, E)).toBe('S');
    expect(skillGrade(90, E)).toBe('S');
    expect(skillGrade(89.9, E)).toBe('A');
    expect(skillGrade(75, E)).toBe('A');
    expect(skillGrade(60, E)).toBe('B');
    expect(skillGrade(45, E)).toBe('C');
    expect(skillGrade(44.9, E)).toBe('D');
    expect(skillGrade(0, E)).toBe('D');
  });
});
