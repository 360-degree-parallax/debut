import { extend } from './registry.mjs'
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
  for (const d of ['config', 'studio', 'data', 'public/activity-cards'])
    mkdirSync(join(dir, d), { recursive: true })
  for (const file of [
    'config/rules',
    'config/studio-addresses',
    'config/studio-live',
    'studio/library',
    'data/songs',
    'data/costume-products',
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

import { approve, library, images } from './library.mjs'
const options = fields.find((f) => f.type === 'asset').options
const song = {
  id: 'studio-sample',
  kind: 'song',
  title: '샘플',
  line: '시험용',
  template: 'station',
  art: options[0],
  artRevised: options[1],
}
const outfit = {
  id: 'studio-shirt',
  kind: 'product',
  member: 'T01',
  setId: 'trial',
  price: 3000,
  art: options[1],
  name: '시험 상의',
}
const register = (r) => ({ id: 'item/' + r.id, before: null, after: r })

test('곡과 상품을 등록·재조회하고 복구해도 공개 목록은 유지된다', (t) => {
  const dir = fixture(t)
  const draft = bundle(register(song), register(outfit))
  const undo = commit(dir, draft, noop)
  assert.deepEqual(library(dir).items[song.id], song)
  assert.deepEqual(library(dir).items[outfit.id], outfit)
  assert.deepEqual(library(dir).live, {})
  assert.equal(plan(dir, draft).writes.length, 0)
  commit(dir, undo, noop)
  assert.deepEqual(library(dir).items, {})
})
test('중복 ID·잘못된 멤버·음수 가격·승인 플래그 주입·미등록 데모를 차단한다', (t) => {
  const dir = fixture(t)
  for (const row of [
    { ...song, template: 'missing' },
    { ...song, id: '../path' },
    { ...outfit, approved: true },
    { ...outfit, member: 'unknown' },
    { ...outfit, price: -1 },
    { ...outfit, art: '../img.webp' },
  ])
    assert.throws(() => plan(dir, bundle(register(row))))
  assert.throws(() => plan(dir, bundle(register(song), register(song))))
})
test('상품 승인과 그림 대조 전에는 공개하지 않으며 공개 검증 실패 시 원본을 유지한다', (t) => {
  const dir = fixture(t)
  const undo = commit(dir, bundle(register(outfit)), noop)
  assert.throws(() => approve(dir, outfit.id, '--approved-song', options, noop))
  assert.throws(() =>
    approve(dir, outfit.id, '--approved-art-matched', options, () => {
      throw Error('실패')
    }),
  )
  assert.deepEqual(library(dir).live, {})
  approve(dir, outfit.id, '--approved-art-matched', options, noop)
  assert.equal(library(dir).live[outfit.id].artMatched, true)
  assert.throws(() => commit(dir, undo, noop), /공개한/)
})
test('그림 이름·내용 불일치, 외부 경로와 잘못된 형식을 거부한다', (t) => {
  const dir = fixture(t)
  for (const key of ['activity-cards/studio-fake.webp', '../../fake.webp'])
    assert.throws(() => images(dir, { [key]: 'data:image/webp;base64,Zm9v' }))
  assert.throws(() => images(dir, { bad: 'data:image/svg+xml,<svg/>' }))
})
test('두 사람의 직접 호칭만 변경하고 반대 방향과 단체 호칭을 보존한다', (t) => {
  const dir = fixture(t)
  const id = 'studio-addresses/T01>T02/direct'
  const undo = commit(dir, bundle({ id, before: '', after: '태건 형' }), noop)
  const pairs = JSON.parse(snapshot(dir).raw['studio-addresses'])
  assert.equal(pairs['T01>T02'].direct, '태건 형')
  assert.equal(pairs['T02>T01'].direct, '')
  assert.equal(pairs['T01>T02'].group, '')
  commit(dir, undo, noop)
  assert.equal(snapshot(dir).fields.find((f) => f.id === id).value, '')
})
test('호칭 비중 합계와 지원하지 않는 말높이를 검사한다', (t) => {
  const dir = fixture(t)
  assert.throws(
    () => plan(dir, bundle({ id: 'rules/linkVoice/addressWeights/value/T01/0/w', before: 70, after: 90 })),
    /100%/,
  )
  assert.throws(
    () => plan(dir, bundle({ id: 'rules/linkVoice/toOlder/value/T01>T02', before: '해요', after: 'auto' })),
    /말높이/,
  )
})

test('확장이 기존 편집 경로를 다시 등록할 수 없다', () => {
  const data = { rules: { a: [5] } }
  const existing = [{ file: 'rules', path: ['a', 0], id: 'a' }]
  assert.throws(
    () =>
      extend(game, data, {}, existing, [
        {
          key: 'dup',
          register({ number }) {
            number('rules', ['a', '0'], '중복', '동일 값', 0, 10)
          },
        },
      ]),
    /원본 중복/,
  )
})

test('경제 원본이 있을 때만 편집하고 범위와 순서를 검사한 뒤 소수와 배열을 복구한다', (t) => {
  const dir = fixture(t)
  assert.ok(!snapshot(dir).fields.some((f) => f.extension === 'economy'))
  const path = join(dir, 'config/rules.json')
  const rules = JSON.parse(readFileSync(path, 'utf8'))
  for (const [k, value] of Object.entries({
    debtDaysWarn: 2,
    debtDaysLimitTraining: 5,
    extendedDebtDays: 14,
    trainFeeMult: 1.5,
    extendedFeeMult: 2,
  }))
    rules.pressure[k] = { value }
  writeFileSync(path, JSON.stringify(rules))
  const econ = {
    rates: [1, 1, 1, 1],
    reserves: [0, 0, 0, 0],
    tiers: [0, 10],
    offers: [1, 1, 1],
    weekendChance: [1, 0.5, 0],
    maxJobs: 1,
    minutes: 150,
    purchaseGap: 2,
    reliefGap: 1,
    trip: 1,
    income: [['업무', 60, 1, 2]],
    investments: [],
    weekend: [],
    relief: [],
  }
  writeFileSync(join(dir, 'config/economy.json'), JSON.stringify(econ))
  const { fields, raw } = snapshot(dir)
  const change = (path, after) => {
    const f = fields.find((f) => f.extension === 'economy' && f.path.join('/') === path)
    return { id: f.id, before: f.value, after }
  }
  for (const c of [
    change('tiers/1', 0),
    change('minutes', 30),
    change('income/0/2', 3),
    change('pressure/extendedDebtDays/value', 5),
  ])
    assert.throws(() => plan(dir, bundle(c)), /조건/)
  const undo = commit(
    dir,
    bundle(change('rates/0', 0.55), change('income/0/3', 4), change('pressure/trainFeeMult/value', 1.2)),
    noop,
  )
  const result = JSON.parse(snapshot(dir).raw['config:economy'])
  assert.equal(result.rates[0], 0.55)
  assert.equal(result.income[0][3], 4)
  commit(dir, undo, noop)
  assert.deepEqual(snapshot(dir).raw, raw)
})

test('사건 후속 대응 · 설정을 읽고 방침을 바꾼 뒤 복구한다',t=>{
  const dir=fixture(t)
  assert.ok(!snapshot(dir).fields.some(f=>f.extension==='recovery'))
  copyFileSync(join(game,'config/recovery.json'),join(dir,'config/recovery.json'))
  const {fields,raw}=snapshot(dir)
  const f=fields.find(x=>x.extension==='recovery'&&x.path.join('/')==='policy/conflict/mediate')
  const change=after=>bundle({id:f.id,before:f.value,after})
  assert.throws(()=>plan(dir,change(4)))
  const undo=commit(dir,change(1),noop)
  assert.equal(snapshot(dir).fields.find(x=>x.id===f.id).value,1)
  assert.throws(()=>plan(dir,change(0)))
  commit(dir,undo,noop)
  assert.deepEqual(snapshot(dir).raw,raw)
})
