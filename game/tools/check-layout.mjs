// 한 화면 검사를 한 번에: 빌드된 dist를 미리보기로 띄우고 layout-check를 돌린 뒤 끈다.
// 쓰는 법: npm run check-layout  (빌드 포함, 다크 · 라이트 두 바퀴). 실패하면 1로 끝남 → CI가 잡음.
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';

const PORT = process.env.LAYOUT_PORT ?? '4179';
const url = `http://localhost:${PORT}/`;
const srv = spawn('npx', ['vite', 'preview', '--port', PORT, '--strictPort'], { stdio: 'ignore', detached: true });
let code = 1;
try {
  for (let i = 0; i < 240; i++) { // 최대 60초(다른 작업이 함께 돌면 서버가 늦게 뜸)
    try { if ((await fetch(url)).ok) break; } catch { /* 아직 안 뜸 */ }
    await wait(250);
  }
  code = await new Promise((res) => {
    const c = spawn('node', ['tools/layout-check.mjs', url], { stdio: 'inherit' });
    c.on('exit', (n) => res(n ?? 1));
  });
} finally {
  try { process.kill(-srv.pid); } catch { srv.kill(); }
}
process.exit(code);
