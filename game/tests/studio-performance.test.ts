import {expect,it} from 'vitest';
import {hasArt} from '../src/art';
import {performance,performanceNames,performancePath,watchingPractice,type Performance} from '../src/ui/studioPerformance';

for(const id of ['T01','T02','T03','T20']) it(id+' 일정별 시트 6종',()=>{
  for(const move of Object.keys(performanceNames) as Performance[])
    expect(hasArt(performancePath(id,move))).toBe(true);
});
it('개인 연습, 외부 레슨, 촬영과 휴식 분리',()=>{
  expect(performance('train_solo','vocal')).toBe('vocal');
  expect(performance('train_solo','vocal',false,true)).toBe('recording');
  expect(performance('lesson_ext','vocal',false,true)).toBe('vocal');
  for(const task of ['lesson_ext','train_solo']){
    expect(performance(task,'rap')).toBe('rap');
    expect(performance(task,'dance')).toBeUndefined();
  }
  expect(performance('train_variety','camera')).toBe('shoot');
  expect(performance('field_shoot','tight')).toBe('shoot');
  expect(performance('field_escort','route')).toBeUndefined();
  expect(performance('pr_monitor','deep')).toBeUndefined();
  expect(performance('care_talk','listen')).toBeUndefined();
  expect(performance('rest_dorm','dorm')).toBe('rest');
  expect(performance('train_team4','order',true)).toBe('monitor');
});
it('첫날 재생 구간은 선택에 따라 다르고 음악을 틀 때 함께 끝난다',()=>{
  expect(watchingPractice(246,'yes')).toBe(false);
  expect(watchingPractice(245,'no')).toBe(false);
  expect(watchingPractice(246,'no')).toBe(true);
  expect(watchingPractice(257)).toBe(false);
  for(const key of ['yes','no']){
    expect(watchingPractice(257,key)).toBe(true);
    expect(watchingPractice(278,key)).toBe(true);
    expect(watchingPractice(279,key)).toBe(false);
  }
});
