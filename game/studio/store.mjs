import {
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
  renameSync,
  unlinkSync,
  existsSync,
} from 'node:fs'
import { resolve } from 'node:path'
import { planLibrary, images, installImages } from './library.mjs'
import { parseExpression } from '@babel/parser'
import { extend } from './registry.mjs'
import { catalog, validate, checkRelations } from './model.mjs'
import { isLocked } from '../tools/event-lock.mjs'

const files = [
  'bgm',
  'relmap',
  'team-pair',
  'roster-seeds',
  'track-names',
  'wardrobe',
  'rules',
  'studio-addresses',
]
const pathFor = (root, key) =>
  key.startsWith('config:')
    ? resolve(root, 'config', key.slice(7) + '.json')
    : resolve(root, ['rules', 'studio-addresses'].includes(key) ? 'config' : 'data', key + '.json')
export function snapshot(root) {
  const raw = {},
    data = {}
  for (const file of files) {
    const path = pathFor(root, file)
    if (realpathSync(path) !== path || isLocked(path)) throw Error('편집할 수 없는 파일 ' + file)
    raw[file] = readFileSync(path, 'utf8')
    data[file] = JSON.parse(raw[file])
  }
  const patch = JSON.parse(readFileSync(pathFor(root, 'event-db'), 'utf8')).patch ?? {}
  data.pictures = readdirSync(resolve(root, 'public/activity-cards'), { withFileTypes: true })
    .filter((f) => f.isFile() && /^[a-z0-9_-]+\.webp$/i.test(f.name))
    .map((f) => 'activity-cards/' + f.name)
    .sort()
  const fields = catalog(data)
  extend(root, data, raw, fields)
  checkRelations(fields, new Map())
  for (const f of fields) {
    const key = f.file + '.json#' + f.path.join('|')
    if (Object.keys(patch).some((k) => k === key || key.startsWith(k + '|')))
      f.locked = '이벤트 맵 덮어쓰기 확인 필요'
  }
  return { fields, raw }
}

// 원본의 줄바꿈, 들여쓰기와 키 순서를 유지한다.
function replaceValues(raw, changes) {
  const tree = parseExpression(raw)
  const edits = changes.map(({ path, after }) => {
    const node = path.reduce((o, key) => {
      if (o.type === 'ArrayExpression') return o.elements[Number(key)]
      const matches = o.properties.filter((p) => p.key.value === key)
      if (matches.length !== 1) throw Error('경로 중복 또는 누락 ' + key)
      return matches[0].value
    }, tree)
    return { ...node, after }
  })
  for (const e of edits.sort((a, b) => b.start - a.start))
    raw = raw.slice(0, e.start) + JSON.stringify(e.after) + raw.slice(e.end)
  JSON.parse(raw)
  return raw
}

export function plan(root, bundle) {
  if (
    bundle?.format !== 'studio/v1' ||
    !Array.isArray(bundle.changes) ||
    !bundle.changes.length ||
    !bundle.base
  )
    throw Error('studio/v1 변경 파일과 기준 버전이 필요합니다')
  const { fields, raw } = snapshot(root)
  const uploads = images(root, bundle.uploads)
  const pictures = fields.find((f) => f.type === 'asset').options
  for (const f of uploads) {
    if (!bundle.changes.some((c) => [c.after, c.after?.art, c.after?.artRevised].includes(f.name)))
      throw Error('미사용 업로드')
    pictures.push(f.name)
  }
  const registrations = planLibrary(
    root,
    bundle.changes.filter((c) => c.id.startsWith('item/')),
    pictures,
  )
  const pending = new Map(),
    seen = new Set()
  for (const { id, before, after } of bundle.changes) {
    if (id.startsWith('item/')) continue
    const f = fields.find((x) => x.id === id)
    if (!f || f.locked || seen.has(id)) throw Error('미지원 · 잠금 · 중복 항목 ' + id)
    seen.add(id)
    validate(f, after)
    validate(f, before)
    if (f.value === after) continue
    if (f.value !== before) throw Error(`충돌 ${id} · 기준 ${before} / 현재 ${f.value} / 수정 ${after}`)
    if (!pending.has(f.file)) pending.set(f.file, [])
    pending.get(f.file).push({ ...f, after })
  }
  checkRelations(fields, new Map(bundle.changes.map((c) => [c.id, c])))
  const writes = [...pending].map(([file, changes]) => ({
    path: pathFor(root, file),
    old: raw[file],
    next: replaceValues(raw[file], changes),
  }))
  writes.push(...registrations.writes)
  const undo = {
    format: bundle.format,
    base: bundle.base,
    changes: [...pending.values()].flat().map((f) => ({ id: f.id, before: f.after, after: f.value })),
  }
  undo.changes.push(...registrations.undo)
  return { writes, undo, uploads }
}

function swap(path, from, to) {
  const tmp = path + '.studio-' + process.pid
  writeFileSync(tmp, to, { flag: 'wx' })
  try {
    if (realpathSync(path) !== path || readFileSync(path, 'utf8') !== from)
      throw Error('원본 변경 감지 ' + path)
    renameSync(tmp, path)
  } finally {
    if (existsSync(tmp)) unlinkSync(tmp)
  }
}

export function commit(root, bundle, verify) {
  const { writes, undo, uploads } = plan(root, bundle)
  if (!writes.length) return undo
  return installImages(uploads, () => {
    const applied = []
    try {
      for (const w of writes) {
        swap(w.path, w.old, w.next)
        applied.push(w)
      }
      verify()
      if (plan(root, bundle).writes.length) throw Error('재조회 불일치')
    } catch (error) {
      const failures = [error]
      for (const w of applied.reverse()) {
        try {
          swap(w.path, w.next, w.old)
        } catch (e) {
          failures.push(e)
        }
      }
      if (failures.length > 1)
        throw new AggregateError(failures, '외부 변경으로 자동 복구 실패 · diff 확인 필요')
      throw error
    }
    return undo
  })
}
