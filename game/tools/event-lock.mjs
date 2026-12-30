// 이벤트 잠금: 아래 파일은 이벤트 툴로만 바뀐다(저장 → 04-scenario/event-inbox → event-apply.mjs → 자동 커밋).
// 작업 전 훅(hooks/guard.mjs)과 GitHub 검사(game-check.yml)가 이 목록 하나를 같이 쓴다.
//   node tools/event-lock.mjs --base <ref> [--head <ref>] [--root <저장소>]   base와 갈라진 뒤의 커밋을 검사한다
// GitHub 검사는 base 쪽 game/tools를 꺼내 --root로 돌린다. 그래서 PR에서 이 파일을 고쳐도 그 PR의 검사는 그대로다.
// 예외: PR에 사용자가 허락한 라벨(EVENT_LOCK_LABELS, JSON 배열)이 있을 때만.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix, resolve } from 'node:path';

export const TOOL = 'https://360-degree-parallax.github.io/debut/play/events.html';
export const LABEL = '이벤트 직접 수정 허락';

// 이벤트 원고 · 배치 자료(game/data/<이름>.json). 설정 숫자 · 화면 이름표 자료는 넣지 않는다.
const NAMES = `event-days event-db event-copy
  taegeon-search tutorial-scenes week1-review week02-additions week03-additions weekly-scripts first-team-final rival-week8 weekend-scenes settlement-scenes
  week2-intros speech-edits run-a2 firstweek first-takes seen-moments birthday call-cards review asks poster-photo morning last-look duo-practice
  opening day1-practice day2-practice day5 day6 day7 one-song friday-bye finale
  chat link-casual link-casual-end link-daily link-daily-later link-events link-life link-care urgent-link followups return-loop open-up invite-talk weekly-link
  duo bond-scenes studio studio-events studio-scenes seungjae-events week-themes practice-lines member-practice member-work pair-practice
  feed buzz-threads series-80 series-154 conditional-276 personal-pulse pulse-stories fan-life fan-watch alumni life scoop
  fandom-attitude fandom-followup fandom-memory fandom-promise fandom-repair fandom-reply fandom-response
  incidents activity-scenes after-broadcast big-stage casting-pairs casting-followups casting-interventions
  project-casting project-fandom project-field project-release`.split(/\s+/);
export const LOCKED = NAMES.map((n) => `game/data/${n}.json`);
/** 절대 · 상대 경로 어느 쪽이든 잠근 파일이면 참 */
export const isLocked = (path) => {
  const p = '/' + posix.normalize(String(path).replaceAll('\\', '/'));
  return LOCKED.some((f) => p.endsWith('/' + f));
};

const BOT = 'github-actions[bot]', MAIL = '41898282+github-actions[bot]@users.noreply.github.com';

function repo(root) {
  const raw = (...a) => spawnSync('git', ['-C', root, '-c', 'core.quotePath=false', ...a], { maxBuffer: 1 << 29 });
  const git = (...a) => { const r = raw(...a); if (r.status !== 0) throw new Error(`git ${a.join(' ')}: ${r.stderr}`); return r.stdout; };
  const text = (...a) => git(...a).toString().trim(), lines = (...a) => text(...a).split('\n').filter(Boolean);
  const blob = (ref, f) => raw('rev-parse', '-q', '--verify', `${ref}:${f}`).stdout.toString().trim();
  return { raw, git, text, lines, blob };
}

/** event-apply.mjs가 고칠 수 있는 곳. 이벤트 맵에서 원본을 고치면 자료 밖의 파일도 바뀐다 */
const MADE = ['game/data/', 'game/config/', 'game/src/', 'game/tools/event-tool/'];
/** 자동 커밋인가. 작성자 이름은 누구나 적을 수 있어, 커밋이 지운 inbox 파일을 부모에 다시 넣어 같은 자료가 나오는지 본다 */
async function auto(g, c) {
  const [name, mail, subject = ''] = g.text('show', '-s', '--format=%an%n%ae%n%s', c).split('\n');
  if (name !== BOT || mail !== MAIL || !subject.startsWith('이벤트 툴 · ')) return false;
  const rows = g.lines('diff-tree', '--no-commit-id', '-r', '--no-renames', '--name-status', c).map((l) => l.split('\t'));
  if (!rows.every(([, f]) => f.startsWith('04-scenario/event-inbox/') || MADE.some((d) => f.startsWith(d)))) return false;
  const used = rows.filter(([s, f]) => s === 'D' && f.startsWith('04-scenario/event-inbox/') && f.endsWith('.json')).map(([, f]) => f).sort();
  if (!used.length) return false;
  const tmp = mkdtempSync(join(tmpdir(), 'event-lock-'));
  try {
    const tar = spawnSync('tar', ['-x', '-C', tmp], { input: g.git('archive', `${c}^`, ...MADE.filter((d) => g.blob(`${c}^`, d.slice(0, -1)))) });
    if (tar.status !== 0) throw new Error(`tar: ${tar.stderr}`);
    for (const f of used) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); writeFileSync(join(tmp, f), g.git('cat-file', 'blob', `${c}^:${f}`)); }
    const { apply } = await import('./event-apply.mjs');
    if (apply(tmp, used.map((f) => join(tmp, f))).failed.length) return false;
    return rows.filter(([, f]) => MADE.some((d) => f.startsWith(d))).every(([s, f]) => s !== 'D' && g.git('cat-file', 'blob', `${c}:${f}`).equals(readFileSync(join(tmp, f))));
  } catch { return false; } finally { rmSync(tmp, { recursive: true, force: true }); }
}

/** 병합 커밋이 스스로 바꾼 잠근 파일: 저절로 합친 결과와도, base에 있는 쪽 부모와도 다른 것. 다른 부모보다 옛것인 부모와 같으면 최신을 옛 내용으로 되돌린 것이라 봐주지 않는다 */
function merged(g, c, parents, base) {
  const changed = new Set(parents.flatMap((p) => g.lines('diff-tree', '-r', '--no-renames', '--name-only', p, c)).filter(isLocked));
  const made = parents.length === 2 ? g.raw('merge-tree', '--write-tree', ...parents) : null;
  const tree = made && made.status <= 1 ? made.stdout.toString().split('\n')[0] : '';
  const older = (p, q) => p !== q && g.raw('merge-base', '--is-ancestor', p, q).status === 0;
  const inBase = parents.filter((p) => (p === g.text('rev-parse', base) || older(p, base)) && !parents.some((q) => older(p, q)));
  return [...changed].filter((f) => { const now = g.blob(c, f); return !(tree && g.blob(tree, f) === now) && !inBase.some((p) => g.blob(p, f) === now); });
}

/** → { skipped } 또는 { bad: [{ sha, subject, files }] } */
export async function inspect(root, base, head = 'HEAD') {
  const g = repo(root);
  g.git('rev-parse', '--verify', `${base}^{commit}`);
  if (!g.blob(base, 'game/data/event-db.json')) return { skipped: true, bad: [] };
  const fork = g.text('merge-base', base, head), bad = [];
  // 고쳤다가 되돌려 결과가 그대로인 파일은 문제 삼지 않는다
  const same = (f) => [fork, base].some((r) => g.blob(r, f) === g.blob(head, f));
  for (const row of g.lines('rev-list', '--reverse', '--parents', `${base}..${head}`)) {
    const [sha, ...parents] = row.split(' ');
    const found = parents.length > 1 ? merged(g, sha, parents, base)
      : g.lines('diff-tree', '--root', '--no-commit-id', '-r', '--no-renames', '--name-only', sha).filter(isLocked);
    const files = found.filter((f) => !same(f));
    if (!files.length || (parents.length === 1 && await auto(g, sha))) continue;
    bad.push({ sha, subject: g.text('show', '-s', '--format=%s', sha), files });
  }
  return { bad };
}

async function main() {
  const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? undefined : process.argv[i + 1]; };
  const base = arg('--base');
  if (!base) { console.error('쓰는 법: node tools/event-lock.mjs --base <ref> [--head <ref>] [--root <저장소>]'); process.exitCode = 2; return; }
  const { skipped, bad } = await inspect(resolve(arg('--root') ?? resolve(import.meta.dirname, '../..')), base, arg('--head'));
  if (skipped) return console.log('base에 이벤트 툴 자료가 아직 없어 잠금 검사를 건너뜁니다.');
  if (!bad.length) return console.log('잠근 이벤트 파일은 이벤트 툴로만 바뀌었습니다.');
  for (const { sha, subject, files } of bad) console.log(`${sha.slice(0, 10)} ${subject}\n${files.map((f) => `    ${f}`).join('\n')}`);
  let labels = [];
  try { labels = JSON.parse(process.env.EVENT_LOCK_LABELS || '[]'); } catch { /* 못 읽으면 라벨 없음 */ }
  if (Array.isArray(labels) && labels.includes(LABEL)) return console.log(`「${LABEL}」 라벨이 있어 지나갑니다.`);
  console.log(`::error::이벤트 파일을 툴 밖에서 고친 커밋이 있어요. 그 변경을 되돌리고 이벤트 툴(${TOOL})에서 저장해 04-scenario/event-inbox로 올려 주세요. 사용자가 직접 수정을 허락한 때만 PR에 「${LABEL}」 라벨을 붙여요. 에이전트가 스스로 붙이면 안 됩니다.`);
  process.exitCode = 1;
}
if (import.meta.main ?? process.argv[1]?.endsWith('event-lock.mjs')) await main();
