import { expect, it } from 'vitest';
import { photoIds } from '../src/ui/pulse/PostMedia';

const members = [{id:'T01', name:'표승재'}, {id:'T02', name:'진태건'}];
it('게시 당시 사진 순서를 따르고 댓글에서 언급한 멤버는 추가하지 않는다', () => {
  const subjects = {photo:['진태건','표승재'], pointed:['표승재'], author:null, scope:'group' as const};
  expect(photoIds({subjects, photo:'단체 사진'}, members)).toEqual(['T02','T01']);
  expect(photoIds({subjects:{...subjects, photo:['진태건']}, photo:'표승재 언급'}, members)).toEqual(['T02']);
});
it('사진 대상 정보가 없는 팬 편집물은 제목에서 확인되는 인물만 표시한다', () => {
  expect(photoIds({subjects:null, photo:'진태건 편집 짤 한 장면'},members)).toEqual(['T02']);
  expect(photoIds({subjects:null, photo:'콘셉트 티저 사진'},members)).toEqual([]);
});
