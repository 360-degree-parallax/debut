import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { commit, plan } from './store.mjs'
import { compare } from './model.mjs'

const root = resolve(import.meta.dirname, '..')
const [file, output, strategies = 'train,care', count = '2'] = process.argv.slice(2)
const names = strategies.split(',')
if (
  !output ||
  !/^([1-9]|[1-9]\d|100)$/.test(count) ||
  new Set(names).size !== names.length ||
  names.some(
    (s) =>
      !['random', 'goal', 'train', 'care', 'balanced', 'asks', 'spam', 'combo', 'bfirst', 'trainad'].includes(
        s,
      ),
  )
)
  throw Error('node studio/run.mjs 변경.json 결과폴더 [train,care] [시드 수 1~100]')
const bundle = JSON.parse(readFileSync(file, 'utf8'))
if (!plan(root, bundle).writes.length) throw Error('적용 전 원본에서 실행하세요')
const dir = mkdtempSync(join(tmpdir(), 'studio-year-'))
const work = join(dir, 'game')
try {
  mkdirSync(work)
  for (const part of [
    'config',
    'data',
    'src',
    'tests',
    'fixtures',
    'tools',
    'vite.config.ts',
    'vitest.config.ts',
    'tsconfig.json',
    'package.json',
  ])
    cpSync(join(root, part), join(work, part), { recursive: true })
  mkdirSync(join(work, 'studio'))
  cpSync(join(root, 'studio/library.json'), join(work, 'studio/library.json'))
  mkdirSync(join(work, 'public'))
  cpSync(join(root, 'public/activity-cards'), join(work, 'public/activity-cards'), { recursive: true })
  symlinkSync(join(root, 'node_modules'), join(work, 'node_modules'), 'junction')
  function play(side) {
    const path = join(dir, side + '.json')
    execFileSync(
      process.execPath,
      [join(root, 'node_modules/vitest/vitest.mjs'), 'run', 'tests/year-balance.print.test.ts'],
      {
        cwd: work,
        stdio: 'inherit',
        env: { ...process.env, YEAR_BAL: count, YEAR_BAL_STRATS: strategies, YEAR_BAL_OUT: path },
      },
    )
    const rows = JSON.parse(readFileSync(path, 'utf8'))
    if (rows.length !== names.length * Number(count)) throw Error('실행 수 불일치')
    return rows
  }
  const before = play('before')
  commit(work, bundle, () => {})
  const after = play('after')
  const pairs = compare(before, after)
  const base = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  mkdirSync(output)
  for (const [key, value] of Object.entries({ before, after, settings: { base, bundle, strategies, count } }))
    writeFileSync(join(output, key + '.json'), JSON.stringify(value, null, 2), { flag: 'wx' })
  console.table(
    pairs.map(({ id, warning, before: a, after: b }) => ({
      id,
      warning,
      잔액차: a && b ? b.endBalance - a.endBalance : null,
    })),
  )
  if (pairs.some((p) => p.warning)) process.exitCode = 1
} finally {
  rmSync(dir, { recursive: true, force: true })
}
