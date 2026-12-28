import { readFileSync, realpathSync, existsSync, writeFileSync, unlinkSync, renameSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { isDeepStrictEqual as same } from 'node:util'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'

function read(root, rel) {
  const path = resolve(root, rel)
  if (realpathSync(path) !== path) throw Error('원본 경로 확인 필요 ' + rel)
  return readFileSync(path, 'utf8')
}
export function library(root) {
  const raw = read(root, 'studio/library.json')
  const items = JSON.parse(raw)
  const live = JSON.parse(read(root, 'config/studio-live.json'))
  const songs = JSON.parse(read(root, 'data/songs.json')).songs.map(({ id, title, art, artRevised }) => ({
    id,
    title,
    art,
    artRevised,
  }))
  const stock = JSON.parse(read(root, 'data/costume-products.json')).products.map((p) => p.id)
  const members = JSON.parse(read(root, 'data/roster-seeds.json')).members.map(({ id, name }) => ({
    id,
    name,
  }))
  return { raw, items, live, songs, stock, members }
}
function validId(id) {
  if (typeof id !== 'string' || !/^studio-[a-z0-9][a-z0-9-]{1,47}$/.test(id))
    throw Error('등록 ID는 studio-로 시작하는 영문 소문자·숫자·붙임표로 입력하세요')
}
function validateRecord(book, id, r, pictures) {
  validId(id)
  const song = r.kind === 'song'
  const keys = song ? ['template', 'title', 'line', 'artRevised'] : ['member', 'name', 'price', 'setId']
  if (
    !['song', 'product'].includes(r.kind) ||
    r.id !== id ||
    !same(Object.keys(r).sort(), ['kind', 'id', 'art', ...keys].sort())
  )
    throw Error('등록 항목 형식 오류 ' + id)
  if (book.songs.some((s) => s.id === id) || book.stock.includes(id)) throw Error('기본 자료와 중복 ' + id)
  if (!pictures.includes(r.art) || (song && !pictures.includes(r.artRevised)))
    throw Error('그림 경로를 확인하세요')
  for (const k of song ? ['title', 'line'] : ['name', 'setId']) {
    if (typeof r[k] !== 'string' || !r[k].trim() || r[k].length > 160 || /[<>\x00-\x1f]/.test(r[k]))
      throw Error('문자열 확인 ' + k)
  }
  if (song) {
    if (!book.songs.some((s) => s.id === r.template)) throw Error('기준 데모를 선택하세요')
  } else if (
    !book.members.some((m) => m.id === r.member) ||
    !Number.isSafeInteger(r.price) ||
    r.price < 0 ||
    r.price > 1e9
  )
    throw Error('상품 멤버 또는 가격 오류')
}
export function planLibrary(root, changes, pictures) {
  if (!changes.length) return { writes: [], undo: [] }
  const book = library(root),
    seen = new Set(),
    undo = []
  for (const change of changes) {
    const { id, before, after } = change
    const key = id.slice(5)
    validId(key)
    if (seen.has(key)) throw Error('중복 항목 ' + key)
    seen.add(key)
    const original = book.items[key] ?? null
    if (after !== null) validateRecord(book, key, after, pictures)
    if (same(original, after)) continue
    if (!same(before, original)) throw Error('등록 충돌 ' + key)
    if (book.live[key] && (!after || book.live[key].kind !== after.kind))
      throw Error('공개한 ID는 삭제하거나 다른 유형으로 바꿀 수 없습니다')
    if (original && after && original.kind !== after.kind) throw Error('유형 변경 불가')
    if (after === null) delete book.items[key]
    else book.items[key] = after
    undo.push({ id, before: after, after: original })
  }
  const writes = undo.length
    ? [
        {
          path: join(root, 'studio/library.json'),
          old: book.raw,
          next: JSON.stringify(book.items, null, 2) + '\n',
        },
      ]
    : []
  return { writes, undo }
}
export function approve(root, id, confirmation, pictures, verify) {
  const book = library(root)
  validId(id)
  const r = book.items[id]
  if (!r) throw Error('미등록 항목')
  validateRecord(book, id, r, pictures)
  const product = r.kind === 'product'
  if (confirmation !== (product ? '--approved-art-matched' : '--approved-song'))
    throw Error('명시적인 승인과 그림 대조가 필요합니다')
  if (product && book.live[id] && book.live[id].member !== r.member)
    throw Error('기존 구매자의 멤버를 바꿀 수 없습니다')
  const path = join(root, 'config/studio-live.json')
  const old = read(root, 'config/studio-live.json')
  if (!same(JSON.parse(old), book.live)) throw Error('공개 목록 충돌')
  book.live[id] = product ? { ...r, approved: true, artMatched: true } : r
  const next = JSON.stringify(book.live, null, 2) + '\n'
  const tmp = path + '.' + process.pid
  writeFileSync(tmp, next, { flag: 'wx' })
  renameSync(tmp, path)
  try {
    verify()
  } catch (e) {
    if (read(root, 'config/studio-live.json') === next) writeFileSync(path, old)
    throw e
  }
}

// Immutable WebP files. Never overwrite artwork shared with another editor.
export function images(root, uploads = {}) {
  if (!uploads || typeof uploads !== 'object' || Array.isArray(uploads) || Object.keys(uploads).length > 24)
    throw Error('이미지 목록을 확인하세요')
  const dir = join(root, 'public/activity-cards')
  const files = []
  for (const [name, src] of Object.entries(uploads)) {
    if (
      realpathSync(dir) !== dir ||
      typeof src !== 'string' ||
      !src.startsWith('data:image/webp;base64,') ||
      src.length > 5600000
    )
      throw Error('그림 형식 또는 용량 오류')
    const bytes = Buffer.from(src.split(',')[1], 'base64')
    const digest = createHash('sha256').update(bytes).digest('hex')
    if (name !== 'activity-cards/studio-' + digest + '.webp')
      throw Error('이미지 이름 또는 내용이 바뀌었습니다')
    const path = join(root, 'public', name)
    if (existsSync(path)) {
      if (realpathSync(path) !== path || !readFileSync(path).equals(bytes)) throw Error('그림 충돌')
      continue
    }
    execFileSync(
      'python3',
      [
        '-c',
        `from PIL import Image
import sys
im=Image.open(sys.stdin.buffer,formats=['WEBP'])
if im.n_frames!=1 or max(im.size)>4096: raise ValueError('image dimensions')
im.load()`,
      ],
      { input: bytes },
    )
    files.push({ name, path, bytes })
  }
  return files
}
export function installImages(files, fn) {
  const added = []
  try {
    for (const f of files) {
      writeFileSync(f.path, f.bytes, { flag: 'wx' })
      added.push(f)
    }
    return fn()
  } catch (e) {
    for (const f of added) if (existsSync(f.path) && readFileSync(f.path).equals(f.bytes)) unlinkSync(f.path)
    throw e
  }
}
