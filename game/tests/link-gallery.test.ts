import {expect,it} from 'vitest';
import {castArt} from '../src/ui/LinkGallery';
import {photos} from '../src/ui/link-frames';
import {photoIds} from '../src/core/chat';
import {cuts} from '../src/core/pulsePhotos';

it('LINK 원화·프로필·라이브와 PULSE 소장 사진에 빠지거나 없는 경로가 없다',()=>{
 const files=Object.keys(import.meta.glob('../public/art/{link-cast,link-live,link-pfp,pulse}/*.webp',{query:'?url'}));
 const used=new Set([
   ...castArt.flatMap(([id,,,h])=>['link-cast/'+id,'link-cast/h-'+h]),
   ...Object.keys(photos).map(id=>'link-live/'+id),
   ...photoIds().map(id=>'link-pfp/'+id),
 ].map(id=>'../public/art/'+id+'.webp'));
 for(const c of cuts)for(const frame of c.frames??[c.preview])used.add('../public/'+frame);
 expect([...used].sort()).toEqual(files.sort());
});
