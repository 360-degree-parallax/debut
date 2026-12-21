import { expect,it } from 'vitest';
import { extraPhoto } from '../src/ui/link-extra';
import { galleryDef } from '../src/ui/gallery-defs';
import chat from '../data/chat.json';

it('LINK 추가 사진 7종은 채팅과 사진첩의 원본이 같다',()=>{
  const files=import.meta.glob('../public/art/link-extra/*.webp');
  const photos=[
    extraPhoto('lf_capture','T01'),
    ...Object.entries(chat.profiles.habitText.photoMeta).map(([m,slot])=>extraPhoto('text',m,slot.text)),
    ...[0,1].map(i=>extraPhoto('alumni:retire:'+i,'alumni:T01')),
  ];
  expect(new Set(photos.map(p=>p?.src)).size).toBe(7);
  for(const p of photos){
    expect(files['../public/'+p?.src]).toBeDefined();
    expect(galleryDef(p!.id)?.image).toBe(p?.src);
  }
  expect(extraPhoto('text','T02',chat.profiles.habitText.photoMeta.T01.text)).toBeUndefined();
  expect(extraPhoto('alumni:retire:2','alumni:T01')).toBeUndefined();
});
