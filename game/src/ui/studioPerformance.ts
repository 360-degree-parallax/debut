export const performanceNames = {
  vocal: '보컬', rap: '랩', recording: '녹음', shoot: '촬영', rest: '휴식', monitor: '영상 확인',
} as const;
export type Performance = keyof typeof performanceNames;
