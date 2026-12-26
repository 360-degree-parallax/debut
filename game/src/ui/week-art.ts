// 주간표 칸의 그림: 옛 그림(보라 톤 활동 카드) 가운데 같은 멤버의 새 서는 그림(public/art/stand)이 있는 것만 바꿔 보인다.
// 그림 파일은 그대로 두고 경로만 바꾼다. 표에 없는 옛 그림은 새로 그려야 한다.
const stand=(name:string)=>`art/stand/sq-${name}.webp`;
const SWAP:Record<string,string>={
  A02:'01-20',A04:'02-20',A05:'03-20',A07:'03-20',A09:'stage',H03:'night',H10:'dusk',M05:'night',T11:'practice',T14:'01-03',M12:'practice',S05:'03-20',S09:'01-20',
};
export const weekPic=(path:string):string=>{
  const m=/^activity-cards\/([A-Z]\d\d)\.webp$/.exec(path),to=m&&SWAP[m[1]!];
  return to?stand(to):path;
};
/** 둘이 연습의 한 짝(pairKey 'T01|T02') */
export const pairPic=(key:string):string=>stand(key.split('|').map(id=>id.slice(1)).sort().join('-'));
