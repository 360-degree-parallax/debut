import test from 'node:test';
import assert from 'node:assert/strict';
import {AXES,classify,stageOf} from './app/content-tags.mjs';

test('기존 여섯 축과 미분류',()=>{
  assert.deepEqual(AXES.map(a=>a.values.length-1),[4,6,4,8,5,7]);
  assert.ok(Object.values(classify({id:'new'})).every(tags=>tags[0]==='미분류'));
});
test('실제 데뷔 기준과 예상 주차 경계',()=>{
  assert.deepEqual([12,13,24,25,52,53,84,85].map(stageOf),
    ['연습생','데뷔 초','데뷔 초','신인 활동기','신인 활동기','성장기','성장기','도약기']);
  assert.deepEqual(classify({id:'e.delay',when:'평가가 미뤄진 뒤',day:[94,94]}).era,['데뷔 전']);
  assert.deepEqual(classify({id:'e.x',when:'데뷔 84일 뒤부터'}).career,['신인 활동기']);
  assert.deepEqual(classify({id:'e.x',day:[90,92]}).era,['미분류']);
});
test('시기별 분기와 전 기간을 구분하고 복수 계기를 보존',()=>{
  const before={from:{ev:'EVAL/debut',beat:'pass'},not:true},after={...before,not:false};
  const tags=classify({id:'event',pages:[{cond:before},{cond:after}],when:'생일',title:'체력 저하로 무대 실수'});
  assert.deepEqual(tags.era,['시기별 분기']);
  assert.deepEqual(tags.expiry,['기념']);
  assert.ok(tags.arc.includes('성장 변주'));
  assert.ok(tags.cause.includes('상태 연계')&&tags.cause.includes('실패 연계'));
  assert.deepEqual(classify({id:'DAILY/P2',when:'아무 날에나 내가 먼저'}).era,['전 기간']);
  assert.deepEqual(classify({id:'e.any',cond:{any:[before,{t:'그 외'}]}}).era,['미분류']);
});
test('기한·이월·재발생과 후속',()=>{
  const tags=classify({id:'INC/x',when:'3시간 안에 답 · 다시 오기까지 8일',cond:{from:{ev:'a'}}});
  assert.deepEqual(tags.replay,['일정 기간 후 재발생']);
  assert.deepEqual(tags.expiry,['한정']);
  assert.ok(tags.arc.includes('회수'));
  assert.deepEqual(classify({id:'e.y',when:'이월'}).expiry,['이월']);
});
