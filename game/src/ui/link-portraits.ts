// LINK에 쓰는 첫 팀 사진(사용자가 고름, DEC-356)과 기본 커버의 소품 사진. 상태·사건별 표지는 LinkCard에서 별도로 고른다.
// 말풍선 옆 작은 얼굴은 SD 얼굴(PxFace). face = SD 얼굴을 쓰지 않는 인장, big = 목록 네 칸 · 방 왼쪽(원화 그대로, x = 얼굴이 가운데 오는 자리 %).
// 단톡 사진은 tools/link-photo.py가 원화에서 자른다.
const portraits = new Map([
  ['T01', { face: 'art/link-pfp/ma-seungjae-shot-by-other', big: 'art/pulse/personal/S39-1', x: 51, detail: 'T01-1' }], // 돌아보는 승재 · 노란 벽과 헤드폰 · 필름 카메라
  ['T02', { face: 'art/link-live/T02', big: 'art/pulse/personal/T04-1', x: 50, detail: 'T02-0' }], // 연습 직후 태건 · 운동 뒤 수건 · 러닝 기록
  ['T03', { face: 'art/link-live/T03', big: 'art/pulse/D05-1', x: 49, detail: 'T03-1' }], // 거울을 보는 도하 · 밤 카페 · 수경
  ['T20', { face: 'art/link-live/T20', big: 'art/pulse/personal/J26-1', x: 51, detail: 'T20-1' }], // 마이크를 든 준희 · 하늘색 비니 · 일기
]);

/** 단톡 사진(웃는 넷). 첫 팀 네 명일 때만. */
export const linkGroup = (ids:readonly string[]) =>
  ids.length===portraits.size && ids.every(id=>portraits.has(id)) ? 'art/link-team/group.webp' : undefined;

/** 목록 네 칸 · 방 왼쪽 · 관계 오름의 큰 사진. */
export function linkBig(id:string) {
  const photo = portraits.get(id);
  return photo && { src: photo.big+'.webp', at: photo.x+'% 8%' };
}

export function linkSelfie(id:string) {
  const photo = portraits.get(id);
  return photo && photo.face+'.webp';
}
export function linkKeepsake(id:string) {
  const photo = portraits.get(id);
  return photo && 'art/story/'+photo.detail+'.webp';
}

// 가로 원화에서 인장 안에 얼굴과 소품이 함께 들어오는 위치.
export const linkFocus = (_id:string) => '50% 50%';
