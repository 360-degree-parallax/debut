import { describe, expect, it } from 'vitest';
import { CONCEPT_MAX, GIFT_TAGS, PROFILES, birthdaysOn, checkProfile, profileOf, snsHandle, type MemberProfile } from '../src/core/profile';
import { ROSTER } from '../src/core/setup';

describe('멤버 프로필 사실 값(DEC-092)', () => {
  it('24인 id가 roster-seeds와 같다', () => {
    expect(PROFILES.map((p) => p.id)).toEqual(ROSTER.map((r) => r.id));
  });
  it('넣은 값은 모두 형식 검사를 통과한다', () => {
    expect(PROFILES.flatMap(checkProfile)).toEqual([]);
  });
  it('첫 팀 네 명의 키는 결정대로다(DEC-357, 태건 > 승재 > 준희 > 도하)', () => {
    expect(['T01', 'T02', 'T03', 'T20'].map((id) => profileOf(id)!.height)).toEqual([185, 188, 177, 181]);
  });
  it('숨김 값 칸이 섞이지 않는다', () => {
    for (const p of PROFILES) for (const k of ['temper', 'speech', 'potential', 'sense']) expect(k in p).toBe(false);
  });
  it('가안 24인: 생일이 겹치지 않고 취미 · 특기 · 등장 경로가 다 있다', () => {
    expect(new Set(PROFILES.map((p) => p.birthday)).size).toBe(24);
    for (const p of PROFILES) {
      expect(p.hobbies.length).toBeGreaterThan(0);
      expect(p.specialty).not.toBeNull();
      expect(p.origin).not.toBeNull();
    }
    expect(birthdaysOn(3, 14, PROFILES.map((p) => p.id))).toEqual(['T01']);
  });
  it('컨셉 칩: 24인 모두 낱말 2개 · 비지 않음 · 길이 안', () => {
    for (const p of PROFILES) {
      expect(p.concept).toHaveLength(2);
      for (const w of p.concept) { expect(w.trim()).not.toBe(''); expect([...w].length).toBeLessThanOrEqual(CONCEPT_MAX); }
    }
    const p = profileOf('T01')!;
    expect(checkProfile({ ...p, concept: ['', '리더'] }).length).toBe(1);
    expect(checkProfile({ ...p, concept: ['가나다라마바사아자차카', '리더'] }).length).toBe(1);
    expect(checkProfile({ ...p, concept: ['하나'] as unknown as [string, string] }).length).toBe(1);
  });
  it('좋아함 · 싫어함 낱말 목록', () => {
    expect(GIFT_TAGS).toContain('커피');
  });
  it('생일 찾기 · SNS 핸들 · 잘못된 값 잡기', () => {
    const p: MemberProfile = { ...profileOf('T01')!, stageName: 'Jae' };
    expect(checkProfile(p)).toEqual([]);
    expect(snsHandle(p, 'New Moon')).toBe('@newmoon_jae');
    expect(birthdaysOn(3, 14, [])).toEqual([]);
    expect(checkProfile({ ...p, birthday: '13-01' }).length).toBe(1);
    expect(checkProfile({ ...p, likes: ['커피'], dislikes: ['커피'] }).length).toBe(1);
  });
});
