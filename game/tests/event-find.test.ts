// 에이전트가 적은 글로 이벤트를 찾고 확인하는 도구(tools/event-find.mjs)와, README의 보기가 검사를 통과하는지.
import { afterAll, expect, it } from 'vitest';

type Any = any;
const load = (name: string): Promise<Any> => import(/* @vite-ignore */ name); // tsconfig에 node 형식이 없어 이름을 변수로
const { spawnSync } = await load('node:child_process'), { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } = await load('node:fs');
const { join } = await load('node:path'), { tmpdir } = await load('node:os');
const dir: string = mkdtempSync(join(tmpdir(), 'event-find-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const run = (...args: string[]) => spawnSync('node', ['tools/event-find.mjs', ...args], { encoding: 'utf8' }) as { status: number; stdout: string };
const put = (text: string) => { const f = join(dir, 'x.json'); writeFileSync(f, text); return f; };
const repo = () => [...readdirSync('data').filter((f: string) => f.endsWith('.json')).map((f: string) => readFileSync('data/' + f, 'utf8')), ...readdirSync('../04-scenario/event-inbox')].join();
const readme: string = readFileSync('../04-scenario/event-inbox/README.md', 'utf8');
const samples = [...readme.split('## 에이전트가 할 때')[1]!.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1]!);

it('README의 보기 셋은 --try를 통과하고 저장소는 그대로다', () => {
  expect(samples).toHaveLength(3);
  const was = repo();
  for (const s of samples) {
    const f = put(s), r = run('--try', f);
    expect(r.stdout).toContain('문제가 없어요');
    expect(r.status).toBe(0);
    expect(readFileSync(f, 'utf8')).toBe(s);
  }
  expect(repo()).toBe(was);
}, 60_000);

it('--try는 없는 답 · 줄 · 글을 알리고 아무것도 바꾸지 않는다', () => {
  const was = repo();
  const r = run('--try', put(JSON.stringify({ marks: { 'LINK/d2-first#main': { fx: { nope: [{ stat: 'chemi', who: 'T01', op: '+', a: 1 }] } } }, lines: { 'd1.greet': [{ at: '없는 줄', add: [] }] } })));
  expect(r.status).toBe(1);
  expect(r.stdout).toContain('지운 답');
  expect(r.stdout).toContain('원래 줄을 찾지 못했어요');
  expect(run('--try', put('{"texts":{"link-events.json":[["세상에 없는 글","x"]]}}')).stdout).toContain('고칠 글을 찾지 못했어요');
  expect(repo()).toBe(was);
}, 60_000);

it('찾기 · 하나 보기 · 지표는 짧다', () => {
  const found = run('연습').stdout.trim().split('\n');
  expect(found).toHaveLength(21);
  expect(found[20]).toMatch(/외 \d+개/);
  const one = run('--id', 'LINK/d2-first').stdout;
  for (const t of ['답 redial', 'marks["LINK/d2-first#main"]', 'texts["tutorial-scenes.json"]']) expect(one).toContain(t);
  expect(one.length).toBeLessThan(4000);
  expect(run('--stats').stdout).toContain('chemi 호감도');
  const wrong = run('--id', 'LINK/d2-frist');
  expect(wrong.status).toBe(1);
  expect(wrong.stdout).toContain('LINK/d2-first |');
}, 60_000);
