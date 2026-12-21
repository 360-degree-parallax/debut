import { expect, it } from 'vitest';
import { growthTag, practiceRows, skillDetail, practiceMeter } from '../src/ui/practice-result';
const members = [{id:'T03',name:'남도하',skills:{vocal:31.5,dance:45,rap:60.2,stage:75,variety:90,comm:22,allure:56}}];
const changes = [{label:'남도하 래핑',by:0.2,from:60},{label:'남도하 보컬',by:2.4,from:30},{label:'남도하 체력',by:-8}];
it('표시 점수 기준으로 경계를 구분한다', () => {
  expect([0,39,40,219,220].map(v=>growthTag(v).label)).toEqual(['정체','정체','성장','성장','급성장']);
});
it('연습의 최대 성장과 개인 기록을 구별하고 체력에는 태그를 붙이지 않는다',()=>{
  const row = practiceRows('d5:practice_group.routine::q0',members,changes)[0]!;
  expect(row.top.tag?.label).toBe('급성장');
  expect(row.stats[0]?.note).toContain('도하는 헤드폰');
  expect(row.stats[2]?.tag).toBeNull();
  expect(practiceRows('d5:field_shoot.a',members,changes)).toEqual([]);
});
it('수첩과 같은 실력 등급, 표시 단위와 다음 단계',()=>{
  expect([9.9,10,20,35,50,65,80,90,100].map(v=>skillDetail(v).grade)).toEqual(['F','E','D','C','B','A','S','SS','SSS']);
  expect(skillDetail(64.996)).toMatchObject({score:6500,grade:'A',next:'S',target:8000});
  expect(skillDetail(64.994)).toMatchObject({score:6499,grade:'B',next:'A',target:6500});
  expect(skillDetail(56.8)).toMatchObject({score:5680, grade:'B', next:'A',target:6500});
  expect(skillDetail(100)).toMatchObject({grade:'SSS',next:null,target:null,progress:1});
});
it('변화가 없는 실력과 상태를 분리하고 현재 실력을 모두 표시',()=>{
  const row = practiceRows('d5:practice_group.routine::q0',members,changes)[0]!;
  expect(row.skills).toHaveLength(7);
  expect(row.skills.find(x=>x.label==='댄스')).toMatchObject({grade:'C',score:4500,stat:undefined});
  expect(row.skills.find(x=>x.label==='래핑')?.stat?.tag?.label).toBe('정체');
});
it('전체 실력과 이번에 오른 구간은 같은 10000점 기준을 쓴다',()=>{
  expect(practiceMeter(5680,180)).toEqual({start:55,width:56.8,previous:'B'});
  expect(practiceMeter(5020,80).previous).toBe('C');
  expect(practiceMeter(6500,1).previous).toBe('B');
  expect(practiceMeter(6500,0).previous).toBe('A');
  expect(practiceMeter(10000,0)).toEqual({start:100,width:100,previous:'SSS'});
});
