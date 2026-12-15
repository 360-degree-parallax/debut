// LINK 전용 인장과 기본 커버의 소품 사진. 상태·사건별 표지는 LinkCard에서 별도로 고른다.
const portraits = new Map([
  ['T01', { face: 'art/link-pfp/ma-seungjae-shot-by-other', x: 50, detail: 'T01-1' }], // 돌아보는 승재 · 필름 카메라
  ['T02', { face: 'art/link-live/T02', x: 50, detail: 'T02-0' }], // 연습 직후 태건 · 러닝 기록
  ['T03', { face: 'first-takes/T03.sm', x: 76, detail: 'T03-1' }], // 거울을 보는 도하 · 수경
  ['T20', { face: 'first-takes/T20.sm', x: 45, detail: 'T20-1' }], // 마이크를 든 준희 · 일기
]);

export function linkSelfie(id:string) {
  const photo = portraits.get(id);
  return photo && photo.face+'.webp';
}
export function linkKeepsake(id:string) {
  const photo = portraits.get(id);
  return photo && 'art/story/'+photo.detail+'.webp';
}

// 가로 원화에서 원형 인장 안에 얼굴과 소품이 함께 들어오는 위치.
export const linkFocus = (id:string) => (portraits.get(id)?.x ?? 50)+'% 50%';
