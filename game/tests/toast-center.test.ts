// 연락 알림은 가운데(left 50% + translateX(-50%)). 움직임이 transform을 덮어써도 -50%가 남아 있어야 함.
import {expect,it} from 'vitest';

const files=import.meta.glob('../src/ui/*.css',{query:'?raw',import:'default',eager:true}) as Record<string,string>;
const css=Object.values(files).join('\n');
it('연락 알림의 움직임이 가운데 맞춤을 지키는지',()=>{
  const names=[...css.matchAll(/\.df-toast\{[^}]*animation:([a-z-]+)/g)].map(m=>m[1]!).filter(n=>n!=='none');
  expect(names).toContain('sun-toast');
  for(const n of new Set(names)){
    const at=css.indexOf(`@keyframes ${n}{`),body=css.slice(at,css.indexOf('}}',at));
    const moves=[...body.matchAll(/transform:([^;}]+)/g)].map(m=>m[1]!);
    expect(moves.length,n).toBeGreaterThan(0);
    for(const m of moves)expect(m,n).toMatch(/translate(X)?\(-50%/);
  }
});
