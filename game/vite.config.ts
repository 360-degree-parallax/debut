import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import art from './tools/art-plugin.mjs';
import { fix } from './src/dev/mine.ts';
import dataPatch from './tools/data-patch.mjs';
import plainEvents from './tools/plain-events.mjs';

// 새 판(저장 없음)이 처음 여는 프롤로그 화면 묶음(Opening)을 index를 받는 동안 같이 받게 함.
// 저장이 있거나 데이터 절약 모드면 건너뜀(모바일 데이터 아낌). 개발 서버에는 번들이 없어 아무것도 안 함.
const warmOpening = () => ({
  name: 'warm-opening',
  transformIndexHtml: {
    order: 'post' as const,
    handler(html: string, ctx: { bundle?: Record<string, { type: string; facadeModuleId?: string | null; fileName: string }> }) {
      const ch = Object.values(ctx.bundle ?? {}).find((c) => c.type === 'chunk' && /[\\/]ui[\\/]Opening\.tsx$/.test(c.facadeModuleId ?? ''));
      if (!ch) return html;
      const js = `try{var c=navigator.connection;if(!(c&&c.saveData)&&localStorage.getItem('debut-save')===null){var l=document.createElement('link');l.rel='modulepreload';l.href='./${ch.fileName}';document.head.appendChild(l)}}catch(e){}`;
      return html.replace('</head>', `  <script>${js}</script>\n</head>`);
    },
  },
});

// 이벤트 툴의 테스트 플레이(?test=<이벤트>). 게임보다 먼저 저장소를 메모리로 바꿔 플레이어의 저장 · 지갑 · 설정을 지키고,
// 자료가 읽힐 때 툴에서 고친 내용을 덮는다. 출시판과 시험에는 넣지 않는다.
const testHead = `(() => {
  const id = new URLSearchParams(location.search).get('test');
  if (id === null) return;
  const real = localStorage, box = new Map(), fix = ${fix};
  let t;
  try { t = JSON.parse(real.getItem('debut-test')); } catch {}
  for (const k of ['bgm', 'sfx', 'voice'].flatMap((x) => ['debut-' + x, 'debut-' + x + '-vol'])) if (real.getItem(k) !== null) box.set(k, real.getItem(k));
  Object.defineProperty(window, 'localStorage', { value: {
    getItem: (k) => box.get(k) ?? null, setItem: (k, v) => void box.set(k, String(v)), removeItem: (k) => void box.delete(k),
    clear: () => box.clear(), key: (i) => [...box.keys()][i] ?? null, get length() { return box.size; },
  } });
  const mine = t?.mine ?? {};
  const now = t?.id === id ? t : {}; // mode: 발생 테스트 · 주차 시작 · 고르기 앞 · 비교 · 보관한 상태
  window.__debutTest = { id, answers: now.answers ?? [], mine, mode: now.mode, day: now.mode ? now.day : undefined, save: now.save, room: now.room, sha: now.sha, prev: now.prev,
    again: (more) => { real.setItem('debut-test', JSON.stringify({ id, mine, sha: now.sha, ...more })); location.reload(); }, fix: (file, key, value) => fix(mine, file, key, value),
    name: (file, key) => mine?.src?.[file.includes('/') ? file : 'data/' + file]?.find((r) => r.key && r.at.length === 1 && r.was === key)?.v ?? key };
})()`;
const testPlay = () => ({
  name: 'test-play', enforce: 'post' as const,
  apply: (_: unknown, env: { mode: string }) => env.mode !== 'release' && !process.env.VITEST,
  transformIndexHtml: (html: string) => html.replace(/<meta charset[^>]*>/, (meta) => `${meta}\n  <script>${testHead}</script>`),
  transform(code: string, id: string) {
    const file = /\/game\/(?:data\/|(?=config\/))((?:config\/)?[\w-]+\.json)$/.exec(id)?.[1];
    if (!file) return;
    const wrap = (key: string, value: string) => `/*#__PURE__*/ $fix(${key}, ${value})`;
    const body = code
      .replace(/^export const (\S+) = (.*);$/gm, (_, key, value) => `export const ${key} = ${wrap(JSON.stringify(key), value)};`)
      .replace(/^ {2}("(?:[^"\\]|\\.)*"): (.*),$/gm, (_, key, value) => `  [$name(${key})]: ${wrap(key, value)},`)
      .replace(/^export default (\/\*#__PURE__\*\/ .*?|\[.*\]);?$/m, (_, value) => `export default ${wrap("''", value)};`);
    return { code: `const $fix = (key, value) => globalThis.__debutTest?.fix(${JSON.stringify(file)}, key, value) ?? value, $name = (key) => globalThis.__debutTest?.name(${JSON.stringify(file)}, key) ?? key;\n${body}`, map: null };
  },
});

export default defineConfig({
  base: './',
  // 화면 시험 여러 개가 같은 폴더에서 동시에 개발 서버를 띄울 때 캐시를 따로 씀(tools/verify.mjs). 없으면 vite 기본 자리
  ...(process.env.VITE_CACHE_DIR ? { cacheDir: process.env.VITE_CACHE_DIR } : {}),
  plugins: [dataPatch(), ...(process.env.PLAIN_EVENTS ? [plainEvents()] : []), preact(), art(), warmOpening(), testPlay()],
  // CSS는 한 파일로: 늦게 받는 화면의 CSS가 뒤늦게 붙어 uxui.css(맨 마지막에 덮음) 순서를 깨지 않게
  build: {
    cssCodeSplit: false,
    // 잘 안 바뀌는 것(preact · 글꼴 코드)과 큰 글 데이터를 따로 묶어 다시 받는 양을 줄임(캐시). 엔진은 동기 import 그대로
    rolldownOptions: {
      output: {
        // Pages(Jekyll)는 _로 시작하는 파일을 빼 버려 게임이 안 열림(가상 모듈 virtual:bgm → _virtual_bgm). 앞의 _를 뗌
        chunkFileNames: (c: { name: string }) => `assets/${c.name.replace(/[^\w-]+/g, '_').replace(/^_+/, '') || 'chunk'}-[hash].js`,
        codeSplitting: {
          groups: [
            { name: 'vendor', test: /node_modules/ },
            { name: 'data', test: /game\/data\/(?!feed-ui|meeting-scene).*\.json$/ },
          ],
        },
      },
    },
  },
} as never);
