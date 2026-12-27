// 게임 코드를 한 번만 묶어 Node에서 부른다. 코드에서 잘리고 붙는 글은 게임 함수가 만든 것을 그대로 쓴다.
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { rolldown } from 'rolldown'; // vite에 딸려 온다

export const GAME = resolve(import.meta.dirname, '../..');
export const read = (f) => readFileSync(join(GAME, f), 'utf8');
/** 글이 함수 안에만 있을 때 읽는 원본: src('core/talk.ts') */
export const src = (f) => read('src/' + f);
export const data = (name) => JSON.parse(read(`data/${name}.json`));
export const rules = JSON.parse(read('config/rules.json'));

/** 밖으로 안 내놓은 이름 가운데 글이 든 것 */
const HIDDEN = {
  'first-team-stories': 'lunch rows attendance errand review', 'personal-pulse': 'parents memberTalk fanTalk prompts immediate delayed chained stage exchanges media handles',
  'link-scenes': 'secondWeek privateScenes firstWords guarded tired after variety answers activity order', 'link-daily': 'follow continuations incoming schedules jobs profiles everyday questions spare owner',
  'link-memory': 'table audio', followup: 'repeatPractice', 'contact-flow': 'speakers parse', 'contact-month': 'titles labels read rows', 'contact-debut': 'rows',
};
const FILES = ['game.ts', 'text/josa.ts', 'text/narration-name.ts', ...['FinalChapter', 'WeeklyStill', 'reveal-flow', 'milestones'].map((f) => `ui/${f}.ts`),
  ...readdirSync(join(GAME, 'src/core')).filter((f) => f.endsWith('.ts')).map((f) => 'core/' + f)];
const EMPTY = Object.fromEntries(Object.keys(data('event-db')).map((k) => [k, {}]));
const nick = (f) => basename(f, '.ts').replaceAll('-', '_');

async function bundle() {
  const entry = FILES.map((f) => `export * as ${nick(f)} from ${JSON.stringify(join(GAME, 'src', f))};`).join('\n');
  const none = (s) => s.startsWith('virtual:') || /\.(css|svg|webp|png|mp3)(\?|$)/.test(s);
  const js = (code) => ({ code, moduleType: 'js' });
  const made = await rolldown({
    input: 'entry', platform: 'node', logLevel: 'silent', transform: { define: { 'import.meta.env': '({})' } },
    plugins: [{
      name: 'event-tool',
      resolveId: (s) => (s === 'entry' ? s : none(s) ? 'none' : null),
      // 툴은 고치기 전 글 위에 event-db.json을 덮어 보여 준다. 대본을 만드는 게임에는 빈 것을 준다
      load: (s) => (s === 'entry' ? js(entry) : s === 'none' ? js('export default []') : s.endsWith('/data/event-db.json') ? js(`export default ${JSON.stringify(EMPTY)}`) : null),
      transform(code, file) {
        const names = file.includes('/src/core/') && HIDDEN[basename(file, '.ts')];
        return names ? `${code}\nexport { ${names.split(' ').map((n) => `${n} as $${n}`).join(', ')} };` : null;
      },
    }],
  });
  const { output } = await made.generate({ format: 'esm', codeSplitting: false });
  return import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'));
}
/** 게임 모듈. 파일 이름의 -는 _로(link-events.ts → core.link_events), 숨은 이름은 앞에 $ */
export const core = await bundle();
