// node bundle.mjs <game 폴더> <나올 파일> — 게임 코드를 한 파일로 묶는다
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
const [dir, out] = [resolve(process.argv[2]), resolve(process.argv[3])];
const { rolldown } = await import(createRequire(new URL('../../../package.json', import.meta.url)).resolve('rolldown'));
const entry = out + '.entry.ts';
mkdirSync(dirname(out), { recursive: true });
writeFileSync(entry, [
  ['G', 'game.ts'], ['T', 'core/tutscene.ts'], ['B', 'core/tutorial-b.ts'], ['SC', 'core/story-channels.ts'], ['WP', 'core/weekly-prologue.ts'],
  ['AUTO', 'core/week-auto.ts'], ['CHAT', 'core/chat.ts'], ['D7', 'core/day7.ts'], ['SAVE', 'core/save.ts'], ['CH', 'ui/chapter.ts'], ['SS', 'ui/short-story.ts'],
].map(([n, f]) => `export * as ${n} from ${JSON.stringify(`${dir}/src/${f}`)};`).join('\n') + `\nexport {default as rival} from ${JSON.stringify(dir + '/data/rival-week8.json')};\n`);
const b = await rolldown({ input: entry, platform: 'node', logLevel: 'silent', treeshake: true,
  plugins: [{ name: 'v', resolveId: (id) => id.startsWith('virtual:') ? '\0' + id : /\.(css|webp|png|svg|ogg|mp3)$/.test(id) ? '\0none' : null, load: (id) => id.startsWith('\0virtual:') || id === '\0none' ? 'export default []' : null }] });
await b.write({ file: out, format: 'esm', codeSplitting: false });
console.log('묶음', out);
