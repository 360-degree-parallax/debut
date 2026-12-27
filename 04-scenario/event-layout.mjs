// 1~8주 이벤트 배치를 글로 읽고 쓴다. 문법은 event-layout-rules.mjs 위쪽.
//   node 04-scenario/event-layout.mjs                       event-layout.txt가 게임과 같은지 확인
//   node 04-scenario/event-layout.mjs --pull                게임의 지금 배치를 event-layout.txt에 적음
//   node 04-scenario/event-layout.mjs --apply "바꾼 내용"     event-layout.txt를 게임에 적용하고 이벤트맵 · 변경 기록까지 갱신
//   ... --apply "바꾼 내용" --file 옮길것.txt                  바꿀 장면 몇 줄만 적은 글도 된다(- = 표준 입력)
//   ... --inbox                                            깃허브에서 올린 event-inbox/*.txt를 모두 적용(자동 반영이 쓴다)
//   ... --dry                                              적용하지 않고 달라질 자리만 보여 줌
import { execFileSync } from 'node:child_process';
import { appendFileSync, copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dated, entries, parse, place, render } from './event-layout-rules.mjs';

const here = dirname(fileURLToPath(import.meta.url)), game = join(here, '../game'), doc = join(here, 'event-layout.txt');
const args = process.argv.slice(2), opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const files = { week1: 'week1-day', later: 'week2-8-day', weekly: 'weekly-prologue', guests: 'rival-week8', edits: 'event-edits' };
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const base = () => entries(json(join(here, 'event-map.json')).vnCalendar);
const head = '# 1~8주 이벤트 배치. 줄을 옮기거나 시각을 고친 뒤 node 04-scenario/event-layout.mjs --apply "바꾼 내용"\n# 문법: {날} 아래에 「시간대 시각::장면 제목 @ID」. 순서는 시각이 정한다. # 뒤는 읽지 않는다.\n\n';
const pull = () => writeFileSync(doc, head + render(base()));

/** 손으로 줄을 맞춘 파일은 바뀐 칸만 고친다 */
function save(key, value) {
  const p = join(game, 'data', files[key] + '.json'), was = readFileSync(p, 'utf8');
  if (key !== 'week1') return writeFileSync(p, JSON.stringify(value, null, 2) + (was.endsWith('\n') ? '\n' : ''));
  let out = was;
  const days = (v) => `{ ${Object.entries(v).map(([d, ids]) => `"${d}": [${ids.map((x) => JSON.stringify(x)).join(', ')}]`).join(', ')} }`;
  for (const k of ['morning', 'start', 'noon', 'end', 'night']) out = out.replace(new RegExp(`("${k}": )\\{[^{}]*\\}`), (_, a) => a + days(value[k]));
  out = out.replace(/("titles": )\{[^{}]*\}/, (_, a) => a + `{\n${Object.entries(value.titles).map(([k, [t, c]]) => `    ${JSON.stringify(k)}: [${JSON.stringify(t)}, ${JSON.stringify(c)}]`).join(',\n')}\n  }`);
  if (JSON.stringify(JSON.parse(out)) !== JSON.stringify(value)) throw new Error('week1-day.json을 고치지 못했습니다');
  writeFileSync(p, out);
}

const data = () => Object.fromEntries(Object.entries(files).map(([k, f]) => [k, json(join(game, 'data', f + '.json'))]));
const run = (cmd, a, cwd) => execFileSync(cmd, a, { cwd, stdio: ['ignore', 'pipe', 'inherit'] });
const scenes = () => json(join(here, 'event-scenes.json'));
/** 배치에는 한 줄을 이름과 글로 나눠 적는다(game/src/core/event-edits.ts readLine과 같은 규칙) */
const WHO = { 나: 'manager', 대표: 'ceo', 표승재: 'T01', 진태건: 'T02', 남도하: 'T03', 안준희: 'T20', trainer: 'trainer', senior: 'senior', rental: 'rental', planner: 'planner', system: 'system', all: 'all' };
const line = (row) => { const i = row.indexOf('　'), name = i > 0 ? row.slice(0, i) : '', who = WHO[name] ?? (name ? 'guest' : ''); return { who, ...(who === 'guest' ? { name } : {}), text: row.slice(i + 1) }; };

/** 글 하나를 읽어 게임에 적용한다. 문제가 있으면 아무것도 고치지 않고 문제 목록을 돌려준다 */
function apply(text, title, extra = [], dry) {
  const now = base(), { list, problems, moved } = parse(text, now, scenes());
  if (problems.length || !moved.length) return { problems, moved };
  if (!dry) {
    const d = data();
    for (const k of place(list, d, line)) save(k, d[k]);
    run(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', 'tests/event-scenes.test.ts', '-t', '장면 글', '-u'], game);
    run('python3', ['event-map.py', '--record', title, ...extra], here);
    pull();
  }
  return { problems, moved, list };
}
const tell = (m) => m.gone ? `뺌　${m.title}` : m.fresh ? `새 장면　${m.title}　${m.to}` : `${m.title}　${m.from === m.to ? m.to : `${m.from} → ${m.to}`}${m.old !== m.title ? `　제목 「${m.old}」 → 「${m.title}」` : ''}${m.text ? '　글 고침' : ''}`;

/** 깃허브에서 올린 글(event-inbox/*.txt)과 고친 event-layout.txt를 차례로 적용한다(.github/workflows/event-apply.yml) */
function inbox() {
  const box = join(here, 'event-inbox'), names = readdirSync(box).filter((f) => f.endsWith('.txt')).sort(), report = [];
  let failed = false, done = 0;
  const one = (name, text, title, ok) => {
    // 올린 글마다 변경 기록이 한 건씩 남게, 적용하기 바로 전 상태와 비교한다
    const before = mkdtempSync(join(tmpdir(), 'event-'));
    for (const f of ['event-changes.json', 'event-scenes.json']) copyFileSync(join(here, f), join(before, f));
    const { problems, moved } = apply(text, title, ['--before', before]);
    if (problems.length) {
      failed = true;
      report.push(`### ${name} · 적용하지 않음`, ...problems.map((p) => `- ${p.line ? p.line + '번째 줄: ' : ''}${p.text}`));
      for (const p of problems) console.log(`::error file=04-scenario/${name},line=${p.line || 1}::${p.text}`);
      return;
    }
    done += moved.length; ok?.();
    if (!ok && !moved.length) return;
    report.push(`### ${name} · ${moved.length ? '적용함' : '바뀐 것이 없음'}`, ...moved.map((m) => '- ' + tell(m)));
  };
  const own = readFileSync(doc, 'utf8');
  one('event-layout.txt', own, (process.env.EVENT_TITLE || '').split('\n')[0].slice(0, 60) || '깃허브에서 배치 고침');
  for (const f of failed ? [] : names) {
    const text = readFileSync(join(box, f), 'utf8'), title = /^#\s*(.+)$/m.exec(text)?.[1]?.trim().slice(0, 60) || '깃허브에서 이벤트 고침';
    one('event-inbox/' + f, text, title, () => rmSync(join(box, f)));
  }
  const out = ['## 이벤트 반영', '', ...(report.length ? report : ['반영할 글이 없습니다.']), ''].join('\n');
  console.log(out);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, out);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `failed=${failed}\ndone=${done}\n`);
}

if (args.includes('--pull')) { pull(); console.log('event-layout.txt에 지금 배치를 적었습니다.'); }
else if (args.includes('--inbox')) inbox();
else {
  const file = opt('--file'), text = readFileSync(file === '-' ? 0 : file ?? doc, 'utf8');
  const go = args.includes('--apply') && !args.includes('--dry'), title = opt('--apply');
  if (go && (!title || title.startsWith('--'))) { console.error('--apply 뒤에 바꾼 내용을 한 줄로 적어 주세요.'); process.exit(1); }
  const all = scenes(), { problems, moved, list } = apply(text, title, ['--pr', '--base'].flatMap((k) => (opt(k) ? [k, opt(k)] : [])), !go);
  for (const p of problems) console.error(`${p.line ? p.line + '번째 줄　' : ''}${p.text}`);
  if (problems.length) process.exit(1);
  if (!moved.length) { console.log('게임의 배치와 같습니다.'); process.exit(0); }
  for (const m of moved) {
    console.log(tell(m));
    if (m.day) for (const t of dated(list.find((e) => e.id === m.id).ids.flatMap((id) => all[id] ?? []))) console.log(`    날짜 말 확인　${t}`);
  }
  if (!args.includes('--apply')) { console.error('게임에 아직 적용하지 않았습니다. --apply "바꾼 내용"으로 적용하거나 --pull로 되돌리세요.'); process.exit(1); }
  if (go) console.log(`\n${moved.length}곳을 적용했습니다. cd game && npm run check로 확인하세요.`);
}
