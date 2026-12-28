import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { commit, plan, snapshot } from './store.mjs'
import { compare, validate } from './model.mjs'

const game = resolve(import.meta.dirname, '..')
const { fields } = snapshot(game)
const bundle = (...changes) => ({ format: 'studio/v1', base: 'fixture', changes })
const fade = { id: 'bgm/fadeMs', before: 700, after: 900 }
const other = { id: 'rules/company/activityPerMonth/value/신생', before: 400000, after: 410000 }
const noop = () => {}
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'studio-unit-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const d of ['config', 'data', 'public/activity-cards']) mkdirSync(join(dir, d), { recursive: true })
  for (const file of [
    'config/rules',
    'data/event-db',
    'data/bgm',
    'data/relmap',
    'data/team-pair',
    'data/roster-seeds',
    'data/track-names',
    'data/wardrobe',
  ])
    copyFileSync(join(game, file + '.json'), join(dir, file + '.json'))
  for (const name of fields.find((x) => x.type === 'asset').options)
    writeFileSync(join(dir, 'public', name), '')
  return dir
}

test('원본 필드와 경로가 유효하고 고유하다', () => {
  assert.equal(fields.length, new Set(fields.map((f) => f.id)).size)
  for (const f of fields) validate(f, f.value)
})
test('수정·재조회·재적용·복구 후 원본 서식까지 같다', (t) => {
  const dir = fixture(t),
    original = snapshot(dir).raw
  const changes = bundle(fade, other)
  const undo = commit(dir, changes, noop)
  assert.equal(JSON.parse(snapshot(dir).raw.bgm).fadeMs, 900)
  assert.equal(commit(dir, changes, noop).changes.length, 0)
  commit(dir, undo, noop)
  assert.deepEqual(snapshot(dir).raw, original)
})
test('다른 사람이 고친 필드를 포함한 묶음 전체를 보류한다', (t) => {
  const dir = fixture(t),
    original = snapshot(dir).raw
  assert.throws(() => commit(dir, bundle(other, { ...fade, before: 800 }), noop), /충돌/)
  assert.deepEqual(snapshot(dir).raw, original)
})
test('검사 실패 시 이번 수정만 되돌린다', (t) => {
  const dir = fixture(t),
    original = snapshot(dir).raw
  assert.throws(
    () =>
      commit(dir, bundle(fade, other), () => {
        throw Error('검사 실패')
      }),
    /검사 실패/,
  )
  assert.deepEqual(snapshot(dir).raw, original)
})
test('중복·경로 주입·범위 위반·치환 변수 유실을 거부한다', () => {
  assert.throws(() => plan(game, bundle(fade, fade)))
  for (const edit of [
    { id: '../rules.json' },
    { after: 1.5 },
    { after: -10 },
    { after: null },
    { after: '900' },
  ])
    assert.throws(() => plan(game, bundle({ ...fade, ...edit })))
  assert.throws(() =>
    validate(
      fields.find((f) => f.id === 'wardrobe/text/now'),
      '현재 의상',
    ),
  )
})
test('한 쌍의 그림만 교체하며 목록 밖의 경로는 거부한다', (t) => {
  const dir = fixture(t),
    f = fields.find((x) => x.type === 'asset')
  const change = { id: f.id, before: f.value, after: f.options.find((v) => v !== f.value) }
  assert.throws(() => plan(dir, bundle({ ...change, after: '../fake.webp' })))
  commit(dir, bundle(change), noop)
  assert.deepEqual(
    snapshot(dir)
      .fields.filter((x, i) => x.value !== fields[i].value)
      .map((x) => x.id),
    [f.id],
  )
})
test('전략과 시드가 같은 판을 매칭하고 누락·중단·중복을 구분한다', () => {
  const a = { seed: 100, strat: 'care', lastDay: 364, debutDay: null, endBalance: 0, anomalies: [] }
  const b = { ...a, strat: 'train' }
  const c = { ...a, seed: 107 }
  const rows = compare([a, b, c], [{ ...b, lastDay: 45 }, a])
  assert.equal(rows.filter((x) => x.warning).length, 2)
  assert.equal(rows.at(-1).id, 'care / 100')
  assert.throws(() => compare([a, a], [b]), /중복/)
})
test('관계 판정의 기간과 기준을 묶음 단위로 검증한다', () => {
  assert.throws(
    () => plan(game, bundle({ id: 'rules/relations/soulmate/value/mutualDays', before: 3, after: 31 })),
    /기간/,
  )
  assert.throws(
    () => plan(game, bundle({ id: 'rules/relations/hiLo/value/down', before: 45, after: 60 })),
    /하락/,
  )
})
