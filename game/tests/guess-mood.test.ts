import { describe, expect, it } from 'vitest';
import { guessMood, illustFor } from '../src/ui/illust';

// 대본에 mood가 없을 때 대사로 표정을 짐작(2026-12-13): 거의 모든 줄이 mood 없이 와서 늘 기본 얼굴만 나오던 문제
describe('guessMood', () => {
  it('글로 공통 표정을 고름', () => {
    expect(guessMood('네?')).toBe('surprise');
    expect(guessMood('……어?')).toBe('surprise');
    expect(guessMood('그만하고 자리 잡아.')).toBe('stern');
    expect(guessMood('…….')).toBe('down');
    expect(guessMood('미안해, 내가 늦었지.')).toBe('down');
    expect(guessMood('좋아요!')).toBe('smile');
    expect(guessMood('아 ㅋㅋㅋㅋ')).toBe('smile');
    expect(guessMood('한 번 더 해 보자.')).toBe('focus');
  });
  it('질문 · 평범한 말은 짐작하지 않음', () => {
    expect(guessMood('내일 저만 일찍 오면 안 돼요?')).toBeUndefined();
    expect(guessMood('좋아하시는 장면이 뭐였나 해서.')).toBeUndefined();
    expect(guessMood('오늘 일정 알려 드릴게요.')).toBeUndefined();
    expect(guessMood(undefined)).toBeUndefined();
  });
  it('기분을 짐작해도 승인 기본컷을 유지', () => {
    const has = () => true;
    expect(illustFor('T01', guessMood('네?'), has)).toBe('roster/pixel/vn-1221/T01.png');
    expect(illustFor('T03', guessMood('네?'), has)).toBe('roster/pixel/vn-1221/T03.png');
    expect(illustFor('T02', guessMood('네?'), has)).toBe('roster/pixel/vn-1221/T02.png');
  });
});
