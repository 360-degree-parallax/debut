// 따로 작업하는 폴더 관리.  node tools/worktree.mjs new <경로> <브랜치>  |  list  |  clean [--do]
// clean: main에 다 들어갔고 바뀐 파일이 없는 폴더만 고름. --do가 있어야 지움(브랜치와 커밋은 그대로)
import { execFileSync } from 'node:child_process';
import { existsSync, realpathSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
const git = (cwd, ...a) => execFileSync('git', ['-C', cwd, ...a], { encoding: 'utf8' }).trim();
const [cmd, path, branch] = process.argv.slice(2);
const here = git('.', 'rev-parse', '--show-toplevel');
if (cmd === 'new' && path && branch) {
  git(here, 'fetch', '-q', 'origin', 'main');
  execFileSync('git', ['-C', here, 'worktree', 'add', '-b', branch, resolve(path), 'origin/main'], { stdio: 'inherit' });
  const mod = join(here, 'game/node_modules'); // 설치한 꾸러미는 함께 씀(폴더마다 다시 설치하지 않음)
  if (existsSync(mod)) symlinkSync(realpathSync(mod), join(resolve(path), 'game/node_modules'));
} else if (cmd === 'list' || cmd === 'clean') {
  git(here, 'fetch', '-q', 'origin', 'main');
  const used = new Set();
  const all = git(here, 'worktree', 'list', '--porcelain').split('\n\n').map((b) => ({ dir: b.match(/^worktree (.*)/)?.[1], locked: /\nlocked/.test(b) })).filter((w) => w.dir && existsSync(w.dir));
  for (const { dir } of all) { const m = join(dir, 'game/node_modules'); if (existsSync(m) && realpathSync(m) !== m) used.add(realpathSync(m)); }
  for (const [i, { dir, locked }] of all.entries()) {
    const dirty = git(dir, 'status', '--porcelain').split('\n').filter((l) => l && !l.endsWith('game/node_modules')).length, ahead = Number(git(dir, 'rev-list', '--count', 'origin/main..HEAD'));
    const lends = used.has(join(dir, 'game/node_modules'));
    const can = i > 0 && dir !== here && !locked && !dirty && !ahead && !lends;
    console.log(`${can ? '정리 가능' : '남김    '} ${dir} · 바뀐 파일 ${dirty} · main에 없는 커밋 ${ahead}${lends ? ' · 다른 폴더가 꾸러미를 빌려 씀' : ''}`);
    if (can && cmd === 'clean' && process.argv.includes('--do')) {
      const m = join(dir, 'game/node_modules');
      if (existsSync(m) && realpathSync(m) !== m) execFileSync('unlink', [m]);
      execFileSync('git', ['-C', here, 'worktree', 'remove', dir], { stdio: 'inherit' });
    }
  }
} else { console.error('쓰는 법: new <경로> <브랜치> | list | clean [--do]'); process.exit(2); }
