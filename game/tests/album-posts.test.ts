import { personalPhotos } from '../src/ui/pulse/PersonalPulse';
import { expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { ensureFeed } from '../src/core/feed';
import { albumPosts } from '../src/ui/pulse/album-posts';

const post = {id:'hello',at:0,kind:'official' as const,author:'official',photo:'프로필 4장',
  text:'첫 인사',likes:0,comments:0,lines:[],signal:null};

it('첫 인사 사진 네 장은 당시 멤버 순서와 같은 원문을 유지한다', () => {
  const s = newTestGame(5);
  ensureFeed(s,R).posts = [post];
  const photos = albumPosts(s,R);
  expect(photos.map(p=>p.portrait)).toEqual(['T01','T02','T03','T20']);
  expect(new Set(photos.map(p=>p.key)).size).toBe(4);
  expect(photos.every(p=>p.post===post.id && p.caption===post.text)).toBe(true);
});

it('공개된 사진만 모으고 팬 글·예약·영상·소장용 컷·사진 설명은 제외한다', () => {
  const s = newTestGame(5);
  const fs = ensureFeed(s,R);
  const m = s.members[0]!;
  const shot = {...post,kind:'member' as const,author:m.id,photo:m.name+' 사진'};
  fs.posts = [shot,
    {...shot,id:'fan',kind:'fan',author:fs.fans[0]!.id},
    {...post,id:'delayed',at:999999},
    {...post,id:'video',photo:'단체 연습 영상'},
    {...shot,id:'cut',cutId:'reserved'},
    {...post,id:'description',photo:'연습실 사진'},
  ];
  expect(albumPosts(s,R).map(p=>p.ids)).toEqual([[m.id]]);
});

it('개인 사진은 피드에서 밀려도 보이며 재인용과 예약 글은 중복 노출하지 않는다',()=>{
  const s=newTestGame(5),fs=ensureFeed(s,R);
  const p={...post,author:'T01',kind:'member' as const,personalId:'S51',photo:null};
  fs.personal={archive:{hello:p},queue:[],day:0,public:{},private:{}};
  fs.posts=[{...p,id:'later',at:999999,personalId:'S04'}];
  expect(albumPosts(s,R).map(x=>x.image)).toEqual(['art/pulse/personal/S51-1.webp']);
  fs.posts.push({...p,id:'again',personalId:'S53'});
  expect(albumPosts(s,R).map(x=>x.image)).toEqual(['art/pulse/personal/S53-1.webp','art/pulse/personal/S51-1.webp']);
});

it('모든 개인 원고를 공개한 사진첩에는 재사용 컷을 한 번씩만 싣는다',()=>{
  const s=newTestGame(5),fs=ensureFeed(s,R);
  fs.posts=Object.keys(personalPhotos).map(id=>({...post,kind:'member',author:'T01',id,personalId:id,photo:null}));
  const images=albumPosts(s,R).map(x=>'../public/'+x.image);
  const files=Object.keys(import.meta.glob('../public/art/pulse/personal/*.webp',{query:'?url'}));
  expect(images.sort()).toEqual(files.sort());
});
