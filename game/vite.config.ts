import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import art from './tools/art-plugin.mjs';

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

export default defineConfig({
  base: './',
  // 화면 시험 여러 개가 같은 폴더에서 동시에 개발 서버를 띄울 때 캐시를 따로 씀(tools/verify.mjs). 없으면 vite 기본 자리
  ...(process.env.VITE_CACHE_DIR ? { cacheDir: process.env.VITE_CACHE_DIR } : {}),
  plugins: [preact(), art(), warmOpening()],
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
