export const performanceNames = {
  vocal: '보컬', rap: '랩', recording: '녹음', shoot: '촬영', rest: '휴식', monitor: '영상 확인',
} as const;
export type Performance = keyof typeof performanceNames;

export function performancePath(id:string, move:Performance) {
  return 'roster/pixel/fullbody/studio/'+id+'-'+move+'.webp';
}

// 첫날 승재가 재생하는 구간. '직접 보기' 분기에서만 되감기부터 시작한다.
export function watchingPractice(minute:number, answer?:string) {
  return !!answer && minute >= (answer==='no'?246:257) && minute < 279;
}

// 참여자만 호출한다. 매니저의 여론 확인, 방송 녹화와 음원 녹음을 구분한다.
export function performance(task:string, approach:string, playback=false, take=false):Performance|undefined {
  if(playback) return 'monitor';
  switch(task) {
    case 'song_record': case 'recording': return 'recording';
    case 'field_shoot': case 'ad_small': return 'shoot';
    case 'train_variety': return ['camera','concept'].includes(approach)?'shoot':undefined;
    case 'rest_dorm': case 'rest_one': case 'sched_rest': case 'care_leave': return 'rest';
    case 'train_solo': case 'lesson_ext':
      if (approach==='vocal') return take && task==='train_solo'?'recording':'vocal';
      if (approach==='rap') return 'rap';
      if (approach==='allure') return 'shoot';
  }
}
