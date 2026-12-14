import { describe, expect, it } from 'vitest';
import { commonExpr, expressionFile, illustFor } from '../src/ui/illust';

const P = 'roster/pixel/member-bust/';
describe('일러스트 표정 이름표', () => {
  it('얼굴 기분 → 공통 이름표', () => {
    expect(commonExpr('flat')).toBe('neutral');
    expect(commonExpr('cry')).toBe('down');
    expect(commonExpr('serious')).toBe('stern');
    expect(commonExpr('focus')).toBe('focus');
  });
  it('모르는 표정은 neutral', () => {
    expect(commonExpr('weird')).toBe('neutral');
    expect(commonExpr(undefined)).toBe('neutral');
    expect(expressionFile('T01', 'weird')).toBe('neutral');
  });
  it('사람별 파일 이름', () => {
    expect(expressionFile('T01', 'focus')).toBe('focus');
    expect(expressionFile('T03', 'down')).toBe('down');
    expect(expressionFile('T20', 'smile')).toBe('grin');
    expect(expressionFile('T20', 'ok')).toBe('grin');
    expect(expressionFile('ceo', 'ok')).toBe('smile');
    expect(expressionFile('T02', 'surprise')).toBe('neutral'); // 이름표에 없는 칸 → neutral
  });
  it('일러스트 없는 사람은 null', () => {
    expect(expressionFile('T05', 'smile')).toBeNull();
    expect(illustFor('T05', 'smile', () => true)).toBeNull();
  });
  it('파일이 목록에 없으면 null, 표정 파일만 없으면 neutral로', () => {
    expect(illustFor('T01', 'smile', () => false)).toBeNull();
    const only = new Set([`${P}T01/neutral.webp`]);
    expect(illustFor('T01', 'focus', (p) => only.has(p))).toBe(`${P}T01/neutral.webp`);
    const both = new Set([`${P}T01/neutral.webp`, `${P}T01/focus.webp`]);
    expect(illustFor('T01', 'focus', (p) => both.has(p))).toBe(`${P}T01/focus.webp`);
  });
});
