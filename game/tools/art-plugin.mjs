// 그림 목록 가상 모듈(+ 배경음 목록 virtual:bgm) `virtual:art`: public/roster/pixel/** · public/roster/illustration/** · public/scene/* 에 있는 png 경로(public 기준)를 정렬해 내보냄.
// 빌드 · dev · vitest 모두 같은 플러그인(vite.config.ts). 새 그림을 넣고 다시 빌드하면 자동 반영(dev는 파일을 넣고 빼면 바로).
import { readdirSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const ID = 'virtual:art';
const RESOLVED = '\0' + ID;
// 배경음 목록 `virtual:bgm`: public/audio/** 의 ogg · mp3 경로(public 기준). 없으면 빈 목록 — 404를 내지 않음.
const BGM_ID = 'virtual:bgm';
const BGM_RESOLVED = '\0' + BGM_ID;
const BGM_ROOT = 'audio';
const ROOTS = ['roster/pixel', 'roster/illustration', 'scene', 'cards', 'activity-cards', 'art/link-pfp']; // art/link-pfp = LINK 프로필 사진(<사진 id>.webp, data/chat.json profiles.photoDefs)

function walk(pub, rel, out) {
  let names;
  try { names = readdirSync(join(pub, rel)); } catch { return; }
  for (const n of names.sort()) {
    const r = `${rel}/${n}`;
    if (statSync(join(pub, r)).isDirectory()) walk(pub, r, out);
    else if (/\.(png|webp|ogg|mp3)$/i.test(n)) out.push(r);
  }
}

export function artList(pub) {
  const out = [];
  for (const r of ROOTS) walk(pub, r, out);
  return out;
}

export function bgmList(pub) {
  const out = [];
  walk(pub, BGM_ROOT, out);
  return out.filter((r) => /\.(ogg|mp3)$/i.test(r));
}

export default function artPlugin() {
  const pub = resolve(process.cwd(), 'public');
  return {
    name: 'debut-art-list',
    resolveId: (id) => (id === ID ? RESOLVED : id === BGM_ID ? BGM_RESOLVED : null),
    load: (id) => (id === RESOLVED ? `export default ${JSON.stringify(artList(pub))};` : id === BGM_RESOLVED ? `export default ${JSON.stringify(bgmList(pub))};` : null),
    configureServer(server) {
      const touch = (f) => {
        if (!f.startsWith(pub + sep)) return;
        const hit = [];
        if (ROOTS.some((r) => f.startsWith(join(pub, r)))) hit.push(RESOLVED);
        if (f.startsWith(join(pub, BGM_ROOT))) hit.push(BGM_RESOLVED);
        for (const id of hit) {
          const m = server.moduleGraph.getModuleById(id);
          if (m) { server.moduleGraph.invalidateModule(m); server.ws.send({ type: 'full-reload' }); }
        }
      };
      server.watcher.on('add', touch).on('unlink', touch);
    },
  };
}
