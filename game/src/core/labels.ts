// 코드 id → 화면 이름. 이름은 DEC 기준.
export const AXIS_LABEL = {
  rapport: '라포', chemi: '케미', guard: '가드', heart: '하트',
  combi: '콤비', battle: '배틀', crack: '크랙', loyal: '로열',
} as const; // DEC-056

/** 관계 세 값의 화면 이름(DEC-138 공개). 내부 이름(케미 · 라포 · 가드)은 화면에 쓰지 않음. */
export const REL_LABEL = { chemi: '호감도', rapport: '신뢰도', guard: '경계심' } as const;

export const SKILL_LABEL = { vocal: '보컬', dance: '댄스', rap: '래핑', stage: '장악', variety: '예능', allure: '매혹', comm: '소통' } as const; // DEC-051 · 074
/** 이벤트 조건에서만 읽는 값. 범위는 LEVEL_RANGE */
export const LEVEL_LABEL = { memberLevel: '멤버 레벨', memberXp: '현재 경험치', teamLevel: '팀 기준 레벨' } as const;
export const TEMPER_LABEL = { talk: '말수', grit: '근성', swing: '기복', stubborn: '고집' } as const; // DEC-061
export const SPEECH_LABEL = { formal: '격식', direct: '직설', express: '표현', play: '유희' } as const; // DEC-072
export const STATE_LABEL = { stamina: '체력', mental: '멘탈', motivation: '의욕' } as const; // DEC-052
export const TAG_LABEL = { reliance: '정서적 의지', wariness: '경계심', soloRival: '나홀로 라이벌', nemesis: '앙숙' } as const; // DEC-070
export const COMPETENCE_LABEL = { schedule: '운영력', care: '케어력', train: '프로듀싱', external: '비즈니스', insight: '통찰력' } as const; // DEC-102 (id · 효과는 그대로, 화면 이름만)
