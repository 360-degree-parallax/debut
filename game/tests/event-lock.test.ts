// 이벤트 잠금(tools/event-lock.mjs). 임시 git 저장소에 도구를 복사해 실제 명령으로 돌린다.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
// @ts-ignore 저장소 도구
import { LABEL, LOCKED } from '../tools/event-lock.mjs';
// @ts-ignore 저장소 도구
import { apply, format } from '../tools/event-apply.mjs';

const load = (name: string): Promise<any> => import(/* @vite-ignore */ name); // tsconfig에 node 형식이 없어 이름을 변수로
const { execFileSync, spawnSync } = await load('node:child_process');
const { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = await load('node:fs');
const { tmpdir } = await load('node:os'), { dirname, join } = await load('node:path');
const GAME: string = join((import.meta as any).dirname, '..');
const DB = 'game/data/event-db.json', DAYS = 'game/data/event-days.json', TEXT = 'game/data/chat.json', INBOX = '04-scenario/event-inbox/a.json';
let root = '';
const put = (f: string, text: string) => { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), text); };
const git = (...a: string[]): string => execFileSync('git', ['-C', root, '-c', 'user.name=dev', '-c', 'user.email=dev@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { encoding: 'utf8' }).trim();
const commit = (msg: string, ...more: string[]) => { git('add', '-A'); git('commit', '-qm', msg, ...more); };
const BOT = '--author=github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>';
const run = (base = 'main', labels?: string[]) => spawnSync('node', [join(root, 'game/tools/event-lock.mjs'), '--base', base], { encoding: 'utf8', env: { ...(globalThis as any).process.env, EVENT_LOCK_LABELS: labels ? JSON.stringify(labels) : '' } });
const edit = (f: string, from: string, to: string) => put(f, readFileSync(join(root, f), 'utf8').replace(from, to));
/** 툴에서 저장한 것을 사람이 올리고, 자동 반영이 커밋한 것처럼 */
const tool = (id = 'v.a') => {
  put(INBOX, JSON.stringify({ stats: { [id]: { name: '녹음', who: 'team', type: 'num', init: 0, min: 0, max: 100 } } }));
  commit('저장');
  expect(apply(root, [join(root, INBOX)]).failed).toEqual([]);
  commit('이벤트 툴 · 녹음', BOT);
};

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'lock-test-'));
  git('init', '-q', '-b', 'main');
  for (const f of ['event-lock.mjs', 'event-apply.mjs', 'data-patch.mjs', 'source-edit.mjs', 'event-tool/check-db.mjs', 'event-tool/codes.mjs', 'event-tool/grades.mjs', 'event-tool/app/time.mjs', 'event-tool/app/content-tags.mjs']) { mkdirSync(dirname(join(root, 'game/tools', f)), { recursive: true }); copyFileSync(join(GAME, 'tools', f), join(root, 'game/tools', f)); }
  put(DB, format({ stats: {}, maps: {}, events: {}, start: {}, marks: {}, lines: {} }));
  put(DAYS, format({ scenes: {} }));
  put(TEXT, '{\n "a": "하나",\n "b": "둘",\n "c": "셋",\n "d": "넷",\n "e": "다섯"\n}\n');
  commit('처음');
  git('checkout', '-qb', 'work');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('이벤트 잠금', () => {
  it('잠근 파일이 모두 있음', () => {
    for (const f of LOCKED) expect(existsSync(join(GAME, '..', f)), f).toBe(true);
  });
  it('손으로 고친 커밋은 실패하고 파일 · 커밋 · 라벨 주의를 알림', () => {
    edit(TEXT, '하나', '손');
    commit('글 고침');
    const r = run();
    expect(r.status).toBe(1);
    expect(r.stdout).toContain(TEXT);
    expect(r.stdout).toContain(git('rev-parse', 'HEAD').slice(0, 10));
    expect(r.stdout).toContain('스스로 붙이면 안');
  });
  it('자동 커밋은 통과', () => {
    tool();
    expect(run().stdout).toContain('툴로만');
    expect(run().status).toBe(0);
  });
  it('지표 변경과 기존 이벤트 분류를 함께 저장해도 자동 커밋을 재현한다', () => {
    put('game/tools/event-tool/content-overrides.json', '{}\n');
    put(INBOX, JSON.stringify({ stats: { 'v.b': { name: '연습', who: 'team', type: 'num', init: 0, min: 0, max: 100 } }, tags: { 'CHAT/example': { era: '데뷔 전' } } }));
    commit('분류와 지표 저장');
    expect(apply(root, [join(root, INBOX)], { 'CHAT/example': [] }).failed).toEqual([]);
    commit('이벤트 툴 · 분류와 지표', BOT);
    expect(run().status).toBe(0);
  });
  it('작성자와 제목만 흉내 낸 커밋은 실패', () => {
    edit(TEXT, '하나', '손');
    commit('이벤트 툴 · 흉내', BOT);
    expect(run().status).toBe(1);
  });
  it('자동 커밋에 손댄 것을 섞으면 실패', () => {
    put(INBOX, '{"texts":{"chat.json":[["둘","두울"]]}}');
    commit('저장');
    expect(apply(root, [join(root, INBOX)]).failed).toEqual([]);
    edit(TEXT, '넷', '손');
    commit('이벤트 툴 · 섞음', BOT);
    expect(run().status).toBe(1);
  });
  it('base에 event-db.json이 없으면(툴을 처음 넣는 PR) 건너뜀', () => {
    git('checkout', '-q', 'main');
    git('rm', '-q', DB);
    commit('툴 전');
    git('checkout', '-qb', 'first');
    put(DB, '{}');
    edit(TEXT, '하나', '손');
    commit('툴 넣기');
    const r = run();
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('건너뜁니다');
  });
  it('main을 병합해 온 정상 변경은 통과', () => {
    put(INBOX, '{"texts":{"chat.json":[["하나","가지"]]}}');
    commit('저장');
    apply(root, [join(root, INBOX)]);
    commit('이벤트 툴 · 가지', BOT);
    git('checkout', '-q', 'main');
    put(INBOX, '{"texts":{"chat.json":[["다섯","본가지"]]}}');
    commit('저장');
    apply(root, [join(root, INBOX)]);
    commit('이벤트 툴 · 본가지', BOT);
    git('checkout', '-q', 'work');
    git('merge', '-q', '--no-edit', 'main');
    expect(run().status).toBe(0);
  });
  it('병합하면서 손으로 고치면 실패', () => {
    put('game/src.txt', '1');
    commit('코드');
    git('checkout', '-q', 'main');
    put('other.txt', '1');
    commit('main 쪽');
    git('checkout', '-q', 'work');
    git('merge', '-q', '--no-commit', 'main');
    edit(TEXT, '셋', '손');
    commit('합침');
    expect(run().status).toBe(1);
  });
  it('자기 커밋 없는 옛 가지에 main을 합치며 옛 내용을 남기면 실패', () => {
    git('checkout', '-q', 'main');
    tool();
    git('checkout', '-q', 'work');
    git('merge', '-q', '--no-ff', '--no-edit', '-s', 'ours', 'main');
    put('game/src.txt', '1');
    commit('코드');
    expect(run().status).toBe(1);
  });
  it('되돌려 결과가 같으면 통과', () => {
    edit(TEXT, '하나', '손');
    commit('고침');
    edit(TEXT, '손', '하나');
    commit('되돌림');
    expect(run().status).toBe(0);
  });
  it('허락 라벨이 있을 때만 지나감', () => {
    git('rm', '-q', DAYS);
    commit('지움');
    expect(run('main', ['다른 라벨']).status).toBe(1);
    expect(run('main', [LABEL]).status).toBe(0);
  });
});

/** game-check.yml의 그 작업에 적힌 셸을 그대로 꺼내 돌린다 */
const script = (job: string) => {
  const yml: string[] = readFileSync(join(GAME, '../.github/workflows/game-check.yml'), 'utf8').split('\n');
  const from = yml.indexOf('        run: |', yml.indexOf(`  ${job}:`)) + 1, to = yml.findIndex((l, i) => i > from && l !== '' && !l.startsWith('          '));
  return yml.slice(from, to < 0 ? undefined : to).map((l) => l.slice(10)).join('\n');
};
const sh = (job: string, env: Record<string, string>) => spawnSync('bash', ['-e', '-c', script(job)], { cwd: root, encoding: 'utf8', env: { ...(globalThis as any).process.env, ...env } });
/** PR 검사처럼: 가지를 main에 합친 커밋을 HEAD로 두고 origin/main을 만든다 */
const asPr = () => {
  git('update-ref', 'refs/remotes/origin/main', 'main');
  git('checkout', '-q', '--detach', 'main');
  git('merge', '-q', '--no-ff', '--no-edit', 'work');
};
const lockStep = () => {
  put('.bin/gh', '#!/bin/sh\necho "[]"\n');
  chmodSync(join(root, '.bin/gh'), 0o755);
  return sh('lock', { EVENT: 'pull_request', BASE_REF: 'main', PR: '1', PATH: `${join(root, '.bin')}:${(globalThis as any).process.env.PATH}` });
};
const scope = () => {
  const out = join(root, '.git/step-output'); // 커밋에 섞이지 않는 자리
  rmSync(out, { force: true });
  const r = sh('scope', { EVENT: 'pull_request', REF: '1/merge', GITHUB_OUTPUT: out });
  expect(r.status, r.stderr).toBe(0);
  return readFileSync(out, 'utf8').trim().split('\n').join(' ');
};

describe('GitHub 검사(game-check.yml)', () => {
  it('PR이 잠금 도구를 느슨하게 고쳐도 base 쪽 도구로 걸림', () => {
    edit('game/tools/event-lock.mjs', "p.endsWith('/' + f)", 'false');
    edit(TEXT, '하나', '손');
    commit('잠금 풀고 고침');
    expect(run().status).toBe(0); // PR 쪽 도구로 돌리면 지나간다
    asPr();
    const r = lockStep();
    expect(r.status).toBe(1);
    expect(r.stdout).toContain(TEXT);
  });
  it('base에 잠금 도구가 없으면(처음 넣는 PR) 건너뜀', () => {
    git('checkout', '-q', 'main');
    git('rm', '-q', 'game/tools/event-lock.mjs');
    commit('잠금 전');
    git('checkout', '-qB', 'work');
    edit(TEXT, '하나', '손');
    commit('처음 넣기');
    asPr();
    const r = lockStep();
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('건너뜁니다');
  });
  it('문서만 고친 PR은 무거운 검사를 거르고, 게임 · 01-database는 돌림', () => {
    put('06-decisions/a.md', '1');
    commit('문서');
    asPr();
    expect(scope()).toBe('heavy=false pending=');
    git('checkout', '-q', 'work');
    put('01-database/catalog.json', '[]');
    commit('화면 목록');
    asPr();
    expect(scope()).toBe('heavy=true pending=');
  });
  it('아직 안 들어간 저장 파일이 있으면 pending(한글 이름 포함)', () => {
    put('04-scenario/event-inbox/2026-12-27-저장.json', '{}');
    commit('저장');
    asPr();
    expect(scope()).toBe('heavy=false pending=yes');
  });
  it('최종 판정: 실패 · 취소 · 뜻밖의 건너뜀은 통과가 아님', () => {
    const verdict = (more: Record<string, string>) => sh('check', { SCOPE: 'success', LOCK: 'success', HEAVY: 'true', PENDING: '', UNIT: 'success', SCREENS: 'success', GRADES: 'success', GITHUB_EVENT_NAME: 'pull_request', ...more }).status;
    const skip = { HEAVY: 'false', GRADES: 'skipped', UNIT: 'skipped', SCREENS: 'skipped' };
    expect(verdict({})).toBe(0);
    expect(verdict(skip)).toBe(0);
    expect(verdict({ GITHUB_EVENT_NAME: 'push', GRADES: 'skipped' })).toBe(0);
    for (const GRADES of ['failure', 'cancelled', 'skipped', '']) expect(verdict({ GRADES })).not.toBe(0);
    const wrong: Record<string, string>[] = [{ UNIT: 'failure' }, { SCREENS: 'cancelled' }, { UNIT: 'skipped' }, { LOCK: 'failure' }, { LOCK: 'cancelled' }, { SCOPE: 'failure', HEAVY: '' }, { ...skip, PENDING: 'yes' }, { ...skip, LOCK: 'failure' }, { ...skip, UNIT: 'cancelled' }];
    for (const bad of wrong)
      expect(verdict(bad), JSON.stringify(bad)).not.toBe(0);
  });
});
