import { pathToFileURL } from 'node:url';
// 게임 폴더의 코드를 한 파일로 묶는다. 고치기 전 · 뒤에 모두 있는 모듈만 넣는다.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const MODULES = {
  G: 'game', T: 'core/tutscene', B: 'core/tutorial-b', SAVE: 'core/save', CHAT: 'core/chat', FEED: 'core/feed',
  INC: 'core/incidents', AUTO: 'core/week-auto', STU: 'core/studio', PLAN: 'core/week-plan', MIS: 'core/mission-flow',
  REC: 'core/week-recommend', BLK: 'core/week-blocks', LIT: 'core/first-week-lights', WKD: 'core/weekend', BYE: 'core/friday-bye',
  ROOM: 'core/weekend-room', OPEN: 'core/opening', NOTE: 'core/notebook', CO: 'core/company', TEAM: 'core/team',
  CONCEPT: 'core/concept', SONG: 'core/song', ACT: 'core/activity', ACTS: 'core/activity-scenes', LIFE: 'core/life-night',
  BOOK: 'core/life/index', PERS: 'core/personal-settlement', RESP: 'core/fandom-response', PROM: 'core/fandom-promise',
  REPAIR: 'core/fandom-repair', MORN: 'core/morning', SIGN: 'core/signpost', HIST: 'core/career-history',
  GROUP: 'core/group-level', BOND: 'core/bond-scenes', PROJ: 'core/project-field', CH: 'core/story-channels', STUEV: 'core/studio-events', EVE: 'core/week-theme',
};

/** 한쪽에만 있는 모듈: 있을 때만 넣는다 */
const EXTRA = { DROP: 'core/life/drop-in', RUN: 'core/event-run', TAKE: 'core/album-take' };

export async function bundle(game, out) {
  const dir = resolve(game);
  out = resolve(out);
  mkdirSync(dirname(out), { recursive: true });
  const { rolldown } = await import(pathToFileURL(createRequire(new URL('../../../package.json', import.meta.url)).resolve('rolldown')).href);
  const entry = out + '.entry.ts';
  writeFileSync(entry, [...Object.entries(MODULES), ...Object.entries(EXTRA).filter(([, f]) => existsSync(`${dir}/src/${f}.ts`))].map(([n, f]) => `export * as ${n} from ${JSON.stringify(`${dir}/src/${f}.ts`)};`).join('\n') + '\n');
  const b = await rolldown({ input: entry, platform: 'node', logLevel: 'silent', treeshake: false,
    plugins: [{ name: 'v', resolveId: (id) => id.startsWith('virtual:') ? '\0' + id : /\.(css|webp|png|svg|ogg|mp3)$/.test(id) ? '\0none' : null,
      load: (id) => id.startsWith('\0virtual:') || id === '\0none' ? 'export default []' : null }] });
  await b.write({ file: out, format: 'esm', codeSplitting: false });
  return out;
}
