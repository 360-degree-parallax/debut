// LINK 전용 인장과 기본 커버의 소품 사진. 상태·사건별 표지는 LinkCard에서 별도로 고른다.
const portraits = new Map([
  ['T01', { face: 'link-pfp/ma-seungjae-shot-by-other', detail: 'T01-1' }], // 돌아보는 승재 · 필름 카메라
  ['T02', { face: 'link-live/T02', detail: 'T02-0' }], // 연습 직후 태건 · 러닝 기록
  ['T03', { face: 'pulse/D05-2', detail: 'T03-1' }], // 웃는 도하 · 수경
  ['T20', { face: 'pulse/J01-3', detail: 'T20-1' }], // 윙크하는 준희 · 일기
]);

export function linkSelfie(id:string) {
  const photo = portraits.get(id);
  return photo && 'art/'+photo.face+'.webp';
}
export function linkKeepsake(id:string) {
  const photo = portraits.get(id);
  return photo && 'art/story/'+photo.detail+'.webp';
}
