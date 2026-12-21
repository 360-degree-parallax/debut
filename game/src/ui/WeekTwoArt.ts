import {firstTeam} from './StoryArt';

// Raw script lines include the speaker. Unlisted beats use the normal standing portrait.
const cues=new Map([
  ['group-video|방금 찍은 걸 보던 안준희가 내 쪽으로 휴대폰을 기울였다.', 'video-1'],
  ['group-video|준희|매니저님은 누구 찍으세요?', 'video-1'],
  ['group-video|영상 속 표승재가 물을 마시러 화면 밖으로 걸어 나갔다. 카메라도 같이 갔다.', 'video-2'],
  ['group-video|나머지 셋은 아직 춤을 추고 있었다.', 'video-2'],
  ['field|도하|매니저님, 저 나온 드라마 보셨어요?', 'field-1'],
  ['field|나|응. 너 나오는 데만.', 'field-1'],
  ['field|남도하가 전화번호를 찾는 동안 나는 미용실 예약을 금요일에서 오늘로 옮겼다.', 'field-2'],
  ['field|도하가 전화번호를 찾는 동안 나는 미용실 예약을 금요일에서 오늘로 옮겼다.', 'field-2'],
  ['rest|진태건이 가방을 도로 내려놓고 내 옆에 앉았다.', 'rest-1'],
  ['rest|나|왜?', 'rest-1'],
  ['rest|말은 고마웠는데 얘가 내 가방까지 무릎에 올려놓고 있었다.', 'rest-2'],
  ['song|표승재가 내 쪽으로 의자를 조금 당겨 앉았다.', 'song-1'],
  ['song|승재|한 번만 더 들어 보세요.', 'song-1'],
  ['song|승재|그것도 저예요.', 'song-2'],
]);

export function weekTwoCut(intro:string|undefined,line:string,ids:string[],video?:boolean){
  if(!intro || !firstTeam(ids) || (intro==='group-video' && video===false))return;
  const key=cues.get(intro+'|'+line);
  return key ? 'week2/'+key : undefined;
}
