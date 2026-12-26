import {expect,it} from 'vitest';
import {stageMembers} from '../src/core/incidents';
import {extraPhoto} from '../src/ui/link-extra';
it('촬영, 동행, 연습은 본무대가 아니다',()=>{
  for(const task of ['field_shoot','field_escort','act_showcase_rehearsal'])
    expect(stageMembers([{task,members:['T03']}])).toBeNull();
  expect(stageMembers([])).toBeNull();
  for(const task of ['act_live','act_prerec','act_showcase'])
    expect(stageMembers([{task,members:[]},{task:'field_shoot',members:[]}])).toEqual([]);
});
it('기존 사진 메타가 있어도 승재의 첫 두 첨부는 서로 다르다',()=>{
  const photos=[1,2].map(i=>extraPhoto('ma:push:'+i,'T01','연습실_전체_최종.mov 캡처'));
  expect(photos.map(x=>x?.id)).toEqual(['arc:group','arc:shoes']);
  expect(photos[0]?.src).not.toBe(photos[1]?.src);
});
