// 배경음 순수 부분: 상황 → 곡, 없는 곡 대체, 형식 고르기, 크기 보정.
import { describe, expect, it } from 'vitest';
import { clamp01, formatOrder, indexTracks, trackFor } from '../src/ui/bgm';

describe('bgm', () => {
  const have = new Set(['debut-bgm-main']);
  it('곡이 하나뿐이면 모든 상황이 같은 곡(바뀌지 않음)', () => {
    for (const s of ['title', 'home', 'practice', 'night', 'tense'] as const) expect(trackFor(s, have)).toBe('debut-bgm-main');
  });
  it('전용 곡이 있으면 그 곡, 없으면 home, 그것도 없으면 기본 곡', () => {
    expect(trackFor('night', new Set(['night', 'home']))).toBe('night');
    expect(trackFor('night', new Set(['home']))).toBe('home');
    expect(trackFor('tense', new Set(['home', 'debut-bgm-main']))).toBe('home');
  });
  it('곡이 하나도 없으면 null(조용히)', () => {
    expect(trackFor('home', new Set())).toBeNull();
  });
  it('파일 목록을 곡 이름별로 묶음', () => {
    const m = indexTracks(['audio/a.ogg', 'audio/a.mp3', 'audio/bgm/b.MP3', 'audio/x.txt']);
    expect(m.get('a')).toEqual({ ogg: 'audio/a.ogg', mp3: 'audio/a.mp3' });
    expect(m.get('b')).toEqual({ mp3: 'audio/bgm/b.MP3' });
    expect(m.size).toBe(2);
  });
  it('형식: ogg 재생 가능이면 ogg 먼저, 아니면 mp3만', () => {
    const t = { ogg: 'a.ogg', mp3: 'a.mp3' };
    expect(formatOrder(t, true).map((x) => x.fmt)).toEqual(['ogg', 'mp3']);
    expect(formatOrder(t, false).map((x) => x.fmt)).toEqual(['mp3']);
    expect(formatOrder({ ogg: 'a.ogg' }, false)).toEqual([]);
  });
  it('크기는 0~1, 이상한 값은 기본 0.25', () => {
    expect(clamp01(2)).toBe(1);
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(NaN)).toBe(0.25);
  });
});
