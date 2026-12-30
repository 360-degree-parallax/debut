import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authoredAnswer, answerEffects, extraError, effectList, originalHits, markKey, moreSeat } from './app/answer-fx.mjs';

test('후속·동문 원고의 line은 편집하고 공통 선 긋기는 제외한다', () => {
  assert.equal(authoredAnswer('FOLLOW/public_botch', 'line'), true);
  assert.equal(authoredAnswer('ALUMNI/T01/link', 'line'), true);
  assert.equal(authoredAnswer('DAILY/D0', 'line'), false);
});

const value = (who = 'T01', stat = 'mental', a = 3) => ({ who, stat, op: '+', a });
test('본편만 main으로 합치고 돌발은 멤버·조합·재요청 대목을 나눈다', () => {
  assert.equal(markKey('TUT/a', 'T01'), 'TUT/a#main');
  for (const beat of ['main', 'T01', 'T01-T02', 'T01|T02', 'T01|T02-again']) {
    assert.equal(markKey('INC/a', beat), 'INC/a#' + beat);
    assert.deepEqual(moreSeat('more|INC/a|' + beat + '|plan|12'), ['INC/a', beat, 'plan', 12]);
  }
});
test('공통값을 물려받아 한 답만 바꾸고 저장 후 지워도 원본과 다른 답은 그대로', () => {
  const main = { fx: { plan: [value()], later: [value('T02')] } };
  const local = { fx: { later: [value('T03')] } };
  const read = (m) => answerEffects('INC/a', 'T01|T02', 'plan', m, main);
  assert.equal(read(local).inherited, true);
  assert.equal(answerEffects('POST/a', 'fit', 'plan', local, main).more, undefined);
  const copy = effectList(local, 'plan', read(local).more);
  copy[0].a = 9;
  assert.equal(main.fx.plan[0].a, 3);
  copy[0] = value('T20', 'stamina', 2.5);
  const saved = JSON.parse(JSON.stringify(local));
  assert.deepEqual(read(saved).more, [value('T20', 'stamina', 2.5)]);
  effectList(saved, 'plan').splice(0, 1);
  assert.equal(read(saved).inherited, true);
  assert.deepEqual(saved.fx.later, [value('T03')]);
});
test('원본의 복합 효과와 중복 경고, 수정 중 자기 자신 제외, 전체 멤버 충돌과 수치 범위', () => {
  const vals = { 복합: [{ stat: 'mental' }, { stat: 'stamina' }] };
  assert.deepEqual(originalHits(['기타', '복합'], vals, 'stamina'), ['복합']);
  assert.deepEqual(originalHits(['복합'], vals, 'rapport'), []);
  assert.equal(extraError([value()], value(), 0), '');
  assert.equal(extraError([value()], value('T02')), '');
  assert.ok(extraError([value()], value('all')));
  assert.ok(extraError([value('all')], value()));
  assert.ok(extraError([value('actor')], value()));
  assert.ok(extraError([value()], value('actor')));
  for (const a of [0, 21, NaN]) assert.ok(extraError([], value('T02', 'mental', a)));
  assert.ok(extraError([], value('manager', 'coach', 6)));
  assert.equal(extraError([], value('manager', 'coach', 5)), '');
});
