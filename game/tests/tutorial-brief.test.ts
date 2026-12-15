import {it,expect} from 'vitest';
import {tutorialPages} from '../src/ui/tutorial-brief';
import type {VnLine} from '../src/ui/vn-logic';
import data from '../data/tutorial-scenes.json';
it('첫 주 원문과 재독 순서, 기존 저장 위치와 선택 직후 위치를 보존',()=>{
 const saved=new Set<string>();
 for(const scene of data.scenes){
   const lines=scene.lines.map(l=>({who:'who' in l?l.who??'':'',text:l.text}));
   const p=tutorialPages(lines,true);
   expect(p.lines.map(l=>l.text).join('\n')).toBe(lines.map(l=>l.text).join('\n'));
   expect(tutorialPages(lines,false).lines).toEqual(lines);
   for(let i=0;i<=p.lines.length+2;i++)expect(p.resume(p.save(i))).toBe(i);
   expect(p.save(p.lines.length)).toBe(lines.length);
   if(p.lines.length<lines.length)saved.add(scene.id.slice(0,2));
 }
 for(let i=1;i<=7;i++)expect(saved.has('d'+i)).toBe(true);
});
it('연출과 발화자 변경, 선택 결과를 분리한다',()=>{
 const a={who:'T01',text:'가'};
 const lines:VnLine[]=[a,a,{...a,storyCut:'cut'},a,{...a,who:'T02'},{...a,kind:'result'}];
 const p=tutorialPages(lines,true);
 expect(p.lines).toHaveLength(5);
 expect(p.resume(1)).toBe(0);
 expect(p.save(1)).toBe(2);
});
