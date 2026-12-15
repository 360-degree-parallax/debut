// 연락처 사진과 상태에 따라 바뀌는 커버를 구분한다. LINK 밖의 인장은 유지한다.
const covers = new Map([
  ['T01', 'T01-1'], // 필름 카메라
  ['T02', 'T02-0'], // 러닝 기록
  ['T03', 'T03-1'], // 수경
  ['T20', 'T20-1'], // 일기
]);

export const linkSelfie = (id:string) => covers.has(id) ? 'art/link-live/'+id+'.webp' : undefined;
export const linkKeepsake = (id:string) => covers.has(id) ? 'art/story/'+covers.get(id)+'.webp' : undefined;
