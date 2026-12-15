import type {GameState} from './model';

// 03 편성표의 +0은 실제 데뷔일. 이 날짜부터 조건이 맞는 첫 기회를 기다린다.
export const duoDays:Readonly<Record<string,number>>={
  승08:8,준08:10,준09:15,승09:16,준10:18,
  준04:100,준05:102,준06:108,
  태04:198,태05:205,도07:205,태02:213,태06:215,준07:219,
  도02:375,도03:379,도04:381,도05:382,도09:436,도10:439,
  승06:519,승07:522,승10:635,도06:642,
};
export const nightDays:Readonly<Record<string,number>>={
  W15:11,W05:31,W16:45,H14:60,H06:74,W06:172,H17:183,H08:194,
  H19:208,H12:222,W14:346,H15:359,W13:443,H18:460,H10:485,H16:528,H20:569,
};
export function unlocked(s:GameState,offset:number|undefined,day=s.day){
  const debut=s.company.debutDay;
  if(debut==null)return offset===undefined;
  return s.opening?.flow==='fixed4' && offset!==undefined && day-debut>=offset && day-debut<672;
}
