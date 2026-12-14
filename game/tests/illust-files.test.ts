import {describe, expect, it} from 'vitest';
import alias from '../data/expression-alias.json';
import dialogue from '../data/dialogue-art.json';
import {cropStyle, faceCrop, illustFor} from '../src/ui/illust';
import {stillSibling} from '../src/ui/still-frame';
import {vnBust} from '../src/ui/vn-art';
import {artList} from '../src/art';

const files = new Set(artList());
const has = (p: string) => files.has(p);
describe('첫 팀과 대표의 픽셀 얼굴', () => {
  it('구형 스탠딩이 배포 목록에 없음', () => {
    expect([...files].filter(p => p.startsWith('roster/illustration/standing/'))).toEqual([]);
  });
  for (const id of Object.keys(dialogue.standing) as (keyof typeof dialogue.standing)[]) {
    it(id+' 대화와 채팅에서 같은 표정을 사용한다', () => {
      const expressions: Record<string,string> = dialogue.standing[id].expressions;
      for (const [mood, key] of Object.entries(alias.people[id])) {
        const path = expressions[key]!;
        expect(path).toMatch(/^roster\/pixel\/(npc|member)-bust\//);
        expect(has(path)).toBe(true);
        expect(vnBust(id,mood,has)).toEqual({src:path,pixel:true});
        expect(illustFor(id,mood,has)).toBe(path);
        expect(faceCrop(id,mood,has)?.src).toBe(path);
        expect(stillSibling(path,has)).toBe(path);
      }
      for(const [key,path] of Object.entries(expressions)) {
        expect(illustFor(id,key,has)).toBe(path);
        expect(vnBust(id,key,has)?.src).toBe(path);
      }
      const neutralOnly = (p:string) => p===expressions.neutral;
      expect(faceCrop(id,'smile',neutralOnly)?.src).toBe(expressions.neutral);
      expect(vnBust(id,'smile',neutralOnly)?.src).toBe(expressions.neutral);
      expect(vnBust(id,'smile',()=>false)).toBeNull();
      expect(faceCrop(id,'smile',()=>false)).toBeNull();
    });
  }
  it('매니저와 등록되지 않은 사람은 상반신을 요청하지 않는다',()=>{
    expect(vnBust('manager','smile',has)).toBeNull();
    expect(faceCrop('T05','smile',has)).toBeNull();
  });
  it('정사각 원본의 중심을 아바타 중앙에 맞춘다',()=>{
    expect(cropStyle({x:50,y:25,zoom:2})).toBe('width:200%;height:auto;left:-50%;top:0%');
  });
});

import chat from '../data/chat.json';
it('LINK 공용 및 사연 프로필 36개를 실제 픽셀 사진으로 표시한다', () => {
  const ids = Object.keys(chat.profiles.photoDefs).filter(k=>!k.startsWith('_'));
  expect(ids).toHaveLength(36);
  for (const key of ids) expect(has('art/link-pfp/'+key+'.webp'),key).toBe(true);
});
it('인물별로 기본 포함 8개 표정 경로가 다르다', () => {
  for (const actor of Object.values(dialogue.standing)) expect(new Set(Object.values(actor.expressions)).size).toBe(8);
});
