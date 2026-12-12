import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import art from './tools/art-plugin.mjs';

export default defineConfig({
  base: './',
  plugins: [preact(), art()],
  test: { include: ['tests/**/*.test.ts'] },
} as never);
