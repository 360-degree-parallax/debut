import feed from '../data/feed.json';
import {expect,it} from 'vitest';
import {personalFrame,personalPhotos} from '../src/ui/pulse/PersonalPulse';
import {stories,checks,waiting} from '../src/core/personal-pulse';
import {media} from '../src/core/personal-pulse-copy';

it('공개 원고에 연결한 사진마다 파일이 있고, 쓰지 않는 사진도 없다',()=>{
  const paths=Object.keys(import.meta.glob('../public/art/pulse/personal/*.webp',{query:'?url'}));
  const files=new Set<string>();
  for(const [id,frames] of Object.entries(personalPhotos)){
    if(id!=='portrait'){
      expect(stories[id]?.member).toBeTruthy();
      expect(stories[id]!.category).not.toBe('연락');
      if(stories[id]!.category==='검수')expect(checks[id]?.[2]).toBeTruthy();
    }
    frames.forEach((alt,i)=>{
      expect(alt.trim()).not.toBe('');
      files.add('../public/art/pulse/personal/'+personalFrame(id,i)+'.webp');
    });
  }
  expect([...files].sort()).toEqual(paths.sort());
});
it('시험 사진에는 결과가 없다',()=>{
  const frames=(id:string)=>personalPhotos[id]!.map((_,i)=>personalFrame(id,i));
  expect(frames('S51')).toEqual(['S51-1']);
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
it('시선을 비교하는 후속 글은 두 장을 순서대로 보여 준다',()=>{
  expect(personalPhotos.S38!.map((_,i)=>personalFrame('S38',i))).toEqual(['S38-1','S38-2']);
});
it('뺀 사진(DEC-317 · DEC-318 · DEC-346 · DEC-347 · DEC-358 · DEC-363)은 목록과 대신 읽는 설명에 남지 않고, 사진이 꼭 필요한 글은 기다린다',()=>{
  for(const id of ['T02','S19','S21','S23','S27','S34','S52','T16','T25','D18','D20','T44','T18','T28','T30','T33','T36','T48','T49','book','J17','T45','D36','T05','J22','J29']){
    expect(personalPhotos[id],id).toBeUndefined();
    expect(media[id],id).toBeUndefined();
    expect(stories[id],id).toBeTruthy();
  }
  expect([...waiting].sort()).toEqual(['D18','D19','D20','D36','J17','J29','S19','S23','S34','S52','T16','T25','T30','T36','T44']);
});
