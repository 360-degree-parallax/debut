import { expect, it } from 'vitest';
import { attachment, photos } from '../src/ui/link-frames';
import { CHAT } from '../src/core/chat';

const files=import.meta.glob('../public/art/link-live/*.webp');
it('LINK 사진 템플릿과 저장한 발신자만으로 원화 7장을 다시 찾는다',()=>{
  const keys=new Set<string>();
  for(const template of CHAT.templates.filter(t=>t.fmt==='photo')){
    for(const from of ['T01','T02','T03','T20']){
      const saved=JSON.parse(JSON.stringify({tpl:template.id,from}));
      const id=attachment(saved.tpl,saved.from);
      if(!id)continue;
      keys.add(id);
      expect(files['../public/art/link-live/'+id+'.webp']).toBeDefined();
    }
  }
  expect(keys).toEqual(new Set(Object.keys(photos)));
  expect(keys.size).toBe(7);
});
it('발신자가 다른 인증샷이나 특수 사진은 기존 표시를 유지한다',()=>{
  expect(attachment('sl_great_photo','T12')).toBeUndefined();
  expect(attachment('sl_great_photo','T20')).toBe('T20');
  expect(attachment('lf_cat','T01')).toBe('cat');
  expect(attachment('lf_window','T02')).toBe('bus');
  expect(attachment('mem_rest','T03')).toBe('tea');
  expect(attachment(undefined,'T01')).toBeUndefined();
  expect(attachment('intro:d5.taegun','T02')).toBeUndefined();
});
