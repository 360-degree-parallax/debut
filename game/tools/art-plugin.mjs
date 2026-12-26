// 그림 목록 가상 모듈(+ 배경음 목록 virtual:bgm) `virtual:art`: public/roster/pixel/** · public/roster/illustration/** · public/scene/* 에 있는 png 경로(public 기준)를 정렬해 내보냄.
// 빌드 · dev · vitest 모두 같은 플러그인(vite.config.ts). 새 그림을 넣고 다시 빌드하면 자동 반영(dev는 파일을 넣고 빼면 바로).
import { closeSync, openSync, readdirSync, readSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const ID = 'virtual:art';
const RESOLVED = '\0' + ID;
// 배경음 목록 `virtual:bgm`: public/audio/** 의 ogg · mp3 경로(public 기준). 없으면 빈 목록 — 404를 내지 않음.
const BGM_ID = 'virtual:bgm';
const BGM_RESOLVED = '\0' + BGM_ID;
const BGM_ROOT = 'audio';
// 작은 판 `virtual:art-sm`: tools/make-small-images.py가 만든 `이름.sm.webp` → { 원본 경로: 작은 판 너비(px) }. 화면 코드(src/ui/art-size.ts)가 좁은 화면에서 고름.
const SM_ID = 'virtual:art-sm';
const SM_RESOLVED = '\0' + SM_ID;
const SM_ROOTS = ['activity-cards', 'scene', 'weekend', 'first-takes'];
// art/new = 새 얼굴로 다시 그린 이야기 장면(DEC-296, src/ui/scene-stand.ts)
const ROOTS = ['roster/pixel', 'roster/illustration', 'scene', 'cards', 'activity-cards', 'art/link-pfp', 'art/story', 'art/bond', 'art/new', 'art/stand', 'art/practice']; // art/story = 하루 화면 그림(data/week-art.json) // art/link-pfp = LINK 프로필 사진(<사진 id>.webp, data/chat.json profiles.photoDefs)

function walk(pub, rel, out) {
  let names;
  try { names = readdirSync(join(pub, rel)); } catch { return; }
  for (const n of names.sort()) {
    const r = `${rel}/${n}`;
    if (statSync(join(pub, r)).isDirectory()) walk(pub, r, out);
    else if (/\.(png|webp|ogg|mp3)$/i.test(n) && !/\.sm\.webp$/i.test(n)) out.push(r); // .sm.webp(작은 판)는 그림 목록에 넣지 않음
  }
}

/** WebP 머리글에서 너비(px)만 읽음(VP8 · VP8L · VP8X). 못 읽으면 0. */
export function webpWidth(file) {
  const b = Buffer.alloc(32);
  let fd;
  try { fd = openSync(file, 'r'); readSync(fd, b, 0, 32, 0); } catch { return 0; } finally { if (fd !== undefined) closeSync(fd); }
  if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return 0;
  const k = b.toString('latin1', 12, 16);
  if (k === 'VP8X') return 1 + b.readUIntLE(24, 3);
  if (k === 'VP8L') return 1 + (b.readUInt32LE(21) & 0x3fff);
  if (k === 'VP8 ') return b.readUInt16LE(26) & 0x3fff;
  return 0;
}

export function smallList(pub) {
  const out = {};
  for (const r of SM_ROOTS) {
    const found = [];
    const walkAll = (rel) => {
      let names;
      try { names = readdirSync(join(pub, rel)); } catch { return; }
      for (const n of names.sort()) {
        const p = `${rel}/${n}`;
        if (statSync(join(pub, p)).isDirectory()) walkAll(p);
        else if (/\.sm\.webp$/i.test(n)) found.push(p);
      }
    };
    walkAll(r);
    for (const sm of found) { const w = webpWidth(join(pub, sm)); if (w) out[sm.replace(/\.sm\.webp$/i, '.webp')] = w; }
  }
  return out;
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
    resolveId: (id) => (id === ID ? RESOLVED : id === BGM_ID ? BGM_RESOLVED : id === SM_ID ? SM_RESOLVED : null),
    load: (id) => (id === RESOLVED ? `export default ${JSON.stringify(artList(pub))};` : id === SM_RESOLVED ? `export default ${JSON.stringify(smallList(pub))};` : id === BGM_RESOLVED ? `export default ${JSON.stringify(bgmList(pub))};` : null),
    configureServer(server) {
      const touch = (f) => {
        if (!f.startsWith(pub + sep)) return;
        const hit = [];
        if (ROOTS.some((r) => f.startsWith(join(pub, r)))) hit.push(RESOLVED);
        if (SM_ROOTS.some((r) => f.startsWith(join(pub, r)))) hit.push(SM_RESOLVED);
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
