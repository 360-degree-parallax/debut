// 코드 id → 화면 이름. 이름은 DEC 기준.
export const AXIS_LABEL = {
  rapport: '라포', chemi: '케미', guard: '가드', heart: '하트',
  combi: '콤비', battle: '배틀', crack: '크랙', loyal: '로열',
} as const; // DEC-056

export const SKILL_LABEL = { vocal: '보컬', dance: '댄스', rap: '래핑', charm: '매력' } as const; // DEC-052
export const TEMPER_LABEL = { talk: '말수', grit: '근성', swing: '기복', stubborn: '고집' } as const; // DEC-061
export const SPEECH_LABEL = { formal: '격식', direct: '직설', express: '표현', play: '유희' } as const; // DEC-072
export const STATE_LABEL = { stamina: '체력', mental: '멘탈', motivation: '의욕' } as const; // DEC-052
export const TAG_LABEL = { reliance: '정서적 의지', wariness: '경계심', soloRival: '나홀로 라이벌', nemesis: '앙숙' } as const; // DEC-070
export const TASK_LABEL = { schedule: '일정 조율', jointPractice: '합동 연습', mediation: '갈등 중재' } as const; // 시험용 업무 3종
