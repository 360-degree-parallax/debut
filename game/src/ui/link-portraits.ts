// LINK에 쓰는 첫 팀 사진(사용자가 고름, DEC-356)과 기본 커버의 소품 사진. 상태·사건별 표지는 LinkCard에서 별도로 고른다.
// face = 말풍선 옆 작은 얼굴, big = 목록 네 칸 · 방 왼쪽(원화 그대로, x = 얼굴이 가운데 오는 자리 %).
// face와 단톡 사진은 tools/link-photo.py가 원화에서 자른다.
const portraits = new Map([
  ['T01', { face: 'art/link-pfp/team-T01', big: 'art/pulse/personal/S45-1', x: 42, detail: 'T01-1' }], // 셀카 · 작업실 셀카 · 필름 카메라
  ['T02', { face: 'art/link-pfp/team-T02', big: 'art/pulse/personal/T04-1', x: 50, detail: 'T02-0' }], // 창가 · 운동 뒤 수건 · 러닝 기록
  ['T03', { face: 'art/link-pfp/team-T03', big: 'art/pulse/D05-1', x: 49, detail: 'T03-1' }], // 턱 괴고 웃음 · 밤 카페 · 수경
  ['T20', { face: 'art/link-pfp/team-T20', big: 'art/pulse/personal/J26-1', x: 51, detail: 'T20-1' }], // 턱 괸 얼굴 · 하늘색 비니 · 일기
]);

/** 단톡 사진(웃는 넷). 첫 팀 네 명일 때만. */
export const linkGroup = (ids:readonly string[]) =>
  ids.length===portraits.size && ids.every(id=>portraits.has(id)) ? 'art/link-pfp/team-group.webp' : undefined;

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

// 작은 얼굴은 이미 얼굴 자리로 잘려 있다.
export const linkFocus = (_id:string) => '50% 50%';
