// 그림 목록 가상 모듈 `virtual:art`: public/roster/pixel/** · public/scene/* 에 있는 png 경로(public 기준)를 정렬해 내보냄.
// 빌드 · dev · vitest 모두 같은 플러그인(vite.config.ts). 새 그림을 넣고 다시 빌드하면 자동 반영(dev는 파일을 넣고 빼면 바로).
import { readdirSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const ID = 'virtual:art';
const RESOLVED = '\0' + ID;
const ROOTS = ['roster/pixel', 'scene'];

function walk(pub, rel, out) {
  let names;
  try { names = readdirSync(join(pub, rel)); } catch { return; }
  for (const n of names.sort()) {
    const r = `${rel}/${n}`;
    if (statSync(join(pub, r)).isDirectory()) walk(pub, r, out);
    else if (/\.(png|webp)$/i.test(n)) out.push(r);
  }
}

export function artList(pub) {
  const out = [];
  for (const r of ROOTS) walk(pub, r, out);
  return out;
}

export default function artPlugin() {
  const pub = resolve(process.cwd(), 'public');
  return {
    name: 'debut-art-list',
    resolveId: (id) => (id === ID ? RESOLVED : null),
    load: (id) => (id === RESOLVED ? `export default ${JSON.stringify(artList(pub))};` : null),
    configureServer(server) {
      const touch = (f) => {
        if (!f.startsWith(pub + sep) || !ROOTS.some((r) => f.startsWith(join(pub, r)))) return;
        const m = server.moduleGraph.getModuleById(RESOLVED);
        if (m) { server.moduleGraph.invalidateModule(m); server.ws.send({ type: 'full-reload' }); }
      };
      server.watcher.on('add', touch).on('unlink', touch);
    },
  };
}
