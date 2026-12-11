import { describe, expect, it } from 'vitest';
import { PROFILES, birthdaysOn, checkProfile, profileOf, snsHandle, type MemberProfile } from '../src/core/profile';
import { ROSTER } from '../src/core/setup';

describe('멤버 프로필 사실 값(DEC-092)', () => {
  it('24인 id가 roster-seeds와 같다', () => {
    expect(PROFILES.map((p) => p.id)).toEqual(ROSTER.map((r) => r.id));
  });
  it('넣은 값은 모두 형식 검사를 통과한다', () => {
    expect(PROFILES.flatMap(checkProfile)).toEqual([]);
  });
  it('숨김 값 칸이 섞이지 않는다', () => {
    for (const p of PROFILES) for (const k of ['temper', 'speech', 'potential', 'sense']) expect(k in p).toBe(false);
  });
  it('생일 찾기 · SNS 핸들 · 잘못된 값 잡기', () => {
    const p: MemberProfile = { ...profileOf('T01')!, birthday: '03-14', stageName: 'Jae' };
    expect(checkProfile(p)).toEqual([]);
    expect(snsHandle(p, 'New Moon')).toBe('@newmoon_jae');
    expect(birthdaysOn(3, 14, [])).toEqual([]);
    expect(checkProfile({ ...p, birthday: '13-01' }).length).toBe(1);
    expect(checkProfile({ ...p, likes: ['커피'], dislikes: ['커피'] }).length).toBe(1);
  });
});
