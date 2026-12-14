import { expect, it } from 'vitest';
import { growthTag, practiceRows } from '../src/ui/practice-result';
const members = [{id:'T03',name:'남도하'}];
const changes = [{label:'남도하 래핑',by:0.2,from:60},{label:'남도하 보컬',by:1.5,from:30},{label:'남도하 체력',by:-8}];
it('표시 점수 기준으로 경계를 구분한다', () => {
  expect([0,3,4,14,15].map(v=>growthTag(v).label)).toEqual(['정체','정체','성장','성장','급성장']);
});
it('연습의 최대 성장과 개인 기록을 구별하고 체력에는 태그를 붙이지 않는다',()=>{
  const row = practiceRows('d5:practice_group.routine::q0',members,changes)[0]!;
  expect(row.top.tag?.label).toBe('급성장');
  expect(row.stats[0]?.note).toContain('도하는 헤드폰');
  expect(row.stats[2]?.tag).toBeNull();
  expect(practiceRows('d5:field_shoot.a',members,changes)).toEqual([]);
});
