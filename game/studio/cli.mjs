import { studioPage } from './page.mjs'
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { approve } from './library.mjs'
import { snapshot, plan, commit } from './store.mjs'

const root = resolve(import.meta.dirname, '..')
const [action, file, output] = process.argv.slice(2)
const read = (path) => readFileSync(path, 'utf8')
function verify(voice = false) {
  const dir = mkdtempSync(join(tmpdir(), 'studio-check-'))
  try {
    for (const args of [
      ['tools/check-config.mjs'],
      ...(voice ? [['node_modules/vitest/vitest.mjs', 'run', 'tests/link-voice.test.ts']] : []),
      ['tools/event-tool/build.mjs', '--check'],
      ['node_modules/vite/bin/vite.js', 'build', '--mode', 'release', '--outDir', dir, '--logLevel', 'error'],
    ])
      execFileSync(process.execPath, args, { cwd: root, stdio: 'inherit' })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
if (action === 'build' && file?.endsWith('.html')) {
  const page = studioPage({ output, privateBuild: true })
  writeFileSync(file, page, { flag: 'wx' })
  console.log('제작용 화면 생성', file)
} else if (action === 'approve') {
  approve(root, file, output, snapshot(root).fields.find((f) => f.type === 'asset').options, verify)
  console.log('게임 카탈로그 검증 완료 · diff 확인 필요', file)
} else if (['check', 'apply'].includes(action) && file) {
  const bundle = JSON.parse(read(file))
  const { writes, undo } = plan(root, bundle)
  const describe = (value) => (value && typeof value === 'object' ? JSON.stringify(value) : value)
  console.table(undo.changes.map((c) => ({ 항목: c.id, 현재: describe(c.after), 수정: describe(c.before) })))
  if (!writes.length) console.log('추가 변경 없음')
  else if (action === 'apply') {
    if (!output?.endsWith('.json')) throw Error('새 복구 파일 경로가 필요합니다')
    writeFileSync(output, JSON.stringify(undo, null, 2), { flag: 'wx' })
    commit(root, bundle, () => verify(bundle.changes.some((c) => c.id.startsWith('rules/linkVoice/'))))
    console.log('검증 및 원본 반영 완료 · 복구 파일', output)
  }
} else throw Error('build 화면.html | check 변경.json | apply 변경.json 복구.json | approve ID 승인옵션')
