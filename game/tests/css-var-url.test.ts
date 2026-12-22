// CSS 변수('--…') 속 상대 url()은 빌드에서 CSS 파일(assets/) 기준으로 풀려 그림이 404가 됨(dev에서는 안 보임).
// 변수에 그림을 넣을 때는 cssUrl(ui/Face.tsx)처럼 문서 기준 절대 주소를 씀.
import {describe,it,expect} from 'vitest';

const sources=import.meta.glob('../src/**/*.{ts,tsx,css}',{query:'?raw',import:'default',eager:true}) as Record<string,string>;
/** '--x': 값에 url( 글자나 portraitUrl 상대 주소를 바로 적은 줄 */
export const relativeVar=(line:string)=>/['"`]--[\w-]+['"`]\s*[:,]\s*[^,}]*(\burl\(|portraitUrl\()/.test(line);

describe('CSS 변수 그림 주소',()=>{
  it('잘못 쓴 줄을 알아봄',()=>{
    expect(relativeVar(`{'--a':'url('+portraitUrl('x.webp')+')'}`)).toBe(true);
    expect(relativeVar("{'--a': `url(${portraitUrl('x.webp')})`}")).toBe(true);
    expect(relativeVar(`{'--a':'url("'+url('x.webp')+'")'}`)).toBe(true);
    expect(relativeVar(`{'--a':cssUrl('x.webp')}`)).toBe(false);
  });
  it('소스에 없음',()=>{
    const bad=Object.entries(sources).filter(([f])=>!f.endsWith('.css'))
      .flatMap(([f,t])=>t.split('\n').filter(relativeVar).map(l=>f+': '+l.trim().slice(0,120)));
    expect(Object.keys(sources).length).toBeGreaterThan(100);
    expect(bad).toEqual([]);
  });
});
