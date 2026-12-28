import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { snapshot, plan, commit } from './store.mjs'

const root = resolve(import.meta.dirname, '..')
const [action, file, output] = process.argv.slice(2)
const read = (path) => readFileSync(path, 'utf8')
function verify() {
  const dir = mkdtempSync(join(tmpdir(), 'studio-check-'))
  try {
    for (const args of [
      ['tools/check-config.mjs'],
      ['tools/event-tool/build.mjs', '--check'],
      ['node_modules/vite/bin/vite.js', 'build', '--mode', 'release', '--outDir', dir, '--logLevel', 'error'],
    ])
      execFileSync(process.execPath, args, { cwd: root, stdio: 'inherit' })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
if (action === 'build' && file?.endsWith('.html')) {
  const base = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  const { fields } = snapshot(root)
  const pictures = {}
  for (const file of fields.find((f) => f.type === 'asset').options) {
    const image = join(root, 'public', file)
    const small = image.replace(/\.webp$/, '.sm.webp')
    pictures[file] =
      'data:image/webp;base64,' + readFileSync(existsSync(small) ? small : image).toString('base64')
  }
  const reports = output
    ? ['before', 'after'].map((name) => ({
        name: name + '.json',
        rows: JSON.parse(read(join(output, name + '.json'))),
      }))
    : null
  const payload = JSON.stringify({ base, fields, pictures, reports }).replaceAll('<', '\\u003c')
  const script = ['model.mjs', 'app.mjs']
    .map((p) => read(join(import.meta.dirname, p)))
    .join('\n')
    .replace(/^export function /gm, 'function ')
  const page = read(join(import.meta.dirname, 'index.html')).replace(
    '<!--studio-->',
    () => '<script type="module">const source=' + payload + ';\n' + script + '</script>',
  )
  writeFileSync(file, page, { flag: 'wx' })
  console.log('제작용 화면 생성', file, base)
} else if (['check', 'apply'].includes(action) && file) {
  const bundle = JSON.parse(read(file))
  const { writes, undo } = plan(root, bundle)
  console.table(undo.changes.map((c) => ({ 항목: c.id, 현재: c.after, 수정: c.before })))
  if (!writes.length) console.log('추가 변경 없음')
  else if (action === 'apply') {
    if (!output?.endsWith('.json')) throw Error('새 복구 파일 경로가 필요합니다')
    writeFileSync(output, JSON.stringify(undo, null, 2), { flag: 'wx' })
    commit(root, bundle, verify)
    console.log('검증 및 원본 반영 완료 · 복구 파일', output)
  }
} else throw Error('build 화면.html | check 변경.json | apply 변경.json 복구.json')
