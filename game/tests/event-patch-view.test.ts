// 툴에서 원래 수치를 고치면 화면의 글이 같은 값으로 바뀐다(app/patched.mjs fxNow). 글의 숫자와 수치 칸의 차례가 같아야 한다.
import { expect, it } from 'vitest';
type Any = any;
const load = (name: string): Promise<Any> => import(/* @vite-ignore */ name);
const { execFileSync } = await load('node:child_process');
const DATA: Any = JSON.parse(execFileSync('node', ['--input-type=module', '-e', "const { DATA } = await import('./tools/event-tool/build.mjs'); process.stdout.write(JSON.stringify({ events: DATA.events, vals: DATA.vals, src: DATA.src }))"], { encoding: 'utf8', maxBuffer: 1e8 }));

it('고칠 수 있는 답마다 글의 부호 붙은 숫자가 수치 칸과 같은 차례로 있다', () => {
  let n = 0;
  for (const key of Object.keys(DATA.src)) {
    const [ev, beat, ans, i] = key.split('|');
    const text = DATA.events.find((e: Any) => e.id === ev).beats.find((b: Any) => b.id === beat)?.ask?.find((o: Any) => o.id === ans)?.fx?.[Number(i)], items = DATA.vals[text];
    if (!items) continue;
    expect([key, [...text.matchAll(/[+−]\d+(\.\d+)?/g)].map((x) => Number(x[0].replace('−', '-')))]).toEqual([key, items.map((x: Any) => x.n)]);
    n++;
  }
  expect(n).toBeGreaterThan(1000);
});
