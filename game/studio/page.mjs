import { existsSync, readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { library } from './library.mjs'
import { snapshot } from './store.mjs'

const root = resolve(import.meta.dirname, '..')
const read = (path) => readFileSync(path, 'utf8')
export function studioPage({ output, embedded = false, people = false, privateBuild = false } = {}) {
  const base = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  const { fields } = snapshot(root)
  const { raw, ...book } = library(root)
  if (!privateBuild) {
    book.items = Object.fromEntries(
      Object.entries(book.live).map(([id, { approved, artMatched, ...item }]) => [id, item]),
    )
    const used = new Set([
      ...fields.filter((f) => f.type === 'asset').map((f) => f.value),
      ...Object.values(book.live).map((r) => r.art),
    ])
    for (const f of fields.filter((f) => f.type === 'asset'))
      f.options = f.options.filter((x) => !x.startsWith('activity-cards/studio-') || used.has(x))
  }
  const pictures = {}
  for (const file of fields.find((f) => f.type === 'asset').options) {
    const image = join(root, 'public', file)
    const small = image.replace(/\.webp$/, '.sm.webp')
    pictures[file] = !privateBuild
      ? file
      : 'data:image/webp;base64,' + readFileSync(existsSync(small) ? small : image).toString('base64')
  }
  const reports = output
    ? ['before', 'after'].map((name) => ({
        name: name + '.json',
        rows: JSON.parse(read(join(output, name + '.json'))),
      }))
    : null
  const payload = JSON.stringify({ embedded, people, base, fields, pictures, reports, book }).replaceAll(
    '<',
    '\\u003c',
  )
  const script = ['model.mjs', 'desk.mjs', 'app.mjs']
    .map((p) => read(join(import.meta.dirname, p)))
    .join('\n')
    .replace(/^export function /gm, 'function ')
  const page = read(join(import.meta.dirname, 'index.html')).replace(
    '<!--studio-->',
    () => '<script type="module">const source=' + payload + ';\n' + script + '</script>',
  )
  return page
}
