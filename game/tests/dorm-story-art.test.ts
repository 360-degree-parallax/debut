import {expect,it} from 'vitest';
import {catalog,type Entry} from '../src/core/studio-events';
import {dormIllustration} from '../src/ui/DormStoryArt';

const files=import.meta.glob('../public/art/story/dorm/*.webp');
const ids=['W16','H04','H07','H13','H17','H19','T01','D01','J01'];
// 그림을 빼고 글만 보여 주는 대목(DEC-317). 새 그림이 들어오면 여기에서 지운다.
const noCut=new Set(['H07-0','H07-1','H17-2','T01-1','T01-2','D01-1','D01-2','J01-1','J01-2']);
for(const id of ids)it(id+' 본편과 두 선택의 재회 장면을 분리한다',()=>{
  const d=catalog.find(x=>x.id===id)!;
  const cast=d.cast??[d.lead!];
  const e:Entry={id,day:14,source:'dorm',lead:d.lead??id,cast,title:d.title,body:d.body,options:d.options};
  const check=(entry:Entry,part:number)=>{
    if(noCut.has(id+'-'+part)){
      expect(dormIllustration(entry,[e,entry])).toBeUndefined();
      expect(files['../public/art/story/dorm/'+id+'-'+part+'.webp']).toBeUndefined();
      return;
    }
    const cut=dormIllustration(entry,[e,entry])!;
    expect(cut.src).toBe('art/story/dorm/'+id+'-'+part+'.webp');
    expect([cut.before,cut.after].filter(Boolean).join('\n')).toBe(entry.body);
    expect(files['../public/'+cut.src]).toBeDefined();
  };
  check(e,0);
  expect(dormIllustration({...e,cast:[]},[])).toBeUndefined();
  expect(dormIllustration({...e,body:'다른 원고'},[])).toBeUndefined();
  for(const answer of [0,1]){
    const later:Entry={...e,id:id+'/after',parent:id,day:18,body:d.options[answer]!.later,cast:[...cast].reverse(),options:undefined};
    e.answer=answer;
    check(e,0);check(later,answer+1);
    expect(dormIllustration(later,[])).toBeUndefined();
    expect(dormIllustration(later,[{...e,answer:1-answer}])).toBeUndefined();
    expect(dormIllustration(later,[{...e,answer:undefined}])).toBeUndefined();
    expect(dormIllustration(later,[{...e,cast:[...cast,'T99']}])).toBeUndefined();
    if(id==='H07')expect(dormIllustration({...later,day:16},[e])).toBeUndefined();
  }
});
it('숙소와 연습 뒤 이야기 9편에 원화 18장만 사용한다',()=>{
  expect(Object.keys(files)).toHaveLength(18);
  expect(ids.length*3-noCut.size).toBe(18);
});
