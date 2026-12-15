import feed from '../data/feed.json';
import {expect,it} from 'vitest';
import {personalFrame,personalPhotos} from '../src/ui/pulse/PersonalPulse';
import {stories} from '../src/core/personal-pulse';

it('공개 원고에 연결한 사진마다 파일이 있고, 쓰지 않는 사진도 없다',()=>{
  const paths=Object.keys(import.meta.glob('../public/art/pulse/personal/*.webp',{query:'?url'}));
  const files=new Set<string>();
  for(const [id,frames] of Object.entries(personalPhotos)){
    expect(stories[id]?.member).toBeTruthy();
    expect(['연락','검수']).not.toContain(stories[id]!.category);
    frames.forEach((alt,i)=>{
      expect(alt.trim()).not.toBe('');
      files.add('../public/art/pulse/personal/'+personalFrame(id,i)+'.webp');
    });
  }
  expect([...files].sort()).toEqual(paths.sort());
});
it('시험 사진에는 결과가 없고 다음 글에서 시험 컷과 달려오는 컷을 넘겨 본다',()=>{
  const frames=(id:string)=>personalPhotos[id]!.map((_,i)=>personalFrame(id,i));
  expect(frames('S51')).toEqual(['S51-1']);
  expect(frames('S52')).toEqual(['S51-1','S52-2']);
  expect(frames('recordShop')).toEqual(frames('J32'));
});
it('초기 원고의 글과 작성자를 유지하고 거울 셀카와 눈높이 비교는 두 장씩 연결한다',()=>{
  for(const id of ['S01','S03','S04','S05','T01','T04','D03','D04','D05','J03']){
    const original=feed.bible.find(b=>b.id==='PULSE-V1-'+id)!;
    expect(stories[id]).toMatchObject({member:original.member,text:original.text});
    expect(personalPhotos[id]).toHaveLength(['S01','S04','D05'].includes(id)?2:1);
  }
  expect(personalPhotos.T24).toHaveLength(2);
});
