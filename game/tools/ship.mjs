// 배포 한 번: 최신 main 확인 → 전체 검사(tools/verify.mjs) → 같은 커밋을 push → Pages 성공까지 기다림.
//   node tools/ship.mjs <작업 브랜치>          작업 브랜치에 올려 GitHub 검사(다섯 묶음 동시)를 돌리고, 통과하면 main에 올림
//   node tools/ship.mjs <작업 브랜치> --local   검사를 이 컴퓨터에서 돌림
// 승인받은 배포에만 씀. 하나라도 실패하면 main에 올리지 않음
import { execFileSync, spawnSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const stopIf = (bad, why) => { if (bad) { console.error('배포 안 함: ' + why); process.exit(1); } };
const behind = () => { git('fetch', '-q', 'origin', 'main'); return Number(git('rev-list', '--count', 'HEAD..origin/main')); };
const sha = git('rev-parse', 'HEAD');
stopIf(git('status', '--porcelain'), '커밋하지 않은 변경이 있음');
stopIf(behind(), 'main이 앞서 있음. 먼저 합치기');
const [branch, how] = process.argv.slice(2);
stopIf(!branch || branch === 'main' || branch.startsWith('-'), '작업 브랜치 이름이 필요함');
const repo = git('remote', 'get-url', 'origin').match(/([^/:]+\/[^/]+?)(\.git)?$/)[1];
const api = (...a) => JSON.parse(execFileSync('gh', ['api', ...a], { encoding: 'utf8' }) || 'null');
/** 이 커밋의 워크플로가 끝날 때까지 기다림. 끝나지 않으면 null */
const until = async (file, query, mins) => {
  for (let i = 0; i < mins * 6; i++) {
    await wait(10_000);
    try { const r = api(`repos/${repo}/actions/workflows/${file}/runs?head_sha=${sha}&per_page=1${query}`).workflow_runs[0]; if (r?.status === 'completed') return r; } catch { /* 잠깐 끊김 */ }
  }
  return null;
};
if (how === '--local') {
  const v = spawnSync(process.execPath, ['tools/verify.mjs'], { stdio: 'inherit' });
  stopIf(v.status !== 0, '검사 실패');
} else {
  const t0 = Date.now();
  execFileSync('git', ['push', '-q', 'origin', `HEAD:${branch}`], { stdio: 'inherit' });
  execFileSync('gh', ['api', '-X', 'POST', `repos/${repo}/actions/workflows/game-check.yml/dispatches`, '-f', `ref=${branch}`]);
  const run = await until('game-check.yml', '&event=workflow_dispatch', 40);
  stopIf(!run, '검사 결과를 40분 안에 확인하지 못함');
  for (const j of api(`repos/${repo}/actions/runs/${run.id}/jobs?per_page=50`).jobs) console.log(`${j.conclusion === 'success' ? '통과' : '실패'} ${j.name} ${Math.round((new Date(j.completed_at) - new Date(j.started_at)) / 1000)}초`);
  console.log(`검사 ${Math.round((Date.now() - t0) / 1000)}초 · ${run.html_url}`);
  stopIf(run.conclusion !== 'success', 'GitHub 검사 실패');
}
stopIf(git('rev-parse', 'HEAD') !== sha || git('status', '--porcelain'), '검사하는 동안 파일이 바뀜');
stopIf(behind(), '검사하는 동안 main이 앞서 나감. 합친 뒤 다시');
for (const b of ['main', ...(how === '--local' ? [branch] : [])]) execFileSync('git', ['push', '-q', 'origin', `HEAD:${b}`], { stdio: 'inherit' });
console.log('PUSHED ' + sha);
const pages = await until('pages.yml', '', 10);
console.log(pages ? `pages ${pages.conclusion} ${pages.updated_at}` : 'pages 결과를 10분 안에 확인하지 못함');
process.exit(pages?.conclusion === 'success' ? 0 : 1);
