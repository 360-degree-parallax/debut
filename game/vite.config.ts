import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import art from './tools/art-plugin.mjs';

export default defineConfig({
  base: './',
  plugins: [preact(), art()],
  // CSS는 한 파일로: 늦게 받는 화면의 CSS가 뒤늦게 붙어 uxui.css(맨 마지막에 덮음) 순서를 깨지 않게
  build: {
    cssCodeSplit: false,
    // 잘 안 바뀌는 것(preact · 글꼴 코드)과 큰 글 데이터를 따로 묶어 다시 받는 양을 줄임(캐시). 엔진은 동기 import 그대로
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor', test: /node_modules/ },
            { name: 'data', test: /game\/data\/.*\.json$/ },
          ],
        },
      },
    },
  },
  test: { include: ['tests/**/*.test.ts'] },
} as never);
