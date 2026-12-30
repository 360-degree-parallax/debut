import test from 'node:test';
import assert from 'node:assert/strict';
import {AXES,classify,stageOf,validTags} from './app/content-tags.mjs';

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

test('원고와 편집 화면에서 같은 컴백 회상으로 판정',()=>{
  const line='지난번 컴백 회의 때 말했잖아요.';
  const raw=classify({id:'LINK/paper',beats:[{lines:[['',line]]}]});
  assert.deepEqual(raw,classify({id:'LINK/paper',pages:[{list:[{c:'say',text:line}]}]}));
  assert.deepEqual(raw.era,['데뷔 후']);
  assert.ok(raw.arc.includes('회수'));
});

import {apply} from '../event-apply.mjs';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('공유 보정 저장 · 잘못된 변경 거절 · 자동 복원',t=>{
  const root=mkdtempSync(join(tmpdir(),'event-tags-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const tool=join(root,'game/tools/event-tool'), data=join(root,'game/data');
  mkdirSync(tool,{recursive:true});
  mkdirSync(data,{recursive:true});
  const file=join(tool,'content-overrides.json'), input=join(root,'input.json');
  writeFileSync(file,'{}');
  writeFileSync(join(data,'event-db.json'),'{"events":{},"stats":{},"maps":{},"marks":{},"start":{},"lines":{}}');
  writeFileSync(join(data,'event-days.json'),'{"scenes":{}}');
  const send=tags=>{
    writeFileSync(input,JSON.stringify({tags}));
    return apply(root,[input],{event:[]}).failed;
  };
  assert.deepEqual(send({event:{era:'전 기간'}}),[]);
  assert.equal(send({event:{era:'없음'}}).length,1);
  assert.equal(send({other:{era:'전 기간'}}).length,1);
  assert.deepEqual(JSON.parse(readFileSync(file)),{event:{era:'전 기간'}});
  assert.deepEqual(send({event:null}),[]);
  assert.deepEqual(JSON.parse(readFileSync(file)),{});
});

test('공개 활동의 여러 후보보다 확정된 첫 주 기한을 우선한다',()=>{
  const v={id:'FOLLOW/public_fail',cond:{t:'팬 소통 방송 · 쇼케이스 결과가 실패'},beats:[{lines:[['','오늘은 쉬자.']]}]};
  assert.deepEqual(classify({...v,day:[0,6]}).era,['데뷔 전']);
  assert.deepEqual(classify(v).era,['전 기간']);
});

test('이벤트맵 공유 보정의 ID와 분류값이 저장 형식에 맞는다',()=>{
  const rows=JSON.parse(readFileSync(new URL('./content-overrides.json',import.meta.url),'utf8'));
  for(const [id,row] of Object.entries(rows)){
    assert.match(id,/^[\p{L}\d][\p{L}\d+./:_|#-]*$/u);
    assert.ok(validTags(row),id);
  }
});
